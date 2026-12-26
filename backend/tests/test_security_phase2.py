"""
Phase 2 security hardening tests.
Runs fully offline with zero live DB or external network dependencies.
Run from backend/: python -m unittest discover -s tests -v
"""
import asyncio
import os
import sys
import time
import unittest
from datetime import date
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

# Ensure backend root is on path and test env defaults exist without reading secrets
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
from fastapi.testclient import TestClient
from jose import jwt
from pydantic import ValidationError

from app.api.v1.endpoints.auth import (
    _is_google_email_verified,
    _validate_google_claims,
    forgot_password,
    google_auth,
    login,
    reset_password,
)
from app.api.v1.endpoints.check import ManualOverrideRequest, get_job_status, trigger_check
from app.api.v1.endpoints.dashboard import _sanitize_csv_cell
from app.core.config import settings
from app.core.dependencies import get_current_user
from app.core.limiter import get_client_ip
from app.core.security import (
    create_access_token,
    create_password_reset_token,
    decode_password_reset_token,
    hash_password,
    verify_password,
)
from app.main import app
from app.schemas.admin import AdminIpoCreate, AdminIpoUpdate
from app.schemas.auth import ForgotPasswordRequest, LoginRequest, RegisterRequest, ResetPasswordRequest
from app.schemas.ipos import LinkMembersRequest
from app.schemas.members import MemberCreate
from app.schemas.settings import SettingsUpdate
from app.scrapers.gmp import GmpScraper
from app.scrapers.linkintime import LinkIntimeScraper, MAX_XML_BYTES, _parse_safe_xml
from app.services.email import (
    _safe_http_url,
    _sanitize_header,
    build_allotment_email_html,
    build_password_reset_email_html,
    send_email,
)


def _make_db_result(scalar_value=None, first_value=None, all_value=None):
    res = MagicMock()
    res.scalar_one_or_none.return_value = scalar_value
    scalars_mock = MagicMock()
    scalars_mock.first.return_value = first_value
    scalars_mock.all.return_value = all_value if all_value is not None else []
    res.scalars.return_value = scalars_mock
    res.all.return_value = all_value if all_value is not None else []
    return res


def _fake_request(client_host="10.0.0.1", headers=None):
    raw_headers = [(k.lower().encode(), v.encode()) for k, v in (headers or {}).items()]
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/",
        "headers": raw_headers,
        "client": (client_host, 12345),
        "scheme": "https",
        "query_string": b"",
    }
    from starlette.requests import Request
    return Request(scope)


class TestGoogleOAuthSecurity(unittest.TestCase):
    """S-01 & S-02: audience/issuer/expiry validation and email_verified bug."""

    def _valid_payload(self, **overrides):
        base = {
            "aud": "my-app.apps.googleusercontent.com",
            "iss": "https://accounts.google.com",
            "exp": str(int(time.time()) + 300),
            "email": "User@Example.com",
            "email_verified": "true",
        }
        base.update(overrides)
        return base

    def test_valid_claims_pass(self):
        email = _validate_google_claims(self._valid_payload(), "my-app.apps.googleusercontent.com")
        self.assertEqual(email, "user@example.com")

    def test_rejects_wrong_audience(self):
        with self.assertRaises(HTTPException) as ctx:
            _validate_google_claims(
                self._valid_payload(aud="other-app.apps.googleusercontent.com"),
                "my-app.apps.googleusercontent.com",
            )
        self.assertEqual(ctx.exception.status_code, 401)

    def test_rejects_wrong_issuer(self):
        with self.assertRaises(HTTPException) as ctx:
            _validate_google_claims(
                self._valid_payload(iss="https://evil.example.com"),
                "my-app.apps.googleusercontent.com",
            )
        self.assertEqual(ctx.exception.status_code, 401)

    def test_rejects_expired_token(self):
        with self.assertRaises(HTTPException) as ctx:
            _validate_google_claims(
                self._valid_payload(exp=str(int(time.time()) - 10)),
                "my-app.apps.googleusercontent.com",
            )
        self.assertEqual(ctx.exception.status_code, 401)

    def test_strict_email_verified_blocks_string_false(self):
        for bad_val in ("false", "False", "FALSE", "0", "yes", "", False, None, 1):
            self.assertFalse(_is_google_email_verified(bad_val), f"Should reject {bad_val!r}")
        for good_val in (True, "true", "True", " true "):
            self.assertTrue(_is_google_email_verified(good_val), f"Should accept {good_val!r}")

        with self.assertRaises(HTTPException) as ctx:
            _validate_google_claims(
                self._valid_payload(email_verified="false"),
                "my-app.apps.googleusercontent.com",
            )
        self.assertEqual(ctx.exception.status_code, 400)

    def test_google_auth_fails_closed_when_unconfigured(self):
        from app.schemas.auth import GoogleAuthRequest
        req = _fake_request()
        body = GoogleAuthRequest(credential="dummy")
        db = AsyncMock()
        with patch.object(settings, "GOOGLE_CLIENT_ID", ""):
            with self.assertRaises(HTTPException) as ctx:
                asyncio.run(google_auth(req, body, db))
            self.assertEqual(ctx.exception.status_code, 503)


