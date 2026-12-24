"""
Pydantic schemas for Admin endpoints
"""
from datetime import date
from typing import Optional, Dict
from urllib.parse import urlparse
from pydantic import BaseModel, Field, field_validator, model_validator

VALID_REGISTRARS = {"kfintech", "linkintime", "bigshare", "cameo"}
VALID_IPO_STATUSES = {"upcoming", "open", "closed", "allotting", "allotted", "listed", "archived"}


def _validate_http_url(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    cleaned = v.strip()
    if not cleaned:
        return None
    parsed = urlparse(cleaned)
    if parsed.scheme.lower() not in {"http", "https"} or not parsed.netloc:
        raise ValueError("registrar_url must be a valid http:// or https:// URL")
    return cleaned


def _validate_registrar(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    cleaned = v.lower().strip()
    if cleaned not in VALID_REGISTRARS:
        raise ValueError(f"Registrar must be one of {sorted(VALID_REGISTRARS)}")
    return cleaned


def _validate_status(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    cleaned = v.lower().strip()
    if cleaned not in VALID_IPO_STATUSES:
        raise ValueError(f"Status must be one of {sorted(VALID_IPO_STATUSES)}")
    return cleaned


class AdminIpoCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    short_name: str = Field(min_length=1, max_length=50)
    registrar: str = Field(min_length=1, max_length=20)
    open_date: Optional[date] = None
    close_date: Optional[date] = None
    allotment_date: Optional[date] = None
    listing_date: Optional[date] = None
    status: Optional[str] = "upcoming"
    registrar_company_code: Optional[str] = Field(default=None, max_length=50)
    registrar_url: Optional[str] = Field(default=None, max_length=1000)

    _check_registrar = field_validator("registrar")(_validate_registrar)
    _check_status = field_validator("status")(_validate_status)
    _check_url = field_validator("registrar_url")(_validate_http_url)

    @model_validator(mode="after")
    def check_date_order(self):
        if self.open_date and self.close_date and self.open_date > self.close_date:
            raise ValueError("open_date cannot be after close_date")
        return self


class AdminIpoUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    short_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    registrar: Optional[str] = Field(default=None, min_length=1, max_length=20)
    open_date: Optional[date] = None
    close_date: Optional[date] = None
    allotment_date: Optional[date] = None
    listing_date: Optional[date] = None
    status: Optional[str] = Field(default=None, min_length=1, max_length=20)
    registrar_company_code: Optional[str] = Field(default=None, max_length=50)
    registrar_url: Optional[str] = Field(default=None, max_length=1000)
    is_active: Optional[bool] = None

    _check_registrar = field_validator("registrar")(_validate_registrar)
    _check_status = field_validator("status")(_validate_status)
    _check_url = field_validator("registrar_url")(_validate_http_url)

    @model_validator(mode="after")
    def check_date_order(self):
        if self.open_date and self.close_date and self.open_date > self.close_date:
            raise ValueError("open_date cannot be after close_date")
        return self


class AdminStatsResponse(BaseModel):
    total_users: int
    total_members: int
    total_ipos: int
    results_breakdown: Dict[str, int]
