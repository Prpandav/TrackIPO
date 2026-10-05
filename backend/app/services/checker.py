"""
Checker service — runs allotment check jobs in background
"""
import asyncio
import logging
from datetime import datetime, timezone

from app.db.session import AsyncSessionLocal
from app.db.models import PanIpoLink, AllotmentResult, CheckJob, Member, IPO
from app.core.security import decrypt_pan
from app.scrapers import get_scraper
from sqlalchemy import select, and_

logger = logging.getLogger(__name__)


async def run_check_job(job_id: str, ipo_id: str, user_id: str):
    """
    Background task: check allotment for all linked PANs for a user+IPO.
    Runs outside the request lifecycle — uses its own DB session.
    """
    async with AsyncSessionLocal() as db:
        try:
            # Mark job as running
            job_result = await db.execute(select(CheckJob).where(CheckJob.id == job_id))
            job = job_result.scalar_one_or_none()
            if not job:
                return

            job.status = "running"
            job.started_at = datetime.now(timezone.utc)
            await db.commit()

            # Get IPO info (need registrar + company code)
            ipo_result = await db.execute(select(IPO).where(IPO.id == ipo_id))
            ipo = ipo_result.scalar_one()

            # Get all links for this user + IPO
            links_result = await db.execute(
                select(PanIpoLink, Member, AllotmentResult)
                .join(Member, PanIpoLink.member_id == Member.id)
                .join(AllotmentResult, AllotmentResult.pan_ipo_link_id == PanIpoLink.id)
                .where(
                    and_(
                        PanIpoLink.ipo_id == ipo_id,
                        PanIpoLink.user_id == user_id,
                    )
                )
            )
            rows = links_result.all()

            scraper = get_scraper(ipo.registrar)

            for row in rows:
                link: PanIpoLink = row.PanIpoLink
                member: Member = row.Member
                result: AllotmentResult = row.AllotmentResult

                # Mark as checking
                result.status = "checking"
                await db.commit()

                try:
                    pan = decrypt_pan(member.pan_encrypted)
                    check_result = await scraper.check(
                        pan=pan,
                        company_code=ipo.registrar_company_code or "",
                    )

                    result.status = check_result["status"]
                    result.lots_allotted = check_result.get("lots")
                    result.shares_allotted = check_result.get("shares")
                    result.check_method = check_result.get("method")
                    result.error_message = check_result.get("error")
                    result.checked_at = datetime.now(timezone.utc)

                except Exception as e:
                    logger.error(f"Check failed for member {member.id}: {e}")
                    result.status = "manual_required"
                    result.error_message = str(e)
                    result.retry_count += 1

                await db.commit()

                # Update job progress
                job.checked_pans += 1
                if result.status == "allotted":
                    job.allotted_count += 1
                elif result.status == "not_allotted":
                    job.not_allotted_count += 1
                elif result.status in ("manual_required", "failed"):
                    job.manual_count += 1
                await db.commit()

                # Polite delay between checks (avoid rate limiting)
                await asyncio.sleep(2)

            # Mark job complete
            job.status = "completed"
            job.completed_at = datetime.now(timezone.utc)
            await db.commit()

            logger.info(f"Job {job_id} completed: {job.allotted_count} allotted, "
                        f"{job.not_allotted_count} not allotted, {job.manual_count} manual")

            # Dispatch notification if user opted in
            try:
                from app.db.models import User
                from app.services.email import send_allotment_notification
                user_res = await db.execute(select(User).where(User.id == user_id))
                user = user_res.scalar_one_or_none()
                if user and user.email_notifications and user.email:
                    summary_items = []
                    for row in rows:
                        summary_items.append({
                            "member_name": row.Member.name,
                            "pan_masked": "XXXXX" + row.Member.pan_last4,
                            "status": row.AllotmentResult.status,
                            "lots_allotted": row.AllotmentResult.lots_allotted,
                        })
                    await send_allotment_notification(user.email, ipo.name, summary_items)
            except Exception as notify_err:
                logger.error(f"Failed to dispatch job notification email: {notify_err}")

        except Exception as e:
            logger.error(f"Job {job_id} failed with error: {e}")
            async with AsyncSessionLocal() as db2:
                job_result = await db2.execute(select(CheckJob).where(CheckJob.id == job_id))
                job = job_result.scalar_one_or_none()
                if job:
                    job.status = "failed"
                    await db2.commit()
