"""
Admin endpoints — Manage IPO database, manually trigger bulk sweeps, and monitor system health
"""
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.dependencies import get_current_admin
from app.core.limiter import limiter
from app.db.session import get_db
from app.db.models import User, Member, IPO, PanIpoLink, AllotmentResult, CheckJob
from app.schemas.admin import AdminIpoCreate, AdminIpoUpdate, AdminStatsResponse
from app.schemas.ipos import IpoResponse
from app.services.checker import run_check_job

router = APIRouter()


@router.post("/ipos", response_model=IpoResponse, status_code=status.HTTP_201_CREATED)
async def create_ipo(
    body: AdminIpoCreate,
    admin_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Register a new IPO in the master directory."""
    valid_registrars = {"kfintech", "linkintime", "bigshare", "cameo"}
    if body.registrar.lower() not in valid_registrars:
        raise HTTPException(
            status_code=400,
            detail=f"Registrar must be one of {valid_registrars}"
        )

    ipo = IPO(
        name=body.name.strip(),
        short_name=body.short_name.strip(),
        registrar=body.registrar.lower().strip(),
        open_date=body.open_date,
        close_date=body.close_date,
        allotment_date=body.allotment_date,
        listing_date=body.listing_date,
        status=body.status or "upcoming",
        registrar_company_code=body.registrar_company_code,
        registrar_url=body.registrar_url,
    )
    db.add(ipo)
    await db.commit()
    await db.refresh(ipo)

    return IpoResponse(
        id=str(ipo.id),
        name=ipo.name,
        short_name=ipo.short_name,
        registrar=ipo.registrar,
        open_date=ipo.open_date,
        close_date=ipo.close_date,
        allotment_date=ipo.allotment_date,
        listing_date=ipo.listing_date,
        status=ipo.status,
        registrar_url=ipo.registrar_url,
        user_linked_members=[],
    )


@router.patch("/ipos/{ipo_id}", response_model=IpoResponse)
async def update_ipo(
    ipo_id: UUID,
    body: AdminIpoUpdate,
    admin_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Modify master IPO records."""
    result = await db.execute(select(IPO).where(IPO.id == ipo_id))
    ipo = result.scalar_one_or_none()
    if not ipo:
        raise HTTPException(status_code=404, detail="IPO not found")

    update_data = body.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(ipo, field, value)

    await db.commit()
    await db.refresh(ipo)

    return IpoResponse(
        id=str(ipo.id),
        name=ipo.name,
        short_name=ipo.short_name,
        registrar=ipo.registrar,
        open_date=ipo.open_date,
        close_date=ipo.close_date,
        allotment_date=ipo.allotment_date,
        listing_date=ipo.listing_date,
        status=ipo.status,
        registrar_url=ipo.registrar_url,
        user_linked_members=[],
    )


@router.delete("/ipos/{ipo_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_ipo(
    ipo_id: UUID,
    admin_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Soft delete an IPO from active listing."""
    result = await db.execute(select(IPO).where(IPO.id == ipo_id))
    ipo = result.scalar_one_or_none()
    if not ipo:
        raise HTTPException(status_code=404, detail="IPO not found")

    ipo.is_active = False
    await db.commit()


@router.post("/ipos/{ipo_id}/trigger-check")
@limiter.limit("10/minute")
async def trigger_global_check(
    request: Request,
    ipo_id: UUID,
    background_tasks: BackgroundTasks,
    admin_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Trigger allotment check sweeps across all users enrolled in this IPO."""
    ipo = (await db.execute(select(IPO).where(IPO.id == ipo_id))).scalar_one_or_none()
    if not ipo:
        raise HTTPException(status_code=404, detail="IPO not found")

    # Distinct users enrolled
    users_query = select(PanIpoLink.user_id).where(PanIpoLink.ipo_id == ipo_id).distinct()
    user_ids = (await db.execute(users_query)).scalars().all()

    queued_jobs = 0
    for uid in user_ids:
        links_query = select(PanIpoLink).where(PanIpoLink.ipo_id == ipo_id, PanIpoLink.user_id == uid)
        user_links = (await db.execute(links_query)).scalars().all()
        if not user_links:
            continue

        job = CheckJob(
            ipo_id=ipo_id,
            triggered_by=admin_user.id,
            status="queued",
            total_pans=len(user_links),
        )
        db.add(job)
        await db.commit()
        await db.refresh(job)

        background_tasks.add_task(run_check_job, str(job.id), str(ipo_id), str(uid))
        queued_jobs += 1

    return {"message": f"Dispatched {queued_jobs} user checking jobs for IPO {ipo.short_name}"}


@router.get("/stats", response_model=AdminStatsResponse)
async def get_system_stats(
    admin_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Aggregate high-level service metrics."""
    users_cnt = (await db.execute(select(func.count(User.id)))).scalar() or 0
    members_cnt = (await db.execute(select(func.count(Member.id)))).scalar() or 0
    ipos_cnt = (await db.execute(select(func.count(IPO.id)))).scalar() or 0

    results_query = select(
        AllotmentResult.status,
        func.count(AllotmentResult.id)
    ).group_by(AllotmentResult.status)
    status_counts = dict((await db.execute(results_query)).all())

    return AdminStatsResponse(
        total_users=users_cnt,
        total_members=members_cnt,
        total_ipos=ipos_cnt,
        results_breakdown=status_counts,
    )
