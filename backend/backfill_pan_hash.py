"""
Backfill Member.pan_hash for existing rows created before migration 001.

Run after applying migrations/001_pan_hash_and_token_version.sql in Neon:
    python backfill_pan_hash.py --dry-run
    python backfill_pan_hash.py

Safe to re-run (idempotent). Never prints raw PAN values.
If duplicate active PANs already exist for the same user, the duplicate row
is skipped and reported with a masked PAN so you can remove it manually.
"""
import argparse
import asyncio
from sqlalchemy import select

from app.core.security import compute_pan_hash, decrypt_pan, mask_pan_last4
from app.db.models import Member
from app.db.session import AsyncSessionLocal


def plan_pan_hash_backfill(members: list[Member]) -> tuple[list[tuple[Member, str]], list[dict], int]:
    """Compute pan_hash updates while flagging active duplicates and decrypt failures.
    Returns (updates, duplicates, decrypt_errors).
    """
    seen_active: set[tuple[str, str]] = {
        (str(m.user_id), m.pan_hash)
        for m in members
        if m.is_active and m.pan_hash
    }
    updates: list[tuple[Member, str]] = []
    duplicates: list[dict] = []
    decrypt_errors = 0

    for member in members:
        if member.pan_hash is not None:
            continue
        try:
            pan = decrypt_pan(member.pan_encrypted)
        except Exception:
            decrypt_errors += 1
            continue

        pan_hash = compute_pan_hash(pan)
        key = (str(member.user_id), pan_hash)

        if member.is_active:
            if key in seen_active:
                duplicates.append({
                    "member_id": str(member.id),
                    "user_id": str(member.user_id),
                    "name": member.name,
                    "pan_masked": mask_pan_last4(member.pan_last4),
                })
                continue
            seen_active.add(key)

        updates.append((member, pan_hash))

    return updates, duplicates, decrypt_errors


async def backfill(dry_run: bool = False) -> None:
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Member).order_by(Member.created_at))
        members = list(result.scalars().all())
        updates, duplicates, decrypt_errors = plan_pan_hash_backfill(members)

        mode = "DRY RUN" if dry_run else "APPLY"
        print(f"[{mode}] Scanned {len(members)} member row(s); {len(updates)} to backfill.")

        if not dry_run and updates:
            for member, pan_hash in updates:
                member.pan_hash = pan_hash
            await db.commit()
            print(f"Committed {len(updates)} pan_hash update(s).")

        if duplicates:
            print(f"WARNING: Skipped {len(duplicates)} duplicate active member(s):")
            for dup in duplicates:
                print(
                    f"  - member_id={dup['member_id']} user_id={dup['user_id']} "
                    f"name={dup['name']!r} pan={dup['pan_masked']}"
                )
            print("Soft-delete or remove the duplicate row(s), then re-run this script.")

        if decrypt_errors:
            print(f"WARNING: Failed to decrypt {decrypt_errors} row(s); check FERNET_KEY.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Backfill Member.pan_hash blind indexes")
    parser.add_argument("--dry-run", action="store_true", help="Preview updates without writing to DB")
    args = parser.parse_args()
    asyncio.run(backfill(dry_run=args.dry_run))
