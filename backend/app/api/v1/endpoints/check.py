"""
Allotment check endpoints — trigger checking + job status polling + manual override
"""
from uuid import UUID
from datetime import datetime, timezone
from typing import Literal, Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.core.limiter import limiter
from app.core.dependencies import get_current_user
from app.core.security import mask_pan_last4
from app.db.session import get_db
from app.db.models import IPO, PanIpoLink, AllotmentResult, CheckJob, Member, User
from app.services.checker import run_check_job

router = APIRouter()


class ManualOverrideRequest(BaseModel):
    model_config = {"extra": "forbid"}

    status: Literal["allotted", "not_allotted"]
    lots_allotted: Optional[int] = Field(default=None, ge=0, le=1000)


@router.post("/ipos/{ipo_id}/check", status_code=202)
@limiter.limit("20/minute")
async def trigger_check(
    request: Request,
    ipo_id: UUID,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Trigger allotment checking for all active linked PANs for this IPO."""
    ipo_result = await db.execute(select(IPO).where(IPO.id == ipo_id, IPO.is_active == True))
    ipo = ipo_result.scalar_one_or_none()
    if not ipo:
        raise HTTPException(status_code=404, detail="IPO not found")

    # Coalesce duplicate clicks if this user already has an active job for this IPO
    active_job = (
        await db.execute(
            select(CheckJob).where(
                and_(
                    CheckJob.ipo_id == ipo_id,
                    CheckJob.triggered_by == current_user.id,
                    CheckJob.status.in_(("queued", "running")),
                )
            )
        )
    ).scalars().first()
    if active_job:
        return {
            "job_id": str(active_job.id),
            "total_pans": active_job.total_pans,
            "message": "Allotment check already in progress",
        }

    links_result = await db.execute(
        select(PanIpoLink)
        .join(Member, PanIpoLink.member_id == Member.id)
        .where(
            PanIpoLink.ipo_id == ipo_id,
            PanIpoLink.user_id == current_user.id,
            Member.is_active == True,
        )
    )
    links = links_result.scalars().all()
    if not links:
        raise HTTPException(status_code=400, detail="No members linked to this IPO")

    job = CheckJob(
        ipo_id=ipo_id,
        triggered_by=current_user.id,
        status="queued",
        total_pans=len(links),
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)

    background_tasks.add_task(run_check_job, str(job.id), str(ipo_id), str(current_user.id))

    return {
        "job_id": str(job.id),
        "total_pans": len(links),
        "message": "Allotment check started",
    }


@router.get("/ipos/{ipo_id}/results")
async def get_ipo_results(
    ipo_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all linked members and allotment results for an IPO."""
    ipo_res = await db.execute(select(IPO).where(IPO.id == ipo_id))
    ipo = ipo_res.scalar_one_or_none()
    if not ipo:
        raise HTTPException(status_code=404, detail="IPO not found")

    results_query = await db.execute(
        select(AllotmentResult, Member)
        .join(Member, AllotmentResult.member_id == Member.id)
        .where(
            AllotmentResult.ipo_id == ipo_id,
            AllotmentResult.user_id == current_user.id,
        )
    )
    rows = results_query.all()

    allotted_count = 0
    not_allotted_count = 0
    pending_count = 0
    total_shares = 0

    results = []
    for r in rows:
        res = r.AllotmentResult
        mem = r.Member
        if res.status == "allotted":
            allotted_count += 1
            if res.shares_allotted:
                total_shares += res.shares_allotted
        elif res.status == "not_allotted":
            not_allotted_count += 1
        else:
            pending_count += 1

        results.append({
            "result_id": str(res.id),
            "member_id": str(mem.id),
            "member_name": mem.name,
            "pan_masked": mask_pan_last4(mem.pan_last4),
            "status": res.status,
            "lots_allotted": res.lots_allotted,
            "shares_allotted": res.shares_allotted,
            "check_method": res.check_method,
            "checked_at": res.checked_at.isoformat() if res.checked_at else None,
        })

    return {
        "ipo": {
            "id": str(ipo.id),
            "name": ipo.name,
            "short_name": ipo.short_name,
            "registrar": ipo.registrar,
            "status": ipo.status,
            "allotment_date": str(ipo.allotment_date) if ipo.allotment_date else None,
            "listing_date": str(ipo.listing_date) if ipo.listing_date else None,
        },
        "allotted_count": allotted_count,
        "not_allotted_count": not_allotted_count,
        "pending_count": pending_count,
        "total_shares": total_shares,
        "results": results,
    }


@router.get("/jobs/{job_id}/status")
async def get_job_status(
    job_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Poll job progress (strictly scoped to the owning user or admins)."""
    filters = [CheckJob.id == job_id]
    if not current_user.is_admin:
        filters.append(CheckJob.triggered_by == current_user.id)

    job_result = await db.execute(select(CheckJob).where(and_(*filters)))
    job = job_result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    results_query = await db.execute(
        select(AllotmentResult, Member)
        .join(Member, AllotmentResult.member_id == Member.id)
        .where(
            AllotmentResult.ipo_id == job.ipo_id,
            AllotmentResult.user_id == current_user.id,
        )
    )
    rows = results_query.all()

    results = [
        {
            "member_id": str(r.AllotmentResult.member_id),
            "member_name": r.Member.name,
            "pan_masked": mask_pan_last4(r.Member.pan_last4),
            "status": r.AllotmentResult.status,
            "lots_allotted": r.AllotmentResult.lots_allotted,
            "check_method": r.AllotmentResult.check_method,
            "checked_at": r.AllotmentResult.checked_at,
        }
        for r in rows
    ]

    return {
        "job_id": str(job.id),
        "ipo_id": str(job.ipo_id),
        "status": job.status,
        "total_pans": job.total_pans,
        "checked_pans": job.checked_pans,
        "allotted_count": job.allotted_count,
        "not_allotted_count": job.not_allotted_count,
        "manual_count": job.manual_count,
        "results": results,
    }


@router.patch("/results/{result_id}")
@limiter.limit("30/minute")
async def manual_override(
    request: Request,
    result_id: UUID,
    body: ManualOverrideRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Manually set allotment result (validated override for manual_required cases)."""
    res_result = await db.execute(
        select(AllotmentResult).where(
            AllotmentResult.id == result_id,
            AllotmentResult.user_id == current_user.id,
        )
    )
    result = res_result.scalar_one_or_none()
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")

    result.status = body.status
    result.lots_allotted = body.lots_allotted
    result.check_method = "manual"
    result.manually_set_at = datetime.now(timezone.utc)
    await db.commit()

    return {"message": "Result updated", "status": result.status}
