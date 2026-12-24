"""
Pydantic schemas for User Settings
"""
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class SettingsResponse(BaseModel):
    email: EmailStr
    email_notifications: bool
    telegram_chat_id: Optional[str] = None


class SettingsUpdate(BaseModel):
    email_notifications: Optional[bool] = None
    telegram_chat_id: Optional[str] = Field(default=None, max_length=50)
