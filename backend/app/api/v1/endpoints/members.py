"""
Members endpoints — manage family members and their PANs
"""
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.dependencies import get_current_user
from app.core.limiter import limiter
from app.core.security import (
    compute_pan_hash,
    decrypt_pan,
    encrypt_pan,
    get_pan_last4,
    mask_pan_last4,
    validate_pan,
)
from app.db.session import get_db
from app.db.models import Member, User
from app.schemas.members import MemberCreate, MemberUpdate, MemberResponse, MemberPanReveal

router = APIRouter()

MAX_MEMBERS_PER_USER = 50


@router.get("", response_model=list[MemberResponse])
async def list_members(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all active members for the current user."""
    result = await db.execute(
        select(Member)
        .where(
            Member.user_id == current_user.id,
            Member.is_active == True,
        )
        .order_by(Member.created_at)
    )
    members = result.scalars().all()
    return [_to_response(m) for m in members]


@router.post("", response_model=MemberResponse, status_code=201)
@limiter.limit("20/minute")
async def create_member(
    request: Request,
    body: MemberCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a new family member with their PAN."""
    clean_name = body.name.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Member name cannot be empty")

    pan = body.pan.upper().strip()
    if not validate_pan(pan):
        raise HTTPException(status_code=400, detail="Invalid PAN format. Expected: AAAAA9999A")

    pan_hash = compute_pan_hash(pan)
    pan_last4 = get_pan_last4(pan)

    # Fast path: duplicate check against HMAC blind index
    dup_res = await db.execute(
        select(Member.id).where(
            Member.user_id == current_user.id,
            Member.is_active == True,
            Member.pan_hash == pan_hash,
        )
    )
    if dup_res.scalars().first() is not None:
        raise HTTPException(
            status_code=409,
            detail="This PAN is already added to your family list",
        )

    # Legacy safety net: check any pre-backfill active rows sharing the same last 4 chars
    legacy_res = await db.execute(
        select(Member).where(
            Member.user_id == current_user.id,
            Member.is_active == True,
            Member.pan_hash.is_(None),
            Member.pan_last4 == pan_last4,
        )
    )
    for legacy_member in legacy_res.scalars().all():
        try:
            if decrypt_pan(legacy_member.pan_encrypted).upper().strip() == pan:
                raise HTTPException(
                    status_code=409,
                    detail="This PAN is already added to your family list",
                )
        except HTTPException:
            raise
        except Exception:
            continue

    active_count = (
        await db.execute(
            select(func.count(Member.id)).where(
                Member.user_id == current_user.id,
                Member.is_active == True,
            )
        )
    ).scalar() or 0
    if active_count >= MAX_MEMBERS_PER_USER:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum limit of {MAX_MEMBERS_PER_USER} family members reached",
        )

    member = Member(
        user_id=current_user.id,
        name=clean_name,
        pan_encrypted=encrypt_pan(pan),
        pan_hash=pan_hash,
        pan_last4=pan_last4,
    )
    db.add(member)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This PAN is already added to your family list",
        )
    await db.refresh(member)
    return _to_response(member)


@router.get("/{member_id}/pan", response_model=MemberPanReveal)
@limiter.limit("30/minute")
async def reveal_pan(
    request: Request,
    member_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Reveal the full PAN for an active member (explicit user action)."""
    member = await _get_member_or_404(member_id, current_user.id, db)
    return {"pan": decrypt_pan(member.pan_encrypted)}


@router.patch("/{member_id}", response_model=MemberResponse)
@limiter.limit("30/minute")
async def update_member(
    request: Request,
    member_id: UUID,
    body: MemberUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update member name."""
    member = await _get_member_or_404(member_id, current_user.id, db)
    if body.name is not None:
        clean_name = body.name.strip()
        if not clean_name:
            raise HTTPException(status_code=400, detail="Member name cannot be empty")
        member.name = clean_name
    await db.commit()
    await db.refresh(member)
    return _to_response(member)


@router.delete("/{member_id}", status_code=204)
@limiter.limit("30/minute")
async def delete_member(
    request: Request,
    member_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Soft-delete a member."""
    member = await _get_member_or_404(member_id, current_user.id, db)
    member.is_active = False
    await db.commit()


async def _get_member_or_404(member_id: UUID, user_id, db: AsyncSession) -> Member:
    result = await db.execute(
        select(Member).where(
            Member.id == member_id,
            Member.user_id == user_id,
            Member.is_active == True,
        )
    )
    member = result.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    return member


def _to_response(member: Member) -> dict:
    return {
        "id": str(member.id),
        "name": member.name,
        "pan_masked": mask_pan_last4(member.pan_last4),
        "is_active": member.is_active,
        "created_at": member.created_at,
    }
