# Model Context — Database Schema & Data Models
## AutoIPO — IPO Allotment Tracker

**Version:** 1.0  
**Date:** October 2026

---

## 1. Entity Overview

```
User
 └── has many Members
       └── has many PanIpoLinks (join to IPO)
                    └── has one AllotmentResult

IPO
 └── belongs to Registrar (enum)
 └── has many PanIpoLinks
```

---

## 2. Database Tables

### 2.1 `users`

Stores registered user accounts.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK, default gen_random_uuid() | |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL | Login identifier |
| `hashed_password` | VARCHAR(255) | NOT NULL | bcrypt hash |
| `is_active` | BOOLEAN | DEFAULT TRUE | Account enabled |
| `is_admin` | BOOLEAN | DEFAULT FALSE | Admin access |
| `email_notifications` | BOOLEAN | DEFAULT TRUE | User preference |
| `telegram_chat_id` | VARCHAR(50) | NULLABLE | For V2 Telegram |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() | Auto-updated |

---

### 2.2 `members`

Stores family members and their encrypted PAN numbers.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → users.id, ON DELETE CASCADE | Owner |
| `name` | VARCHAR(100) | NOT NULL | Display name (e.g. "Dad") |
| `pan_encrypted` | TEXT | NOT NULL | Fernet-encrypted PAN |
| `pan_last4` | CHAR(4) | NOT NULL | Last 4 chars for masking display |
| `is_active` | BOOLEAN | DEFAULT TRUE | Soft delete |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() | |

> **Security note:** `pan_encrypted` stores the full PAN encrypted with the app's Fernet key.  
> `pan_last4` stores only the last 4 characters in plain text for masked display (e.g. `XXXXX1234X`) — never the full PAN.

---

### 2.3 `ipos`

Stores IPO information. Managed by admin.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `name` | VARCHAR(200) | NOT NULL | e.g. "ABC Technologies Ltd IPO" |
| `short_name` | VARCHAR(50) | NOT NULL | e.g. "ABC IPO" |
| `registrar` | VARCHAR(20) | NOT NULL | Enum: kfintech, linkintime, bigshare, cameo |
| `open_date` | DATE | NULLABLE | IPO subscription open |
| `close_date` | DATE | NULLABLE | IPO subscription close |
| `allotment_date` | DATE | NULLABLE | Expected allotment date |
| `listing_date` | DATE | NULLABLE | Expected listing date |
| `status` | VARCHAR(20) | DEFAULT 'upcoming' | upcoming / open / closed / allotting / listed |
| `registrar_url` | TEXT | NULLABLE | Direct URL for manual check fallback |
| `is_active` | BOOLEAN | DEFAULT TRUE | Admin can hide old IPOs |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() | |

**Registrar enum values:**
- `kfintech` → KFintech (ipostatus.kfintech.com)
- `linkintime` → Link Intime / MUFG (linkintime.co.in)
- `bigshare` → Bigshare Services (bigshareonline.com)
- `cameo` → Cameo Corporate Services (cameoind.com)

**Status flow:**
```
upcoming → open → closed → allotting → listed
```

---

### 2.4 `pan_ipo_links`

Join table linking a member's PAN to an IPO they applied for.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `member_id` | UUID | FK → members.id, ON DELETE CASCADE | |
| `ipo_id` | UUID | FK → ipos.id, ON DELETE CASCADE | |
| `user_id` | UUID | FK → users.id | Denormalized for quick filtering |
| `linked_at` | TIMESTAMPTZ | DEFAULT NOW() | When user linked this member to IPO |

**Unique constraint:** `(member_id, ipo_id)` — one member can only link to an IPO once.

---

### 2.5 `allotment_results`

Stores the allotment check result per PAN per IPO.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `pan_ipo_link_id` | UUID | FK → pan_ipo_links.id, ON DELETE CASCADE | |
| `user_id` | UUID | FK → users.id | Denormalized |
| `ipo_id` | UUID | FK → ipos.id | Denormalized |
| `member_id` | UUID | FK → members.id | Denormalized |
| `status` | VARCHAR(20) | NOT NULL | See status values below |
| `lots_allotted` | INTEGER | NULLABLE | Number of lots (1 lot = price band qty) |
| `shares_allotted` | INTEGER | NULLABLE | Total shares |
| `check_method` | VARCHAR(20) | NULLABLE | http_post / ocr / manual / admin |
| `error_message` | TEXT | NULLABLE | If check failed, reason stored here |
| `retry_count` | INTEGER | DEFAULT 0 | Number of retry attempts |
| `checked_at` | TIMESTAMPTZ | NULLABLE | When last check was performed |
| `manually_set_at` | TIMESTAMPTZ | NULLABLE | If manually overridden |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() | |

**Status values:**
| Value | Meaning |
|---|---|
| `pending` | Not yet checked |
| `checking` | Check in progress |
| `allotted` | Shares were allotted |
| `not_allotted` | Shares were NOT allotted |
| `manual_required` | Automated check failed, needs manual input |
| `failed` | Permanent failure after all retries |

---

### 2.6 `check_jobs`

