# Deployment Guide
## TrackIPO — Local + Cloud (Free Tier)

---

## Phase 1: Local Development

### Requirements
- Python 3.12+
- Node.js 18+
- Git
- PostgreSQL database (e.g., Neon free tier)

### Backend (FastAPI)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env          # Edit with your credentials
python generate_keys.py         # Generate FERNET_KEY and JWT_SECRET_KEY
python main.py
# Backend running at http://localhost:8000
# API docs (dev only) at http://localhost:8000/docs
```

Create or promote an admin user (using `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`):
```powershell
python create_admin.py
```

> **Note:** `Base.metadata.create_all()` only runs when `ENVIRONMENT=development`. For existing production databases (Neon), apply SQL files under `backend/migrations/` explicitly before deploying schema changes.

### Frontend (React + Vite)
```powershell
cd frontend
npm install
copy .env.example .env.local    # Set VITE_API_URL and VITE_GOOGLE_CLIENT_ID
npm run dev
# Frontend running at http://localhost:5173
```

---

## Phase 2: Deploy to Free Cloud

### Step 1 — Apply Database Migrations in Neon
Run any pending SQL files under `backend/migrations/` in the **Neon SQL Editor** before deploying backend changes that reference new columns:
1. Run `backend/migrations/001_pan_hash_and_token_version.sql`
2. After deploying the backend, run:
   ```powershell
   cd backend
   python backfill_pan_hash.py --dry-run
   python backfill_pan_hash.py
   ```

### Step 2 — Deploy Backend to Render.com
1. Go to [render.com](https://render.com) → New → Web Service
2. Connect GitHub → Select your repo
3. Settings:
   - **Root directory:** `backend`
   - **Build command:** `pip install -r requirements.txt`
   - **Start command:** `python main.py`
   - **Instance type:** Free
4. Environment variables (see reference below):
   - `DATABASE_URL` — Neon PostgreSQL connection string
   - `FERNET_KEY` — PAN encryption key (also derives the `pan_hash` HMAC subkey)
   - `JWT_SECRET_KEY` — JWT signing secret
   - `JWT_EXPIRE_HOURS=720` — 30-day persistent mobile/PWA sessions
   - `ENVIRONMENT=production` — disables Swagger docs, tightens CORS, enables HSTS
   - `TRUST_PROXY_HEADERS=true` — use real client IP behind Render's proxy for rate limits
   - `FRONTEND_URL` — exact Vercel origin (no trailing slash)
   - `GOOGLE_CLIENT_ID` — Google OAuth web client ID
   - `BREVO_API_KEY` — Brevo **v3 API key** (required on Render Free Tier because outbound SMTP ports 25/465/587 are blocked)
   - `FROM_EMAIL` — verified sender email in Brevo
   - `FROM_NAME=TrackIPO`
5. In **Brevo → Settings → Security → Authorized IPs**, disable IP blocking if dynamic Render outbound IPs trigger unauthorized-IP alerts.

### Step 3 — Deploy Frontend to Vercel
1. Go to [vercel.com](https://vercel.com) → New Project
2. Import from GitHub → Select your repo
3. Settings:
   - **Root directory:** `frontend`
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
4. Environment variables:
   - `VITE_API_URL` — Render backend URL + `/api/v1`
   - `VITE_GOOGLE_CLIENT_ID` — same Google OAuth client ID as backend
5. Click **Deploy**

### Step 4 — Set Up Uptime Monitoring (Keep Render Awake)
Add an HTTP monitor hitting `https://your-app.onrender.com/health` every 5 minutes (e.g., UptimeRobot).

---

## Environment Variables Reference

### Backend (`backend/.env`)
```env
# Database
DATABASE_URL=postgresql+asyncpg://user:password@host/dbname

# Security
FERNET_KEY=your-fernet-key-here
JWT_SECRET_KEY=your-jwt-secret-key-here
JWT_ALGORITHM=HS256
JWT_EXPIRE_HOURS=720

# App
ENVIRONMENT=development
FRONTEND_URL=http://localhost:5173
TRUST_PROXY_HEADERS=false

# Email (Brevo)
# Preferred on Render/cloud free tier (HTTPS port 443; SMTP ports are blocked)
BREVO_API_KEY=
# SMTP fallback (local dev or hosts with outbound SMTP enabled)
BREVO_SMTP_HOST=smtp-relay.brevo.com
BREVO_SMTP_PORT=587
BREVO_SMTP_USER=your-brevo-login-email@example.com
BREVO_SMTP_PASSWORD=your-brevo-smtp-key
FROM_EMAIL=noreply@yourdomain.com
FROM_NAME=TrackIPO

# Admin (used by create_admin.py)
ADMIN_EMAIL=admin@youremail.com
ADMIN_PASSWORD=change-this-strong-password

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

### Frontend (`frontend/.env.local`)
```env
VITE_API_URL=http://localhost:8000/api/v1
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

---

## Generating Required Keys

```powershell
cd backend
python generate_keys.py
```

**Back up `FERNET_KEY` safely. Losing or changing it makes existing encrypted PANs unreadable and changes `pan_hash` blind indexes.**

---

## Health Check Endpoint

`GET /health` returns:
```json
{ "status": "ok" }
```
