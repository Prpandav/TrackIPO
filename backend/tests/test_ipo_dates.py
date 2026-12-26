"""
Offline unit tests for InvestorGain IPO date parsing, lifecycle status derivation,
and registrar sync schedule updates.
Run from backend/: python -m unittest discover -s tests -v
"""
import asyncio
import os
import sys
import unittest
from datetime import date
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

BACKEND_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

from cryptography.fernet import Fernet

os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://test:test@localhost:5432/testdb")
os.environ.setdefault("FERNET_KEY", Fernet.generate_key().decode())
os.environ.setdefault("JWT_SECRET_KEY", "test-jwt-secret-key-for-unit-tests-only-1234567890")
os.environ.setdefault("ENVIRONMENT", "production")
os.environ.setdefault("FRONTEND_URL", "https://trackipo.example.com")
os.environ.setdefault("GOOGLE_CLIENT_ID", "test-client.apps.googleusercontent.com")

from app.db.models import IPO
from app.scheduler.jobs import derive_ipo_status, sync_registrar_companies
from app.scrapers.gmp import GmpScraper, _parse_ipo_date, match_gmp_entry


def _make_scalars_result(first_value=None):
    res = MagicMock()
    scalars_mock = MagicMock()
    scalars_mock.first.return_value = first_value
    res.scalars.return_value = scalars_mock
    return res


def _mock_session_factory(execute_side_effect):
    session = AsyncMock()
    session.execute = AsyncMock(side_effect=execute_side_effect)
    session.add = MagicMock()
    session.commit = AsyncMock()
    cm = AsyncMock()
    cm.__aenter__.return_value = session
    cm.__aexit__.return_value = False
    factory = MagicMock(return_value=cm)
    return factory, session


class TestIpoDateParsing(unittest.TestCase):
    def test_explicit_date_formats(self):
        ref = date(2026, 12, 26)
        self.assertEqual(_parse_ipo_date("26-Dec-2026", today=ref), date(2026, 12, 26))
        self.assertEqual(_parse_ipo_date("26 Dec 2026", today=ref), date(2026, 12, 26))
        self.assertEqual(_parse_ipo_date("26-Dec-26", today=ref), date(2026, 12, 26))
        self.assertEqual(_parse_ipo_date("Dec 26, 2026", today=ref), date(2026, 12, 26))
        self.assertEqual(_parse_ipo_date("2026-12-26", today=ref), date(2026, 12, 26))
        self.assertEqual(_parse_ipo_date("26/12/2026", today=ref), date(2026, 12, 26))
        self.assertEqual(_parse_ipo_date("26-Dec*", today=ref), date(2026, 12, 26))
        self.assertEqual(_parse_ipo_date("26-Dec (Tentative)", today=ref), date(2026, 12, 26))
        self.assertEqual(_parse_ipo_date("Mon, 26 Dec", today=ref), date(2026, 12, 26))

    def test_year_rollover_inference(self):
        self.assertEqual(_parse_ipo_date("2-Jan", today=date(2026, 12, 28)), date(2027, 1, 2))
        self.assertEqual(_parse_ipo_date("29-Dec", today=date(2027, 1, 2)), date(2026, 12, 29))
        self.assertEqual(_parse_ipo_date("29-Feb", today=date(2028, 2, 20)), date(2028, 2, 29))

    def test_blank_and_invalid_dates(self):
        for raw in ("", "  ", "--", "-", "TBA", "TBD", "N/A", "NA", "not-a-date", "99-Foo"):
            self.assertIsNone(_parse_ipo_date(raw, today=date(2026, 12, 26)), f"Expected None for {raw!r}")


