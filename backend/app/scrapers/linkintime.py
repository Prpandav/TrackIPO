"""
MUFG Link Intime Allotment Scraper (Production)
Endpoint: https://in.mpms.mufg.com/Initial_Offer/public-issues.html

Direct API Reverse-Engineered:
1. Calls /Initial_Offer/IPO.aspx/generateToken
2. Encrypts token with AES-128-CBC (key: '8080808080808080')
3. Calls /Initial_Offer/IPO.aspx/SearchOnPan with clientid + PAN + encrypted token
4. Parses XML response (<NewDataSet>) to determine Allotted / Not Allotted / Shares
"""
import base64
import logging
import xml.etree.ElementTree as ET
from typing import Dict, Any, List

import httpx
from cryptography.hazmat.primitives import padding
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

logger = logging.getLogger(__name__)

BASE_URL = "https://in.mpms.mufg.com/Initial_Offer"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    "Content-Type": "application/json; charset=utf-8",
    "Referer": f"{BASE_URL}/public-issues.html",
    "X-Requested-With": "XMLHttpRequest",
    "Accept": "application/json, text/javascript, */*; q=0.01",
}


def _encrypt_token(raw_token: str) -> str:
    """
    Encrypts the token using Link Intime's AES-128-CBC scheme.
    Key and IV are fixed in client JS as '8080808080808080'.
    """
    key = b"8080808080808080"
    iv = b"8080808080808080"
    padder = padding.PKCS7(128).padder()
    padded_data = padder.update(raw_token.encode("utf-8")) + padder.finalize()
    cipher = Cipher(algorithms.AES(key), modes.CBC(iv))
    encryptor = cipher.encryptor()
    ct = encryptor.update(padded_data) + encryptor.finalize()
    return base64.b64encode(ct).decode("utf-8")


class LinkIntimeScraper:
    """Production scraper for MUFG Link Intime IPO allotment checks."""

    async def get_active_companies(self) -> List[Dict[str, str]]:
        """Fetch the live list of companies available for allotment check."""
        async with httpx.AsyncClient(headers=HEADERS, follow_redirects=True, timeout=20) as client:
            await client.get(f"{BASE_URL}/public-issues.html")
            resp = await client.post(f"{BASE_URL}/IPO.aspx/GetDetails", json={})
            data = resp.json().get("d", "")
            companies = []
            if data:
                try:
                    root = ET.fromstring(data)
                    for table in root.findall("Table"):
                        cid = table.findtext("company_id", "").strip()
                        cname = table.findtext("companyname", "").strip()
                        if cid and cname:
                            companies.append({"id": cid, "name": cname})
                except Exception as e:
                    logger.error(f"Failed to parse Link Intime companies XML: {e}")
            return companies

    async def check(self, pan: str, company_code: str) -> Dict[str, Any]:
        """Check allotment status for a given PAN on Link Intime."""
        pan_clean = pan.upper().strip()

        try:
            async with httpx.AsyncClient(headers=HEADERS, follow_redirects=True, timeout=25) as client:
                # Step 1: Establish session cookies
                await client.get(f"{BASE_URL}/public-issues.html")

                # Step 2: Request token
                tok_resp = await client.post(f"{BASE_URL}/IPO.aspx/generateToken", json={})
                raw_token = tok_resp.json().get("d", "")
                if not raw_token:
                    raise ValueError("Failed to obtain security token from Link Intime")

                encrypted_token = _encrypt_token(raw_token)

                # Step 3: Search on PAN
                payload = {
                    "clientid": str(company_code),
                    "PAN": pan_clean,
                    "IFSC": "",
                    "CHKVAL": "1",
                    "token": encrypted_token,
                }

                search_resp = await client.post(f"{BASE_URL}/IPO.aspx/SearchOnPan", json=payload)
                xml_data = search_resp.json().get("d", "")

                return self._parse_xml_response(xml_data)

        except Exception as e:
            logger.error(f"Link Intime check error for PAN {pan_clean[:5]}...: {e}")
            return {
                "success": False,
                "status": "manual_required",
                "lots": None,
                "shares": None,
                "method": "manual",
                "error": str(e),
            }

    def _parse_xml_response(self, xml_str: str) -> Dict[str, Any]:
        """
        Parses Link Intime NewDataSet XML:
        - If <NewDataSet /> or empty Table -> not allotted (or not applied)
        - If <ALLOT> > 0 -> allotted with shares
        """
        if not xml_str or "<NewDataSet />" in xml_str or "<NewDataSet/>" in xml_str:
            return {
                "success": True,
                "status": "not_allotted",
                "lots": 0,
                "shares": 0,
                "method": "http_post",
                "error": None,
            }

        try:
            root = ET.fromstring(xml_str)

            # Check for error table Table1
            table1 = root.find("Table1")
            if table1 is not None:
                err_msg = table1.findtext("Msg", "").strip()
                if err_msg and "invalid" in err_msg.lower():
                    return {
                        "success": True,
                        "status": "not_allotted",
                        "lots": 0,
                        "shares": 0,
                        "method": "http_post",
                        "error": None,
                    }

            tables = root.findall("Table")
            if not tables:
                return {
                    "success": True,
                    "status": "not_allotted",
                    "lots": 0,
                    "shares": 0,
                    "method": "http_post",
                    "error": None,
                }

            total_shares = 0
            applicant_name = None
            for table in tables:
                allot_text = table.findtext("ALLOT", "0").strip()
                shares = int(allot_text) if allot_text.isdigit() else 0
                total_shares += shares
                if not applicant_name:
                    applicant_name = table.findtext("NAME1", "").strip() or None

            if total_shares > 0:
                return {
                    "success": True,
                    "status": "allotted",
                    "lots": 1,
                    "shares": total_shares,
                    "applicant_name": applicant_name,
                    "method": "http_post",
                    "error": None,
                }
            else:
                return {
                    "success": True,
                    "status": "not_allotted",
                    "lots": 0,
                    "shares": 0,
                    "applicant_name": applicant_name,
                    "method": "http_post",
                    "error": None,
                }

        except Exception as e:
            logger.warning(f"Failed to parse XML response '{xml_str}': {e}")
            return {
                "success": False,
                "status": "manual_required",
                "lots": None,
                "shares": None,
                "method": "manual",
                "error": "Could not parse registrar response.",
            }
