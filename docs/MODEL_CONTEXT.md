# Model Context — Database Schema & Data Models
## TrackIPO — IPO Allotment Tracker

---

## 1. Entity Overview

```text
User
 └── has many Members
       └── has many PanIpoLinks (join to IPO)
                    └── has one AllotmentResult

IPO
 ├── belongs to Registrar (kfintech | linkintime | bigshare)
 ├── has many PanIpoLinks
 └── has many CheckJobs
```

---

## 2. Database Tables

Actual SQLAlchemy ORM models live in [models.py](../backend/app/db/models.py).

### 2.1 `users`

Stores registered user accounts.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL, INDEX | Lowercased login identifier |
| `hashed_password` | VARCHAR(255) | NOT NULL | bcrypt hash (cost 12) |
| `is_active` | BOOLEAN | DEFAULT TRUE | Account enabled |
| `is_admin` | BOOLEAN | DEFAULT FALSE | Admin access |
| `email_notifications` | BOOLEAN | DEFAULT TRUE | Allotment email preference |
| `token_version` | INTEGER | NOT NULL, DEFAULT 0 | Server-side JWT revocation counter |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() | Auto-updated |

> **Password reset:** No `password_reset_tokens` table is used. Reset links use stateless 30-minute JWTs bound to an HMAC fingerprint of `users.hashed_password`, so changing the password automatically invalidates replay and bumps `token_version`.

---

### 2.2 `members`

Stores family members, their encrypted PANs, and duplicate-detection blind indexes.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → `users.id`, ON DELETE CASCADE | Owner |
| `name` | VARCHAR(100) | NOT NULL | Display name (e.g., "Dad") |
| `pan_encrypted` | TEXT | NOT NULL | Fernet-encrypted full PAN |
| `pan_hash` | VARCHAR(64) | NULLABLE, INDEX | Domain-separated HMAC-SHA256 blind index |
| `pan_last4` | VARCHAR(4) | NOT NULL | Last 4 chars plain for masked UI (`XXXXX234F`) |
| `is_active` | BOOLEAN | DEFAULT TRUE | Soft delete |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() | |

**Partial unique index:** `uq_members_user_pan_hash_active` on `(user_id, pan_hash) WHERE is_active = true AND pan_hash IS NOT NULL` — blocks duplicate active PANs per user while allowing a user to re-add a previously soft-deleted member.

---

### 2.3 `ipos`

Stores IPO metadata discovered automatically from registrar feeds (enriched with InvestorGain schedule dates) or managed by admins.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `name` | VARCHAR(200) | NOT NULL | Full company/issue name |
| `short_name` | VARCHAR(50) | NOT NULL | Short display name |
| `registrar` | VARCHAR(20) | NOT NULL | `kfintech` \| `linkintime` \| `bigshare` |
| `open_date` | DATE | NULLABLE | Bidding open date |
| `close_date` | DATE | NULLABLE | Bidding close date |
| `allotment_date` | DATE | NULLABLE, INDEX | Basis of allotment date |
| `listing_date` | DATE | NULLABLE | Exchange listing date |
| `status` | VARCHAR(20) | DEFAULT `'upcoming'`, INDEX | `upcoming` \| `open` \| `closed` \| `allotting` \| `allotted` \| `listed` \| `archived` |
| `registrar_company_code` | VARCHAR(50) | NULLABLE | Company identifier used by registrar APIs |
| `registrar_url` | TEXT | NULLABLE | Direct portal URL for manual checks |
| `is_active` | BOOLEAN | DEFAULT TRUE | Soft delete flag |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() | |

**Unique constraint:** `uq_ipo_registrar_code` on `(registrar, registrar_company_code)`.

**Supported registrars:**
- `kfintech` — KFin Technologies (`ipostatus.kfintech.com`)
- `linkintime` — MUFG Link Intime (`in.mpms.mufg.com/Initial_Offer/public-issues.html`)
- `bigshare` — Bigshare Services (`ipo.bigshareonline.com/ipo_status.html`)

**Lifecycle status flow:**
```text
upcoming → open → closed → allotting → allotted / listed → archived
```
Expired IPOs are auto-archived (never deleted) 1 day after `listing_date`, or 2 days after `allotment_date` when `listing_date` is null, keeping user allotment history intact.

---

### 2.4 `pan_ipo_links`

