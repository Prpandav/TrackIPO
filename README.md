<p align="center">
  <img src="frontend/public/brand-lockup.png" alt="TrackIPO Logo" width="140" />
</p>

# TrackIPO — Family IPO Allotment Tracker

Check IPO allotment status across multiple family PANs in one tap — built mobile-first as an installable PWA, with a full-view desktop Admin Operations Console.

## Key Features

- **Encrypted Family PAN Vault** — Store PANs once using Fernet authenticated encryption (`AES-128-CBC + HMAC-SHA256`) with HMAC-SHA256 `pan_hash` duplicate detection.
- **One-Tap Bulk Checks** — Check all linked family PANs simultaneously via direct registrar APIs (KFin Technologies, MUFG Link Intime, Bigshare Services).
- **Live IPO Directory & Dates** — Track active IPOs, price bands, live GMP, subscription, and real open/close/allotment/listing dates synced from InvestorGain, with `All IPOs`, `Applied`, `Allotted`, and `Upcoming` filters.
- **Mobile-First PWA** — Installable from the browser; installed apps open straight to the app (or `/login` when signed out) with persistent 30-day sliding sessions and server-side `token_version` revocation (`/api/v1/auth/logout-all`).
- **History & CSV Export** — Full paginated allotment history with spreadsheet-safe CSV export.
- **Email Alerts & Password Reset** — Allotment digest emails and single-use password reset links via Brevo REST API v3 (with SMTP fallback for local dev).
- **Admin Operations Console** — Full-view desktop console with KPIs, allotment breakdown, registrar coverage filters, global sweeps, and master IPO CRUD.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.12 + FastAPI + Uvicorn |
| Database | PostgreSQL (Neon) + SQLAlchemy (Async) + `asyncpg` |
| Auth & Security | JWT (30-day sliding refresh + `token_version` revocation) + bcrypt + Google OAuth + `slowapi` |
| PAN Encryption | Fernet (`cryptography` — AES-128-CBC + HMAC-SHA256) + HMAC-SHA256 `pan_hash` blind index |
| Scrapers & Parsing | `httpx` + BeautifulSoup4 + `lxml` (hardened XML parsing) |
| Scheduling | APScheduler (in-process: 6h sync/archive, 3h allotment, 30m GMP) |
| Email | Brevo REST API v3 (`httpx`) + SMTP fallback (`aiosmtplib`) |
| Frontend | React 18 + Vite + Tailwind CSS v3 + `lucide-react` |
| Tests & CI | Python `unittest` (offline security suite) + GitHub Actions |

## Project Structure

```text
AutoIPO/
├── .github/workflows/ci.yml   # Backend tests + frontend build CI
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/  # auth, members, ipos, check, dashboard, settings, admin
│   │   ├── core/              # config, dependencies, limiter, security
│   │   ├── db/                # models, session, shared queries
│   │   ├── scheduler/         # APScheduler background jobs
│   │   ├── schemas/           # Pydantic request/response schemas
│   │   ├── scrapers/          # kfintech, linkintime, bigshare, gmp, helpers
│   │   └── services/          # checker (short-lived DB sessions), email
│   ├── migrations/            # Explicit production SQL migrations (Neon)
│   ├── tests/                 # Offline security, date-sync, and pan_hash unit tests
│   ├── backfill_pan_hash.py
│   ├── create_admin.py
│   ├── generate_keys.py
│   ├── sync_real_ipos.py
│   ├── main.py
│   └── requirements.txt
├── frontend/
│   ├── public/                # manifest.json, icon.svg
│   └── src/
│       ├── api/               # Axios client with auth-expiry handling
│       ├── components/        # Navbar, BottomNav, AuthLayout, ui/, admin/
│       ├── context/           # AuthContext, ThemeContext, ToastContext
│       ├── hooks/             # useJobPoller
│       ├── pages/             # Landing, Login, Register, Forgot/Reset Password, Dashboard, Ipos, IpoStatus, Members, History, Settings, Admin
│       └── utils/             # format helpers, PWA standalone detection
└── docs/
```

## Local Development

### 1. Backend (`http://localhost:8000`)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1    # Windows (source venv/bin/activate on macOS/Linux)
pip install -r requirements.txt
cp .env.example .env           # Fill in DATABASE_URL, FERNET_KEY, JWT_SECRET_KEY, GOOGLE_CLIENT_ID
python generate_keys.py        # Helper to generate FERNET_KEY & JWT_SECRET_KEY
python main.py
```

Create or promote an admin user (using `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`):

```powershell
python create_admin.py
```

### 2. Frontend (`http://localhost:5173`)

```powershell
cd frontend
npm install
cp .env.example .env.local     # Set VITE_API_URL and VITE_GOOGLE_CLIENT_ID
npm run dev
```

## Testing & Build

```powershell
# Backend syntax & security tests (runs offline, no DB required)
cd backend
python -m compileall -q app tests backfill_pan_hash.py
python -m unittest discover -s tests -v

# Frontend production build
cd frontend
npm run build
```

## Production Environment Notes

- **`JWT_EXPIRE_HOURS=720`** — 30-day sessions with automatic sliding refresh via `POST /api/v1/auth/refresh`.
- **`TRUST_PROXY_HEADERS=true`** — set behind a trusted reverse proxy (e.g., Render) so rate limits key on the real client IP.
- **`GOOGLE_CLIENT_ID`** — required for Google sign-in (`/api/v1/auth/google` fails closed with `503` if unset).
- **`ENVIRONMENT=production`** — disables Swagger docs, tightens CORS (removes localhost), and enables HSTS headers.
- **Database schema** — `Base.metadata.create_all()` only runs when `ENVIRONMENT=development`. Apply SQL migrations in `backend/migrations/` explicitly in Neon before deploying backend schema changes.
- **Email on Render Free Tier** — Set `BREVO_API_KEY` (HTTPS port 443) and `FROM_EMAIL`; outbound SMTP ports are blocked on Render Free Tier.

## Deployment

- **Backend:** Render (Python web service)
- **Frontend:** Vercel (SPA rewrites configured in `frontend/vercel.json`)
- **Database:** Neon PostgreSQL

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for deployment details.

## License

Private — personal and family use.
