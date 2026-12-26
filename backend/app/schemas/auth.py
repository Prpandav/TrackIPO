from uuid import UUID
from datetime import datetime
from typing import Union
from pydantic import BaseModel, EmailStr, Field, field_validator


def _validate_new_password(v: str) -> str:
    if len(v) < 8:
        raise ValueError("Password must be at least 8 characters")
    if len(v.encode("utf-8")) > 72:
        raise ValueError("Password must be at most 72 bytes")
    return v


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    _check_password = field_validator("password")(_validate_new_password)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=1, max_length=2048)
    new_password: str = Field(min_length=8, max_length=72)

    _check_password = field_validator("new_password")(_validate_new_password)


class GoogleAuthRequest(BaseModel):
    credential: str = Field(min_length=1, max_length=4096)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    expires_in: int


class UserResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: Union[UUID, str]
    email: str
    is_admin: bool
    email_notifications: bool
    created_at: datetime
