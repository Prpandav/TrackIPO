"""
TrackIPO FastAPI Application
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.core.config import settings
from app.core.limiter import limiter
from app.db.session import init_db
from app.api.v1.router import api_router
from app.scheduler.jobs import start_scheduler, stop_scheduler

is_dev = settings.ENVIRONMENT == "development"


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    await init_db()
    start_scheduler()
    yield
    stop_scheduler()


app = FastAPI(
    title="TrackIPO API",
    description="IPO Allotment Tracker — Check allotment for multiple PANs in one click",
    version="0.2.0",
    lifespan=lifespan,
    docs_url="/docs" if is_dev else None,
    redoc_url=None,
)

# Attach rate limiter
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"

    # Keep Swagger UI working in local dev while locking down API responses
    if not (is_dev and request.url.path in ("/docs", "/openapi.json", "/docs/oauth2-redirect")):
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"

    if not is_dev:
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"

    return response


# CORS — restrict localhost origins to development only
_frontend_origin = settings.FRONTEND_URL.rstrip("/")
origins = [_frontend_origin] if _frontend_origin else []
if is_dev:
    origins.extend(["http://localhost:5173", "http://127.0.0.1:5173"])
origins = list(dict.fromkeys(origins))

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

# Include all API routes
app.include_router(api_router, prefix="/api/v1")


@app.get("/health")
async def health_check():
    """Health check endpoint — used by uptime monitors."""
    return {"status": "ok"}
