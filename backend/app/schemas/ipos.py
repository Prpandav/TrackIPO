from uuid import UUID
from datetime import date
from typing import List, Optional, Union
from pydantic import BaseModel, Field


class IpoResponse(BaseModel):
    id: Union[UUID, str]
    name: str
    short_name: str
    registrar: str
    open_date: Optional[date] = None
    close_date: Optional[date] = None
    allotment_date: Optional[date] = None
    listing_date: Optional[date] = None
    status: str
    registrar_url: Optional[str] = None
    price_range: Optional[str] = None
    gmp: Optional[str] = None
    gmp_percent: Optional[str] = None
    subscription: Optional[str] = None
    rating: Optional[str] = None
    user_linked_members: List[Union[UUID, str]] = []
    user_allotted_count: int = 0
    user_not_allotted_count: int = 0


class LinkMembersRequest(BaseModel):
    member_ids: List[Union[UUID, str]] = Field(max_length=50)
