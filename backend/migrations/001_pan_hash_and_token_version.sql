-- Migration 001: Server-side JWT revocation (users.token_version)
-- and HMAC blind-index duplicate PAN detection (members.pan_hash).
--
-- Run this in the Neon SQL Editor BEFORE deploying the updated backend.
-- Safe to re-run (idempotent). After deploying, run:
--   python backfill_pan_hash.py --dry-run
--   python backfill_pan_hash.py

-- 1. Server-side JWT revocation counter on users
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;

-- 2. HMAC-SHA256 blind index for duplicate PAN detection on members
ALTER TABLE members
  ADD COLUMN IF NOT EXISTS pan_hash VARCHAR(64);

CREATE INDEX IF NOT EXISTS ix_members_pan_hash
  ON members (pan_hash);

-- 3. Partial unique index: prevents duplicate active PANs per user while
--    still allowing a user to re-add a previously soft-deleted member.
CREATE UNIQUE INDEX IF NOT EXISTS uq_members_user_pan_hash_active
  ON members (user_id, pan_hash)
  WHERE is_active = TRUE AND pan_hash IS NOT NULL;