class TestInvestorGainHeaderParsing(unittest.TestCase):
    def test_header_mapping_and_ignores_est_listing(self):
        html = """
        <table>
          <thead>
            <tr>
              <th>Open</th>
              <th>Close</th>
              <th>BoA Dt</th>
              <th>Est Listing</th>
              <th>Listing</th>
              <th>Price Band</th>
              <th>Sub</th>
              <th>GMP</th>
              <th>Name</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>28-Dec</td>
              <td>30-Dec</td>
              <td>31-Dec</td>
              <td>₹345 (15.0%)</td>
              <td>2-Jan</td>
              <td>285 to 300</td>
              <td>1.5x</td>
              <td>₹45 (15.00%)</td>
              <td><a href="#">Solar Grid Ltd IPO</a></td>
            </tr>
          </tbody>
        </table>
        """
        parsed = GmpScraper()._parse_investorgain_table(html, today=date(2026, 12, 26))
        self.assertIn("solargrid", parsed)
        entry = parsed["solargrid"]
        self.assertEqual(entry["open_date"], date(2026, 12, 28))
        self.assertEqual(entry["close_date"], date(2026, 12, 30))
        self.assertEqual(entry["allotment_date"], date(2026, 12, 31))
        self.assertEqual(entry["listing_date"], date(2027, 1, 2))
        self.assertEqual(entry["price_range"], "₹285 - 300")
        self.assertEqual(entry["subscription"], "1.5x")
        self.assertEqual(entry["gmp"], "45")
        self.assertEqual(entry["rating"], "Bullish")

    def test_clears_inverted_open_close_dates(self):
        html = """
        <table>
          <tr><th>Name</th><th>GMP</th><th>Open</th><th>Close</th></tr>
          <tr><td>Alpha Ltd</td><td>₹10 (5%)</td><td>30-Dec</td><td>20-Dec</td></tr>
        </table>
        """
        parsed = GmpScraper()._parse_investorgain_table(html, today=date(2026, 12, 26))
        self.assertIsNone(parsed["alpha"]["open_date"])
        self.assertIsNone(parsed["alpha"]["close_date"])


class TestDeriveIpoStatus(unittest.TestCase):
    def test_full_lifecycle(self):
        o = date(2027, 1, 5)
        c = date(2027, 1, 7)
        a = date(2027, 1, 10)
        l = date(2027, 1, 13)
        self.assertEqual(derive_ipo_status(o, c, a, l, today=date(2027, 1, 4)), "upcoming")
        self.assertEqual(derive_ipo_status(o, c, a, l, today=date(2027, 1, 5)), "open")
        self.assertEqual(derive_ipo_status(o, c, a, l, today=date(2027, 1, 7)), "open")
        self.assertEqual(derive_ipo_status(o, c, a, l, today=date(2027, 1, 8)), "closed")
        self.assertEqual(derive_ipo_status(o, c, a, l, today=date(2027, 1, 10)), "allotting")
        self.assertEqual(derive_ipo_status(o, c, a, l, today=date(2027, 1, 12)), "allotting")
        self.assertEqual(derive_ipo_status(o, c, a, l, today=date(2027, 1, 13)), "listed")

    def test_partial_and_missing_dates(self):
        self.assertIsNone(derive_ipo_status(today=date(2027, 1, 5)))
        self.assertEqual(derive_ipo_status(close_date=date(2027, 1, 7), today=date(2027, 1, 6)), "open")
        self.assertEqual(derive_ipo_status(allotment_date=date(2027, 1, 10), today=date(2027, 1, 8)), "closed")
        self.assertEqual(derive_ipo_status(listing_date=date(2027, 1, 13), today=date(2027, 1, 10)), "allotting")


