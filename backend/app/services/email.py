"""
Email notification service using Brevo HTTP API (port 443, works on Render Free Tier)
with SMTP fallback via aiosmtplib for local development or paid hosts.
"""
import html
import logging
import re
from email.message import EmailMessage
from typing import List, Dict, Any
from urllib.parse import urlparse

import aiosmtplib
import httpx
from app.core.config import settings

logger = logging.getLogger(__name__)

BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"


def _sanitize_header(value: str) -> str:
    """Strip CR/LF and collapse whitespace to prevent header injection."""
    return re.sub(r"[\r\n\t]+", " ", str(value or "")).strip()


def _safe_http_url(url: str) -> str:
    parsed = urlparse((url or "").strip())
    if parsed.scheme.lower() in {"http", "https"} and parsed.netloc:
        return parsed.geturl()
    return ""


async def _send_via_brevo_api(to_email: str, subject: str, html_body: str) -> bool:
    """Send transactional email via Brevo REST API v3 over HTTPS (port 443)."""
    payload = {
        "sender": {
            "name": _sanitize_header(settings.FROM_NAME),
            "email": _sanitize_header(settings.FROM_EMAIL),
        },
        "to": [{"email": _sanitize_header(to_email)}],
        "subject": _sanitize_header(subject),
        "htmlContent": html_body,
    }
    headers = {
        "accept": "application/json",
        "content-type": "application/json",
        "api-key": settings.BREVO_API_KEY.strip(),
    }

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(BREVO_API_URL, json=payload, headers=headers)
        if 200 <= resp.status_code < 300:
            logger.info("Email dispatched via Brevo API: %s", _sanitize_header(subject))
            return True
        logger.error("Brevo API returned HTTP %d", resp.status_code)
        return False
    except Exception as e:
        logger.error("Failed to send email via Brevo API (%s)", type(e).__name__)
        return False


async def send_email(to_email: str, subject: str, html_body: str) -> bool:
    """Send an HTML email via Brevo HTTP API if configured, otherwise SMTP."""
    if settings.BREVO_API_KEY.strip():
        return await _send_via_brevo_api(to_email, subject, html_body)

    if not settings.BREVO_SMTP_USER or not settings.BREVO_SMTP_PASSWORD:
        logger.warning("No email credentials configured (BREVO_API_KEY or SMTP). Skipping dispatch.")
        return False

    safe_subject = _sanitize_header(subject)
    safe_from_name = _sanitize_header(settings.FROM_NAME)

    message = EmailMessage()
    message["From"] = f"{safe_from_name} <{settings.FROM_EMAIL}>"
    message["To"] = _sanitize_header(to_email)
    message["Subject"] = safe_subject
    message.set_content(html_body, subtype="html")

    try:
        await aiosmtplib.send(
            message,
            hostname=settings.BREVO_SMTP_HOST,
            port=settings.BREVO_SMTP_PORT,
            username=settings.BREVO_SMTP_USER,
            password=settings.BREVO_SMTP_PASSWORD,
            start_tls=True,
            timeout=15,
        )
        logger.info("Email dispatched via SMTP: %s", safe_subject)
        return True
    except Exception as e:
        logger.error("Failed to send email via SMTP (%s)", type(e).__name__)
        return False


