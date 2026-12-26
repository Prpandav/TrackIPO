"""
Security utilities — JWT tokens, password hashing, PAN encryption
"""
import hashlib
import hmac
import re
from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
from cryptography.fernet import Fernet
from jose import JWTError, jwt

from app.core.config import settings

# ─── Fernet cipher for PAN encryption ───────────────────────────────────────

_fernet = Fernet(settings.FERNET_KEY.encode())


def encrypt_pan(pan: str) -> str:
    """Encrypt a PAN string. Returns base64 Fernet token."""
    return _fernet.encrypt(pan.upper().encode()).decode()


def decrypt_pan(encrypted: str) -> str:
    """Decrypt an encrypted PAN. Returns plain PAN string."""
    return _fernet.decrypt(encrypted.encode()).decode()


MASK_PREFIX = "XXXXX"


def mask_pan_last4(pan_last4: str) -> str:
    """Format stored last-4 PAN characters for masked UI display."""
    return MASK_PREFIX + (pan_last4 or "")


def mask_pan(pan: str) -> str:
    """Mask PAN for UI display. e.g. ABCDE1234F → XXXXX1234F"""
    return MASK_PREFIX + pan.upper()[5:]


def get_pan_last4(pan: str) -> str:
    """Get last 4 characters of PAN for masked display storage."""
    return pan.upper()[-4:]


def compute_pan_hash(pan: str) -> str:
    """Compute a domain-separated HMAC-SHA256 blind index for duplicate PAN detection.
    Derived from FERNET_KEY (not JWT_SECRET_KEY) so JWT rotation does not break lookups.
    """
    normalized = pan.upper().strip()
    subkey = hmac.new(
        settings.FERNET_KEY.encode("utf-8"),
        b"trackipo:pan_hash:v1",
        hashlib.sha256,
    ).digest()
    return hmac.new(subkey, normalized.encode("utf-8"), hashlib.sha256).hexdigest()


# ─── PAN validation ──────────────────────────────────────────────────────────

PAN_REGEX = re.compile(r"^[A-Z]{5}[0-9]{4}[A-Z]{1}$")


def validate_pan(pan: str) -> bool:
    """Validate PAN format: 5 letters, 4 digits, 1 letter."""
    return bool(PAN_REGEX.match(pan.upper().strip()))


# ─── Password hashing ────────────────────────────────────────────────────────

def hash_password(plain: str) -> str:
    """Hash a plain-text password with bcrypt."""
    return bcrypt.hashpw(plain.encode(), bcrypt.gensalt(rounds=12)).decode()


def verify_password(plain: str, hashed: str) -> bool:
    """Verify a plain password against stored bcrypt hash."""
    return bcrypt.checkpw(plain.encode(), hashed.encode())


# ─── JWT tokens ──────────────────────────────────────────────────────────────

def create_access_token(
    user_id: str,
    is_admin: bool = False,
    token_version: int = 0,
) -> str:
    """Create a signed JWT access token bound to the user's token_version."""
    now = datetime.now(timezone.utc)
    expire = now + timedelta(hours=settings.JWT_EXPIRE_HOURS)
    payload = {
        "sub": str(user_id),
        "is_admin": is_admin,
        "type": "access",
        "tv": int(token_version),
        "exp": expire,
        "iat": now,
    }
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> Optional[dict]:
    """Decode and validate a JWT token. Returns payload or None."""
    try:
        return jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except JWTError:
        return None


# ─── Password reset tokens (stateless, single-use via password hash fingerprint) ─

RESET_TOKEN_EXPIRE_MINUTES = 30


def compute_password_fingerprint(hashed_password: str) -> str:
    """Short HMAC fingerprint of current password hash so tokens auto-invalidate on change."""
    return hmac.new(
        settings.JWT_SECRET_KEY.encode("utf-8"),
        hashed_password.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()[:16]


def create_password_reset_token(user_id: str, hashed_password: str) -> str:
    """Create a 30-minute, single-use password reset JWT bound to current password hash."""
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=RESET_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": str(user_id),
        "type": "password_reset",
        "fp": compute_password_fingerprint(hashed_password),
        "exp": expire,
        "iat": now,
    }
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_password_reset_token(token: str) -> Optional[dict]:
    """Decode and validate a password reset JWT. Rejects non-reset tokens."""
    payload = decode_access_token(token)
    if not payload or payload.get("type") != "password_reset":
        return None
    if not payload.get("sub") or not payload.get("fp"):
        return None
    return payload
