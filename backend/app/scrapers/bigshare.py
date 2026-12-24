"""
Bigshare Services Allotment Scraper (Production)
Website: https://ipo.bigshareonline.com/ipo_status.html
Endpoint: https://ipo.bigshareonline.com/Data.aspx/FetchIpodetails
"""
import logging
from typing import Dict, Any, List

import httpx
from bs4 import BeautifulSoup

from app.scrapers.helpers import manual_result, outcome_result

logger = logging.getLogger(__name__)

BASE_URL = "https://ipo.bigshareonline.com"
ENDPOINT_URL = f"{BASE_URL}/Data.aspx/FetchIpodetails"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    "Content-Type": "application/json; charset=utf-8",
    "Referer": f"{BASE_URL}/ipo_status.html",
    "X-Requested-With": "XMLHttpRequest",
    "Accept": "application/json, text/javascript, */*; q=0.01",
}


class BigshareScraper:
    """Production scraper for Bigshare Services IPO allotment checks."""

    async def get_active_companies(self) -> List[Dict[str, str]]:
        """Fetch the list of live companies from Bigshare's allotment page."""
        try:
            async with httpx.AsyncClient(timeout=20, follow_redirects=True) as client:
                resp = await client.get(f"{BASE_URL}/ipo_status.html", headers=HEADERS)
                soup = BeautifulSoup(resp.text, "lxml")
                sel = soup.find("select", {"id": "ddlCompany"})
                companies = []
                if sel:
                    for opt in sel.find_all("option"):
                        val = opt.get("value", "").strip()
                        text = opt.text.strip()
                        if val and val.isdigit():
                            companies.append({"id": val, "name": text})
                return companies
        except Exception as e:
            logger.error("Failed to fetch Bigshare active companies: %s", e)
            return []

    async def check(self, pan: str, company_code: str) -> Dict[str, Any]:
        """Check allotment status for a PAN on Bigshare."""
        pan_clean = pan.upper().strip()
        code_clean = str(company_code).strip()

        if not pan_clean or not code_clean:
            return manual_result("api", "Missing PAN or Company Code")

        payload = {
            "Company": code_clean,
            "SelectionType": "PN",
            "PanNo": pan_clean,
            "Applicationno": "",
            "txtcsdl": "",
            "txtDPID": "",
            "txtClId": "",
            "ddlType": "0",
            "lang": "en",
        }

        try:
            async with httpx.AsyncClient(timeout=25, follow_redirects=True) as client:
                resp = await client.post(ENDPOINT_URL, json=payload, headers=HEADERS)

                if resp.status_code == 200:
                    data = resp.json().get("d", {})
                    status_str = str(data.get("Status", "")).upper()
                    if status_str in ("NOTFOUND", "INVALID"):
                        return outcome_result(0, "api")

                    allot_str = str(data.get("ALLOTED", "0")).strip()
                    allot_shares = int(allot_str) if allot_str.isdigit() else 0
                    return outcome_result(
                        allot_shares,
                        "api",
                        applicant_name=data.get("Name"),
                        application_no=data.get("APPLICATION_NO"),
                    )

                return manual_result("api", f"Bigshare returned HTTP {resp.status_code}")

        except httpx.TimeoutException:
            return manual_result("api", "Request timed out connecting to Bigshare")
        except Exception as e:
            logger.error("Bigshare check error (%s)", type(e).__name__)
            return manual_result("api", "Unable to fetch status from Bigshare")
