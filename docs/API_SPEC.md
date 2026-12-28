# API Specification
## TrackIPO — REST API

**Base URL (local):** `http://localhost:8000/api/v1`  
**Base URL (prod):** `https://your-app.onrender.com/api/v1`  
**Auth:** Bearer JWT token in `Authorization` header (30-day sliding refresh by default; bound to `users.token_version`)  
**Content-Type:** `application/json`

---

## Authentication

### POST `/auth/register`
Register a new user. Rate limit: `5/minute`.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123"
}
```
Password must be 8–72 UTF-8 bytes (bcrypt limit).

**Response 201:**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "is_admin": false,
  "email_notifications": true,
  "created_at": "2026-10-05T10:00:00Z"
}
```

---

### POST `/auth/login`
Login and receive a JWT access token. Rate limit: `5/minute`.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123"
}
```
**Response 200:**
```json
{
  "access_token": "eyJhbGci...",
  "token_type": "bearer",
  "expires_in": 2592000
}
```

---

### POST `/auth/google`
Verify a Google OAuth ID token (`aud`, `iss`, `exp`, and `email_verified`) and log in or auto-register the user. Fails closed with `503` if `GOOGLE_CLIENT_ID` is not configured. Rate limit: `10/minute`.

**Request:** `{ "credential": "<google_id_token>" }`  
**Response 200:** Same `TokenResponse` as `/auth/login`.

---

### POST `/auth/refresh`
Renew an active JWT token for sliding persistent sessions (e.g., installed PWA). Rate limit: `30/minute`.

**Response 200:** Same `TokenResponse` as `/auth/login`.

---

### POST `/auth/logout-all`
Increment `users.token_version` to revoke every active JWT session for the authenticated user across all devices. Rate limit: `10/minute`.

**Response 200:** `{ "message": "Signed out from all devices." }`

---

### POST `/auth/forgot-password`
Send a 30-minute, single-use password reset link (stateless JWT bound to an HMAC fingerprint of the current password hash) if the account exists. Always returns the same message to prevent account enumeration. Rate limit: `3/minute`.

**Request:** `{ "email": "user@example.com" }`  
**Response 200:** `{ "message": "If an account exists for that email, a password reset link has been sent." }`

---

### POST `/auth/reset-password`
Reset password using a valid, unused reset token. Automatically invalidates the reset token and increments `users.token_version` to revoke existing sessions. Rate limit: `5/minute`.

**Request:** `{ "token": "...", "new_password": "newpass123" }`  
**Response 200:** `{ "message": "Password updated successfully. You can now sign in." }`

---

### GET `/auth/me`
Return the currently authenticated user profile (`UserResponse`).

---

## Members (PANs)

### GET `/members`
List all active family members for the logged-in user.

**Response 200:**
```json
[
  {
    "id": "uuid",
    "name": "Dad",
    "pan_masked": "XXXXX234F",
    "is_active": true,
    "created_at": "2026-10-01T00:00:00Z"
  }
]
```

---

### POST `/members`
Add a new family member with PAN (max 50 active members per user). Computes a domain-separated HMAC-SHA256 `pan_hash` blind index for duplicate detection and encrypts the full PAN with Fernet. Rate limit: `20/minute`.

**Request:**
```json
{
  "name": "Dad",
  "pan": "ABCDE1234F"
}
```
**Response 201:** Created member object (`MemberResponse`).

**Errors:**
- `400` — Empty name, invalid PAN format, or 50-member limit reached
- `409` — PAN is already active on this user's family list

---

### GET `/members/{member_id}/pan`
Reveal full PAN (explicit user action). Rate limit: `30/minute`.

**Response 200:** `{ "pan": "ABCDE1234F" }`

---

### PATCH `/members/{member_id}`
Update member name. Rate limit: `30/minute`.

**Request:** `{ "name": "Father" }`  
**Response 200:** Updated member object.

---

### DELETE `/members/{member_id}`
Soft-delete a member (`is_active = false`). Re-adding the same PAN later is allowed. Rate limit: `30/minute`.

**Response 204:** No content.

---

## IPOs

### GET `/ipos`
List all active, non-archived, non-expired IPOs enriched with cached live GMP/price/subscription data and the user's linked member IDs and allotment outcome counts.

**Response 200:**
```json
[
  {
    "id": "uuid",
    "name": "ABC Technologies Ltd IPO",
    "short_name": "ABC Technologies",
    "registrar": "kfintech",
    "open_date": "2026-12-28",
    "close_date": "2026-12-30",
    "allotment_date": "2026-12-31",
    "listing_date": "2027-01-02",
    "status": "upcoming",
    "registrar_url": "https://ipostatus.kfintech.com/",
    "price_range": "₹285 - 300",
    "gmp": "45",
    "gmp_percent": "15.00%",
    "subscription": "1.5x",
    "rating": "Bullish",
    "user_linked_members": ["uuid1", "uuid2"],
    "user_allotted_count": 0,
    "user_not_allotted_count": 0
  }
]
```

---

### POST `/ipos/{ipo_id}/link`
Replace/sync the set of members linked to an IPO for the current user (max 50 member IDs). Creates pending `allotment_results` rows for newly linked members and removes results for deselected members.

**Request:**
```json
{
  "member_ids": ["uuid1", "uuid2", "uuid3"]
}
```
**Response 200:** `{ "linked": 2, "unlinked": 0, "total": 3 }`

---

### DELETE `/ipos/{ipo_id}/link/{member_id}`
Unlink a single member from an IPO.

**Response 204:** No content.

---

## Allotment Checking

### POST `/ipos/{ipo_id}/check`
Trigger background allotment checking for all active linked PANs of the current user for this IPO. Coalesces with an already-queued/running job for the same user and IPO.

**Response 202:**
```json
{
  "job_id": "uuid",
  "total_pans": 8,
  "message": "Check started"
}
```

---

### GET `/ipos/{ipo_id}/results`
Return the IPO metadata and the current user's linked members with their latest allotment results.

---

### GET `/jobs/{job_id}/status`
Poll checking job progress (scoped to the owning user, or any user for admins).

**Response 200:**
```json
{
  "job_id": "uuid",
  "ipo_id": "uuid",
  "status": "running",
  "total_pans": 8,
  "checked_pans": 5,
  "allotted_count": 2,
  "not_allotted_count": 3,
  "manual_count": 0,
  "results": [
    {
      "member_id": "uuid",
      "member_name": "Dad",
      "pan_masked": "XXXXX234F",
      "status": "allotted",
      "lots_allotted": 1,
      "shares_allotted": 30,
      "check_method": "http_post",
      "checked_at": "2026-12-31T10:05:00Z"
    }
  ]
}
```

---

### PATCH `/results/{result_id}`
Manually override an allotment result (strictly validated; extra fields rejected).

**Request:**
```json
{
  "status": "allotted",
  "lots_allotted": 1,
  "shares_allotted": 30
}
```
**Response 200:** Updated result object.

---

## Dashboard & History

### GET `/dashboard`
Get dashboard summary for the logged-in user.

**Response 200:**
```json
{
  "active_ipos": [],
  "latest_results": [],
  "summary": {
    "total_checks": 45,
    "allotted": 12,
    "not_allotted": 31,
    "pending": 2
  }
}
```

---

### GET `/dashboard/history`
Paginated history of all allotment results for the logged-in user.

**Query params:** `?ipo_id=&member_id=&status=&page=1&per_page=20`

---

### GET `/dashboard/history/export`
Export user history as spreadsheet-safe CSV (formula-injection neutralized).

**Response 200:** CSV file download (`text/csv`).

---

## User Settings

### GET `/settings`
Get notification settings for the authenticated user.

**Response 200:**
```json
{
  "email": "user@example.com",
  "email_notifications": true
}
```

---

### PATCH `/settings`
Update notification settings. Legacy removed fields are safely ignored by Pydantic.

**Request:** `{ "email_notifications": false }`  
**Response 200:** Updated settings object.

---

### DELETE `/settings/account`
Permanently delete the user account and all associated PAN records, links, and results. Rate limit: `5/minute`.

**Response 204:** No content.

---

## Admin Endpoints

> Require `is_admin: true` (`get_current_admin` dependency).

### POST `/admin/ipos`
Create a new IPO (`registrar`: `kfintech` | `linkintime` | `bigshare`; `status`: `upcoming` | `open` | `closed` | `allotting` | `allotted` | `listed` | `archived`; `registrar_url` must be `http`/`https`).

### PATCH `/admin/ipos/{ipo_id}`
Update IPO details with the same validation rules.

### DELETE `/admin/ipos/{ipo_id}`
Soft-delete an IPO (`is_active = false`).

### POST `/admin/ipos/{ipo_id}/trigger-check`
Manually trigger allotment check sweeps for all users linked to this IPO.

### GET `/admin/stats`
System health and allotment breakdown stats.

---

## Health Check

### GET `/health`
Public liveness endpoint (used by uptime monitors). Returns `{ "status": "ok" }`.

---

## Error Response Format

Errors return FastAPI's standard JSON format:
```json
{
  "detail": "Human-readable error message"
}
```

| Code | Meaning |
|---|---|
| 200 | Success |
| 201 | Created |
| 202 | Accepted (background check started) |
| 204 | Deleted (no content) |
| 400 | Bad request / validation error |
| 401 | Not authenticated / revoked or expired token |
| 403 | Forbidden (admin required or inactive account) |
| 404 | Not found |
| 409 | Conflict (duplicate email or PAN) |
| 422 | Unprocessable entity (Pydantic validation) |
| 429 | Rate limited |
| 500 | Server error |
| 503 | Service unavailable (e.g., Google OAuth unconfigured) |
