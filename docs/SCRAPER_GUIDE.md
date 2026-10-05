# Scraper Guide — Registrar Allotment Check Modules
## AutoIPO

**Version:** 1.0  
**Date:** October 2026

---

## Overview

AutoIPO checks IPO allotment by scraping official registrar websites. Each registrar has its own module under `backend/app/scrapers/`.

### Supported Registrars

| Module | Registrar | Website | V1 Status |
|---|---|---|---|
| `kfintech.py` | KFintech | ipostatus.kfintech.com | ✅ Built |
| `linkintime.py` | Link Intime (MUFG) | linkintime.co.in | ✅ Built |
| `bigshare.py` | Bigshare Services | bigshareonline.com | 🔜 V2 |
| `cameo.py` | Cameo Corporate | cameoind.com | 🔜 V2 |

---

## Scraper Strategy (All Registrars)

Each scraper follows this attempt order:

```
1. ATTEMPT: Direct HTTP POST (no CAPTCHA needed)
   → Use httpx to call the registrar's backend API directly
   → Skip the HTML page entirely
   → If response contains allotment data → SUCCESS ✅

2. ATTEMPT: CAPTCHA Download + OCR
   → Load the page (httpx), find CAPTCHA image URL
   → Download CAPTCHA image
   → Run EasyOCR to read text
   → Submit form with OCR answer
   → If response contains allotment data → SUCCESS ✅
   → If OCR answer wrong → retry with new CAPTCHA (max 3 tries)

3. FALLBACK: Mark as Manual Required
   → Store status = 'manual_required'
   → Store registrar_url for user to check manually
   → Return error info for logging
```

---

## Result Parsing

All scrapers return a standardized dict:

```python
{
    "success": True/False,
    "status": "allotted" | "not_allotted" | "manual_required" | "failed",
    "lots": 1,           # int or None
    "shares": 35,        # int or None
    "method": "http_post" | "ocr" | "manual",
    "raw_response": "...",  # for debugging
    "error": None | "error message"
}
```

---

## KFintech Scraper

**Website:** https://ipostatus.kfintech.com/ipostatus

**Input:** PAN number only (no application number needed)

**Steps to investigate before building:**
1. Open KFintech IPO status page in browser
2. Open DevTools → Network tab
3. Select an IPO from dropdown
4. Enter a PAN and solve CAPTCHA
5. Click Submit
6. Observe the POST request in Network tab — note: URL, headers, form data, response format

**Known form fields (typical):**
- `CompanyCode` — IPO-specific code (admin must store per IPO)
- `PanNo` — PAN number
- `CaptchaText` — CAPTCHA answer
- `captcha_hidden` — hidden field with CAPTCHA session token

**Expected response pattern:**
- HTML response containing allotment table
- Parse with BeautifulSoup for allotment status text

**Fallback URL:** `https://ipostatus.kfintech.com/ipostatus`

---

## Link Intime Scraper

**Website:** https://linkintime.co.in/MUFG/public-issues/

**Input:** PAN number only

**Known approach:** Similar POST form to KFintech. Different field names.
- CAPTCHA is simpler (arithmetic or basic distorted text)
- OCR success rate potentially higher

**Fallback URL:** `https://linkintime.co.in/MUFG/public-issues/`

---

## CAPTCHA Handling

### EasyOCR Setup
```python
import easyocr
reader = easyocr.Reader(['en'])  # English only

def solve_captcha_image(image_bytes: bytes) -> str:
    result = reader.readtext(image_bytes, detail=0)
    text = ''.join(result).strip().replace(' ', '')
    return text
```

**Accuracy notes:**
- Simple numeric CAPTCHAs: ~70% accuracy
- Distorted text: ~40-55% accuracy
- Strategy: Retry with new CAPTCHA image if submission fails (new CAPTCHA loads on each page visit)

### When to add 2captcha (V2)
When OCR accuracy causes too many manual fallbacks, integrate 2captcha:
```python
# V2 — add to requirements when ready
# pip install 2captcha-python
from twocaptcha import TwoCaptcha
solver = TwoCaptcha(api_key)
result = solver.normal(captcha_image_path)
```

---

## Anti-Detection Headers

Always send realistic browser headers with httpx requests:

```python
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
    "Accept-Encoding": "gzip, deflate, br",
    "Connection": "keep-alive",
    "Referer": "<registrar base URL>",
}
```

---

## Rate Limiting & Delays

- Add `2–5 second random delay` between consecutive PAN checks for the same registrar
- Never check more than 1 PAN per registrar at the same time (sequential, not parallel)
- If registrar returns `429` or blocks IP → back off for 10 minutes

```python
import asyncio, random

async def rate_limited_check(pan: str):
    await asyncio.sleep(random.uniform(2, 5))
    return await check_pan(pan)
```

---

## Adding a New Registrar

To add a new registrar scraper:

1. Create `backend/app/scrapers/<registrar_name>.py`
2. Implement `async def check(pan: str, company_code: str) -> dict`
3. Return the standardized result dict (see above)
4. Register in `backend/app/scrapers/__init__.py`
5. Add registrar to `REGISTRAR_ENUM` in models
6. Add test in `backend/tests/scrapers/test_<registrar_name>.py`

---

## Testing Scrapers

**Important:** Do not test scrapers against real registrar sites in CI/CD.  
Use recorded HTTP responses (VCR cassettes) for unit tests.

For manual testing:
```bash
cd backend
python -m app.scrapers.kfintech --pan ABCDE1234F --company-code XYZ001
```

This should print the result dict without affecting the database.
