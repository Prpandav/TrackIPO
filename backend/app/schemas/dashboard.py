from uuid import UUID
from datetime import datetime, date
from typing import List, Optional, Dict, Any, Union
from pydantic import BaseModel


class DashboardSummary(BaseModel):
    total_checks: int
    allotted: int
    not_allotted: int
    pending: int
    manual_required: int


class ResultDetail(BaseModel):
    result_id: Union[UUID, str]
    ipo_id: Union[UUID, str]
    ipo_name: str
    member_id: Union[UUID, str]
    member_name: str
    pan_masked: str
    status: str
    lots_allotted: Optional[int] = None
    shares_allotted: Optional[int] = None
    check_method: Optional[str] = None
    checked_at: Optional[datetime] = None


class ActiveIpoItem(BaseModel):
    id: Union[UUID, str]
    name: str
    short_name: str
    registrar: str
    allotment_date: Optional[date] = None
    status: str
    linked_members_count: int


class DashboardResponse(BaseModel):
    summary: DashboardSummary
    active_ipos: List[ActiveIpoItem]
    latest_results: List[ResultDetail]


class HistoryResponse(BaseModel):
    total: int
    page: int
    per_page: int
    results: List[ResultDetail]