class TestAuthorizationAndJobSafety(unittest.TestCase):
    """S-03 & S-12: IDOR prevention on job polling and job coalescing."""

    def test_get_job_status_denies_other_user(self):
        user = SimpleNamespace(id=uuid4(), is_admin=False)
        db = AsyncMock()
        db.execute = AsyncMock(return_value=_make_db_result(scalar_value=None))
        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(get_job_status(uuid4(), user, db))
        self.assertEqual(ctx.exception.status_code, 404)

    def test_get_job_status_allows_admin_query_without_owner_filter(self):
        admin = SimpleNamespace(id=uuid4(), is_admin=True)
        fake_job = SimpleNamespace(
            id=uuid4(),
            ipo_id=uuid4(),
            status="completed",
            total_pans=2,
            checked_pans=2,
            allotted_count=1,
            not_allotted_count=1,
            manual_count=0,
        )
        db = AsyncMock()
        db.execute = AsyncMock(side_effect=[
            _make_db_result(scalar_value=fake_job),
            _make_db_result(all_value=[]),
        ])
        resp = asyncio.run(get_job_status(fake_job.id, admin, db))
        self.assertEqual(resp["job_id"], str(fake_job.id))
        self.assertEqual(resp["status"], "completed")

    def test_trigger_check_coalesces_running_job(self):
        user = SimpleNamespace(id=uuid4(), is_admin=False)
        ipo = SimpleNamespace(id=uuid4(), is_active=True)
        running_job = SimpleNamespace(id=uuid4(), total_pans=3)
        db = AsyncMock()
        db.execute = AsyncMock(side_effect=[
            _make_db_result(scalar_value=ipo),
            _make_db_result(first_value=running_job),
        ])
        bg = MagicMock()
        resp = asyncio.run(trigger_check(_fake_request(), ipo.id, bg, user, db))
        self.assertEqual(resp["job_id"], str(running_job.id))
        bg.add_task.assert_not_called()


