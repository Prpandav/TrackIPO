# API Specification
## AutoIPO — REST API

**Base URL (local):** `http://localhost:8000/api/v1`  
**Base URL (prod):** `https://your-app.onrender.com/api/v1`  
**Auth:** Bearer JWT token in `Authorization` header  
**Content-Type:** `application/json`

---

## Authentication

### POST `/auth/register`
Register a new user.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123"
}
```
**Response 201:**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "created_at": "2026-10-05T10:00:00Z"
}
```

---

### POST `/auth/login`
Login and get JWT token.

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
  "expires_in": 86400
}
```

---

### POST `/auth/forgot-password`
Request password reset email.

**Request:** `{ "email": "user@example.com" }`  
**Response 200:** `{ "message": "Reset email sent if account exists" }`

---

### POST `/auth/reset-password`
Reset password using token from email.

**Request:** `{ "token": "...", "new_password": "newpass123" }`  
**Response 200:** `{ "message": "Password updated" }`

---

## Members (PANs)

### GET `/members`
Get all members for the logged-in user.

**Response 200:**
```json
[
  {
    "id": "uuid",
    "name": "Dad",
    "pan_masked": "XXXXX1234X",
    "is_active": true,
    "created_at": "2026-10-01T00:00:00Z"
  }
]
```

---

### POST `/members`
Add a new family member with PAN.

**Request:**
```json
{
  "name": "Dad",
  "pan": "ABCDE1234F"
}
```
**Response 201:**
```json
{
  "id": "uuid",
  "name": "Dad",
  "pan_masked": "XXXXX1234F"
}
```
**Errors:**
- `400` — Invalid PAN format
- `409` — PAN already exists for this user

---

### GET `/members/{member_id}/pan`
Reveal full PAN (explicit user action).

**Response 200:** `{ "pan": "ABCDE1234F" }`

---

### PATCH `/members/{member_id}`
Update member name.

**Request:** `{ "name": "Father" }`  
**Response 200:** Updated member object.

---

### DELETE `/members/{member_id}`
Delete a member and all their IPO links and results.

**Response 204:** No content.

---

## IPOs

### GET `/ipos`
Get all IPOs (active, upcoming, recent).

**Query params:** `?status=allotting&limit=20&offset=0`

**Response 200:**
```json
[
  {
    "id": "uuid",
    "name": "ABC Technologies Ltd IPO",
    "short_name": "ABC IPO",
    "registrar": "kfintech",
    "open_date": "2026-10-01",
    "close_date": "2026-10-03",
    "allotment_date": "2026-10-08",
    "listing_date": "2026-10-10",
    "status": "allotting",
    "registrar_url": "https://ipostatus.kfintech.com/...",
    "user_linked_members": ["uuid1", "uuid2"]
  }
]
```

---

### GET `/ipos/{ipo_id}`
Get single IPO details with user's linked members and results.

**Response 200:** IPO object + `results` array for user's linked members.

---

### POST `/ipos/{ipo_id}/link`
Link member(s) to an IPO (who applied).

**Request:**
```json
{
  "member_ids": ["uuid1", "uuid2", "uuid3"]
}
```
**Response 200:** `{ "linked": 3, "already_linked": 0 }`

---

### DELETE `/ipos/{ipo_id}/link/{member_id}`
Unlink a member from an IPO.

**Response 204:** No content.

---

## Allotment Checking

### POST `/ipos/{ipo_id}/check`
Trigger allotment checking for all user's linked PANs for this IPO.

**Response 202:**
```json
{
  "job_id": "uuid",
  "total_pans": 8,
  "message": "Check started"
}
```

---

### GET `/jobs/{job_id}/status`
Poll checking job progress (call every 5 seconds from frontend).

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
      "pan_masked": "XXXXX1234X",
      "status": "allotted",
      "lots_allotted": 1,
      "check_method": "http_post",
      "checked_at": "2026-10-08T10:05:00Z"
    }
  ]
}
```

---

### PATCH `/results/{result_id}`
Manually set allotment result (user override).

**Request:**
```json
{
  "status": "allotted",
  "lots_allotted": 1
}
```
**Response 200:** Updated result object.

---

## Dashboard & History

### GET `/dashboard`
Get dashboard summary for logged-in user.

**Response 200:**
```json
{
  "active_ipos": [...],
  "latest_results": [...],
  "summary": {
    "total_checks": 45,
    "allotted": 12,
    "not_allotted": 31,
    "pending": 2
  }
}
```

---

### GET `/history`
Paginated history of all allotment results.

**Query params:** `?ipo_id=&member_id=&status=&from=&to=&page=1&per_page=20`

**Response 200:**
```json
{
  "total": 150,
  "page": 1,
  "per_page": 20,
  "results": [...]
}
```

---

### GET `/history/export`
Export history as CSV.

**Response 200:** CSV file download.  
**Content-Type:** `text/csv`

---

## User Settings

### GET `/settings`
Get user settings.

**Response 200:**
```json
{
  "email": "user@example.com",
  "email_notifications": true,
  "telegram_chat_id": null
}
```

---

### PATCH `/settings`
Update user settings.

**Request:** `{ "email_notifications": false }`  
**Response 200:** Updated settings.

---

### DELETE `/settings/account`
Delete user account and all data (GDPR/data deletion).

**Response 204:** Account and all associated data deleted.

---

## Admin Endpoints

> Require `is_admin: true` in JWT claims.

### POST `/admin/ipos`
Create a new IPO.

**Request:**
```json
{
  "name": "ABC Technologies Ltd IPO",
  "short_name": "ABC IPO",
  "registrar": "kfintech",
  "open_date": "2026-10-01",
  "close_date": "2026-10-03",
  "allotment_date": "2026-10-08",
  "listing_date": "2026-10-10",
  "registrar_url": "https://ipostatus.kfintech.com/ipostatus"
}
```

### PATCH `/admin/ipos/{ipo_id}`
Update IPO details.

### DELETE `/admin/ipos/{ipo_id}`
Soft-delete an IPO.

### POST `/admin/ipos/{ipo_id}/trigger-check`
Manually trigger allotment check for ALL users linked to this IPO.

### GET `/admin/stats`
System health stats.

---

## Error Response Format

All errors return:
```json
{
  "detail": "Human-readable error message",
  "code": "ERROR_CODE",
  "field": "field_name"  // optional, for validation errors
}
```

**Common HTTP status codes:**
| Code | Meaning |
|---|---|
| 200 | Success |
| 201 | Created |
| 204 | Deleted (no content) |
| 400 | Bad request / validation error |
| 401 | Not authenticated |
| 403 | Forbidden (not your resource) |
| 404 | Not found |
| 409 | Conflict (duplicate) |
| 422 | Unprocessable entity (Pydantic validation) |
| 429 | Rate limited |
| 500 | Server error |
