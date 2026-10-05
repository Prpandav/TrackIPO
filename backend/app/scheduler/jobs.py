"""
Scheduler service using APScheduler
Runs periodic background maintenance tasks:
1. Hourly check to detect IPOs that reached allotment date
2. Auto-trigger check jobs for users linked to allotting IPOs
"""
import logging
from datetime import date, datetime, timezone

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy import select, and_

from app.db.session import AsyncSessionLocal
from app.db.models import IPO, PanIpoLink, CheckJob
from app.services.checker import run_check_job

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def check_allotment_dates_job():
    """
    Check if any active IPOs have reached their allotment date.
    Automatically flags them and initiates verification for linked users.
    """
    logger.info("Running scheduled allotment date checker...")
    today = date.today()

    async with AsyncSessionLocal() as db:
        try:
            # Query IPOs whose allotment date is today or earlier and status is closed or upcoming
            query = select(IPO).where(
                and_(
                    IPO.is_active == True,
                    IPO.allotment_date <= today,
                    IPO.status.in_(["upcoming", "open", "closed"]),
                )
            )
            result = await db.execute(query)
            ready_ipos = result.scalars().all()

            for ipo in ready_ipos:
                logger.info(f"IPO {ipo.short_name} reached allotment date. Updating status to 'allotting'.")
                ipo.status = "allotting"
                await db.commit()

                # Find all distinct users who linked PANs for this IPO
                users_query = select(PanIpoLink.user_id).where(PanIpoLink.ipo_id == ipo.id).distinct()
                user_ids = (await db.execute(users_query)).scalars().all()

                for uid in user_ids:
                    # Count linked PANs for user
                    links_query = select(PanIpoLink).where(
                        and_(PanIpoLink.ipo_id == ipo.id, PanIpoLink.user_id == uid)
                    )
                    user_links = (await db.execute(links_query)).scalars().all()
                    if not user_links:
                        continue

                    # Create a CheckJob
                    job = CheckJob(
                        ipo_id=ipo.id,
                        triggered_by=None,  # Triggered by automated scheduler
                        status="queued",
                        total_pans=len(user_links),
                    )
                    db.add(job)
                    await db.commit()
                    await db.refresh(job)

                    # Trigger asynchronous execution
                    logger.info(f"Queuing automatic check for user {uid} on IPO {ipo.short_name}")
                    scheduler.add_job(
                        run_check_job,
                        args=[str(job.id), str(ipo.id), str(uid)],
                        id=f"auto_check_{job.id}",
                        replace_existing=True,
                    )

        except Exception as e:
            logger.error(f"Error executing scheduled allotment check: {e}")


def start_scheduler():
    """Start the APScheduler background scheduler."""
    if not scheduler.running:
        # Schedule check every 60 minutes
        scheduler.add_job(
            check_allotment_dates_job,
            "interval",
            minutes=60,
            id="hourly_allotment_check",
            replace_existing=True,
            next_run_time=datetime.now(timezone.utc),  # Run immediately on launch
        )
        scheduler.start()
        logger.info("APScheduler background scheduler started.")


def stop_scheduler():
    """Gracefully shutdown the scheduler."""
    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("APScheduler background scheduler stopped.")