class TestInjectionProtections(unittest.TestCase):
    """S-04, S-05, S-06: Email HTML escaping, safe XML parsing, CSV formula neutralization."""

    def test_email_html_escaping_and_header_sanitization(self):
        self.assertNotIn("\r", _sanitize_header("IPO\r\nBcc: evil@x.com"))
        self.assertNotIn("\n", _sanitize_header("IPO\r\nBcc: evil@x.com"))
        self.assertEqual(_safe_http_url("javascript:alert(1)"), "")
        self.assertEqual(_safe_http_url("https://trackipo.app"), "https://trackipo.app")

        html_out = build_allotment_email_html(
            '<script>alert(1)</script>',
            [{
                "member_name": '<img src=x onerror="alert(2)">',
                "pan_masked": "XXXXX1234F",
                "status": "allotted",
                "lots_allotted": 1,
            }],
        )
        self.assertNotIn("<script>alert(1)</script>", html_out)
        self.assertNotIn('<img src=x onerror="alert(2)">', html_out)
        self.assertIn("&lt;script&gt;alert(1)&lt;/script&gt;", html_out)
        self.assertIn("&lt;img src=x onerror=&quot;alert(2)&quot;&gt;", html_out)

    def test_safe_xml_blocks_dtd_entities_and_oversized_payload(self):
        valid_xml = "<NewDataSet><Table><ALLOT>30</ALLOT><NAME1>Rahul</NAME1></Table></NewDataSet>"
        parsed = LinkIntimeScraper()._parse_xml_response(valid_xml)
        self.assertEqual(parsed["status"], "allotted")
        self.assertEqual(parsed["shares"], 30)

        xxe_xml = '<!DOCTYPE foo [<!ENTITY xxe "boom">]><NewDataSet>&xxe;</NewDataSet>'
        with self.assertRaises(ValueError):
            _parse_safe_xml(xxe_xml)

        parsed_xxe = LinkIntimeScraper()._parse_xml_response(xxe_xml)
        self.assertEqual(parsed_xxe["status"], "manual_required")

        oversized = "<a>" + ("x" * MAX_XML_BYTES) + "</a>"
        with self.assertRaises(ValueError):
            _parse_safe_xml(oversized)

    def test_csv_formula_neutralization(self):
        self.assertEqual(_sanitize_csv_cell("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0")
        self.assertEqual(_sanitize_csv_cell("+1+1"), "'+1+1")
        self.assertEqual(_sanitize_csv_cell("-2+3"), "'-2+3")
        self.assertEqual(_sanitize_csv_cell("@SUM(A1:A2)"), "'@SUM(A1:A2)")
        self.assertEqual(_sanitize_csv_cell("\t=1"), "'\t=1")
        self.assertEqual(_sanitize_csv_cell("  =1"), "'  =1")
        self.assertEqual(_sanitize_csv_cell("Swiggy Limited"), "Swiggy Limited")
        self.assertEqual(_sanitize_csv_cell(None), "")


class TestValidationAndLimits(unittest.TestCase):
    """S-07, S-08, S-11, S-15, S-17: Schema validation, proxy IP, password limits."""

    def test_admin_ipo_validation(self):
        ok = AdminIpoCreate(
            name="Acme Ltd",
            short_name="ACME",
            registrar="KFintech",
            status="OPEN",
            open_date=date(2026, 1, 1),
            close_date=date(2026, 1, 3),
            registrar_url="https://ipostatus.kfintech.com/",
        )
        self.assertEqual(ok.registrar, "kfintech")
        self.assertEqual(ok.status, "open")

        for bad_url in ("javascript:alert(1)", "data:text/html,hi", "ftp://example.com"):
            with self.assertRaises(ValidationError):
                AdminIpoCreate(name="A", short_name="A", registrar="kfintech", registrar_url=bad_url)

        with self.assertRaises(ValidationError):
            AdminIpoUpdate(registrar="unknown_reg")

        with self.assertRaises(ValidationError):
            AdminIpoCreate(name="A", short_name="A", registrar="cameo")

        with self.assertRaises(ValidationError):
            AdminIpoUpdate(status="hacked_status")

        with self.assertRaises(ValidationError):
            AdminIpoCreate(
                name="A",
                short_name="A",
                registrar="kfintech",
                open_date=date(2026, 2, 10),
                close_date=date(2026, 2, 5),
            )

    def test_manual_override_schema(self):
        ok = ManualOverrideRequest(status="allotted", lots_allotted=2)
        self.assertEqual(ok.lots_allotted, 2)

        with self.assertRaises(ValidationError):
            ManualOverrideRequest(status="allotted", lots_allotted=-1)
        with self.assertRaises(ValidationError):
            ManualOverrideRequest(status="allotted", lots_allotted="abc")
        with self.assertRaises(ValidationError):
            ManualOverrideRequest(status="allotted", extra_field="nope")

    def test_auth_member_settings_link_bounds(self):
        with self.assertRaises(ValidationError):
            RegisterRequest(email="a@b.com", password="a" * 73)
        with self.assertRaises(ValidationError):
            # 25 3-byte chars = 75 bytes (> 72 bcrypt limit)
            RegisterRequest(email="a@b.com", password="₹" * 25)
        with self.assertRaises(ValidationError):
            LoginRequest(email="a@b.com", password="a" * 129)
        with self.assertRaises(ValidationError):
            MemberCreate(name="x" * 101, pan="ABCDE1234F")
        # SettingsUpdate accepts valid boolean and ignores legacy removed V2 fields cleanly
        self.assertFalse(SettingsUpdate(email_notifications=False).email_notifications)
        self.assertTrue(SettingsUpdate(email_notifications=True, telegram_chat_id="legacy").email_notifications)
        with self.assertRaises(ValidationError):
            LinkMembersRequest(member_ids=[str(uuid4()) for _ in range(51)])

    def test_client_ip_proxy_trust_flag(self):
        req = _fake_request(client_host="10.0.0.5", headers={"X-Forwarded-For": "203.0.113.9, 10.0.0.1"})
        with patch.object(settings, "TRUST_PROXY_HEADERS", False):
            self.assertEqual(get_client_ip(req), "10.0.0.5")
        with patch.object(settings, "TRUST_PROXY_HEADERS", True):
            self.assertEqual(get_client_ip(req), "203.0.113.9")

        bad_req = _fake_request(client_host="10.0.0.5", headers={"X-Forwarded-For": "not-an-ip"})
        with patch.object(settings, "TRUST_PROXY_HEADERS", True):
            self.assertEqual(get_client_ip(bad_req), "10.0.0.5")

    def test_login_runs_dummy_verify_on_unknown_email(self):
        db = AsyncMock()
        db.execute = AsyncMock(return_value=_make_db_result(scalar_value=None))
        body = LoginRequest(email="nobody@example.com", password="wrongpassword")
        with patch("app.api.v1.endpoints.auth.verify_password", return_value=False) as mock_verify:
            with self.assertRaises(HTTPException) as ctx:
                asyncio.run(login(_fake_request(), body, db))
        self.assertEqual(ctx.exception.status_code, 401)
        mock_verify.assert_called_once()


class TestJwtHeadersCorsAndGmp(unittest.TestCase):
    """S-09, S-10, S-12, S-14: JWT claim checks, security headers, CORS, GMP parser."""

    def _encode(self, payload):
        return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)

    def test_get_current_user_rejects_bad_uuid_and_wrong_token_type(self):
        db = AsyncMock()

        bad_uuid_token = self._encode({"sub": "not-a-uuid", "type": "access", "exp": int(time.time()) + 60})
        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials=bad_uuid_token), db))
        self.assertEqual(ctx.exception.status_code, 401)

        wrong_type_token = self._encode({"sub": str(uuid4()), "type": "refresh", "exp": int(time.time()) + 60})
        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials=wrong_type_token), db))
        self.assertEqual(ctx.exception.status_code, 401)

        # Backwards-compatible legacy token without 'type' claim still works
        uid = uuid4()
        fake_user = SimpleNamespace(id=uid, is_active=True, is_admin=False)
        db.execute = AsyncMock(return_value=_make_db_result(scalar_value=fake_user))
        legacy_token = self._encode({"sub": str(uid), "exp": int(time.time()) + 60})
        resolved = asyncio.run(get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials=legacy_token), db))
        self.assertEqual(resolved.id, uid)

    def test_health_and_security_headers_without_lifespan(self):
        client = TestClient(app)
        resp = client.get("/health")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json(), {"status": "ok"})
        self.assertEqual(resp.headers.get("x-content-type-options"), "nosniff")
        self.assertEqual(resp.headers.get("x-frame-options"), "DENY")
        self.assertEqual(resp.headers.get("referrer-policy"), "strict-origin-when-cross-origin")
        self.assertIn("camera=()", resp.headers.get("permissions-policy", ""))
        self.assertIn("frame-ancestors 'none'", resp.headers.get("content-security-policy", ""))
        self.assertIsNone(resp.headers.get("x-xss-protection"))

    def test_production_cors_blocks_localhost_origin(self):
        client = TestClient(app)
        resp = client.options(
            "/health",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )
        # In production test env, localhost should not be echoed as allowed
        self.assertNotEqual(resp.headers.get("access-control-allow-origin"), "http://localhost:5173")

    def test_gmp_beautifulsoup_table_parsing(self):
        sample_html = """
        <table>
          <tr>
            <td><a href="#">Acme Tech IPO</a></td>
            <td>₹45 (15.00%)</td>
            <td>--</td>
            <td>12.5</td>
            <td>285 to 300</td>
          </tr>
          <tr><td>Bad</td><td>Row</td></tr>
        </table>
        """
        parsed = GmpScraper()._parse_investorgain_table(sample_html)
        self.assertIn("acme", parsed)
        self.assertEqual(parsed["acme"]["gmp"], "45")
        self.assertEqual(parsed["acme"]["gmp_percent"], "15.00%")
        self.assertEqual(parsed["acme"]["subscription"], "12.5x")
        self.assertEqual(parsed["acme"]["price_range"], "₹285 - 300")
        self.assertEqual(parsed["acme"]["rating"], "Bullish")


