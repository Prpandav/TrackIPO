# AutoIPO — IPO Allotment Tracker

> Automatically check IPO allotment status for multiple family members / PANs in one click.

## What is AutoIPO?

AutoIPO is a web application that eliminates the repetitive manual work of checking IPO allotment status across multiple PAN numbers. Add your family members' PANs once, link them to IPOs they applied for, and get allotment results in one click — with email notifications when results are ready.

## Key Features

- 🔐 **Save PANs once** — Encrypted storage, never enter again
- 👨‍👩‍👧‍👦 **Family management** — Manage multiple members under one account
- 📋 **IPO tracking** — Know which IPO is open, closing, and allotting
- ✅ **Bulk allotment check** — Check all PANs for an IPO in one click
- 📊 **Dashboard** — See all results at a glance
- 📧 **Email notifications** — Get notified when results are ready
- 📜 **History** — Full history of past allotment results
- ✏️ **Manual fallback** — Mark results manually when automation fails

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.12 + FastAPI |
| Scheduler | APScheduler (in-process) |
| Scraping | httpx + BeautifulSoup + EasyOCR |
| Database | PostgreSQL (Neon.tech) |
| ORM | SQLAlchemy + Alembic |
| Auth | JWT + bcrypt |
| Encryption | Fernet (AES-128) for PAN |
| Frontend | React 18 + Vite + TailwindCSS |
| Email | Brevo SMTP |
| Notifications | Telegram Bot API (V2) |

## Project Structure

```
AutoIPO/
├── backend/                  # Python FastAPI backend
│   ├── app/
│   │   ├── api/              # Route handlers
│   │   ├── core/             # Config, security, encryption
│   │   ├── db/               # Database models, session
│   │   ├── scrapers/         # Registrar scraper modules
│   │   ├── scheduler/        # APScheduler jobs
│   │   ├── services/         # Business logic
│   │   └── schemas/          # Pydantic request/response schemas
│   ├── alembic/              # Database migrations
│   ├── tests/                # Backend tests
│   ├── requirements.txt
│   └── main.py
├── frontend/                 # React frontend
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── api/              # API client
│   │   └── store/            # Zustand state
│   ├── package.json
│   └── vite.config.js
└── docs/                     # Project documentation
    ├── README.md             ← This file
    ├── SRS.md                # Software Requirements Specification
    ├── MODEL_CONTEXT.md      # Data models and DB schema
    ├── API_SPEC.md           # REST API specification
    ├── SCRAPER_GUIDE.md      # How scrapers work per registrar
    ├── DEPLOYMENT.md         # How to deploy (local + Render + Vercel)
    └── CHANGELOG.md          # Version history
```

## Quick Start (Local Development)

### Prerequisites
- Python 3.12+
- Node.js 18+
- Git

### Backend Setup
```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
cp .env.example .env         # Fill in your credentials
alembic upgrade head         # Run DB migrations
python main.py               # Start backend at http://localhost:8000
```

### Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env.local   # Fill in backend URL
npm run dev                  # Start frontend at http://localhost:5173
```

## Environment Variables

See `backend/.env.example` and `frontend/.env.example` for all required variables.

## Deployment

- **Backend:** Render.com (free web service)
- **Frontend:** Vercel (free)
- **Database:** Neon.tech (free PostgreSQL)

See [DEPLOYMENT.md](docs/DEPLOYMENT.md) for full instructions.

## License

Private — Personal/Family use. Not open source yet.
