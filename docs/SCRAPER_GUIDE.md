# Scraper Guide — Registrar & Market Feed Modules
## TrackIPO

---

## Overview

TrackIPO discovers active IPOs and checks allotment status through modules under `backend/app/scrapers/`.

### Active Modules

| Module | Source | Purpose |
|---|---|---|
| `kfintech.py` | KFin Technologies (`ipostatus.kfintech.com`) | Active company discovery + direct API allotment check |
| `linkintime.py` | MUFG Link Intime (`in.mpms.mufg.com/Initial_Offer/public-issues.html`) | Active company discovery + hardened XML allotment check |
| `bigshare.py` | Bigshare Services (`ipo.bigshareonline.com/ipo_status.html`) | Active company discovery + JSON API allotment check |
| `gmp.py` | InvestorGain live IPO GMP table | 30-minute cached GMP, price band, subscription, and schedule dates |
| `helpers.py` | Shared | Standardized result builders (`outcome_result`, `manual_result`) |
| `__init__.py` | Registry | `get_scraper(registrar)` lookup map |

---

## Standardized Allotment Result

Every registrar scraper returns a consistent dict:

```python
{
    "success": True,  # or False when falling back to manual
    "status": "allotted",  # allotted | not_allotted | manual_required | failed
    "lots": 1,             # int or None
    "shares": 30,          # int or None
    "method": "http_post", # http_post | manual
    "error": None,         # user-safe error string or None
}
```

When an automated lookup fails or returns an unexpected format, the scraper falls back safely to `manual_required` so users can check on the registrar portal and record the outcome manually.

---

## Registrar Notes

### KFintech (`kfintech.py`)
- Discovers active IPOs by decoding the embedded company JSON literal on `https://ipostatus.kfintech.com`.
- Queries KFintech's JSON API (`https://0uz601ms56.execute-api.ap-south-1.amazonaws.com/prod/api/query?type=pan`) by `company_code` and PAN.
- Scheduled sync excludes NCD issues and caps initial batch size at 15.

### MUFG Link Intime (`linkintime.py`)
- Queries `https://in.mpms.mufg.com/Initial_Offer/public-issues.html` endpoints.
- Uses a hardened `lxml.etree.XMLParser` (`resolve_entities=False`, `no_network=True`, `dtd_validation=False`, `load_dtd=False`, `huge_tree=False`) with a 2 MB payload cap to block XXE/entity expansion attacks.

### Bigshare (`bigshare.py`)
- Parses active IPO options from `#ddlCompany` on `https://ipo.bigshareonline.com/ipo_status.html`.
- Posts JSON requests to `https://ipo.bigshareonline.com/Data.aspx/FetchIpodetails`.

---

## Market Feed & Schedule Dates (`gmp.py`)

- Fetches InvestorGain's live IPO GMP table with a 2 MB cap and 30-minute in-memory cache guarded by `asyncio.Lock`.
- Parses rows using BeautifulSoup (`lxml`) with dynamic header-based column mapping (`Open`, `Close`, `BoA Dt`, `Listing` — ignoring `Est Listing` — plus `Name`, `GMP`, `Sub`, `Price`), falling back to positional indices when headers are absent.
- `_parse_ipo_date()` handles explicit-year formats, yearless formats with closest-year Dec/Jan rollover and leap-day handling, footnotes, and blank/TBA markers, and clears inverted `open_date > close_date` pairs.
- `match_gmp_entry()` performs pure in-memory normalized matching so `sync_registrar_companies()` never performs network I/O while holding a DB session.

---

## Adding a New Registrar

1. Create `backend/app/scrapers/<registrar_name>.py` exposing `get_active_companies()` and `async def check(pan: str, company_code: str) -> dict`.
2. Register it in `backend/app/scrapers/__init__.py` (`_SCRAPERS`).
3. Add the key to `REGISTRAR_SYNC_TARGETS` in `backend/app/scheduler/jobs.py` and schema allowlists in `backend/app/schemas/admin.py`.
4. Add offline unit tests using mocked/sample responses under `backend/tests/`.

---

## Testing

Do not hit live registrar portals in CI. Run the offline unit test suite from `backend/`:

```powershell
python -m unittest discover -s tests -v
```
