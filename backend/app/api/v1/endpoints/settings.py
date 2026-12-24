"""
User settings endpoints
"""
from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user
from app.core.limiter import limiter
from app.db.session import get_db
from app.db.models import User
from app.schemas.settings import SettingsResponse, SettingsUpdate

router = APIRouter()


@router.get("", response_model=SettingsResponse)
async def get_settings(current_user: User = Depends(get_current_user)):
    """Retrieve settings for the authenticated user."""
    return SettingsResponse(
        email=current_user.email,
        email_notifications=current_user.email_notifications,
        telegram_chat_id=current_user.telegram_chat_id,
    )


@router.patch("", response_model=SettingsResponse)
async def update_settings(
    body: SettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update notification preferences and optional Telegram identifier."""
    if body.email_notifications is not None:
        current_user.email_notifications = body.email_notifications
    if body.telegram_chat_id is not None:
        current_user.telegram_chat_id = body.telegram_chat_id

    await db.commit()
    await db.refresh(current_user)

    return SettingsResponse(
        email=current_user.email,
        email_notifications=current_user.email_notifications,
        telegram_chat_id=current_user.telegram_chat_id,
    )


@router.delete("/account", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("5/minute")
async def delete_account(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Permanently delete user profile, PAN records, and history."""
    await db.delete(current_user)
    await db.commit()
