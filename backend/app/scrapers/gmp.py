"""
Live IPO Grey Market Premium (GMP) scraper & matcher service.
Scrapes real-time GMP, expected listing price, and subscription data
from free Indian IPO market trackers with caching and fuzzy company matching.
Production-ready: 100% live scraped data, zero mock/fallback data, zero emojis.
"""
import asyncio
from datetime import date, datetime
import html
import logging
import re
import time
from typing import Dict, Any, Optional

import httpx
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)

# Cache duration: 30 minutes
CACHE_TTL_SECONDS = 1800
MAX_GMP_BYTES = 2 * 1024 * 1024  # 2 MB cap

EMPTY_GMP: Dict[str, Any] = {
    "price_range": None,
    "gmp": None,
    "gmp_percent": None,
    "subscription": None,
    "rating": None,
    "open_date": None,
    "close_date": None,
    "allotment_date": None,
    "listing_date": None,
}

DEFAULT_COL_MAP = {
    "name": 0,
    "gmp": 1,
    "sub": 3,
    "price": 4,
}


def _parse_ipo_date(
    raw: str,
    *,
    today: Optional[date] = None,
    _allow_search: bool = True,
) -> Optional[date]:
    """Parse common Indian IPO feed date strings into a date object."""
    if not raw:
        return None
    text = re.sub(r'\(.*?\)', '', str(raw))
    text = text.replace('*', '').strip()
    if not text or text.lower() in {"--", "-", "tba", "tbd", "na", "n/a", "none"}:
        return None

    ref = today or date.today()

    # 1. Explicit year formats
    for fmt in (
        "%d-%b-%Y", "%d %b %Y", "%d-%B-%Y", "%d %B %Y", "%d-%b-%y", "%d %b %y",
        "%b %d, %Y", "%b %d %Y", "%B %d, %Y", "%B %d %Y",
        "%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y",
    ):
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            continue

    # 2. Yearless formats (append explicit candidate years to support Feb 29 and avoid Python 3.15 warnings)
    for fmt in ("%d-%b", "%d %b", "%d-%B", "%d %B", "%b %d", "%B %d"):
        candidates = []
        for yr in (ref.year - 1, ref.year, ref.year + 1):
            try:
                candidates.append(datetime.strptime(f"{text} {yr}", f"{fmt} %Y").date())
            except ValueError:
                continue
        if candidates:
            return min(candidates, key=lambda d: abs((d - ref).days))

    # 3. Embedded day-month fallback (e.g. "Mon, 26-Dec" or "26 Dec tentative")
    if _allow_search:
        m = re.search(r'\b(\d{1,2})[\s-]+([A-Za-z]{3,9})(?:[\s,-]+(\d{2,4}))?\b', text)
        if m:
            day_s, mon_s, yr_s = m.groups()
            rebuilt = f"{day_s}-{mon_s}-{yr_s}" if yr_s else f"{day_s}-{mon_s}"
            return _parse_ipo_date(rebuilt, today=ref, _allow_search=False)

    return None


def _map_table_headers(header_texts: list[str]) -> Dict[str, int]:
    """Map normalized InvestorGain table header names to column indices."""
    col_map: Dict[str, int] = {}
    for idx, raw_header in enumerate(header_texts):
        h = re.sub(r'[^a-z0-9]+', ' ', (raw_header or "").lower()).strip()
        if not h:
            continue
        if "name" not in col_map and (h in {"name", "ipo", "ipo name", "company"} or "company" in h or "name" in h):
            col_map["name"] = idx
        elif "gmp" not in col_map and "gmp" in h:
            col_map["gmp"] = idx
        elif "sub" not in col_map and (h == "sub" or h.startswith("sub ") or "subscription" in h):
            col_map["sub"] = idx
        elif "price" not in col_map and (h == "price" or "price band" in h or "ipo price" in h):
            col_map["price"] = idx
        elif "open" not in col_map and (h == "open" or h == "open dt" or "open date" in h):
            col_map["open"] = idx
        elif "close" not in col_map and (h == "close" or h == "close dt" or "close date" in h):
            col_map["close"] = idx
        elif "allotment" not in col_map and ("boa" in h or "allotment" in h or "allot dt" in h):
            col_map["allotment"] = idx
        elif "listing" not in col_map and "est" not in h and ("listing" in h or h == "list dt"):
            col_map["listing"] = idx
    return col_map


