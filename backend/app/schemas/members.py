from uuid import UUID
from datetime import datetime
from typing import Optional, Union
from pydantic import BaseModel, Field


class MemberCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    pan: str = Field(min_length=10, max_length=12)


class MemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)


class MemberResponse(BaseModel):
    id: Union[UUID, str]
    name: str
    pan_masked: str
    is_active: bool
    created_at: datetime


class MemberPanReveal(BaseModel):
    pan: str
