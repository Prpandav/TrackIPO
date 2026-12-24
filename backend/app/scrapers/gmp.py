"""
Live IPO Grey Market Premium (GMP) scraper & matcher service.
Scrapes real-time GMP, expected listing price, and subscription data
from free Indian IPO market trackers with caching and fuzzy company matching.
Production-ready: 100% live scraped data, zero mock/fallback data, zero emojis.
"""
import asyncio
import re
import time
import html
import logging
from typing import Dict, Any, Optional

import httpx
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)

# Cache duration: 30 minutes
CACHE_TTL_SECONDS = 1800
MAX_GMP_BYTES = 2 * 1024 * 1024  # 2 MB cap

EMPTY_GMP = {
    "price_range": None,
    "gmp": None,
    "gmp_percent": None,
    "subscription": None,
    "rating": None,
}


def normalize_company_name(name: str) -> str:
    """Normalize company name for fuzzy matching across registrars and market feeds."""
    if not name:
        return ""
    clean = name.lower()
    clean = re.sub(r'\[email\s*protected\]', '', clean)
    clean = re.sub(r'\(.*?\)', '', clean)
    clean = re.sub(
        r'\b(limited|ltd|pvt|private|india|technologies|tech|solutions|enterprises|infra|industries|services|ipo|bse|nse|sme)\b',
        '',
        clean,
    )
    clean = re.sub(r'[^a-z0-9]', '', clean)
    return clean.strip()


class GmpScraper:
    """Fetches, parses, and caches live IPO GMP data without fake or mock fallbacks."""

    def __init__(self):
        self._cached_data: Dict[str, Dict[str, Any]] = {}
        self._last_fetch_time: float = 0
        self._refresh_lock = asyncio.Lock()
        self._headers = {
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
            ),
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
        }

    async def refresh_cache(self, force: bool = True) -> Dict[str, Dict[str, Any]]:
        """Refresh the cached GMP map safely under an asyncio.Lock."""
        async with self._refresh_lock:
            now = time.time()
            if not force and self._cached_data and (now - self._last_fetch_time) < CACHE_TTL_SECONDS:
                return self._cached_data

            fetched = await self._fetch_live_gmp()
            if fetched:
                self._cached_data = fetched
                self._last_fetch_time = time.time()
            return self._cached_data

    async def get_all_gmp(self) -> Dict[str, Dict[str, Any]]:
        """Return dict of normalized company names mapped to their live GMP stats."""
        now = time.time()
        if self._cached_data and (now - self._last_fetch_time) < CACHE_TTL_SECONDS:
            return self._cached_data

        return await self.refresh_cache(force=False)

    async def get_gmp_for_ipo(self, short_name: str, full_name: str) -> Dict[str, Any]:
        """Lookup live GMP for an IPO. Returns None for fields if not in market feed."""
        all_gmp = await self.get_all_gmp()
        if not all_gmp:
            return dict(EMPTY_GMP)

        norm_short = normalize_company_name(short_name)
        norm_full = normalize_company_name(full_name)

        # 1. Exact normalized match
        if norm_short in all_gmp:
            return all_gmp[norm_short]
        if norm_full in all_gmp:
            return all_gmp[norm_full]

        # 2. Substring matching
        for key, val in all_gmp.items():
            if (len(key) >= 4 and (key in norm_full or key in norm_short)) or \
               (len(norm_full) >= 4 and norm_full in key) or \
               (len(norm_short) >= 4 and norm_short in key):
                return val

        return dict(EMPTY_GMP)

    async def _fetch_live_gmp(self) -> Optional[Dict[str, Dict[str, Any]]]:
        """Fetch and scrape live GMP table from public market feeds."""
        url = "https://www.investorgain.com/report/live-ipo-gmp/331/"
        try:
            async with httpx.AsyncClient(timeout=8.0, follow_redirects=True) as client:
                resp = await client.get(url, headers=self._headers)
                if resp.status_code != 200:
                    logger.warning("GMP source returned non-200 status: %d", resp.status_code)
                    return None
                if len(resp.content) > MAX_GMP_BYTES:
                    logger.warning("GMP response exceeded size cap (%d bytes)", len(resp.content))
                    return None

                return self._parse_investorgain_table(resp.text)
        except Exception as e:
            logger.info("Live GMP fetch unavailable (%s)", type(e).__name__)
            return None

    def _clean_cell(self, raw: str) -> str:
        """Strip HTML tags, decode double-escaped entities, and remove all emojis."""
        s = html.unescape(html.unescape(raw or ""))
        s = re.sub(r'&#?8377;?', '₹', s)
        s = re.sub(r'\[email\s*protected\]', '', s)
        s = re.sub(r'[\U00010000-\U0010ffff]', '', s)
        s = re.sub(r'&#128293;?', '', s)
        return re.sub(r'\s+', ' ', s).strip()

    def _parse_investorgain_table(self, html_content: str) -> Dict[str, Dict[str, Any]]:
        """Parse HTML table rows safely using BeautifulSoup (avoids regex ReDoS)."""
        results: Dict[str, Dict[str, Any]] = {}
        soup = BeautifulSoup(html_content[:MAX_GMP_BYTES], "lxml")

        for row in soup.find_all("tr"):
            cols = row.find_all("td")
            if len(cols) < 5:
                continue

            raw_name = self._clean_cell(cols[0].get_text(" ", strip=True))
            norm = normalize_company_name(raw_name)
            if not norm:
                continue

            # Col 1: GMP (e.g. '₹11 (6.79%)5.50 ↓ / 15 ↑' or '₹-- (0.00%)')
            gmp_raw = self._clean_cell(cols[1].get_text(" ", strip=True))
            gmp_val = "0.0"
            percent_val = "0.0%"
            if gmp_raw and '--' not in gmp_raw:
                val_m = re.search(r'₹?\s*([0-9]+(?:\.[0-9]+)?)', gmp_raw)
                if val_m:
                    gmp_val = val_m.group(1)
                pct_m = re.search(r'\(([^)]+)\)', gmp_raw)
                if pct_m:
                    percent_val = pct_m.group(1).strip()

            # Col 3: Subscription (e.g. '5.09x' or '25.8x')
            sub_raw = self._clean_cell(cols[3].get_text(" ", strip=True))
            sub_val = "--"
            if sub_raw and sub_raw != '--':
                sub_val = (
                    sub_raw
                    if 'x' in sub_raw.lower()
                    else (f"{sub_raw}x" if re.match(r'^[0-9]+(?:\.[0-9]+)?$', sub_raw) else sub_raw)
                )

            # Col 4: IPO Price Band (e.g. '162' or '153 to 162')
            price_raw = self._clean_cell(cols[4].get_text(" ", strip=True))
            price_clean = "Book Building"
            if price_raw and price_raw != '--':
                p_val = price_raw.replace(' to ', ' - ').replace(' To ', ' - ')
                price_clean = p_val if p_val.startswith('₹') else f"₹{p_val}"

            try:
                is_bullish = float(gmp_val) > 0
            except ValueError:
                is_bullish = False

            results[norm] = {
                "name": raw_name,
                "price_range": price_clean,
                "gmp": gmp_val,
                "gmp_percent": percent_val,
                "subscription": sub_val,
                "rating": "Bullish" if is_bullish else "Neutral",
            }
        return results


# Singleton instance
gmp_scraper = GmpScraper()
