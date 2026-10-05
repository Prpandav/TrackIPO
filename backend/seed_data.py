"""
Seed sample IPOs for local testing and validation
Run: python seed_data.py
"""
import asyncio
from datetime import date, timedelta
from app.db.session import AsyncSessionLocal, init_db
from app.db.models import IPO
from sqlalchemy import select


SAMPLE_IPOS = [
    {
        "name": "Tata Technologies Ltd IPO",
        "short_name": "Tata Tech",
        "registrar": "linkintime",
        "allotment_date": date.today(),
        "status": "allotting",
        "registrar_company_code": "TATA_TECH",
        "registrar_url": "https://linkintime.co.in/initial_offer/public-issues.html",
    },
    {
        "name": "IREDA Limited IPO",
        "short_name": "IREDA",
        "registrar": "kfintech",
        "allotment_date": date.today() + timedelta(days=2),
        "status": "open",
        "registrar_company_code": "IREDA_01",
        "registrar_url": "https://ipostatus.kfintech.com/ipostatus",
    },
    {
        "name": "Jyoti CNC Automation Ltd IPO",
        "short_name": "Jyoti CNC",
        "registrar": "linkintime",
        "allotment_date": date.today() - timedelta(days=5),
        "status": "allotting",
        "registrar_company_code": "JYOTI_CNC",
        "registrar_url": "https://linkintime.co.in/initial_offer/public-issues.html",
    },
]


async def seed():
    await init_db()
    async with AsyncSessionLocal() as session:
        for item in SAMPLE_IPOS:
            res = await session.execute(select(IPO).where(IPO.short_name == item["short_name"]))
            if not res.scalar_one_or_none():
                ipo = IPO(**item)
                session.add(ipo)
        await session.commit()
        print("Sample IPO records successfully seeded!")


if __name__ == "__main__":
    asyncio.run(seed())