Tracks batch check jobs triggered by users or scheduler.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `ipo_id` | UUID | FK → ipos.id | Which IPO this job is for |
| `triggered_by` | UUID | NULLABLE | user_id who triggered it (NULL = scheduler) |
| `status` | VARCHAR(20) | DEFAULT 'queued' | queued / running / completed / failed |
| `total_pans` | INTEGER | DEFAULT 0 | Total PANs to check |
| `checked_pans` | INTEGER | DEFAULT 0 | PANs checked so far |
| `allotted_count` | INTEGER | DEFAULT 0 | |
| `not_allotted_count` | INTEGER | DEFAULT 0 | |
| `manual_count` | INTEGER | DEFAULT 0 | |
| `started_at` | TIMESTAMPTZ | NULLABLE | |
| `completed_at` | TIMESTAMPTZ | NULLABLE | |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |

> This table allows the frontend to poll job progress (`GET /jobs/{job_id}/status`).

---

### 2.7 `password_reset_tokens`

Temporary tokens for password reset flow.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → users.id, CASCADE | |
| `token_hash` | VARCHAR(255) | NOT NULL | SHA-256 hash of the token |
| `expires_at` | TIMESTAMPTZ | NOT NULL | Token valid for 1 hour |
| `used` | BOOLEAN | DEFAULT FALSE | |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |

---

## 3. Indexes

```sql
-- Fast member lookup per user
CREATE INDEX idx_members_user_id ON members(user_id);

-- Fast link lookup per IPO
CREATE INDEX idx_pan_ipo_links_ipo_id ON pan_ipo_links(ipo_id);

-- Fast result lookup per user
CREATE INDEX idx_allotment_results_user_id ON allotment_results(user_id);

-- Fast result lookup per IPO
CREATE INDEX idx_allotment_results_ipo_id ON allotment_results(ipo_id);

-- Job status lookups
CREATE INDEX idx_check_jobs_ipo_id ON check_jobs(ipo_id);
CREATE INDEX idx_check_jobs_status ON check_jobs(status);

-- IPO status for scheduler
CREATE INDEX idx_ipos_allotment_date ON ipos(allotment_date);
CREATE INDEX idx_ipos_status ON ipos(status);
```

---

## 4. SQLAlchemy Models (Python)

```python
# Conceptual structure — actual code in backend/app/db/models.py

class User(Base):
    __tablename__ = "users"
    id: UUID
    email: str (unique)
    hashed_password: str
    is_active: bool
    is_admin: bool
    email_notifications: bool
    members: List[Member]  # relationship

class Member(Base):
    __tablename__ = "members"
    id: UUID
    user_id: UUID (FK)
    name: str
    pan_encrypted: str    # Never expose raw
    pan_last4: str        # For masked display only
    ipo_links: List[PanIpoLink]  # relationship

class IPO(Base):
    __tablename__ = "ipos"
    id: UUID
    name: str
    short_name: str
    registrar: str        # Enum: kfintech, linkintime, bigshare, cameo
    allotment_date: date
    status: str
    pan_links: List[PanIpoLink]

class PanIpoLink(Base):
    __tablename__ = "pan_ipo_links"
    id: UUID
    member_id: UUID (FK)
    ipo_id: UUID (FK)
    user_id: UUID (FK)
    result: AllotmentResult  # relationship (one-to-one)

class AllotmentResult(Base):
    __tablename__ = "allotment_results"
    id: UUID
    pan_ipo_link_id: UUID (FK, unique)
    status: str           # pending/checking/allotted/not_allotted/manual_required/failed
    lots_allotted: int
    check_method: str
    retry_count: int
    checked_at: datetime

class CheckJob(Base):
    __tablename__ = "check_jobs"
    id: UUID
    ipo_id: UUID (FK)
    status: str           # queued/running/completed/failed
    total_pans: int
    checked_pans: int
```

---

## 5. Encryption Design

### PAN Encryption

```
Encryption Key:  FERNET_KEY environment variable (32-byte URL-safe base64)
Algorithm:       Fernet (AES-128-CBC + HMAC-SHA256)
Storage:         pan_encrypted column stores the Fernet token (bytes, base64)
Display:         pan_last4 stored plain for masking UI (XXXXX + last4)

Encrypt:         token = Fernet(key).encrypt(pan.encode())
Decrypt:         pan = Fernet(key).decrypt(token).decode()
```

### Key Management
- Key stored in environment variable `FERNET_KEY`
- Never committed to git
- On Render.com: added as environment variable in dashboard
- Rotate key: decrypt all → re-encrypt with new key (migration script provided)

---

## 6. Data Flow Diagrams

### Add Member Flow
```
User → POST /members {name, pan}
  → Validate PAN format (regex)
  → Extract last 4 chars → store as pan_last4
  → Encrypt full PAN → store as pan_encrypted
  → Return member with masked PAN
```

### Check Allotment Flow
```
User → POST /ipos/{ipo_id}/check
  → Create CheckJob record (status=queued)
  → Return job_id to frontend immediately

Background (async):
  → For each pan_ipo_link for this IPO and this user:
      → Decrypt PAN from DB
      → Try scraper (http_post → OCR → fail)
      → Store result in allotment_results
      → Update CheckJob progress
  → Mark CheckJob complete
  → Send email notification

Frontend polls GET /jobs/{job_id}/status every 5s
  → Updates result table in real time
```
