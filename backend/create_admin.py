"""
Admin account initialization script
Run: python create_admin.py
"""
import asyncio
import sys
from sqlalchemy import select

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.db.models import User


async def create_initial_admin():
    email = settings.ADMIN_EMAIL.strip().lower()
    password = settings.ADMIN_PASSWORD

    if not email or not password:
        print("ERROR: Please set ADMIN_EMAIL and ADMIN_PASSWORD in your backend/.env file first.")
        sys.exit(1)

    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).where(User.email == email))
        existing_user = result.scalar_one_or_none()

        if existing_user:
            existing_user.is_admin = True
            existing_user.hashed_password = hash_password(password)
            await session.commit()
            print(f"Updated existing user '{email}' as administrator with provided password.")
        else:
            admin_user = User(
                email=email,
                hashed_password=hash_password(password),
                is_admin=True,
                is_active=True,
            )
            session.add(admin_user)
            await session.commit()
            print(f"Successfully created initial admin account for '{email}'.")


if __name__ == "__main__":
    asyncio.run(create_initial_admin())
