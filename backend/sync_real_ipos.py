"""
Sync real-world live IPOs from Link Intime into the database.
Run: python sync_real_ipos.py
"""
import asyncio
from app.scheduler.jobs import sync_registrar_companies
from app.scrapers.linkintime import LinkIntimeScraper


async def sync():
    print("Fetching live active IPOs from Link Intime / MUFG...")
    added, updated = await sync_registrar_companies(
        registrar="linkintime",
        scraper=LinkIntimeScraper(),
        registrar_url="https://in.mpms.mufg.com/Initial_Offer/public-issues.html",
        label="Link Intime",
        reset_status=True,
    )
    print(f"Sync completed successfully! ({added} added, {updated} updated)")


if __name__ == "__main__":
    asyncio.run(sync())