class TestPasswordResetFlow(unittest.TestCase):
    """Stateless single-use password reset token security & endpoint behavior."""

    def test_reset_token_cannot_be_used_as_access_token_and_vice_versa(self):
        uid = str(uuid4())
        hashed = hash_password("OriginalPass123")
        reset_tok = create_password_reset_token(uid, hashed)
        access_tok = create_access_token(uid)

        # Access token rejected by reset decoder
        self.assertIsNone(decode_password_reset_token(access_tok))

        # Reset token rejected by get_current_user
        db = AsyncMock()
        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(
                get_current_user(
                    HTTPAuthorizationCredentials(scheme="Bearer", credentials=reset_tok),
                    db,
                )
            )
        self.assertEqual(ctx.exception.status_code, 401)

    def test_forgot_password_is_enumeration_safe(self):
        existing_user = SimpleNamespace(id=uuid4(), email="a@example.com", hashed_password=hash_password("Pass12345"), is_active=True)

        # Missing user returns identical message and queues no email
        db_missing = AsyncMock()
        db_missing.execute = AsyncMock(return_value=_make_db_result(scalar_value=None))
        bg_missing = MagicMock()
        resp_missing = asyncio.run(forgot_password(_fake_request(), ForgotPasswordRequest(email="missing@example.com"), bg_missing, db_missing))
        bg_missing.add_task.assert_not_called()

        # Existing user returns identical message and queues email task
        db_found = AsyncMock()
        db_found.execute = AsyncMock(return_value=_make_db_result(scalar_value=existing_user))
        bg_found = MagicMock()
        resp_found = asyncio.run(forgot_password(_fake_request(), ForgotPasswordRequest(email="a@example.com"), bg_found, db_found))
        bg_found.add_task.assert_called_once()
        self.assertEqual(resp_missing, resp_found)

    def test_reset_password_updates_hash_and_invalidates_replay(self):
        uid = uuid4()
        old_hash = hash_password("OldPassword123")
        user = SimpleNamespace(id=uid, hashed_password=old_hash, is_active=True)
        reset_tok = create_password_reset_token(str(uid), old_hash)

        db = AsyncMock()
        db.execute = AsyncMock(return_value=_make_db_result(scalar_value=user))
        resp = asyncio.run(reset_password(_fake_request(), ResetPasswordRequest(token=reset_tok, new_password="NewPassword456"), db))
        self.assertIn("Password updated", resp["message"])
        self.assertTrue(verify_password("NewPassword456", user.hashed_password))
        db.commit.assert_awaited_once()

        # Replay of the exact same reset token now fails because fingerprint changed
        db.execute = AsyncMock(return_value=_make_db_result(scalar_value=user))
        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(reset_password(_fake_request(), ResetPasswordRequest(token=reset_tok, new_password="AnotherPass789"), db))
        self.assertEqual(ctx.exception.status_code, 400)

    def test_reset_email_html_validation(self):
        out = build_password_reset_email_html("https://trackipo.example.com/reset-password?token=abc&x=1")
        self.assertIn("https://trackipo.example.com/reset-password?token=abc&amp;x=1", out)
        with self.assertRaises(ValueError):
            build_password_reset_email_html("javascript:alert(1)")

    def test_reset_password_request_bounds(self):
        with self.assertRaises(ValidationError):
            ResetPasswordRequest(token="tok", new_password="short")
        with self.assertRaises(ValidationError):
            ResetPasswordRequest(token="tok", new_password="₹" * 25)

    def test_send_email_prefers_brevo_http_api_when_configured(self):
        mock_resp = MagicMock(status_code=201)
        mock_client = AsyncMock()
        mock_client.post = AsyncMock(return_value=mock_resp)
        mock_cm = AsyncMock()
        mock_cm.__aenter__.return_value = mock_client
        mock_cm.__aexit__.return_value = False

        with patch.object(settings, "BREVO_API_KEY", "xkeysib-test-key"), \
             patch.object(settings, "FROM_EMAIL", "verified@example.com"), \
             patch("app.services.email.httpx.AsyncClient", return_value=mock_cm), \
             patch("app.services.email.aiosmtplib.send", new_callable=AsyncMock) as mock_smtp:
            ok = asyncio.run(send_email("user@example.com", "Reset\r\nSubject", "<p>Hi</p>"))

        self.assertTrue(ok)
        mock_smtp.assert_not_called()
        call_kwargs = mock_client.post.call_args.kwargs
        self.assertEqual(call_kwargs["headers"]["api-key"], "xkeysib-test-key")
        self.assertEqual(call_kwargs["json"]["sender"]["email"], "verified@example.com")
        self.assertEqual(call_kwargs["json"]["to"], [{"email": "user@example.com"}])
        self.assertNotIn("\r", call_kwargs["json"]["subject"])

    def test_send_email_brevo_api_handles_non_2xx(self):
        mock_resp = MagicMock(status_code=401)
        mock_client = AsyncMock()
        mock_client.post = AsyncMock(return_value=mock_resp)
        mock_cm = AsyncMock()
        mock_cm.__aenter__.return_value = mock_client
        mock_cm.__aexit__.return_value = False

        with patch.object(settings, "BREVO_API_KEY", "bad-key"), \
             patch("app.services.email.httpx.AsyncClient", return_value=mock_cm):
            ok = asyncio.run(send_email("user@example.com", "Test", "<p>Hi</p>"))

        self.assertFalse(ok)


if __name__ == "__main__":
    unittest.main()