Join table linking a member's PAN to an IPO they applied for.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `member_id` | UUID | FK → `members.id`, ON DELETE CASCADE | |
| `ipo_id` | UUID | FK → `ipos.id`, ON DELETE CASCADE, INDEX | |
| `user_id` | UUID | FK → `users.id`, ON DELETE CASCADE, INDEX | Denormalized owner |
| `linked_at` | TIMESTAMPTZ | DEFAULT NOW() | |

**Unique constraint:** `uq_member_ipo` on `(member_id, ipo_id)`.

---

### 2.5 `allotment_results`

Stores the allotment outcome per PAN per IPO.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `pan_ipo_link_id` | UUID | FK → `pan_ipo_links.id`, ON DELETE CASCADE, UNIQUE | |
| `user_id` | UUID | FK → `users.id`, ON DELETE CASCADE, INDEX | |
| `ipo_id` | UUID | FK → `ipos.id`, ON DELETE CASCADE, INDEX | |
| `member_id` | UUID | FK → `members.id`, ON DELETE CASCADE | |
| `status` | VARCHAR(20) | NOT NULL | `pending` \| `checking` \| `allotted` \| `not_allotted` \| `manual_required` \| `failed` |
| `lots_allotted` | INTEGER | NULLABLE | Number of lots |
| `shares_allotted` | INTEGER | NULLABLE | Total shares |
| `check_method` | VARCHAR(20) | NULLABLE | `http_post` \| `ocr` \| `manual` \| `admin` |
| `error_message` | TEXT | NULLABLE | Failure reason if check fell back |
| `retry_count` | INTEGER | DEFAULT 0 | Retry attempts |
| `checked_at` | TIMESTAMPTZ | NULLABLE | Last automated check time |
| `manually_set_at` | TIMESTAMPTZ | NULLABLE | Last manual override time |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() | |

---

### 2.6 `check_jobs`

Tracks background check sweeps triggered by users or APScheduler.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `ipo_id` | UUID | FK → `ipos.id`, ON DELETE CASCADE, INDEX | |
| `triggered_by` | UUID | FK → `users.id`, ON DELETE SET NULL, NULLABLE | `NULL` = scheduler sweep |
| `status` | VARCHAR(20) | DEFAULT `'queued'`, INDEX | `queued` \| `running` \| `completed` \| `failed` |
| `total_pans` | INTEGER | DEFAULT 0 | |
| `checked_pans` | INTEGER | DEFAULT 0 | |
| `allotted_count` | INTEGER | DEFAULT 0 | |
| `not_allotted_count` | INTEGER | DEFAULT 0 | |
| `manual_count` | INTEGER | DEFAULT 0 | |
| `started_at` | TIMESTAMPTZ | NULLABLE | |
| `completed_at` | TIMESTAMPTZ | NULLABLE | |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |

---

## 3. Encryption & Blind-Index Design

- **PAN Encryption (`pan_encrypted`):** Fernet (`AES-128-CBC + HMAC-SHA256`) using `FERNET_KEY`.
- **Duplicate Detection (`pan_hash`):** HMAC-SHA256 over normalized uppercase PAN using a domain-separated subkey derived from `FERNET_KEY` (`trackipo:pan_hash:v1`), independent of `JWT_SECRET_KEY` rotation.
- **UI Masking (`pan_last4`):** Only the last 4 characters are stored unencrypted for display (`XXXXX` + `pan_last4`).
- **Key Management:** `FERNET_KEY` and `JWT_SECRET_KEY` live exclusively in environment variables and are never committed to Git.

---

## 4. Key Data Flows

### Add Member Flow
```text
User → POST /api/v1/members {name, pan}
  → Validate PAN format (^[A-Z]{5}[0-9]{4}[A-Z]{1}$)
  → Compute pan_hash (HMAC-SHA256) and check active duplicates (plus pre-backfill null-hash rows)
  → Enforce 50 active members per user
  → Encrypt PAN with Fernet → store pan_encrypted, pan_hash, pan_last4
  → Return masked member response (409 on duplicate)
```

### Check Allotment Flow
```text
User → POST /api/v1/ipos/{ipo_id}/check
  → Coalesce with any queued/running job for same user + IPO, else create CheckJob
  → Return job_id immediately (HTTP 202)

Background task (short-lived DB sessions; no pooled conn held across HTTP I/O):
  → For each active linked PAN:
      → Decrypt PAN from DB
      → Call registrar scraper (kfintech / linkintime / bigshare)
      → Persist result in allotment_results and update CheckJob counters
  → Mark CheckJob completed and send optional Brevo email digest
```
