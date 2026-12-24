"""
KFintech Allotment Scraper (Production)
Endpoint: https://0uz601ms56.execute-api.ap-south-1.amazonaws.com/prod/api/query?type=pan
Website: https://ipostatus.kfintech.com/
"""
import json
import logging
import re
from typing import Dict, Any, List

import httpx

from app.scrapers.helpers import manual_result, outcome_result

logger = logging.getLogger(__name__)

API_URL = "https://0uz601ms56.execute-api.ap-south-1.amazonaws.com/prod/api/query?type=pan"
PORTAL_URL = "https://ipostatus.kfintech.com"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
    "Origin": "https://ipostatus.kfintech.com",
    "Referer": "https://ipostatus.kfintech.com/",
}


def _parse_embedded_companies(raw_literal: str) -> List[Dict[str, str]]:
    """Decode KFintech's embedded JSON.parse('...') string literal safely."""
    try:
        companies = json.loads(raw_literal)
    except json.JSONDecodeError:
        unescaped = re.sub(r'\\([\'\"\\])', r'\1', raw_literal)
        companies = json.loads(unescaped)
    return [{"id": str(c["clientId"]).strip(), "name": c["name"].strip()} for c in companies]


class KFintechScraper:
    """Production scraper for KFin Technologies (KFintech) IPO allotment checks."""

    async def get_active_companies(self) -> List[Dict[str, str]]:
        """Fetch the live list of companies available for allotment check on KFintech."""
        try:
            async with httpx.AsyncClient(headers=HEADERS, follow_redirects=True, timeout=20) as client:
                resp = await client.get(f"{PORTAL_URL}/")
                js_match = re.search(r'src="(\./static/js/main\.[a-zA-Z0-9]+\.js)"', resp.text)
                if not js_match:
                    logger.warning("Could not locate KFintech main JS bundle URL")
                    return []

                js_url = f"{PORTAL_URL}/" + js_match.group(1).lstrip("./")
                js_resp = await client.get(js_url)

                match = re.search(r"rf\s*=\s*JSON\.parse\('([^']+)'\)", js_resp.text)
                if match:
                    return _parse_embedded_companies(match.group(1))

                m2 = re.search(r'\[\{"clientId"[^\]]+\]', js_resp.text)
                if m2:
                    companies = json.loads(m2.group(0))
                    return [{"id": str(c["clientId"]).strip(), "name": c["name"].strip()} for c in companies]

                logger.warning("KFintech companies array not found in bundle %s", js_url)

        except Exception as e:
            logger.error("Failed to fetch KFintech active companies: %s", e)

        return []

    async def check(self, pan: str, company_code: str) -> Dict[str, Any]:
        """Check allotment status for a given PAN on KFintech."""
        pan_clean = pan.upper().strip()
        code_clean = str(company_code).strip()

        if not pan_clean or not code_clean:
            return manual_result("api", "Missing PAN or Company Code")

        headers = {
            **HEADERS,
            "reqparam": pan_clean,
            "client_id": code_clean,
        }

        try:
            async with httpx.AsyncClient(timeout=25, follow_redirects=True) as client:
                resp = await client.get(API_URL, headers=headers)

                if resp.status_code == 200:
                    try:
                        data = resp.json()
                        records = []
                        if isinstance(data, dict):
                            if "data" in data and isinstance(data["data"], list):
                                records = data["data"]
                            elif "error" in data:
                                return outcome_result(0, "api", include_applicant_fields=False)
                            else:
                                records = [data]
                        elif isinstance(data, list):
                            records = data

                        if records:
                            item = records[0]
                            allot_str = str(item.get("All_Shares", "0")).strip()
                            allot_shares = int(allot_str) if allot_str.isdigit() else 0
                            return outcome_result(
                                allot_shares,
                                "api",
                                applicant_name=item.get("Name"),
                                application_no=item.get("Appln_No"),
                            )

                        return outcome_result(0, "api", include_applicant_fields=False)
                    except Exception as parse_err:
                        logger.error("Error parsing KFintech 200 response: %s", parse_err)

                elif resp.status_code == 404:
                    return outcome_result(0, "api", include_applicant_fields=False)

                elif resp.status_code in (429, 500, 502, 503, 504):
                    logger.warning("KFintech server error HTTP %d", resp.status_code)
                    return manual_result("api", f"KFintech gateway busy ({resp.status_code})")

                return manual_result("api", f"Unexpected response code {resp.status_code}")

        except httpx.TimeoutException:
            return manual_result("api", "Request timed out connecting to KFintech")
        except Exception as e:
            logger.error("KFintech check failed (%s)", type(e).__name__)
            return manual_result("api", "Unable to fetch status from KFintech")
