"""
API Router — aggregates all v1 route modules
"""
from fastapi import APIRouter

from app.api.v1.endpoints import auth, members, ipos, check, dashboard, settings, admin

api_router = APIRouter()

api_router.include_router(auth.router,      prefix="/auth",      tags=["Auth"])
api_router.include_router(members.router,   prefix="/members",   tags=["Members"])
api_router.include_router(ipos.router,      prefix="/ipos",      tags=["IPOs"])
api_router.include_router(check.router,     prefix="",           tags=["Allotment Check"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(settings.router,  prefix="/settings",  tags=["Settings"])
api_router.include_router(admin.router,     prefix="/admin",     tags=["Admin"])
