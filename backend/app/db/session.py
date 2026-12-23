"""
Database session management (async SQLAlchemy)
"""
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from urllib.parse import urlparse, urlunparse

from app.core.config import settings

# Parse and sanitize database URL for asyncpg compatibility
_raw_url = settings.DATABASE_URL
_parsed = urlparse(_raw_url)
_connect_args = {}

if "sslmode" in _parsed.query or "ssl" in _parsed.query or "neon.tech" in _parsed.netloc:
    # Neon and asyncpg need clean URL without libpq query arguments
    _clean_url = urlunparse((_parsed.scheme, _parsed.netloc, _parsed.path, "", "", ""))
    _connect_args["ssl"] = True
else:
    _clean_url = _raw_url

# Async engine — connects to Neon PostgreSQL
engine = create_async_engine(
    _clean_url,
    echo=False,
    pool_size=5,
    max_overflow=10,
    pool_pre_ping=True,
    pool_recycle=300,
    connect_args=_connect_args,
)

# Session factory
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy models."""
    pass


async def init_db():
    """Create all tables on startup (development only).
    In production, use Alembic migrations instead.
    """
    if settings.ENVIRONMENT == "development":
        async with engine.begin() as conn:
            from app.db import models  # noqa: F401 — import to register models
            await conn.run_sync(Base.metadata.create_all)


async def get_db():
    """FastAPI dependency — yields a database session per request."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
