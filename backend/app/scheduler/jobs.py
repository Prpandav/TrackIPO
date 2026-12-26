"""
Scheduler service using APScheduler
Runs periodic background maintenance tasks:
1. Every 6 hours: Auto-sync new live IPOs from official registrar portals
2. Every 30 minutes: Refresh in-memory GMP cache so GET /ipos stays fast
3. Every 6 hours: Auto-archive expired IPOs (1 day after listing or 2 days after allotment)
4. Every 3 hours: Check and auto-verify allotment status for active allotting IPOs
"""
import logging
from datetime import date, datetime, timedelta, timezone
from typing import Callable, Optional

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy import select, and_, or_

from app.db.models import IPO, PanIpoLink, CheckJob
from app.db.session import AsyncSessionLocal
from app.scrapers.bigshare import BigshareScraper
from app.scrapers.gmp import gmp_scraper, match_gmp_entry
from app.scrapers.kfintech import KFintechScraper
from app.scrapers.linkintime import LinkIntimeScraper
from app.services.checker import run_check_job

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()

REGISTRAR_SYNC_TARGETS = [
    {
        "registrar": "linkintime",
        "label": "Link Intime",
        "scraper_cls": LinkIntimeScraper,
        "url": "https://in.mpms.mufg.com/Initial_Offer/public-issues.html",
        "filter_fn": None,
        "limit": None,
    },
    {
        "registrar": "kfintech",
        "label": "KFintech",
        "scraper_cls": KFintechScraper,
        "url": "https://ipostatus.kfintech.com/",
        "filter_fn": lambda c: "NCD" not in c["name"].upper(),
        "limit": 15,
    },
    {
        "registrar": "bigshare",
        "label": "Bigshare",
        "scraper_cls": BigshareScraper,
        "url": "https://ipo.bigshareonline.com/ipo_status.html",
        "filter_fn": None,
        "limit": None,
    },
]


DATE_FIELDS = ("open_date", "close_date", "allotment_date", "listing_date")


def derive_ipo_status(
    open_date: Optional[date] = None,
    close_date: Optional[date] = None,
    allotment_date: Optional[date] = None,
    listing_date: Optional[date] = None,
    *,
    today: Optional[date] = None,
) -> Optional[str]:
    """Derive IPO lifecycle status from schedule dates, or None when no dates exist."""
    ref = today or date.today()
    if listing_date and ref >= listing_date:
        return "listed"
    if allotment_date and ref >= allotment_date:
        return "allotting"
    if close_date and ref > close_date:
        return "closed"
    if open_date and ref >= open_date:
        return "open" if (close_date is None or ref <= close_date) else "closed"
    if open_date and ref < open_date:
        return "upcoming"
    if close_date and ref <= close_date:
        return "open"
    if allotment_date and ref < allotment_date:
        return "closed"
    if listing_date and ref < listing_date:
        return "allotting"
    return None


def _apply_feed_updates(
    existing: IPO,
    feed_data: dict,
    *,
    reset_status: bool,
    today: date,
) -> bool:
    """Apply real InvestorGain dates and derived status to an active IPO row."""
    changed = False
    has_feed_dates = any(feed_data.get(field) is not None for field in DATE_FIELDS)

    # Guard against persisting an inverted open_date > close_date pair
    new_open = feed_data.get("open_date")
    new_close = feed_data.get("close_date")
    merged_open = new_open if new_open is not None else existing.open_date
    merged_close = new_close if new_close is not None else existing.close_date
    skip_open_close = bool(merged_open and merged_close and merged_open > merged_close)

    for field in DATE_FIELDS:
        if skip_open_close and field in ("open_date", "close_date"):
            continue
        feed_val = feed_data.get(field)
        if feed_val is not None and getattr(existing, field) != feed_val:
            setattr(existing, field, feed_val)
            changed = True

    derived_status = derive_ipo_status(
        existing.open_date,
        existing.close_date,
        existing.allotment_date,
        existing.listing_date,
        today=today,
    )
    if reset_status:
        target_status = derived_status if (has_feed_dates and derived_status) else "allotting"
        if existing.status != target_status:
            existing.status = target_status
            changed = True
    elif (
        has_feed_dates
        and derived_status
        and existing.status not in ("allotted", "archived")
        and existing.status != derived_status
    ):
        existing.status = derived_status
        changed = True

    return changed


