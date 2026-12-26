"""
Offline unit tests for HMAC pan_hash duplicate detection, token_version JWT revocation,
logout-all, and pan_hash backfill planning.
Run from backend/: python -m unittest discover -s tests -v
"""
import asyncio
import os
import sys
import time
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

BACKEND_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

from cryptography.fernet import Fernet

os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://test:test@localhost:5432/testdb")
os.environ.setdefault("FERNET_KEY", Fernet.generate_key().decode())
os.environ.setdefault("JWT_SECRET_KEY", "test-jwt-secret-key-for-unit-tests-only-1234567890")
os.environ.setdefault("ENVIRONMENT", "production")
os.environ.setdefault("FRONTEND_URL", "https://trackipo.example.com")
os.environ.setdefault("GOOGLE_CLIENT_ID", "test-client.apps.googleusercontent.com")

from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from jose import jwt
from sqlalchemy.exc import IntegrityError

from app.api.v1.endpoints.auth import logout_all_devices, reset_password
from app.api.v1.endpoints.members import create_member
from app.core.config import settings
from app.core.dependencies import get_current_user
from app.core.security import (
    compute_pan_hash,
    create_access_token,
    create_password_reset_token,
    decode_access_token,
    encrypt_pan,
    hash_password,
)
from app.schemas.auth import ResetPasswordRequest
from app.schemas.members import MemberCreate
from backfill_pan_hash import plan_pan_hash_backfill


def _make_db_result(scalar_value=None, first_value=None, all_value=None, scalar_val=None):
    res = MagicMock()
    res.scalar_one_or_none.return_value = scalar_value
    res.scalar.return_value = scalar_val
    scalars_mock = MagicMock()
    scalars_mock.first.return_value = first_value
    scalars_mock.all.return_value = all_value if all_value is not None else []
    res.scalars.return_value = scalars_mock
    return res


def _fake_request():
    from starlette.requests import Request
    scope = {
        "type": "http",
        "method": "POST",
        "path": "/",
        "headers": [],
        "client": ("127.0.0.1", 12345),
        "scheme": "https",
        "query_string": b"",
    }
    return Request(scope)


class TestPanHashAndDuplicateDetection(unittest.TestCase):
    def test_compute_pan_hash_is_deterministic_normalized_and_jwt_independent(self):
        h1 = compute_pan_hash("abcde1234f")
        h2 = compute_pan_hash("  ABCDE1234F ")
        self.assertEqual(h1, h2)
        self.assertEqual(len(h1), 64)
        self.assertNotIn("ABCDE1234F", h1.upper())

        with patch.object(settings, "JWT_SECRET_KEY", "rotated-completely-different-secret"):
            self.assertEqual(compute_pan_hash("ABCDE1234F"), h1)

        with patch.object(settings, "FERNET_KEY", Fernet.generate_key().decode()):
            self.assertNotEqual(compute_pan_hash("ABCDE1234F"), h1)

    def test_create_member_rejects_duplicate_pan_hash(self):
        user = SimpleNamespace(id=uuid4(), is_admin=False)
        db = AsyncMock()
        db.execute = AsyncMock(return_value=_make_db_result(first_value=uuid4()))

        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(
                create_member(_fake_request(), MemberCreate(name="Mom", pan="abcde1234f"), user, db)
            )
        self.assertEqual(ctx.exception.status_code, 409)
        db.add.assert_not_called()

    def test_create_member_rejects_pre_backfill_legacy_duplicate(self):
        user = SimpleNamespace(id=uuid4(), is_admin=False)
        legacy_row = SimpleNamespace(
            id=uuid4(),
            pan_encrypted=encrypt_pan("ABCDE1234F"),
            pan_last4="234F",
            pan_hash=None,
        )
        db = AsyncMock()
        db.execute = AsyncMock(side_effect=[
            _make_db_result(first_value=None),        # pan_hash lookup miss
            _make_db_result(all_value=[legacy_row]),  # legacy last4 match
        ])

        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(
                create_member(_fake_request(), MemberCreate(name="Dad", pan="ABCDE1234F"), user, db)
            )
        self.assertEqual(ctx.exception.status_code, 409)
        db.add.assert_not_called()

    def test_create_member_stores_pan_hash_and_maps_integrity_error_to_409(self):
        user = SimpleNamespace(id=uuid4(), is_admin=False)
        db = AsyncMock()
        db.add = MagicMock()
        db.refresh = AsyncMock()
        db.execute = AsyncMock(side_effect=[
            _make_db_result(first_value=None),
            _make_db_result(all_value=[]),
            _make_db_result(scalar_val=0),
        ])
        db.commit = AsyncMock(side_effect=IntegrityError("dup", {}, Exception("unique violation")))
        db.rollback = AsyncMock()

        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(
                create_member(_fake_request(), MemberCreate(name="Sister", pan="ZYXWV9876A"), user, db)
            )
        self.assertEqual(ctx.exception.status_code, 409)
        added = db.add.call_args.args[0]
        self.assertEqual(added.pan_hash, compute_pan_hash("ZYXWV9876A"))
        db.rollback.assert_awaited_once()

    def test_backfill_planner_flags_duplicates_without_leaking_pan(self):
        uid = uuid4()
        m1 = SimpleNamespace(
            id=uuid4(), user_id=uid, name="First", is_active=True,
            pan_encrypted=encrypt_pan("ABCDE1234F"), pan_last4="234F", pan_hash=None,
        )
        m2 = SimpleNamespace(
            id=uuid4(), user_id=uid, name="Duplicate", is_active=True,
            pan_encrypted=encrypt_pan("ABCDE1234F"), pan_last4="234F", pan_hash=None,
        )
        m3 = SimpleNamespace(
            id=uuid4(), user_id=uid, name="Deleted Copy", is_active=False,
            pan_encrypted=encrypt_pan("ABCDE1234F"), pan_last4="234F", pan_hash=None,
        )
        updates, duplicates, errors = plan_pan_hash_backfill([m1, m2, m3])
        self.assertEqual(errors, 0)
        self.assertEqual(len(updates), 2)  # m1 (first active) + m3 (inactive allowed)
        self.assertEqual(len(duplicates), 1)
        self.assertEqual(duplicates[0]["member_id"], str(m2.id))
        self.assertEqual(duplicates[0]["pan_masked"], "XXXXX234F")
        self.assertNotIn("ABCDE", str(duplicates[0]))


