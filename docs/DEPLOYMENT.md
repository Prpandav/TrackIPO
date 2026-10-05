# Deployment Guide
## AutoIPO — Local + Cloud (Free Tier)

---

## Phase 1: Local Development

### Requirements
- Python 3.12+
- Node.js 18+
- Git

### Backend (FastAPI)
```bash
cd D:\Python\AutoIPO\backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env        # Edit with your credentials
alembic upgrade head
python main.py
# Backend running at http://localhost:8000
# API docs at http://localhost:8000/docs
```

### Frontend (React)
```bash
cd D:\Python\AutoIPO\frontend
npm install
copy .env.example .env.local  # Set VITE_API_URL=http://localhost:8000/api/v1
npm run dev
# Frontend running at http://localhost:5173
```

---

## Phase 2: Deploy to Free Cloud

### Step 1 — Push code to GitHub
```bash
cd D:\Python\AutoIPO
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/autoipo.git
git push -u origin main
```

### Step 2 — Deploy Backend to Render.com

1. Go to [render.com](https://render.com) → New → Web Service
2. Connect GitHub → Select `autoipo` repo
3. Settings:
   - **Root directory:** `backend`
   - **Build command:** `pip install -r requirements.txt`
   - **Start command:** `python main.py`
   - **Instance type:** Free
4. Environment variables (add all from `.env.example`):
   - `DATABASE_URL` — your Neon.tech connection string
   - `FERNET_KEY` — generate with `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`
   - `JWT_SECRET_KEY` — generate with `python -c "import secrets; print(secrets.token_hex(32))"`
   - `BREVO_SMTP_HOST`, `BREVO_SMTP_PORT`, `BREVO_SMTP_USER`, `BREVO_SMTP_PASSWORD`
   - `FRONTEND_URL` — your Vercel URL (add after step 3)
5. Click **Deploy**

### Step 3 — Deploy Frontend to Vercel

1. Go to [vercel.com](https://vercel.com) → New Project
2. Import from GitHub → Select `autoipo` repo
3. Settings:
   - **Root directory:** `frontend`
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
4. Environment variables:
   - `VITE_API_URL` — your Render backend URL + `/api/v1`
5. Click **Deploy**

### Step 4 — Set Up UptimeRobot (Keep Render Awake)

1. Go to [uptimerobot.com](https://uptimerobot.com) → Add Monitor
2. Monitor type: HTTP(s)
3. URL: `https://your-app.onrender.com/health`
4. Interval: Every 5 minutes
5. Click **Save**

This pings your backend every 5 minutes so Render's free tier never spins down.

### Step 5 — Update CORS in backend

Add your Vercel frontend URL to `FRONTEND_URL` in Render environment variables so the frontend can call the API.

---

## Environment Variables Reference

### Backend `.env`
```env
# Database
DATABASE_URL=postgresql+asyncpg://user:pass@host/dbname

# Security
FERNET_KEY=your-fernet-key-here
JWT_SECRET_KEY=your-jwt-secret-here
JWT_ALGORITHM=HS256
JWT_EXPIRE_HOURS=24

# App
ENVIRONMENT=development   # or production
FRONTEND_URL=http://localhost:5173

# Email (Brevo)
BREVO_SMTP_HOST=smtp-relay.brevo.com
BREVO_SMTP_PORT=587
BREVO_SMTP_USER=your@email.com
BREVO_SMTP_PASSWORD=your-brevo-smtp-key
FROM_EMAIL=noreply@yourdomain.com
FROM_NAME=AutoIPO

# Admin
ADMIN_EMAIL=admin@youremail.com
ADMIN_PASSWORD=strong-admin-password

# Optional (V2)
TELEGRAM_BOT_TOKEN=
TWOCAPTCHA_API_KEY=
```

### Frontend `.env.local`
```env
VITE_API_URL=http://localhost:8000/api/v1
```

---

## Generating Required Keys

```bash
# Fernet key for PAN encryption
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"

# JWT secret key
python -c "import secrets; print(secrets.token_hex(32))"
```

**Save these somewhere safe. If you lose the FERNET_KEY, all stored PANs become unreadable.**

---

## Health Check Endpoint

The backend exposes `GET /health` that returns:
```json
{ "status": "ok", "environment": "production" }
```

UptimeRobot hits this every 5 minutes to keep Render awake.

---

## Phase 3: When Free Tier Is Not Enough

When you need more reliability or users grow, migrate backend to a VPS:

**Recommended:** Hetzner CX22 (~\$4/month, 2 vCPU, 4GB RAM)

```bash
# On VPS (Ubuntu 22.04)
apt update && apt install python3.12 python3-pip git nginx -y
git clone https://github.com/yourusername/autoipo.git
cd autoipo/backend
pip install -r requirements.txt
# Use systemd service for auto-restart
# Use nginx as reverse proxy with SSL (certbot free)
```
