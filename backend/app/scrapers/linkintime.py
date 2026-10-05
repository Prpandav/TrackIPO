"""
Link Intime (MUFG) Allotment Scraper
Website: https://linkintime.co.in/initial_offer/public-issues.html

Strategy:
1. Direct API / POST simulation with session cookies
2. OCR-based CAPTCHA fallback if image challenge present
3. Fallback to manual_required
"""
import asyncio
import logging
import random
from typing import Dict, Any

import httpx
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    "Accept": "application/json, text/javascript, */*; q=0.01",
    "Accept-Language": "en-IN,en;q=0.9",
    "Referer": "https://linkintime.co.in/initial_offer/public-issues.html",
    "X-Requested-With": "XMLHttpRequest",
}

BASE_URL = "https://linkintime.co.in"


class LinkIntimeScraper:
    """
    Scraper for Link Intime IPO allotment status.
    Uses Direct API requests or form simulation with fallback to manual.
    """

    async def check(self, pan: str, company_code: str) -> Dict[str, Any]:
        """Check allotment status for a given PAN on Link Intime."""

        # Attempt 1: Direct API endpoint check
        try:
            result = await self._try_direct_request(pan, company_code)
            if result.get("success"):
                return result
        except Exception as e:
            logger.debug(f"Link Intime direct request failed: {e}")

        # Attempt 2: OCR Fallback if form has image CAPTCHA
        for attempt in range(2):
            try:
                result = await self._try_with_ocr(pan, company_code)
                if result.get("success"):
                    return result
                await asyncio.sleep(random.uniform(1.5, 3.0))
            except Exception as e:
                logger.debug(f"Link Intime OCR attempt {attempt + 1} failed: {e}")

        # Final Fallback
        return {
            "success": False,
            "status": "manual_required",
            "lots": None,
            "shares": None,
            "method": "manual",
            "error": "Automated verification pending. Please verify via Link Intime portal.",
        }

    async def _try_direct_request(self, pan: str, company_code: str) -> Dict[str, Any]:
        """
        Attempts direct endpoint call.
        Link Intime frequently updates their AJAX endpoints for public issues.
        """
        async with httpx.AsyncClient(headers=HEADERS, timeout=15, follow_redirects=True) as client:
            # Fetch base page to establish session & cookies
            resp = await client.get(f"{BASE_URL}/initial_offer/public-issues.html")
            resp.raise_for_status()

            payload = {
                "clientid": company_code,
                "PAN": pan.upper().strip(),
                "txt_pan": pan.upper().strip(),
            }

            # Common Link Intime endpoint pattern
            api_url = f"{BASE_URL}/IPO/SearchOnPan"
            check_resp = await client.post(api_url, data=payload)

            if check_resp.status_code == 200:
                return self._parse_response(check_resp.text)
            
            return {"success": False}

    async def _try_with_ocr(self, pan: str, company_code: str) -> Dict[str, Any]:
        """Attempt reading captcha using OCR if required."""
        try:
            import easyocr
        except ImportError:
            raise RuntimeError("easyocr not installed.")

        async with httpx.AsyncClient(headers=HEADERS, timeout=25, follow_redirects=True) as client:
            resp = await client.get(f"{BASE_URL}/initial_offer/public-issues.html")
            soup = BeautifulSoup(resp.text, "lxml")

            captcha_img = soup.find("img", {"id": "imgCaptcha"}) or soup.find("img", {"class": "captcha-img"})
            if not captcha_img or not captcha_img.get("src"):
                raise ValueError("Captcha image not located on Link Intime page")

            src = captcha_img["src"]
            captcha_url = src if src.startswith("http") else f"{BASE_URL}/{src.lstrip('/')}"
            c_resp = await client.get(captcha_url)
            
            reader = easyocr.Reader(["en"], gpu=False, verbose=False)
            ocr_res = reader.readtext(c_resp.content, detail=0)
            captcha_text = "".join(ocr_res).strip().replace(" ", "")

            payload = {
                "clientid": company_code,
                "PAN": pan.upper().strip(),
                "captcha": captcha_text,
            }

            post_resp = await client.post(f"{BASE_URL}/IPO/SearchOnPan", data=payload)
            return self._parse_response(post_resp.text)

    def _parse_response(self, text: str) -> Dict[str, Any]:
        """Parse JSON or HTML response from Link Intime."""
        content = text.lower()
        if "allotted" in content and "not allotted" not in content:
            return {
                "success": True,
                "status": "allotted",
                "lots": 1,
                "shares": None,
                "method": "http_post",
                "error": None,
            }
        elif "not allotted" in content or "no record found" in content or "zero" in content:
            return {
                "success": True,
                "status": "not_allotted",
                "lots": 0,
                "shares": 0,
                "method": "http_post",
                "error": None,
            }
        
        return {
            "success": False,
            "status": "manual_required",
            "lots": None,
            "shares": None,
            "method": "manual",
            "error": "Unrecognized response content.",
        }
