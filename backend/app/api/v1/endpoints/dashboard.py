"""
Dashboard & History endpoints
"""
import io
import csv
from uuid import UUID
from datetime import date, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, desc

from app.core.dependencies import get_current_user
from app.db.session import get_db
from app.db.models import User, IPO, Member, PanIpoLink, AllotmentResult
from app.schemas.dashboard import (
    DashboardResponse,
    DashboardSummary,
    ActiveIpoItem,
    ResultDetail,
    HistoryResponse,
)

router = APIRouter()


@router.get("", response_model=DashboardResponse)
async def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve summarized statistics, active IPOs, and latest allotment outcomes."""
    # Summary status counts
    summary_query = select(
        AllotmentResult.status,
        func.count(AllotmentResult.id)
    ).where(AllotmentResult.user_id == current_user.id).group_by(AllotmentResult.status)

    status_counts = dict((await db.execute(summary_query)).all())
    total_checks = sum(status_counts.values())

    summary = DashboardSummary(
        total_checks=total_checks,
        allotted=status_counts.get("allotted", 0),
        not_allotted=status_counts.get("not_allotted", 0),
        pending=status_counts.get("pending", 0) + status_counts.get("checking", 0),
        manual_required=status_counts.get("manual_required", 0) + status_counts.get("failed", 0),
    )

    # Active / Recent IPOs (exclude expired)
    today = date.today()
    listing_cutoff = today - timedelta(days=1)
    allotment_cutoff = today - timedelta(days=2)

    not_expired = and_(
        IPO.is_active == True,
        IPO.status != "archived",
        or_(
            and_(IPO.listing_date.isnot(None), IPO.listing_date >= listing_cutoff),
            and_(
                IPO.listing_date.is_(None),
                or_(IPO.allotment_date.is_(None), IPO.allotment_date >= allotment_cutoff),
            ),
        ),
    )

    ipos_res = await db.execute(
        select(IPO).where(not_expired).order_by(IPO.allotment_date.desc().nullslast()).limit(6)
    )
    ipos = ipos_res.scalars().all()

    active_items = []
    for ipo in ipos:
        count_res = await db.execute(
            select(func.count(PanIpoLink.id)).where(
                and_(PanIpoLink.ipo_id == ipo.id, PanIpoLink.user_id == current_user.id)
            )
        )
        linked_cnt = count_res.scalar() or 0
        active_items.append(
            ActiveIpoItem(
                id=str(ipo.id),
                name=ipo.name,
                short_name=ipo.short_name,
                registrar=ipo.registrar,
                allotment_date=ipo.allotment_date,
                status=ipo.status,
                linked_members_count=linked_cnt,
            )
        )

    # Latest 10 results
    latest_query = (
        select(AllotmentResult, Member, IPO)
        .join(Member, AllotmentResult.member_id == Member.id)
        .join(IPO, AllotmentResult.ipo_id == IPO.id)
        .where(AllotmentResult.user_id == current_user.id)
        .order_by(desc(AllotmentResult.updated_at))
        .limit(10)
    )
    latest_rows = (await db.execute(latest_query)).all()

    latest_results = [
        ResultDetail(
            result_id=str(r.AllotmentResult.id),
            ipo_id=str(r.IPO.id),
            ipo_name=r.IPO.short_name,
            member_id=str(r.Member.id),
            member_name=r.Member.name,
            pan_masked="XXXXX" + r.Member.pan_last4,
            status=r.AllotmentResult.status,
            lots_allotted=r.AllotmentResult.lots_allotted,
            shares_allotted=r.AllotmentResult.shares_allotted,
            check_method=r.AllotmentResult.check_method,
            checked_at=r.AllotmentResult.checked_at,
        )
        for r in latest_rows
    ]

    return DashboardResponse(
        summary=summary,
        active_ipos=active_items,
        latest_results=latest_results,
    )


@router.get("/history", response_model=HistoryResponse)
async def get_history(
    ipo_id: Optional[UUID] = None,
    member_id: Optional[UUID] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve full paginated history with optional filters."""
    filters = [AllotmentResult.user_id == current_user.id]

    if ipo_id:
        filters.append(AllotmentResult.ipo_id == ipo_id)
    if member_id:
        filters.append(AllotmentResult.member_id == member_id)
    if status:
        filters.append(AllotmentResult.status == status)

    # Count total matching
    count_query = select(func.count(AllotmentResult.id)).where(and_(*filters))
    total = (await db.execute(count_query)).scalar() or 0

    # Paginated rows
    offset = (page - 1) * per_page
    query = (
        select(AllotmentResult, Member, IPO)
        .join(Member, AllotmentResult.member_id == Member.id)
        .join(IPO, AllotmentResult.ipo_id == IPO.id)
        .where(and_(*filters))
        .order_by(desc(AllotmentResult.created_at))
        .offset(offset)
        .limit(per_page)
    )
    rows = (await db.execute(query)).all()

    results = [
        ResultDetail(
            result_id=str(r.AllotmentResult.id),
            ipo_id=str(r.IPO.id),
            ipo_name=r.IPO.short_name,
            member_id=str(r.Member.id),
            member_name=r.Member.name,
            pan_masked="XXXXX" + r.Member.pan_last4,
            status=r.AllotmentResult.status,
            lots_allotted=r.AllotmentResult.lots_allotted,
            shares_allotted=r.AllotmentResult.shares_allotted,
            check_method=r.AllotmentResult.check_method,
            checked_at=r.AllotmentResult.checked_at,
        )
        for r in rows
    ]

    return HistoryResponse(
        total=total,
        page=page,
        per_page=per_page,
        results=results,
    )


@router.get("/history/export")
async def export_history_csv(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export historical allotment records as CSV file."""
    query = (
        select(AllotmentResult, Member, IPO)
        .join(Member, AllotmentResult.member_id == Member.id)
        .join(IPO, AllotmentResult.ipo_id == IPO.id)
        .where(AllotmentResult.user_id == current_user.id)
        .order_by(desc(AllotmentResult.created_at))
    )
    rows = (await db.execute(query)).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["IPO Name", "Registrar", "Member Name", "Masked PAN", "Status", "Lots Allotted", "Shares", "Checked At"])

    for r in rows:
        writer.writerow([
            r.IPO.name,
            r.IPO.registrar,
            r.Member.name,
            "XXXXX" + r.Member.pan_last4,
            r.AllotmentResult.status,
            r.AllotmentResult.lots_allotted or "",
            r.AllotmentResult.shares_allotted or "",
            r.AllotmentResult.checked_at.isoformat() if r.AllotmentResult.checked_at else "",
        ])

    csv_data = output.getvalue()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="autoipo_history.csv"'},
    )