def match_gmp_entry(
    all_gmp: Dict[str, Dict[str, Any]],
    short_name: str,
    full_name: str,
) -> Dict[str, Any]:
    """Match an IPO against a pre-fetched GMP map without network I/O."""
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
        return match_gmp_entry(all_gmp, short_name, full_name)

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

    def _get_col_text(self, cols: list, col_map: Dict[str, int], key: str) -> str:
        idx = col_map.get(key)
        if idx is None or idx >= len(cols):
            return ""
        return self._clean_cell(cols[idx].get_text(" ", strip=True))

    def _parse_investorgain_table(
        self,
        html_content: str,
        *,
        today: Optional[date] = None,
    ) -> Dict[str, Dict[str, Any]]:
        """Parse HTML table rows safely using BeautifulSoup with header-based mapping."""
        results: Dict[str, Dict[str, Any]] = {}
        soup = BeautifulSoup(html_content[:MAX_GMP_BYTES], "lxml")
        tables = soup.find_all("table") or [soup]
        ref_date = today or date.today()

        for table in tables:
            col_map = dict(DEFAULT_COL_MAP)
            using_default_map = True

            for header_row in table.find_all("tr"):
                headers = header_row.find_all("th")
                if not headers:
                    continue
                detected = _map_table_headers([th.get_text(" ", strip=True) for th in headers])
                if "name" in detected and len(detected) >= 2:
                    col_map = detected
                    using_default_map = False
                    break

            for row in table.find_all("tr"):
                cols = row.find_all("td")
                if not cols:
                    continue
                if using_default_map and len(cols) < 5:
                    continue
                if col_map["name"] >= len(cols):
                    continue

                raw_name = self._get_col_text(cols, col_map, "name")
                norm = normalize_company_name(raw_name)
                if not norm:
                    continue

                # GMP (e.g. '₹11 (6.79%)5.50 ↓ / 15 ↑' or '₹-- (0.00%)')
                gmp_raw = self._get_col_text(cols, col_map, "gmp")
                gmp_val = "0.0"
                percent_val = "0.0%"
                if gmp_raw and '--' not in gmp_raw:
                    val_m = re.search(r'₹?\s*([0-9]+(?:\.[0-9]+)?)', gmp_raw)
                    if val_m:
                        gmp_val = val_m.group(1)
                    pct_m = re.search(r'\(([^)]+)\)', gmp_raw)
                    if pct_m:
                        percent_val = pct_m.group(1).strip()

                # Subscription (e.g. '5.09x' or '25.8x')
                sub_raw = self._get_col_text(cols, col_map, "sub")
                sub_val = "--"
                if sub_raw and sub_raw != '--':
                    sub_val = (
                        sub_raw
                        if 'x' in sub_raw.lower()
                        else (f"{sub_raw}x" if re.match(r'^[0-9]+(?:\.[0-9]+)?$', sub_raw) else sub_raw)
                    )

                # IPO Price Band (e.g. '162' or '153 to 162')
                price_raw = self._get_col_text(cols, col_map, "price")
                price_clean = "Book Building"
                if price_raw and price_raw != '--':
                    p_val = price_raw.replace(' to ', ' - ').replace(' To ', ' - ')
                    price_clean = p_val if p_val.startswith('₹') else f"₹{p_val}"

                # Schedule dates (present when table headers include Open/Close/BoA Dt/Listing)
                open_dt = _parse_ipo_date(self._get_col_text(cols, col_map, "open"), today=ref_date)
                close_dt = _parse_ipo_date(self._get_col_text(cols, col_map, "close"), today=ref_date)
                if open_dt and close_dt and open_dt > close_dt:
                    open_dt = None
                    close_dt = None
                allotment_dt = _parse_ipo_date(self._get_col_text(cols, col_map, "allotment"), today=ref_date)
                listing_dt = _parse_ipo_date(self._get_col_text(cols, col_map, "listing"), today=ref_date)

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
                    "open_date": open_dt,
                    "close_date": close_dt,
                    "allotment_date": allotment_dt,
                    "listing_date": listing_dt,
                }
        return results


# Singleton instance
gmp_scraper = GmpScraper()
