"""
MUFG Link Intime Allotment Scraper (Production)
Endpoint: https://in.mpms.mufg.com/Initial_Offer/public-issues.html
"""
import base64
import logging
from typing import Dict, Any, List

import httpx
from cryptography.hazmat.primitives import padding
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from lxml import etree

from app.scrapers.helpers import manual_result, outcome_result

logger = logging.getLogger(__name__)

BASE_URL = "https://in.mpms.mufg.com/Initial_Offer"
MAX_XML_BYTES = 2 * 1024 * 1024  # 2 MB cap

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
    "Content-Type": "application/json; charset=utf-8",
    "Referer": f"{BASE_URL}/public-issues.html",
    "X-Requested-With": "XMLHttpRequest",
    "Accept": "application/json, text/javascript, */*; q=0.01",
}

_SAFE_XML_PARSER = etree.XMLParser(
    resolve_entities=False,
    no_network=True,
    dtd_validation=False,
    load_dtd=False,
    huge_tree=False,
)


def _parse_safe_xml(xml_str: str):
    """Parse external XML safely without DTD/entity expansion or network access."""
    if not xml_str:
        raise ValueError("Empty XML payload")
    raw_bytes = xml_str.encode("utf-8")
    if len(raw_bytes) > MAX_XML_BYTES:
        raise ValueError("XML payload exceeds size limit")
    upper_head = xml_str[:4096].upper()
    if "<!DOCTYPE" in upper_head or "<!ENTITY" in upper_head:
        raise ValueError("Disallowed XML DTD/entity declaration")
    return etree.fromstring(raw_bytes, parser=_SAFE_XML_PARSER)


def _encrypt_token(raw_token: str) -> str:
    """Encrypts the token using Link Intime's AES-128-CBC scheme (public client parameter)."""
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
                    root = _parse_safe_xml(data)
                    for table in root.findall("Table"):
                        cid = (table.findtext("company_id") or "").strip()
                        cname = (table.findtext("companyname") or "").strip()
                        if cid and cname:
                            companies.append({"id": cid, "name": cname})
                except Exception as e:
                    logger.error("Failed to parse Link Intime companies XML (%s)", type(e).__name__)
            return companies

    async def check(self, pan: str, company_code: str) -> Dict[str, Any]:
        """Check allotment status for a given PAN on Link Intime."""
        pan_clean = pan.upper().strip()

        try:
            async with httpx.AsyncClient(headers=HEADERS, follow_redirects=True, timeout=25) as client:
                await client.get(f"{BASE_URL}/public-issues.html")

                tok_resp = await client.post(f"{BASE_URL}/IPO.aspx/generateToken", json={})
                raw_token = tok_resp.json().get("d", "")
                if not raw_token:
                    raise ValueError("Failed to obtain security token from Link Intime")

                encrypted_token = _encrypt_token(raw_token)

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
            # Avoid logging PAN fragments or raw external error details
            logger.error("Link Intime check error (%s)", type(e).__name__)
            return manual_result("manual", "Unable to fetch status from Link Intime")

    def _parse_xml_response(self, xml_str: str) -> Dict[str, Any]:
        """Parse Link Intime NewDataSet XML safely."""
        if not xml_str or "<NewDataSet />" in xml_str or "<NewDataSet/>" in xml_str:
            return outcome_result(0, "http_post", include_applicant_fields=False)

        try:
            root = _parse_safe_xml(xml_str)

            table1 = root.find("Table1")
            if table1 is not None:
                err_msg = (table1.findtext("Msg") or "").strip()
                if err_msg and "invalid" in err_msg.lower():
                    return outcome_result(0, "http_post", include_applicant_fields=False)

            tables = root.findall("Table")
            if not tables:
                return outcome_result(0, "http_post", include_applicant_fields=False)

            total_shares = 0
            applicant_name = None
            for table in tables:
                allot_text = (table.findtext("ALLOT") or "0").strip()
                shares = int(allot_text) if allot_text.isdigit() else 0
                total_shares += shares
                if not applicant_name:
                    applicant_name = (table.findtext("NAME1") or "").strip() or None

            return outcome_result(total_shares, "http_post", applicant_name=applicant_name)

        except Exception as e:
            # Do not log raw XML because it can contain applicant PII
            logger.warning("Failed to parse Link Intime XML response (%s)", type(e).__name__)
            return manual_result("manual", "Could not parse registrar response.")
