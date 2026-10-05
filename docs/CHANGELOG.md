# Changelog
## AutoIPO

All notable changes to this project will be documented here.  
Format: [Version] — Date — Summary

---

## [Unreleased] — In Development

### Added
- Initial project scaffold
- Documentation: SRS, MODEL_CONTEXT, API_SPEC, SCRAPER_GUIDE, DEPLOYMENT

---

## Planned Releases

### [0.1.0] — MVP Backend Foundation
- FastAPI project setup
- PostgreSQL + SQLAlchemy + Alembic
- User auth (register, login, JWT)
- Member + PAN management (encrypted)
- IPO model + admin endpoints

### [0.2.0] — Scraper Engine
- KFintech scraper (http_post + OCR fallback)
- Link Intime scraper
- Check job system
- Allotment result storage

### [0.3.0] — Frontend
- React + Vite + Tailwind setup
- Auth pages (login, register)
- Member management page
- IPO dashboard
- Results table with real-time polling

### [0.4.0] — Notifications + Polish
- Email notifications via Brevo
- History page + CSV export
- Manual result override
- Settings page

### [0.5.0] — Deploy
- Render.com backend deployment
- Vercel frontend deployment
- UptimeRobot monitoring
- Production environment config

### [1.0.0] — Public Launch
- First public release

### [2.0.0] — V2 (Future)
- Bigshare + Cameo scrapers
- Telegram notifications
- Auto IPO discovery from NSE
- Scheduled auto-check on allotment date
- 2captcha integration
