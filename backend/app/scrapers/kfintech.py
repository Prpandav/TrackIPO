"""
KFintech Allotment Scraper (Production)
Endpoint: https://0uz601ms56.execute-api.ap-south-1.amazonaws.com/prod/api/query?type=pan
Website: https://ipostatus.kfintech.com/

Direct REST API Reverse-Engineered:
1. Calls AWS API Gateway endpoint with headers:
   reqparam: <PAN>
   client_id: <company_code>
2. No CAPTCHA required
3. Direct JSON response parsing for Allotted / Not Allotted / Shares
"""
import asyncio
import json
import logging
import re
from typing import Dict, Any, List

import httpx

logger = logging.getLogger(__name__)

API_URL = "https://0uz601ms56.execute-api.ap-south-1.amazonaws.com/prod/api/query?type=pan"
PORTAL_URL = "https://ipostatus.kfintech.com"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
    "Origin": "https://ipostatus.kfintech.com",
    "Referer": "https://ipostatus.kfintech.com/",
    "Access-Control-Allow-Origin": "*",
}


class KFintechScraper:
    """Production scraper for KFin Technologies (KFintech) IPO allotment checks."""

    async def get_active_companies(self) -> List[Dict[str, str]]:
        """Fetch the live list of companies available for allotment check on KFintech."""
        try:
            async with httpx.AsyncClient(headers=HEADERS, follow_redirects=True, timeout=20) as client:
                # 1. Fetch index.html to find current JS bundle filename
                resp = await client.get(f"{PORTAL_URL}/")
                js_match = re.search(r'src="(\./static/js/main\.[a-zA-Z0-9]+\.js)"', resp.text)
                if js_match:
                    js_url = f"{PORTAL_URL}/" + js_match.group(1).lstrip("./")
                else:
                    js_url = f"{PORTAL_URL}/static/js/main.4c025f52.js"

                # 2. Fetch JS bundle to extract companies JSON
                js_resp = await client.get(js_url)
                match = re.search(r'rf\s*=\s*JSON\.parse\(\'([^\']+)\'\)', js_resp.text)
                if match:
                    raw_json = match.group(1).encode().decode("unicode_escape")
                    companies = json.loads(raw_json)
                    return [{"id": str(c["clientId"]).strip(), "name": c["name"].strip()} for c in companies]

                # Fallback regex if rf structure changes
                m2 = re.search(r'\[\{"clientId"[^\]]+\]', js_resp.text)
                if m2:
                    companies = json.loads(m2.group(0))
                    return [{"id": str(c["clientId"]).strip(), "name": c["name"].strip()} for c in companies]

        except Exception as e:
            logger.error(f"Failed to fetch KFintech active companies: {e}")

        return []

    async def check(self, pan: str, company_code: str) -> Dict[str, Any]:
        """Check allotment status for a given PAN on KFintech."""
        pan_clean = pan.upper().strip()
        code_clean = str(company_code).strip()

        if not pan_clean or not code_clean:
            return {
                "success": False,
                "status": "manual_required",
                "lots": None,
                "shares": None,
                "method": "api",
                "error": "Missing PAN or Company Code",
            }

        headers = {
            **HEADERS,
            "reqparam": pan_clean,
            "client_id": code_clean,
        }

        try:
            async with httpx.AsyncClient(timeout=25, follow_redirects=True) as client:
                resp = await client.get(API_URL, headers=headers)

                # Case 1: Allotment record found (HTTP 200)
                if resp.status_code == 200:
                    try:
                        data = resp.json()
                        records = []
                        if isinstance(data, dict):
                            if "data" in data and isinstance(data["data"], list):
                                records = data["data"]
                            elif "error" in data:
                                return {
                                    "success": True,
                                    "status": "not_allotted",
                                    "lots": 0,
                                    "shares": 0,
                                    "method": "api",
                                    "error": None,
                                }
                            else:
                                records = [data]
                        elif isinstance(data, list):
                            records = data

                        if records:
                            item = records[0]
                            allot_str = str(item.get("All_Shares", "0")).strip()
                            allot_shares = int(allot_str) if allot_str.isdigit() else 0

                            if allot_shares > 0:
                                return {
                                    "success": True,
                                    "status": "allotted",
                                    "lots": 1,
                                    "shares": allot_shares,
                                    "method": "api",
                                    "applicant_name": item.get("Name"),
                                    "application_no": item.get("Appln_No"),
                                    "error": None,
                                }
                            else:
                                return {
                                    "success": True,
                                    "status": "not_allotted",
                                    "lots": 0,
                                    "shares": 0,
                                    "method": "api",
                                    "applicant_name": item.get("Name"),
                                    "application_no": item.get("Appln_No"),
                                    "error": None,
                                }
                        else:
                            return {
                                "success": True,
                                "status": "not_allotted",
                                "lots": 0,
                                "shares": 0,
                                "method": "api",
                                "error": None,
                            }
                    except Exception as parse_err:
                        logger.error(f"Error parsing KFintech 200 response: {parse_err}")

                # Case 2: Not found / not applied (HTTP 404 with {"error": "Record Not Found"})
                elif resp.status_code == 404:
                    return {
                        "success": True,
                        "status": "not_allotted",
                        "lots": 0,
                        "shares": 0,
                        "method": "api",
                        "error": None,
                    }

                # Case 3: Rate limited or server error
                elif resp.status_code in (429, 500, 502, 503, 504):
                    logger.warning(f"KFintech server error HTTP {resp.status_code}")
                    return {
                        "success": False,
                        "status": "manual_required",
                        "lots": None,
                        "shares": None,
                        "method": "api",
                        "error": f"KFintech gateway busy ({resp.status_code})",
                    }

                return {
                    "success": False,
                    "status": "manual_required",
                    "lots": None,
                    "shares": None,
                    "method": "api",
                    "error": f"Unexpected response code {resp.status_code}",
                }

        except httpx.TimeoutException:
            return {
                "success": False,
                "status": "manual_required",
                "lots": None,
                "shares": None,
                "method": "api",
                "error": "Request timed out connecting to KFintech",
            }
        except Exception as e:
            logger.error(f"KFintech check failed: {e}")
            return {
                "success": False,
                "status": "manual_required",
                "lots": None,
                "shares": None,
                "method": "api",
                "error": str(e),
            }
