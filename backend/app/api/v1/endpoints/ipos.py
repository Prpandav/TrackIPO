"""
IPO endpoints — list IPOs, link/unlink members
"""
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, delete, func

from app.core.dependencies import get_current_user
from app.db.session import get_db
from app.db.queries import active_ipo_filter
from app.db.models import IPO, PanIpoLink, Member, AllotmentResult, User
from app.schemas.ipos import IpoResponse, LinkMembersRequest
from app.scrapers.gmp import gmp_scraper

router = APIRouter()


@router.get("", response_model=list[IpoResponse])
async def list_ipos(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all active/upcoming IPOs, automatically filtering out expired ones."""
    result = await db.execute(
        select(IPO).where(active_ipo_filter()).order_by(IPO.allotment_date.desc().nullslast())
    )
    ipos = result.scalars().all()

    # Get all IPO IDs this user has linked members for
    links_result = await db.execute(
        select(PanIpoLink.ipo_id, PanIpoLink.member_id).where(PanIpoLink.user_id == current_user.id)
    )
    links = links_result.all()
    linked_map: dict[str, list[str]] = {}
    for row in links:
        key = str(row.ipo_id)
        linked_map.setdefault(key, []).append(str(row.member_id))

    # Single GROUP BY query for user's allotment outcome counts per IPO
    outcomes_result = await db.execute(
        select(
            AllotmentResult.ipo_id,
            AllotmentResult.status,
            func.count(AllotmentResult.id),
        )
        .where(
            AllotmentResult.user_id == current_user.id,
            AllotmentResult.status.in_(("allotted", "not_allotted")),
        )
        .group_by(AllotmentResult.ipo_id, AllotmentResult.status)
    )
    allotted_map: dict[str, int] = {}
    not_allotted_map: dict[str, int] = {}
    for ipo_id_val, status_val, cnt in outcomes_result.all():
        key = str(ipo_id_val)
        if status_val == "allotted":
            allotted_map[key] = cnt
        elif status_val == "not_allotted":
            not_allotted_map[key] = cnt

    response_list = []
    for ipo in ipos:
        ipo_key = str(ipo.id)
        gmp_info = await gmp_scraper.get_gmp_for_ipo(ipo.short_name, ipo.name)
        response_list.append(
            IpoResponse(
                id=ipo_key,
                name=ipo.name,
                short_name=ipo.short_name,
                registrar=ipo.registrar,
                open_date=ipo.open_date,
                close_date=ipo.close_date,
                allotment_date=ipo.allotment_date,
                listing_date=ipo.listing_date,
                status=ipo.status,
                registrar_url=ipo.registrar_url,
                price_range=gmp_info.get("price_range"),
                gmp=gmp_info.get("gmp"),
                gmp_percent=gmp_info.get("gmp_percent"),
                subscription=gmp_info.get("subscription"),
                rating=gmp_info.get("rating"),
                user_linked_members=linked_map.get(ipo_key, []),
                user_allotted_count=allotted_map.get(ipo_key, 0),
                user_not_allotted_count=not_allotted_map.get(ipo_key, 0),
            )
        )

    return response_list


@router.post("/{ipo_id}/link", status_code=200)
async def link_members(
    ipo_id: UUID,
    body: LinkMembersRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Link members (who applied) to an IPO."""
    # Verify IPO exists
    ipo = await _get_ipo_or_404(ipo_id, db)

    # Verify all member_ids belong to this user
    members_result = await db.execute(
        select(Member).where(
            Member.id.in_(body.member_ids),
            Member.user_id == current_user.id,
            Member.is_active == True,
        )
    )
    valid_members = members_result.scalars().all()
    valid_ids = {m.id for m in valid_members}

    # Get already linked
    existing_result = await db.execute(
        select(PanIpoLink).where(
            PanIpoLink.ipo_id == ipo_id,
            PanIpoLink.user_id == current_user.id,
        )
    )
    existing_links = existing_result.scalars().all()
    existing_ids = {link.member_id for link in existing_links}

    # Unlink members that were deselected (in existing_ids but not in valid_ids)
    unlinked_count = 0
    for link in existing_links:
        if link.member_id not in valid_ids:
            await db.execute(
                delete(AllotmentResult).where(
                    AllotmentResult.pan_ipo_link_id == link.id
                )
            )
            await db.delete(link)
            unlinked_count += 1

    linked_count = 0
    already_count = 0

    for member in valid_members:
        if member.id in existing_ids:
            already_count += 1
            continue
        # Create link + pending result
        link = PanIpoLink(member_id=member.id, ipo_id=ipo_id, user_id=current_user.id)
        db.add(link)
        await db.flush()  # get link.id
        result = AllotmentResult(
            pan_ipo_link_id=link.id,
            user_id=current_user.id,
            ipo_id=ipo_id,
            member_id=member.id,
            status="pending",
        )
        db.add(result)
        linked_count += 1

    await db.commit()
    return {"linked": linked_count, "unlinked": unlinked_count, "total": len(valid_ids)}


@router.delete("/{ipo_id}/link/{member_id}", status_code=204)
async def unlink_member(
    ipo_id: UUID,
    member_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Unlink a member from an IPO."""
    result = await db.execute(
        select(PanIpoLink).where(
            and_(
                PanIpoLink.ipo_id == ipo_id,
                PanIpoLink.member_id == member_id,
                PanIpoLink.user_id == current_user.id,
            )
        )
    )
    link = result.scalar_one_or_none()
    if not link:
        raise HTTPException(status_code=404, detail="Link not found")
    await db.delete(link)
    await db.commit()


async def _get_ipo_or_404(ipo_id: UUID, db: AsyncSession) -> IPO:
    result = await db.execute(select(IPO).where(IPO.id == ipo_id, IPO.is_active == True))
    ipo = result.scalar_one_or_none()
    if not ipo:
        raise HTTPException(status_code=404, detail="IPO not found")
    return ipo
