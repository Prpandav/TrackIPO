"""
Sync real-world live IPOs from registrar into the database
Run: python sync_real_ipos.py
"""
import asyncio
from datetime import date
from sqlalchemy import select
from app.db.session import AsyncSessionLocal
from app.db.models import IPO
from app.scrapers.linkintime import LinkIntimeScraper

async def sync():
    scraper = LinkIntimeScraper()
    print("Fetching live active IPOs from Link Intime / MUFG...")
    companies = await scraper.get_active_companies()
    print(f"Discovered {len(companies)} live issues.")

    async with AsyncSessionLocal() as session:
        for c in companies:
            cid = c["id"]
            cname = c["name"]
            short_name = cname.split("-")[0].strip()

            res = await session.execute(
                select(IPO).where(IPO.registrar_company_code == cid, IPO.registrar == "linkintime")
            )
            existing = res.scalar_one_or_none()

            if not existing:
                ipo = IPO(
                    name=cname,
                    short_name=short_name,
                    registrar="linkintime",
                    allotment_date=date.today(),
                    status="allotting",
                    registrar_company_code=cid,
                    registrar_url="https://in.mpms.mufg.com/Initial_Offer/public-issues.html",
                    is_active=True,
                )
                session.add(ipo)
                print(f"Added live IPO: [{cid}] {short_name}")
            else:
                existing.status = "allotting"
                print(f"Updated live IPO: [{cid}] {short_name}")

        await session.commit()
    print("Sync completed successfully!")

if __name__ == "__main__":
    asyncio.run(sync())
