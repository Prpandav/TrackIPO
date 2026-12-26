"""
Pydantic schemas for User Settings
"""
from typing import Optional
from pydantic import BaseModel, EmailStr


class SettingsResponse(BaseModel):
    email: EmailStr
    email_notifications: bool


class SettingsUpdate(BaseModel):
    email_notifications: Optional[bool] = None
