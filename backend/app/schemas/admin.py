"""
Pydantic schemas for Admin endpoints
"""
from datetime import date
from typing import Optional, Dict
from pydantic import BaseModel


class AdminIpoCreate(BaseModel):
    name: str
    short_name: str
    registrar: str
    open_date: Optional[date] = None
    close_date: Optional[date] = None
    allotment_date: Optional[date] = None
    listing_date: Optional[date] = None
    status: Optional[str] = "upcoming"
    registrar_company_code: Optional[str] = None
    registrar_url: Optional[str] = None


class AdminIpoUpdate(BaseModel):
    name: Optional[str] = None
    short_name: Optional[str] = None
    registrar: Optional[str] = None
    open_date: Optional[date] = None
    close_date: Optional[date] = None
    allotment_date: Optional[date] = None
    listing_date: Optional[date] = None
    status: Optional[str] = None
    registrar_company_code: Optional[str] = None
    registrar_url: Optional[str] = None
    is_active: Optional[bool] = None


class AdminStatsResponse(BaseModel):
    total_users: int
    total_members: int
    total_ipos: int
    results_breakdown: Dict[str, int]
