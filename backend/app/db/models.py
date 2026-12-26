"""
SQLAlchemy ORM Models — All database tables
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean, Column, Date, DateTime, ForeignKey,
    Index, Integer, String, Text, UniqueConstraint, text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.db.session import Base


def utcnow():
    return datetime.now(timezone.utc)


# ─── User ─────────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    email_notifications = Column(Boolean, default=True)
    token_version = Column(Integer, nullable=False, default=0, server_default="0")
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    # Relationships
    members = relationship("Member", back_populates="user", cascade="all, delete-orphan")
    pan_ipo_links = relationship("PanIpoLink", back_populates="user", cascade="all, delete-orphan")


# ─── Member (PAN holder) ──────────────────────────────────────────────────────

class Member(Base):
    __tablename__ = "members"
    __table_args__ = (
        Index(
            "uq_members_user_pan_hash_active",
            "user_id",
            "pan_hash",
            unique=True,
            postgresql_where=text("is_active = true AND pan_hash IS NOT NULL"),
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False)
    pan_encrypted = Column(Text, nullable=False)   # Fernet-encrypted full PAN
    pan_hash = Column(String(64), nullable=True, index=True)  # HMAC-SHA256 blind index
    pan_last4 = Column(String(4), nullable=False)  # Last 4 chars plain (for masking display)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    # Relationships
    user = relationship("User", back_populates="members")
    ipo_links = relationship("PanIpoLink", back_populates="member", cascade="all, delete-orphan")


# ─── IPO ──────────────────────────────────────────────────────────────────────

class IPO(Base):
    __tablename__ = "ipos"
    __table_args__ = (
        UniqueConstraint("registrar", "registrar_company_code", name="uq_ipo_registrar_code"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(200), nullable=False)
    short_name = Column(String(50), nullable=False)
    # Registrar: kfintech | linkintime | bigshare
    registrar = Column(String(20), nullable=False)
    open_date = Column(Date, nullable=True)
    close_date = Column(Date, nullable=True)
    allotment_date = Column(Date, nullable=True, index=True)
    listing_date = Column(Date, nullable=True)
    # Status: upcoming | open | closed | allotting | allotted | listed | archived
    status = Column(String(20), default="upcoming", index=True)
    # Company code used by registrar for lookup (admin fills this)
    registrar_company_code = Column(String(50), nullable=True)
    registrar_url = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    # Relationships
    pan_links = relationship("PanIpoLink", back_populates="ipo", cascade="all, delete-orphan")
    check_jobs = relationship("CheckJob", back_populates="ipo", cascade="all, delete-orphan")


# ─── PanIpoLink (who applied for which IPO) ──────────────────────────────────

class PanIpoLink(Base):
    __tablename__ = "pan_ipo_links"
    __table_args__ = (
        UniqueConstraint("member_id", "ipo_id", name="uq_member_ipo"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    member_id = Column(UUID(as_uuid=True), ForeignKey("members.id", ondelete="CASCADE"), nullable=False)
    ipo_id = Column(UUID(as_uuid=True), ForeignKey("ipos.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    linked_at = Column(DateTime(timezone=True), default=utcnow)

    # Relationships
    member = relationship("Member", back_populates="ipo_links")
    ipo = relationship("IPO", back_populates="pan_links")
    user = relationship("User", back_populates="pan_ipo_links")
    result = relationship("AllotmentResult", back_populates="pan_ipo_link", uselist=False, cascade="all, delete-orphan")


# ─── AllotmentResult ──────────────────────────────────────────────────────────

class AllotmentResult(Base):
    __tablename__ = "allotment_results"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    pan_ipo_link_id = Column(UUID(as_uuid=True), ForeignKey("pan_ipo_links.id", ondelete="CASCADE"), unique=True, nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    ipo_id = Column(UUID(as_uuid=True), ForeignKey("ipos.id", ondelete="CASCADE"), nullable=False, index=True)
    member_id = Column(UUID(as_uuid=True), ForeignKey("members.id", ondelete="CASCADE"), nullable=False)

    # Status: pending | checking | allotted | not_allotted | manual_required | failed
    status = Column(String(20), default="pending", nullable=False)
    lots_allotted = Column(Integer, nullable=True)
    shares_allotted = Column(Integer, nullable=True)
    # Method used: http_post | ocr | manual | admin
    check_method = Column(String(20), nullable=True)
    error_message = Column(Text, nullable=True)
    retry_count = Column(Integer, default=0)
    checked_at = Column(DateTime(timezone=True), nullable=True)
    manually_set_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    # Relationships
    pan_ipo_link = relationship("PanIpoLink", back_populates="result")


# ─── CheckJob ─────────────────────────────────────────────────────────────────

class CheckJob(Base):
    __tablename__ = "check_jobs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    ipo_id = Column(UUID(as_uuid=True), ForeignKey("ipos.id", ondelete="CASCADE"), nullable=False, index=True)
    triggered_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    # Status: queued | running | completed | failed
    status = Column(String(20), default="queued", index=True)
    total_pans = Column(Integer, default=0)
    checked_pans = Column(Integer, default=0)
    allotted_count = Column(Integer, default=0)
    not_allotted_count = Column(Integer, default=0)
    manual_count = Column(Integer, default=0)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    # Relationships
    ipo = relationship("IPO", back_populates="check_jobs")
