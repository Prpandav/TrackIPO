"""
Create demo user with pre-populated family PANs and IPO allotments
Run: python create_demo_user.py
"""
import asyncio
from datetime import datetime, timezone
from sqlalchemy import select

from app.core.security import hash_password, encrypt_pan, get_pan_last4
from app.db.session import AsyncSessionLocal
from app.db.models import User, Member, IPO, PanIpoLink, AllotmentResult


DEMO_EMAIL = "demo@autoipo.app"
DEMO_PASS = "DemoUser123!"

DEMO_MEMBERS = [
    {"name": "Dad", "pan": "ABCDE1234F"},
    {"name": "Mom", "pan": "BKWPM5678K"},
    {"name": "Self", "pan": "CHZPT9012L"},
    {"name": "Brother", "pan": "DMXQS3456M"},
    {"name": "Sister", "pan": "EJYRV7890N"},
]


async def create_demo_data():
    async with AsyncSessionLocal() as session:
        # Check or create demo user
        res = await session.execute(select(User).where(User.email == DEMO_EMAIL))
        user = res.scalar_one_or_none()

        if not user:
            user = User(
                email=DEMO_EMAIL,
                hashed_password=hash_password(DEMO_PASS),
                is_active=True,
                is_admin=False,
                email_notifications=True,
            )
            session.add(user)
            await session.commit()
            await session.refresh(user)
            print(f"Created demo user: {DEMO_EMAIL}")
        else:
            user.hashed_password = hash_password(DEMO_PASS)
            await session.commit()
            print(f"Updated demo user password for: {DEMO_EMAIL}")

        # Add demo family members
        created_members = []
        for item in DEMO_MEMBERS:
            m_res = await session.execute(
                select(Member).where(Member.user_id == user.id, Member.name == item["name"])
            )
            member = m_res.scalar_one_or_none()
            if not member:
                member = Member(
                    user_id=user.id,
                    name=item["name"],
                    pan_encrypted=encrypt_pan(item["pan"]),
                    pan_last4=get_pan_last4(item["pan"]),
                    is_active=True,
                )
                session.add(member)
                await session.flush()
            created_members.append(member)

        # Link members to seeded IPOs
        ipos_res = await session.execute(select(IPO).where(IPO.is_active == True))
        ipos = ipos_res.scalars().all()

        if ipos and created_members:
            tata_ipo = next((i for i in ipos if "Tata" in i.name), ipos[0])

            # Link all 5 members to Tata Tech
            statuses = ["allotted", "not_allotted", "allotted", "not_allotted", "manual_required"]
            lots_list = [1, 0, 1, 0, None]

            for idx, member in enumerate(created_members):
                link_res = await session.execute(
                    select(PanIpoLink).where(
                        PanIpoLink.user_id == user.id,
                        PanIpoLink.member_id == member.id,
                        PanIpoLink.ipo_id == tata_ipo.id,
                    )
                )
                link = link_res.scalar_one_or_none()
                if not link:
                    link = PanIpoLink(
                        user_id=user.id,
                        member_id=member.id,
                        ipo_id=tata_ipo.id,
                    )
                    session.add(link)
                    await session.flush()

                    result = AllotmentResult(
                        pan_ipo_link_id=link.id,
                        user_id=user.id,
                        ipo_id=tata_ipo.id,
                        member_id=member.id,
                        status=statuses[idx],
                        lots_allotted=lots_list[idx],
                        shares_allotted=30 if lots_list[idx] else (0 if lots_list[idx] == 0 else None),
                        check_method="http_post" if statuses[idx] != "manual_required" else "manual",
                        checked_at=datetime.now(timezone.utc),
                    )
                    session.add(result)

        await session.commit()
        print("Demo data seeded successfully!")


if __name__ == "__main__":
    asyncio.run(create_demo_data())
