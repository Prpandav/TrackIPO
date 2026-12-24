"""
Rate limiter configuration using slowapi.
Uses direct socket IP by default; optionally reads X-Forwarded-For when
TRUST_PROXY_HEADERS=true behind a single trusted reverse proxy.
"""
import ipaddress
from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import settings


def get_client_ip(request: Request) -> str:
    if settings.TRUST_PROXY_HEADERS:
        forwarded_for = request.headers.get("x-forwarded-for", "")
        if forwarded_for:
            # First valid IP in header chain
            candidate = forwarded_for.split(",")[0].strip()
            try:
                return str(ipaddress.ip_address(candidate))
            except ValueError:
                pass
    return get_remote_address(request)


# Global in-memory rate limiter
limiter = Limiter(key_func=get_client_ip)