class TestTokenVersionRevocation(unittest.TestCase):
    def test_create_access_token_embeds_token_version(self):
        token = create_access_token(str(uuid4()), is_admin=False, token_version=3)
        payload = decode_access_token(token)
        self.assertEqual(payload["tv"], 3)

    def test_get_current_user_enforces_token_version_and_legacy_rollout(self):
        uid = uuid4()
        db = AsyncMock()

        # Legacy token without 'tv' works while token_version == 0
        user_v0 = SimpleNamespace(id=uid, is_active=True, is_admin=False, token_version=0)
        db.execute = AsyncMock(return_value=_make_db_result(scalar_value=user_v0))
        legacy_tok = jwt.encode(
            {"sub": str(uid), "type": "access", "exp": int(time.time()) + 60},
            settings.JWT_SECRET_KEY,
            algorithm=settings.JWT_ALGORITHM,
        )
        resolved = asyncio.run(
            get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials=legacy_tok), db)
        )
        self.assertEqual(resolved.id, uid)

        # Once token_version increments to 1, both legacy and tv=0 tokens are rejected
        user_v1 = SimpleNamespace(id=uid, is_active=True, is_admin=False, token_version=1)
        db.execute = AsyncMock(return_value=_make_db_result(scalar_value=user_v1))
        tok_v0 = create_access_token(str(uid), token_version=0)
        for bad_tok in (legacy_tok, tok_v0):
            with self.assertRaises(HTTPException) as ctx:
                asyncio.run(
                    get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials=bad_tok), db)
                )
            self.assertEqual(ctx.exception.status_code, 401)

        # Non-integer / boolean tv claim rejected
        bool_tv_tok = jwt.encode(
            {"sub": str(uid), "type": "access", "tv": False, "exp": int(time.time()) + 60},
            settings.JWT_SECRET_KEY,
            algorithm=settings.JWT_ALGORITHM,
        )
        db.execute = AsyncMock(return_value=_make_db_result(scalar_value=user_v0))
        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(
                get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials=bool_tv_tok), db)
            )
        self.assertEqual(ctx.exception.status_code, 401)

        # Matching tv=1 succeeds
        tok_v1 = create_access_token(str(uid), token_version=1)
        db.execute = AsyncMock(return_value=_make_db_result(scalar_value=user_v1))
        resolved_v1 = asyncio.run(
            get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials=tok_v1), db)
        )
        self.assertEqual(resolved_v1.id, uid)

    def test_reset_password_and_logout_all_bump_token_version(self):
        uid = uuid4()
        old_hash = hash_password("OldPassword123")
        user = SimpleNamespace(id=uid, hashed_password=old_hash, is_active=True, token_version=0)
        reset_tok = create_password_reset_token(str(uid), old_hash)

        db = AsyncMock()
        db.execute = AsyncMock(return_value=_make_db_result(scalar_value=user))
        asyncio.run(
            reset_password(
                _fake_request(),
                ResetPasswordRequest(token=reset_tok, new_password="NewPassword456"),
                db,
            )
        )
        self.assertEqual(user.token_version, 1)

        resp = asyncio.run(logout_all_devices(_fake_request(), user, db))
        self.assertIn("all devices", resp["message"].lower())
        self.assertEqual(user.token_version, 2)
        self.assertEqual(db.commit.await_count, 2)


if __name__ == "__main__":
    unittest.main()
