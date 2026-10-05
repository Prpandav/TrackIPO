from uuid import UUID
from datetime import datetime
from typing import Optional, Union
from pydantic import BaseModel


class MemberCreate(BaseModel):
    name: str
    pan: str


class MemberUpdate(BaseModel):
    name: Optional[str] = None


class MemberResponse(BaseModel):
    id: Union[UUID, str]
    name: str
    pan_masked: str
    is_active: bool
    created_at: datetime


class MemberPanReveal(BaseModel):
    pan: str