def build_allotment_email_html(ipo_name: str, results: List[Dict[str, Any]]) -> str:
    """Build an HTML-escaped allotment digest email body."""
    safe_ipo_name = html.escape(str(ipo_name or ""), quote=True)
    safe_dashboard_url = html.escape(_safe_http_url(settings.FRONTEND_URL), quote=True)

    rows_html = ""
    for r in results:
        raw_status = str(r.get("status") or "pending")
        status_color = (
            "#16a34a"
            if raw_status == "allotted"
            else "#dc2626"
            if raw_status == "not_allotted"
            else "#d97706"
        )
        badge_text = html.escape(raw_status.replace("_", " ").upper(), quote=True)
        member_name = html.escape(str(r.get("member_name") or ""), quote=True)
        pan_masked = html.escape(str(r.get("pan_masked") or ""), quote=True)
        lots_raw = r.get("lots_allotted")
        lots_text = html.escape(str(lots_raw), quote=True) if lots_raw is not None else "-"

        rows_html += f"""
        <tr style="border-bottom: 1px solid #e5e7eb;">
            <td style="padding: 10px 12px; font-weight: 500;">{member_name}</td>
            <td style="padding: 10px 12px; font-family: monospace;">{pan_masked}</td>
            <td style="padding: 10px 12px;">
                <span style="color: white; background: {status_color}; padding: 3px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">
                    {badge_text}
                </span>
            </td>
            <td style="padding: 10px 12px;">{lots_text}</td>
        </tr>
        """

    cta_html = (
        f'<a href="{safe_dashboard_url}" style="background: #2563eb; color: #ffffff; padding: 10px 20px; '
        f'text-decoration: none; border-radius: 6px; font-weight: 500; display: inline-block;">'
        f"Open TrackIPO Dashboard</a>"
        if safe_dashboard_url
        else ""
    )

    return f"""
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #f4f6fa; margin: 0; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08); border: 1px solid #e2e8f0;">
            <div style="background: #090e17; padding: 22px 24px; color: #ffffff; border-bottom: 3px solid #10b981;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width: 100%;">
                    <tr>
                        <td style="vertical-align: middle;">
                            <span style="display: inline-block; background: #ffffff; color: #0f172a; font-weight: 900; font-size: 16px; width: 30px; height: 30px; line-height: 30px; text-align: center; border-radius: 8px; border-top: 4px solid #2563eb; margin-right: 10px; vertical-align: middle;">T</span>
                            <span style="font-size: 20px; font-weight: 800; letter-spacing: -0.02em; vertical-align: middle; color: #ffffff;">Track<span style="color: #34d399;">IPO</span></span>
                        </td>
                        <td style="text-align: right; vertical-align: middle;">
                            <span style="display: inline-block; background: #064e3b; color: #6ee7b7; border: 1px solid #10b981; font-size: 10px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; padding: 3px 8px; border-radius: 999px;">Allotment Ready</span>
                        </td>
                    </tr>
                </table>
                <p style="margin: 12px 0 0 0; color: #cbd5e1; font-size: 14px;">Results for <strong style="color: #ffffff;">{safe_ipo_name}</strong></p>
            </div>
            <div style="padding: 24px;">
                <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 14px;">
                    <thead>
                        <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0;">
                            <th style="padding: 10px 12px; color: #334155;">Member</th>
                            <th style="padding: 10px 12px; color: #334155;">PAN</th>
                            <th style="padding: 10px 12px; color: #334155;">Status</th>
                            <th style="padding: 10px 12px; color: #334155;">Lots</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows_html}
                    </tbody>
                </table>
                <div style="margin-top: 24px; text-align: center;">
                    {cta_html}
                </div>
            </div>
            <div style="background: #f8fafc; padding: 16px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
                Sent automatically by TrackIPO. You can update your email preferences in settings.
            </div>
        </div>
    </body>
    </html>
    """


async def send_allotment_notification(
    to_email: str,
    ipo_name: str,
    results: List[Dict[str, Any]],
) -> bool:
    """Format and dispatch IPO allotment check result digest."""
    body_html = build_allotment_email_html(ipo_name, results)
    subject = f"TrackIPO: Allotment Status Ready for {_sanitize_header(ipo_name)}"
    return await send_email(to_email, subject, body_html)


def build_password_reset_email_html(reset_url: str) -> str:
    """Build an HTML-escaped password reset email body."""
    safe_reset_url = html.escape(_safe_http_url(reset_url), quote=True)
    if not safe_reset_url:
        raise ValueError("Invalid password reset URL")

    return f"""
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #f4f6fa; margin: 0; padding: 20px;">
        <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08); border: 1px solid #e2e8f0;">
            <div style="background: #090e17; padding: 22px 24px; color: #ffffff; border-bottom: 3px solid #10b981;">
                <span style="display: inline-block; background: #ffffff; color: #0f172a; font-weight: 900; font-size: 16px; width: 30px; height: 30px; line-height: 30px; text-align: center; border-radius: 8px; border-top: 4px solid #2563eb; margin-right: 10px; vertical-align: middle;">T</span>
                <span style="font-size: 20px; font-weight: 800; letter-spacing: -0.02em; vertical-align: middle; color: #ffffff;">Track<span style="color: #34d399;">IPO</span></span>
                <h1 style="margin: 14px 0 0 0; font-size: 18px; color: #f8fafc;">Reset Your Password</h1>
            </div>
            <div style="padding: 24px; color: #1f2937; font-size: 14px; line-height: 1.6;">
                <p style="margin: 0 0 16px 0;">We received a request to reset the password for your TrackIPO account.</p>
                <p style="margin: 0 0 24px 0;">Click the button below to choose a new password. This link expires in <strong>30 minutes</strong> and can only be used once.</p>
                <div style="text-align: center; margin: 24px 0;">
                    <a href="{safe_reset_url}" style="background: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
                        Reset Password
                    </a>
                </div>
                <p style="margin: 24px 0 0 0; font-size: 12px; color: #6b7280;">If you didn't request this, you can safely ignore this email — your password won't change.</p>
            </div>
            <div style="background: #f8fafc; padding: 14px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
                TrackIPO • Family IPO Allotment Tracker
            </div>
        </div>
    </body>
    </html>
    """


async def send_password_reset_email(to_email: str, reset_url: str) -> bool:
    """Dispatch password reset email via SMTP."""
    try:
        body_html = build_password_reset_email_html(reset_url)
    except ValueError:
        logger.error("Refusing to send password reset email with invalid URL")
        return False
    return await send_email(to_email, "TrackIPO: Reset Your Password", body_html)