async def sync_registrar_companies(
    registrar: str,
    scraper,
    registrar_url: str,
    *,
    label: Optional[str] = None,
    filter_fn: Optional[Callable[[dict], bool]] = None,
    limit: Optional[int] = None,
    reset_status: bool = False,
) -> tuple[int, int]:
    """Fetch active companies from one registrar and insert/update IPO rows with live dates.
    Returns (added_count, updated_count).
    """
    display_name = label or registrar
    companies = await scraper.get_active_companies()
    if not companies:
        return (0, 0)

    if filter_fn:
        companies = [c for c in companies if filter_fn(c)]
    if limit is not None:
        companies = companies[:limit]

    # Warm GMP/schedule feed once outside the DB session (avoid HTTP while holding pooled conn)
    all_gmp = await gmp_scraper.get_all_gmp()
    today = date.today()

    added_count = 0
    updated_count = 0

    async with AsyncSessionLocal() as db:
        for c in companies:
            cid = c["id"]
            cname = c["name"]
            short_name = cname.split("-")[0].strip()
            feed_data = match_gmp_entry(all_gmp, short_name, cname)

            res = await db.execute(
                select(IPO).where(
                    IPO.registrar_company_code == cid,
                    IPO.registrar == registrar,
                )
            )
            existing = res.scalars().first()

            if not existing:
                open_dt = feed_data.get("open_date")
                close_dt = feed_data.get("close_date")
                allotment_dt = feed_data.get("allotment_date")
                listing_dt = feed_data.get("listing_date")
                derived_status = derive_ipo_status(
                    open_dt,
                    close_dt,
                    allotment_dt,
                    listing_dt,
                    today=today,
                )
                # Preserve auto-archive fallback if neither allotment nor listing date is in feed
                if allotment_dt is None and listing_dt is None:
                    allotment_dt = today

                db.add(
                    IPO(
                        name=cname,
                        short_name=short_name,
                        registrar=registrar,
                        open_date=open_dt,
                        close_date=close_dt,
                        allotment_date=allotment_dt,
                        listing_date=listing_dt,
                        status=derived_status or "allotting",
                        registrar_company_code=cid,
                        registrar_url=registrar_url,
                        is_active=True,
                    )
                )
                added_count += 1
            elif existing.status != "archived" or reset_status:
                if _apply_feed_updates(existing, feed_data, reset_status=reset_status, today=today):
                    updated_count += 1

        await db.commit()
        logger.info("%s sync complete. %d new, %d updated.", display_name, added_count, updated_count)

    return (added_count, updated_count)


async def sync_registrar_ipos_job():
    """Auto-discover live IPOs from all configured registrars."""
    logger.info("Running scheduled registrar IPO auto-sync...")
    try:
        # Pre-warm InvestorGain feed once before iterating registrars
        await gmp_scraper.get_all_gmp()
    except Exception as e:
        logger.warning("Pre-sync GMP/date cache warm failed: %s", e)

    for target in REGISTRAR_SYNC_TARGETS:
        try:
            await sync_registrar_companies(
                registrar=target["registrar"],
                scraper=target["scraper_cls"](),
                registrar_url=target["url"],
                label=target["label"],
                filter_fn=target["filter_fn"],
                limit=target["limit"],
            )
        except Exception as e:
            logger.error("Error syncing %s IPOs: %s", target["label"], e)


async def refresh_gmp_cache_job():
    """Keep the live GMP cache warm in the background."""
    try:
        await gmp_scraper.refresh_cache()
    except Exception as e:
        logger.warning("Background GMP refresh failed: %s", e)


