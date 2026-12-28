# Software Requirements Specification (SRS)
## TrackIPO — Family IPO Allotment Tracker

---

## 1. Introduction

### 1.1 Purpose
TrackIPO is a mobile-first Progressive Web App (PWA) that automates checking Indian IPO allotment status across multiple family PAN numbers, with a full-view desktop Admin Operations Console.

### 1.2 Scope
Users securely store family PANs (Fernet-encrypted with HMAC blind-index duplicate detection), browse live IPOs enriched with GMP and schedule dates, trigger one-tap bulk allotment checks across supported registrars, and review or export historical results.

### 1.3 Definitions

| Term | Meaning |
|---|---|
| PAN | Permanent Account Number — India's tax identity number |
| IPO | Initial Public Offering |
| Registrar | Official allotment portal (`kfintech`, `linkintime`, `bigshare`) |
| GMP | Grey Market Premium (sourced from InvestorGain with 30-min cache) |
| Member | A family member whose encrypted PAN is tracked |

---

## 2. Architecture Overview

- **Backend:** Python 3.12 + FastAPI + async SQLAlchemy (`asyncpg`) + APScheduler (Render)
- **Database:** PostgreSQL on Neon
- **Frontend:** React 18 + Vite + Tailwind CSS v3 installable PWA (Vercel)
- **Email:** Brevo REST API v3 over HTTPS port 443 (with SMTP fallback for local dev)
- **Auth:** Email/password (bcrypt), Google OAuth ID token verification, 30-day sliding JWTs with server-side `token_version` revocation, and stateless single-use password reset links

---

## 3. Core Functional Requirements

### 3.1 Authentication & Sessions
- Email/password registration and login (bcrypt cost 12; password bounds 8–72 UTF-8 bytes)
- Google OAuth sign-in with strict `aud`, `iss`, `exp`, and `email_verified` validation (fails closed with `503` if unset)
- Persistent 30-day JWT sessions with automatic sliding refresh (`/api/v1/auth/refresh`)
- PWA standalone launch skips the public landing page and opens directly to the app (or `/login` when signed out)
- Stateless 30-minute single-use password reset via Brevo email (`/forgot-password`, `/reset-password`)
- Server-side session revocation via `users.token_version` on password reset and `/api/v1/auth/logout-all`

### 3.2 Member & PAN Management
- Add, edit name, reveal PAN on explicit click, and soft-delete family members (max 50 active members per user)
- PAN format validation (`AAAAA9999A`), Fernet encryption (`AES-128-CBC + HMAC-SHA256`), and masked display by default
- Per-user active PAN uniqueness enforced via domain-separated HMAC-SHA256 `pan_hash` blind index + PostgreSQL partial unique index

### 3.3 IPO Directory & Automated Sync
- Periodic 6-hour registrar auto-sync across KFin Technologies, MUFG Link Intime, and Bigshare Services
- Live InvestorGain feed cached every 30 minutes for GMP, price band, subscription, and schedule dates (`open_date`, `close_date`, `allotment_date`, `listing_date`)
- Automatic lifecycle status derivation (`upcoming`, `open`, `closed`, `allotting`, `listed`) and automatic archiving (`archived`, preserving History) after expiry
- Client-side filter pills (`All IPOs`, `Applied`, `Allotted`, `Upcoming`) and search

### 3.4 Allotment Checking & Notifications
- One-tap bulk check per IPO with background execution using short-lived DB sessions and job coalescing
- Direct registrar API integration with automatic fallback to `manual_required` and manual result override (`PATCH /api/v1/results/{result_id}`)
- Optional allotment digest emails via Brevo (toggleable in Settings)

### 3.5 History & Admin Console
- Paginated allotment history with filtering and spreadsheet-safe CSV export
- Full-view desktop Admin Operations Console with KPIs, registrar coverage filters, global sweeps, and master IPO CRUD (never exposes raw PANs)

---

## 4. Non-Functional & Security Requirements

- All private API routes require valid JWTs matching the user's current `token_version`
- Rate limiting via `slowapi` (with opt-in `TRUST_PROXY_HEADERS=true` for Render)
- Hardened security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, CSP, and production HSTS)
- Production CORS restricted to `FRONTEND_URL` (localhost origins enabled only in development)
- Safe XML parsing (`resolve_entities=False`, `no_network=True`, `load_dtd=False`, `huge_tree=False`, 2 MB cap)
- HTML-escaped email templates, header newline stripping, and CSV formula neutralization
- PANs and secret keys are never written to application logs

---

## 5. Supported Registrars

| Registrar | Key | Portal | Status |
|---|---|---|---|
| KFin Technologies | `kfintech` | `https://ipostatus.kfintech.com/` | Active |
| MUFG Link Intime | `linkintime` | `https://in.mpms.mufg.com/Initial_Offer/public-issues.html` | Active |
| Bigshare Services | `bigshare` | `https://ipo.bigshareonline.com/ipo_status.html` | Active |
