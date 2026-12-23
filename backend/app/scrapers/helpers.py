"""
Shared result builders for registrar allotment scrapers.
"""
from typing import Any, Dict, Optional


def manual_result(method: str, error: str) -> Dict[str, Any]:
    return {
        "success": False,
        "status": "manual_required",
        "lots": None,
        "shares": None,
        "method": method,
        "error": error,
    }


def outcome_result(
    allot_shares: int,
    method: str,
    *,
    applicant_name: Optional[str] = None,
    application_no: Optional[str] = None,
    include_applicant_fields: bool = True,
) -> Dict[str, Any]:
    is_allotted = allot_shares > 0
    payload: Dict[str, Any] = {
        "success": True,
        "status": "allotted" if is_allotted else "not_allotted",
        "lots": 1 if is_allotted else 0,
        "shares": allot_shares if is_allotted else 0,
        "method": method,
        "error": None,
    }
    if include_applicant_fields:
        payload["applicant_name"] = applicant_name
        if application_no is not None:
            payload["application_no"] = application_no
    return payload