async def archive_expired_ipos_job():
    """
    Auto-archives IPOs that have passed their active window:
    - 1 day after listing date
    - 2 days after allotment date (if no listing date set)
    Retires them from Directory/Dashboard while preserving History.
    """
    logger.info("Running scheduled IPO expiry/archive sweep...")
    today = date.today()
    listing_cutoff = today - timedelta(days=1)
    allotment_cutoff = today - timedelta(days=2)

    async with AsyncSessionLocal() as db:
        try:
            query = select(IPO).where(
                and_(
                    IPO.is_active == True,
                    IPO.status != "archived",
                    or_(
                        and_(IPO.listing_date.isnot(None), IPO.listing_date < listing_cutoff),
                        and_(
                            IPO.listing_date.is_(None),
                            IPO.allotment_date.isnot(None),
                            IPO.allotment_date < allotment_cutoff,
                        ),
                    ),
                )
            )
            expired_ipos = (await db.execute(query)).scalars().all()

            for ipo in expired_ipos:
                logger.info(
                    "Archiving expired IPO: %s (Allotment: %s, Listing: %s)",
                    ipo.short_name,
                    ipo.allotment_date,
                    ipo.listing_date,
                )
                ipo.status = "archived"

            await db.commit()
            logger.info("Archived %d expired IPOs.", len(expired_ipos))
        except Exception as e:
            logger.error("Error executing scheduled IPO archive check: %s", e)


async def check_allotment_dates_job():
    """Check active allotting IPOs and queue verification sweeps for linked users."""
    logger.info("Running scheduled allotment verification check...")

    async with AsyncSessionLocal() as db:
        try:
            query = select(IPO).where(
                and_(
                    IPO.is_active == True,
                    IPO.status == "allotting",
                )
            )
            allotting_ipos = (await db.execute(query)).scalars().all()

            for ipo in allotting_ipos:
                # Skip if an automatic sweep for this IPO is already queued or running
                running_auto = (
                    await db.execute(
                        select(CheckJob.id).where(
                            and_(
                                CheckJob.ipo_id == ipo.id,
                                CheckJob.triggered_by.is_(None),
                                CheckJob.status.in_(("queued", "running")),
                            )
                        )
                    )
                ).scalars().first()
                if running_auto:
                    logger.info("Skipping auto check for %s: previous sweep still active", ipo.short_name)
                    continue

                users_query = select(PanIpoLink.user_id).where(PanIpoLink.ipo_id == ipo.id).distinct()
                user_ids = (await db.execute(users_query)).scalars().all()

                for uid in user_ids:
                    links_query = select(PanIpoLink).where(
                        and_(PanIpoLink.ipo_id == ipo.id, PanIpoLink.user_id == uid)
                    )
                    user_links = (await db.execute(links_query)).scalars().all()
                    if not user_links:
                        continue

                    job = CheckJob(
                        ipo_id=ipo.id,
                        triggered_by=None,
                        status="queued",
                        total_pans=len(user_links),
                    )
                    db.add(job)
                    await db.commit()
                    await db.refresh(job)

                    logger.info(
                        "Queuing automatic allotment check for user %s on IPO %s",
                        uid,
                        ipo.short_name,
                    )
                    scheduler.add_job(
                        run_check_job,
                        args=[str(job.id), str(ipo.id), str(uid)],
                        id=f"auto_check_{job.id}",
                        replace_existing=True,
                    )
        except Exception as e:
            logger.error("Error executing scheduled allotment check: %s", e)


def start_scheduler():
    """Start APScheduler background jobs."""
    if not scheduler.running:
        now = datetime.now(timezone.utc)

        scheduler.add_job(
            sync_registrar_ipos_job,
            "interval",
            hours=6,
            id="registrar_sync_job",
            replace_existing=True,
            next_run_time=now,
        )

        scheduler.add_job(
            refresh_gmp_cache_job,
            "interval",
            minutes=30,
            id="gmp_cache_refresh_job",
            replace_existing=True,
            next_run_time=now + timedelta(minutes=30),
        )

        scheduler.add_job(
            archive_expired_ipos_job,
            "interval",
            hours=6,
            id="archive_expired_ipos_job",
            replace_existing=True,
            next_run_time=now + timedelta(minutes=5),
        )

        scheduler.add_job(
            check_allotment_dates_job,
            "interval",
            hours=3,
            id="allotment_verification_job",
            replace_existing=True,
        )

        scheduler.start()
        logger.info("APScheduler started (6h sync/archive, 3h allotment, 30m GMP).")


def stop_scheduler():
    """Gracefully shutdown the scheduler."""
    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("APScheduler stopped.")
