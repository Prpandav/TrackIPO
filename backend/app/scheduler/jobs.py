"""
Scheduler service using APScheduler
Runs periodic background maintenance tasks on industry release windows:
1. Every 6 hours: Auto-sync new live IPOs from official registrar portals
2. Every 6 hours: Auto-archive expired IPOs (1 day after listing or 2 days after allotment)
3. Every 3 hours: Check and auto-verify allotment status for active allotting IPOs
"""
import logging
from datetime import date, datetime, timedelta, timezone

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy import select, and_, or_

from app.db.session import AsyncSessionLocal
from app.db.models import IPO, PanIpoLink, CheckJob
from app.services.checker import run_check_job
from app.scrapers.linkintime import LinkIntimeScraper
from app.scrapers.kfintech import KFintechScraper
from app.scrapers.bigshare import BigshareScraper

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def sync_registrar_ipos_job():
    """
    Auto-discovers live IPOs from registrar portals (MUFG Link Intime & KFintech)
    and syncs them into the master directory without requiring manual admin entry.
    """
    logger.info("Running scheduled registrar IPO auto-sync...")
    
    # 1. Sync Link Intime
    try:
        li_scraper = LinkIntimeScraper()
        li_companies = await li_scraper.get_active_companies()
        if li_companies:
            async with AsyncSessionLocal() as db:
                added_count = 0
                for c in li_companies:
                    cid = c["id"]
                    cname = c["name"]
                    short_name = cname.split("-")[0].strip()

                    res = await db.execute(
                        select(IPO).where(
                            IPO.registrar_company_code == cid,
                            IPO.registrar == "linkintime",
                        )
                    )
                    existing = res.scalar_one_or_none()

                    if not existing:
                        ipo = IPO(
                            name=cname,
                            short_name=short_name,
                            registrar="linkintime",
                            allotment_date=date.today(),
                            status="allotting",
                            registrar_company_code=cid,
                            registrar_url="https://in.mpms.mufg.com/Initial_Offer/public-issues.html",
                            is_active=True,
                        )
                        db.add(ipo)
                        added_count += 1

                await db.commit()
                logger.info(f"Link Intime sync complete. {added_count} new IPOs added.")
    except Exception as e:
        logger.error(f"Error syncing Link Intime IPOs: {e}")

    # 2. Sync KFintech (latest active equity IPOs)
    try:
        kf_scraper = KFintechScraper()
        kf_companies = await kf_scraper.get_active_companies()
        if kf_companies:
            async with AsyncSessionLocal() as db:
                added_count = 0
                # Take active IPOs, filtering out pure NCD bond series
                equity_ipos = [c for c in kf_companies if "NCD" not in c["name"].upper()][:15]
                for c in equity_ipos:
                    cid = c["id"]
                    cname = c["name"]
                    short_name = cname.split("-")[0].strip()

                    res = await db.execute(
                        select(IPO).where(
                            IPO.registrar_company_code == cid,
                            IPO.registrar == "kfintech",
                        )
                    )
                    existing = res.scalar_one_or_none()

                    if not existing:
                        ipo = IPO(
                            name=cname,
                            short_name=short_name,
                            registrar="kfintech",
                            allotment_date=date.today(),
                            status="allotting",
                            registrar_company_code=cid,
                            registrar_url="https://ipostatus.kfintech.com/",
                            is_active=True,
                        )
                        db.add(ipo)
                        added_count += 1

                await db.commit()
                logger.info(f"KFintech sync complete. {added_count} new IPOs added.")
    except Exception as e:
        logger.error(f"Error syncing KFintech IPOs: {e}")

    # 3. Sync Bigshare
    try:
        bs_scraper = BigshareScraper()
        bs_companies = await bs_scraper.get_active_companies()
        if bs_companies:
            async with AsyncSessionLocal() as db:
                added_count = 0
                for c in bs_companies:
                    cid = c["id"]
                    cname = c["name"]
                    short_name = cname.split("-")[0].strip()

                    res = await db.execute(
                        select(IPO).where(
                            IPO.registrar_company_code == cid,
                            IPO.registrar == "bigshare",
                        )
                    )
                    existing = res.scalar_one_or_none()

                    if not existing:
                        ipo = IPO(
                            name=cname,
                            short_name=short_name,
                            registrar="bigshare",
                            allotment_date=date.today(),
                            status="allotting",
                            registrar_company_code=cid,
                            registrar_url="https://ipo.bigshareonline.com/ipo_status.html",
                            is_active=True,
                        )
                        db.add(ipo)
                        added_count += 1

                await db.commit()
                logger.info(f"Bigshare sync complete. {added_count} new IPOs added.")
    except Exception as e:
        logger.error(f"Error syncing Bigshare IPOs: {e}")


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
                        and_(IPO.listing_date.is_(None), IPO.allotment_date.isnot(None), IPO.allotment_date < allotment_cutoff),
                    ),
                )
            )
            result = await db.execute(query)
            expired_ipos = result.scalars().all()

            for ipo in expired_ipos:
                logger.info(f"Archiving expired IPO: {ipo.short_name} (Allotment: {ipo.allotment_date}, Listing: {ipo.listing_date})")
                ipo.status = "archived"

            await db.commit()
            logger.info(f"Archived {len(expired_ipos)} expired IPOs.")

        except Exception as e:
            logger.error(f"Error executing scheduled IPO archive check: {e}")


async def check_allotment_dates_job():
    """
    Checks active allotting IPOs and triggers verification sweeps for linked users.
    """
    logger.info("Running scheduled allotment verification check...")
    today = date.today()

    async with AsyncSessionLocal() as db:
        try:
            query = select(IPO).where(
                and_(
                    IPO.is_active == True,
                    IPO.status == "allotting",
                )
            )
            result = await db.execute(query)
            allotting_ipos = result.scalars().all()

            for ipo in allotting_ipos:
                # Find all users enrolled in this IPO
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

                    logger.info(f"Queuing automatic allotment check for user {uid} on IPO {ipo.short_name}")
                    scheduler.add_job(
                        run_check_job,
                        args=[str(job.id), str(ipo.id), str(uid)],
                        id=f"auto_check_{job.id}",
                        replace_existing=True,
                    )

        except Exception as e:
            logger.error(f"Error executing scheduled allotment check: {e}")


def start_scheduler():
    """Start the APScheduler background jobs on industry release windows."""
    if not scheduler.running:
        # 1. Sync live IPOs every 6 hours (run once immediately on boot)
        scheduler.add_job(
            sync_registrar_ipos_job,
            "interval",
            hours=6,
            id="registrar_sync_job",
            replace_existing=True,
            next_run_time=datetime.now(timezone.utc),
        )

        # 2. Archive expired IPOs every 6 hours
        scheduler.add_job(
            archive_expired_ipos_job,
            "interval",
            hours=6,
            id="archive_expired_ipos_job",
            replace_existing=True,
            next_run_time=datetime.now(timezone.utc) + timedelta(minutes=5),
        )

        # 3. Check and verify allotments every 3 hours for allotting IPOs
        scheduler.add_job(
            check_allotment_dates_job,
            "interval",
            hours=3,
            id="allotment_verification_job",
            replace_existing=True,
        )

        scheduler.start()
        logger.info("APScheduler started on 6-hour industry release intervals.")


def stop_scheduler():
    """Gracefully shutdown the scheduler."""
    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("APScheduler stopped.")
