# Changelog
## TrackIPO

Notable milestones implemented in this repository.

---

## Shipped Milestones

### Security & Data Integrity
- Added HMAC-SHA256 `pan_hash` blind index and partial unique index (`uq_members_user_pan_hash_active`) for per-user duplicate PAN detection, plus Neon SQL migration and idempotent backfill script (`backend/backfill_pan_hash.py`).
- Added server-side `users.token_version` JWT revocation enforced on every request, triggered on password reset and `POST /api/v1/auth/logout-all`.
- Hardened Google OAuth claim validation, job status authorization, XML/CSV/email escaping, input validation bounds, proxy-aware rate limiting, security headers, and production CORS.
- Added offline Python `unittest` suite covering security rules, IPO date parsing, `pan_hash`, and `token_version` (46 tests) plus GitHub Actions CI.

### IPO Sync & Email Reliability
- Added header-based InvestorGain schedule date parsing (`open_date`, `close_date`, `allotment_date`, `listing_date`) and automatic lifecycle status derivation (`upcoming`, `open`, `closed`, `allotting`, `listed`).
- Added Brevo REST API v3 email delivery over HTTPS port 443 (`BREVO_API_KEY`) for Render Free Tier compatibility, with SMTP fallback for local dev.
- Added stateless, single-use forgot/reset password flow bound to an HMAC fingerprint of the current password hash.

### Cleanup & Simplification
- Removed unused V2 Telegram (`telegram_chat_id`, `TELEGRAM_BOT_TOKEN`) and 2Captcha (`TWOCAPTCHA_API_KEY`) stubs.
- Removed unsupported `cameo` registrar and pruned unused backend dependencies (`alembic`, `python-multipart`, `aiofiles`, `pillow`).

### Frontend & PWA
- Mobile-first UI redesign with reusable UI primitives (`frontend/src/components/ui/`).
- PWA standalone launch routing and persistent 30-day sliding auth sessions (`/api/v1/auth/refresh`).
- Full-view desktop Admin Operations Console (`DesktopAdminView.jsx`).
- Edit Member Name modal (`PATCH /api/v1/members/{member_id}`).
- Fixed IPO filter pills (`All IPOs`, `Applied`, `Allotted`, `Upcoming`).
