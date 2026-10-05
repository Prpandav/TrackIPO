"""
KFintech Allotment Scraper
Website: https://ipostatus.kfintech.com/ipostatus

Strategy:
1. Try direct HTTP POST (bypass CAPTCHA layer)
2. If fails, download CAPTCHA image + OCR → retry
3. If still fails → return manual_required
"""
import asyncio
import random
import logging
from io import BytesIO

import httpx
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
    "Referer": "https://ipostatus.kfintech.com/",
}

BASE_URL = "https://ipostatus.kfintech.com"


class KFintechScraper:
    """
    Scraper for KFintech IPO allotment status.
    
    NOTE: This scraper needs to be calibrated by inspecting
    the actual KFintech network requests using browser DevTools.
    The form field names and endpoints below are placeholders —
    update them by inspecting a real submission at ipostatus.kfintech.com
    """

    async def check(self, pan: str, company_code: str) -> dict:
        """Check allotment status for a PAN on KFintech."""

        # Attempt 1: Direct POST (CAPTCHA bypass)
        try:
            result = await self._try_direct_post(pan, company_code)
            if result["success"]:
                return result
        except Exception as e:
            logger.debug(f"KFintech direct POST failed: {e}")

        # Attempt 2: OCR-based CAPTCHA solving (retry 3 times)
        for attempt in range(3):
            try:
                result = await self._try_with_ocr(pan, company_code)
                if result["success"]:
                    return result
                await asyncio.sleep(random.uniform(1, 3))
            except Exception as e:
                logger.debug(f"KFintech OCR attempt {attempt + 1} failed: {e}")

        # Fallback: manual required
        return {
            "success": False,
            "status": "manual_required",
            "lots": None,
            "shares": None,
            "method": "manual",
            "error": "All automated attempts failed. Please check manually.",
        }

    async def _try_direct_post(self, pan: str, company_code: str) -> dict:
        """
        Try to submit form data directly without solving CAPTCHA.
        
        TODO: Inspect KFintech's actual POST endpoint and form fields
        using browser DevTools → Network tab → Submit form → copy as cURL
        Then update the URL and form_data below.
        """
        async with httpx.AsyncClient(headers=HEADERS, timeout=15, follow_redirects=True) as client:
            # Step 1: Get the page to obtain session cookies + hidden fields
            page_resp = await client.get(f"{BASE_URL}/ipostatus")
            page_resp.raise_for_status()

            soup = BeautifulSoup(page_resp.text, "lxml")

            # Extract hidden form fields (update field names after inspection)
            # Example: __VIEWSTATE, __EVENTVALIDATION, etc.
            hidden_fields = {}
            for inp in soup.find_all("input", {"type": "hidden"}):
                name = inp.get("name")
                value = inp.get("value", "")
                if name:
                    hidden_fields[name] = value

            # Step 2: Submit without CAPTCHA
            # TODO: Update these field names after inspecting the actual form
            form_data = {
                **hidden_fields,
                "CompanyCode": company_code,   # Update field name
                "PanNo": pan,                  # Update field name
                "CaptchaText": "",             # Try empty first
            }

            resp = await client.post(f"{BASE_URL}/ipostatus", data=form_data)
            return self._parse_response(resp.text)

    async def _try_with_ocr(self, pan: str, company_code: str) -> dict:
        """
        Load CAPTCHA image, solve with EasyOCR, then submit.
        
        TODO: Update CAPTCHA image selector after inspecting the page.
        """
        try:
            import easyocr
        except ImportError:
            raise RuntimeError("easyocr not installed. Run: pip install easyocr")

        async with httpx.AsyncClient(headers=HEADERS, timeout=30, follow_redirects=True) as client:
            # Load page
            page_resp = await client.get(f"{BASE_URL}/ipostatus")
            soup = BeautifulSoup(page_resp.text, "lxml")

            # TODO: Find the CAPTCHA image tag — update selector after inspection
            # Example: captcha_img = soup.find("img", {"id": "imgCaptcha"})
            captcha_img = soup.find("img", {"id": "imgCaptcha"})
            if not captcha_img:
                raise ValueError("CAPTCHA image not found on page")

            captcha_url = BASE_URL + captcha_img["src"]
            captcha_resp = await client.get(captcha_url)
            captcha_bytes = captcha_resp.content

            # Solve with OCR
            reader = easyocr.Reader(["en"], gpu=False, verbose=False)
            ocr_results = reader.readtext(captcha_bytes, detail=0)
            captcha_text = "".join(ocr_results).strip().replace(" ", "")

            if not captcha_text:
                raise ValueError("OCR could not read CAPTCHA")

            # Extract hidden fields
            hidden_fields = {}
            for inp in soup.find_all("input", {"type": "hidden"}):
                name = inp.get("name")
                if name:
                    hidden_fields[name] = inp.get("value", "")

            # Submit with OCR answer
            form_data = {
                **hidden_fields,
                "CompanyCode": company_code,
                "PanNo": pan,
                "CaptchaText": captcha_text,
            }
            resp = await client.post(f"{BASE_URL}/ipostatus", data=form_data)
            return self._parse_response(resp.text)

    def _parse_response(self, html: str) -> dict:
        """
        Parse the HTML response to extract allotment status.
        
        TODO: Inspect actual KFintech response HTML to find the right selectors.
        Look for text like "Allotted", "Not Allotted", number of shares, etc.
        """
        soup = BeautifulSoup(html, "lxml")
        page_text = soup.get_text().lower()

        # Common patterns in KFintech responses — update after actual inspection
        if "allotted" in page_text and "not allotted" not in page_text:
            # Try to extract lot count
            lots = None
            shares = None
            # TODO: Add specific table/div parsing for lot/share count

            return {
                "success": True,
                "status": "allotted",
                "lots": lots,
                "shares": shares,
                "method": "http_post",
                "error": None,
            }
        elif "not allotted" in page_text or "not eligible" in page_text:
            return {
                "success": True,
                "status": "not_allotted",
                "lots": None,
                "shares": None,
                "method": "http_post",
                "error": None,
            }
        elif "invalid" in page_text or "error" in page_text:
            return {
                "success": False,
                "status": "failed",
                "lots": None,
                "shares": None,
                "method": "http_post",
                "error": "Invalid response or wrong CAPTCHA",
            }
        else:
            return {
                "success": False,
                "status": "manual_required",
                "lots": None,
                "shares": None,
                "method": "http_post",
                "error": "Could not parse response — manual check needed",
            }
