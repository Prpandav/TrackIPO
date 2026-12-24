"""
Auth endpoints — register, login, Google OAuth, token refresh, profile
"""
import hmac
import secrets
import time
import httpx
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.config import settings
from app.core.limiter import limiter
from app.core.security import hash_password, verify_password, create_access_token
from app.core.dependencies import get_current_user
from app.db.session import get_db
from app.db.models import User
from app.schemas.auth import RegisterRequest, LoginRequest, GoogleAuthRequest, TokenResponse, UserResponse

router = APIRouter()

VALID_GOOGLE_ISSUERS = {"accounts.google.com", "https://accounts.google.com"}
# Used to equalize bcrypt timing when a login email does not exist
_DUMMY_PASSWORD_HASH = hash_password("trackipo-timing-equalizer-placeholder")


def _issue_token_response(user: User) -> dict:
    """Create a JWT access token response using configured expiry."""
    token = create_access_token(str(user.id), is_admin=user.is_admin)
    return {
        "access_token": token,
        "token_type": "bearer",
        "expires_in": settings.JWT_EXPIRE_HOURS * 3600,
    }


def _is_google_email_verified(value) -> bool:
    """Strictly check Google's email_verified field (bool True or string 'true')."""
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        return value.strip().lower() == "true"
    return False


def _validate_google_claims(payload: dict, expected_client_id: str) -> str:
    """Validate aud, iss, exp, and email_verified on Google tokeninfo payload."""
    aud = str(payload.get("aud", "")).strip()
    if not aud or not hmac.compare_digest(aud, expected_client_id):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Google token audience",
        )

    iss = str(payload.get("iss", "")).strip()
    if iss not in VALID_GOOGLE_ISSUERS:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Google token issuer",
        )

    raw_exp = payload.get("exp")
    try:
        exp_ts = int(raw_exp)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Google token expiration",
        )
    if exp_ts <= int(time.time()):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google authentication token expired",
        )

    email = payload.get("email")
    if not email or not _is_google_email_verified(payload.get("email_verified")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google email is unverified or missing",
        )

    return str(email).lower().strip()


@router.post("/register", response_model=UserResponse, status_code=201)
@limiter.limit("5/minute")
async def register(request: Request, body: RegisterRequest, db: AsyncSession = Depends(get_db)):
    """Register a new user account."""
    email_clean = body.email.lower().strip()
    existing = await db.execute(select(User).where(User.email == email_clean))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email already registered")

    user = User(
        email=email_clean,
        hashed_password=hash_password(body.password),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@router.post("/login", response_model=TokenResponse)
@limiter.limit("5/minute")
async def login(request: Request, body: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Login and receive a JWT access token."""
    result = await db.execute(select(User).where(User.email == body.email.lower().strip()))
    user = result.scalar_one_or_none()

    if not user:
        verify_password(body.password, _DUMMY_PASSWORD_HASH)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not verify_password(body.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")

    return _issue_token_response(user)


@router.post("/google", response_model=TokenResponse)
@limiter.limit("10/minute")
async def google_auth(request: Request, body: GoogleAuthRequest, db: AsyncSession = Depends(get_db)):
    """Verify Google OAuth ID token and login or auto-register user."""
    expected_client_id = settings.GOOGLE_CLIENT_ID.strip()
    if not expected_client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google sign-in is not configured",
        )

    token = body.credential.strip()
    if not token:
        raise HTTPException(status_code=400, detail="Missing Google credential token")

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": token},
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid Google authentication token")
            payload = resp.json()
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to verify token with Google")

    email_clean = _validate_google_claims(payload, expected_client_id)

    result = await db.execute(select(User).where(User.email == email_clean))
    user = result.scalar_one_or_none()

    if not user:
        random_pwd = secrets.token_urlsafe(32)
        user = User(
            email=email_clean,
            hashed_password=hash_password(random_pwd),
            is_active=True,
            is_admin=False,
            email_notifications=True,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")

    return _issue_token_response(user)


@router.post("/refresh", response_model=TokenResponse)
@limiter.limit("30/minute")
async def refresh_token(request: Request, current_user: User = Depends(get_current_user)):
    """Renew an active JWT token for sliding persistent sessions (e.g. installed PWA)."""
    return _issue_token_response(current_user)


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """Get current logged-in user profile."""
    return current_user