class TestSyncRegistrarDates(unittest.TestCase):
    def test_inserts_real_dates_and_fallback_for_unmatched(self):
        today = date(2026, 12, 26)
        feed_map = {
            "solargrid": {
                "open_date": date(2026, 12, 29),
                "close_date": date(2026, 12, 31),
                "allotment_date": date(2027, 1, 1),
                "listing_date": date(2027, 1, 5),
            }
        }
        scraper = AsyncMock()
        scraper.get_active_companies = AsyncMock(return_value=[
            {"id": "101", "name": "Solar Grid Limited - IPO"},
            {"id": "102", "name": "Mystery Corp Limited"},
        ])
        factory, session = _mock_session_factory([
            _make_scalars_result(None),
            _make_scalars_result(None),
        ])

        with patch("app.scheduler.jobs.AsyncSessionLocal", factory), \
             patch("app.scheduler.jobs.gmp_scraper.get_all_gmp", new_callable=AsyncMock, return_value=feed_map) as mock_get_gmp, \
             patch("app.scheduler.jobs.date") as mock_date:
            mock_date.today.return_value = today
            added, updated = asyncio.run(
                sync_registrar_companies("linkintime", scraper, "https://example.com")
            )

        mock_get_gmp.assert_awaited_once()
        self.assertEqual((added, updated), (2, 0))
        added_rows = [call.args[0] for call in session.add.call_args_list]
        self.assertEqual(len(added_rows), 2)
        solar, mystery = added_rows
        self.assertIsInstance(solar, IPO)
        self.assertEqual(solar.open_date, date(2026, 12, 29))
        self.assertEqual(solar.close_date, date(2026, 12, 31))
        self.assertEqual(solar.allotment_date, date(2027, 1, 1))
        self.assertEqual(solar.listing_date, date(2027, 1, 5))
        self.assertEqual(solar.status, "upcoming")
        self.assertIsNone(mystery.open_date)
        self.assertEqual(mystery.allotment_date, today)
        self.assertEqual(mystery.status, "allotting")
        session.commit.assert_awaited_once()

    def test_backfills_existing_active_and_preserves_allotted_and_archived(self):
        today = date(2026, 12, 26)
        feed_map = {
            "activeco": {
                "open_date": date(2026, 12, 24),
                "close_date": date(2026, 12, 28),
                "allotment_date": date(2026, 12, 30),
                "listing_date": date(2027, 1, 2),
            },
            "allottedco": {
                "open_date": date(2026, 12, 24),
                "close_date": date(2026, 12, 28),
                "allotment_date": date(2026, 12, 30),
                "listing_date": date(2027, 1, 2),
            },
            "archivedco": {
                "open_date": date(2026, 12, 24),
                "close_date": date(2026, 12, 28),
                "allotment_date": date(2026, 12, 30),
                "listing_date": date(2027, 1, 2),
            },
        }
        active_ipo = SimpleNamespace(
            open_date=None, close_date=None, allotment_date=today, listing_date=None, status="allotting"
        )
        allotted_ipo = SimpleNamespace(
            open_date=None, close_date=None, allotment_date=today, listing_date=None, status="allotted"
        )
        archived_ipo = SimpleNamespace(
            open_date=None, close_date=None, allotment_date=date(2026, 12, 1), listing_date=None, status="archived"
        )
        scraper = AsyncMock()
        scraper.get_active_companies = AsyncMock(return_value=[
            {"id": "1", "name": "Active Co Limited"},
            {"id": "2", "name": "Allotted Co Limited"},
            {"id": "3", "name": "Archived Co Limited"},
        ])
        factory, session = _mock_session_factory([
            _make_scalars_result(active_ipo),
            _make_scalars_result(allotted_ipo),
            _make_scalars_result(archived_ipo),
        ])

        with patch("app.scheduler.jobs.AsyncSessionLocal", factory), \
             patch("app.scheduler.jobs.gmp_scraper.get_all_gmp", new_callable=AsyncMock, return_value=feed_map), \
             patch("app.scheduler.jobs.date") as mock_date:
            mock_date.today.return_value = today
            added, updated = asyncio.run(
                sync_registrar_companies("kfintech", scraper, "https://example.com")
            )

        self.assertEqual((added, updated), (0, 2))
        self.assertEqual(active_ipo.open_date, date(2026, 12, 24))
        self.assertEqual(active_ipo.listing_date, date(2027, 1, 2))
        self.assertEqual(active_ipo.status, "open")
        self.assertEqual(allotted_ipo.listing_date, date(2027, 1, 2))
        self.assertEqual(allotted_ipo.status, "allotted")
        self.assertIsNone(archived_ipo.listing_date)
        self.assertEqual(archived_ipo.status, "archived")
        session.commit.assert_awaited_once()

    def test_match_gmp_entry_returns_copy_on_miss(self):
        miss1 = match_gmp_entry({}, "foo", "Foo Limited")
        miss1["gmp"] = "999"
        miss2 = match_gmp_entry({}, "bar", "Bar Limited")
        self.assertIsNone(miss2["gmp"])


if __name__ == "__main__":
    unittest.main()
