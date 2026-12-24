"""
Checker service — runs allotment check jobs in background.
Uses short-lived DB sessions so pooled connections are never held open
during external registrar HTTP requests or inter-check sleeps.
"""
import asyncio
import logging
from datetime import datetime, timezone

from sqlalchemy import select, and_

from app.core.security import decrypt_pan, mask_pan_last4
from app.db.models import PanIpoLink, AllotmentResult, CheckJob, Member, IPO, User
from app.db.session import AsyncSessionLocal
from app.scrapers import get_scraper
from app.services.email import send_allotment_notification

logger = logging.getLogger(__name__)


async def _mark_job_failed(job_id: str):
    async with AsyncSessionLocal() as db:
        job = (await db.execute(select(CheckJob).where(CheckJob.id == job_id))).scalar_one_or_none()
        if job:
            job.status = "failed"
            job.completed_at = datetime.now(timezone.utc)
            await db.commit()


async def run_check_job(job_id: str, ipo_id: str, user_id: str):
    """Background task: check allotment for all active linked PANs for a user+IPO."""
    try:
        # 1. Load job, IPO, and active linked members in a short-lived session
        async with AsyncSessionLocal() as db:
            job = (await db.execute(select(CheckJob).where(CheckJob.id == job_id))).scalar_one_or_none()
            if not job:
                return

            ipo = (await db.execute(select(IPO).where(IPO.id == ipo_id))).scalar_one_or_none()
            if not ipo:
                logger.warning("Job %s aborted: IPO %s no longer exists", job_id, ipo_id)
                job.status = "failed"
                job.completed_at = datetime.now(timezone.utc)
                await db.commit()
                return

            job.status = "running"
            job.started_at = datetime.now(timezone.utc)

            links_result = await db.execute(
                select(PanIpoLink, Member, AllotmentResult)
                .join(Member, PanIpoLink.member_id == Member.id)
                .join(AllotmentResult, AllotmentResult.pan_ipo_link_id == PanIpoLink.id)
                .where(
                    and_(
                        PanIpoLink.ipo_id == ipo_id,
                        PanIpoLink.user_id == user_id,
                        Member.is_active == True,
                    )
                )
            )
            items = [
                {
                    "result_id": row.AllotmentResult.id,
                    "member_id": row.Member.id,
                    "member_name": row.Member.name,
                    "pan_masked": mask_pan_last4(row.Member.pan_last4),
                    "pan_encrypted": row.Member.pan_encrypted,
                }
                for row in links_result.all()
            ]
            # Keep total_pans accurate if soft-deleted members were excluded
            job.total_pans = len(items)

            ipo_name = ipo.name
            ipo_registrar = ipo.registrar
            company_code = ipo.registrar_company_code or ""
            await db.commit()

        scraper = get_scraper(ipo_registrar)
        summary_items = []

        # 2. Check each PAN without holding a DB connection across I/O
        for idx, item in enumerate(items):
            async with AsyncSessionLocal() as db:
                result = (
                    await db.execute(select(AllotmentResult).where(AllotmentResult.id == item["result_id"]))
                ).scalar_one_or_none()
                if result:
                    result.status = "checking"
                    await db.commit()

            try:
                pan = decrypt_pan(item["pan_encrypted"])
                check_result = await scraper.check(pan=pan, company_code=company_code)
                status_val = check_result["status"]
                lots_val = check_result.get("lots")
                shares_val = check_result.get("shares")
                method_val = check_result.get("method")
                error_val = check_result.get("error")
                checked_at = datetime.now(timezone.utc)
                inc_retry = False
            except Exception as e:
                logger.error("Check failed for member %s (%s)", item["member_id"], type(e).__name__)
                status_val = "manual_required"
                lots_val = None
                shares_val = None
                method_val = None
                error_val = "Unable to verify allotment status"
                checked_at = None
                inc_retry = True

            async with AsyncSessionLocal() as db:
                result = (
                    await db.execute(select(AllotmentResult).where(AllotmentResult.id == item["result_id"]))
                ).scalar_one_or_none()
                if result:
                    result.status = status_val
                    result.lots_allotted = lots_val
                    result.shares_allotted = shares_val
                    result.check_method = method_val
                    result.error_message = error_val
                    if checked_at:
                        result.checked_at = checked_at
                    if inc_retry:
                        result.retry_count += 1

                job = (await db.execute(select(CheckJob).where(CheckJob.id == job_id))).scalar_one_or_none()
                if job:
                    job.checked_pans += 1
                    if status_val == "allotted":
                        job.allotted_count += 1
                    elif status_val == "not_allotted":
                        job.not_allotted_count += 1
                    elif status_val in ("manual_required", "failed"):
                        job.manual_count += 1
                await db.commit()

            summary_items.append({
                "member_name": item["member_name"],
                "pan_masked": item["pan_masked"],
                "status": status_val,
                "lots_allotted": lots_val,
            })

            # Polite delay between registrar requests (skip after final PAN)
            if idx < len(items) - 1:
                await asyncio.sleep(2)

        # 3. Mark job complete and read notification preference
        notify_email = None
        async with AsyncSessionLocal() as db:
            job = (await db.execute(select(CheckJob).where(CheckJob.id == job_id))).scalar_one_or_none()
            if job:
                job.status = "completed"
                job.completed_at = datetime.now(timezone.utc)
                logger.info(
                    "Job %s completed: %d allotted, %d not allotted, %d manual",
                    job_id,
                    job.allotted_count,
                    job.not_allotted_count,
                    job.manual_count,
                )

            user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
            if user and user.email_notifications and user.email:
                notify_email = user.email

            await db.commit()

        # 4. Dispatch email outside the DB session
        if notify_email and summary_items:
            try:
                await send_allotment_notification(notify_email, ipo_name, summary_items)
            except Exception as notify_err:
                logger.error("Failed to dispatch job notification email: %s", notify_err)

    except Exception as e:
        logger.error("Job %s failed with error: %s", job_id, e)
        await _mark_job_failed(job_id)
