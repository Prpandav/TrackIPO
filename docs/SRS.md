# Software Requirements Specification (SRS)
## AutoIPO — IPO Allotment Tracker

**Version:** 1.0  
**Date:** October 2026  
**Status:** Approved for Development

---

## 1. Introduction

### 1.1 Purpose
This document specifies the functional and non-functional requirements for AutoIPO, a web application that automates the checking of IPO allotment status across multiple PAN numbers for families and groups.

### 1.2 Scope
AutoIPO is a public web application available to all users. It stores PAN numbers securely (encrypted), tracks IPOs and their allotment dates, and automatically checks allotment status by scraping official registrar websites.

### 1.3 Problem Statement
When an IPO's allotment date arrives, investors must manually visit each registrar's website and enter their PAN individually to check allotment status. For families with 10–20 bank accounts and PANs, this is highly repetitive and time-consuming.

### 1.4 Definitions

| Term | Meaning |
|---|---|
| PAN | Permanent Account Number — India's tax identity number |
| IPO | Initial Public Offering |
| Registrar | Official entity that manages IPO applications (KFintech, Link Intime, Bigshare, Cameo) |
| Allotment | Whether shares were assigned to an applicant |
| Member | A family member / person whose PAN is tracked |

---

## 2. Overall Description

### 2.1 Product Perspective
AutoIPO is a standalone web application with a REST API backend (Python/FastAPI) and React frontend. It communicates with external registrar websites for allotment data and Brevo SMTP for email notifications.

### 2.2 User Classes

| User Type | Description |
|---|---|
| **Regular User** | Registers, adds PANs, tracks IPOs, checks allotment |
| **Admin** | Manages IPO list, registrar mappings, monitors system health |

### 2.3 Operating Environment
- Web browser (Chrome, Firefox, Safari, Edge — latest 2 versions)
- Mobile-responsive web UI (no native app in V1)
- Backend hosted on Render.com (free tier initially)
- Database on Neon.tech (PostgreSQL)

---

## 3. Functional Requirements

### 3.1 User Authentication

| ID | Requirement |
|---|---|
| AUTH-01 | User can register with email + password |
| AUTH-02 | Password must be minimum 8 characters |
| AUTH-03 | Passwords stored as bcrypt hash — never plain text |
| AUTH-04 | User can log in and receive a JWT access token |
| AUTH-05 | JWT token expires after 24 hours |
| AUTH-06 | User can log out (token invalidated client-side) |
| AUTH-07 | User can reset password via email link |

### 3.2 Member & PAN Management

| ID | Requirement |
|---|---|
| PAN-01 | User can add a family member with: name, PAN number |
| PAN-02 | PAN number is validated (format: AAAAA9999A) before saving |
| PAN-03 | PAN is stored encrypted (Fernet AES-128) in the database |
| PAN-04 | PAN is displayed masked in UI (e.g., XXXXX1234X) by default |
| PAN-05 | User can reveal full PAN on explicit click |
| PAN-06 | User can edit member name |
| PAN-07 | User can delete a member (with confirmation) |
| PAN-08 | No limit on number of members per user (MVP: max 50) |
| PAN-09 | PAN uniqueness is enforced per user account |

### 3.3 IPO Management

| ID | Requirement |
|---|---|
| IPO-01 | Admin can add an IPO: name, registrar, open date, close date, allotment date, listing date |
| IPO-02 | IPO is linked to one of 4 registrars: KFintech, Link Intime, Bigshare, Cameo |
| IPO-03 | IPO list is visible to all logged-in users |
| IPO-04 | User can mark which members applied for a specific IPO |
| IPO-05 | User can unlink a member from an IPO |
| IPO-06 | System automatically marks IPO as "Ready to Check" when allotment date is reached |
| IPO-07 | Admin can manually trigger allotment check for any IPO |

### 3.4 Allotment Checking

| ID | Requirement |
|---|---|
| CHECK-01 | User can click "Check All" on an IPO to trigger allotment checking for all their linked PANs |
| CHECK-02 | System tries to check each PAN automatically via scraper |
| CHECK-03 | Scraper attempts: (1) direct HTTP POST, (2) OCR on CAPTCHA, (3) mark as manual |
| CHECK-04 | Each PAN check runs independently — one failure does not stop others |
| CHECK-05 | Result stored: Allotted / Not Allotted / Manual Required / Pending |
| CHECK-06 | User can manually override/set result for any PAN |
| CHECK-07 | System retries failed checks up to 3 times with 5-minute delay |
| CHECK-08 | "Check All" button is disabled while checks are in progress |
| CHECK-09 | Real-time status updates shown during checking (polling every 5s) |

### 3.5 Dashboard

| ID | Requirement |
|---|---|
| DASH-01 | Dashboard shows current/recent IPO results for the logged-in user |
| DASH-02 | Results table: Member Name, Masked PAN, IPO Name, Status, Lots |
| DASH-03 | Summary counters: Allotted / Not Allotted / Pending / Manual |
| DASH-04 | Status badges: ✅ Allotted, ❌ Not Allotted, ⏳ Checking, ⚠️ Manual Required |
| DASH-05 | IPO selector to switch between IPOs on dashboard |
| DASH-06 | Last checked timestamp shown per IPO |
| DASH-07 | Direct link to registrar website for manual PANs |

### 3.6 History

| ID | Requirement |
|---|---|
| HIST-01 | User can view history of all past IPO results |
| HIST-02 | Filter by: IPO name, member, date range, status |
| HIST-03 | History is paginated (20 records per page) |
| HIST-04 | Export history to CSV |
| HIST-05 | History is retained indefinitely |

### 3.7 Email Notifications

| ID | Requirement |
|---|---|
| NOTIF-01 | Email sent when allotment results are fully checked for an IPO |
| NOTIF-02 | Email includes summary table: Member, Status per IPO |
| NOTIF-03 | User can enable/disable email notifications in settings |
| NOTIF-04 | Email sent via Brevo SMTP |
| NOTIF-05 | Reminder email day before allotment date (optional, user configurable) |

### 3.8 Admin Panel

| ID | Requirement |
|---|---|
| ADMIN-01 | Admin can add/edit/delete IPOs |
| ADMIN-02 | Admin can view all users (no PAN data visible to admin) |
| ADMIN-03 | Admin can see system health: scraper success rate, errors |
| ADMIN-04 | Admin can manually trigger re-check for an IPO |
| ADMIN-05 | Admin login is separate from regular user login |

---

## 4. Non-Functional Requirements

### 4.1 Security

| ID | Requirement |
|---|---|
| SEC-01 | All API endpoints require authentication (except login/register) |
| SEC-02 | PANs encrypted with Fernet (AES-128) before database storage |
| SEC-03 | Passwords hashed with bcrypt (cost factor 12) |
| SEC-04 | HTTPS enforced in production |
| SEC-05 | API rate limiting: max 60 requests/minute per IP |
| SEC-06 | JWT tokens signed with HS256 algorithm |
| SEC-07 | Admin routes require admin role claim in JWT |
| SEC-08 | User can only access their own data — no cross-user data access |
| SEC-09 | PAN data is never logged in application logs |

### 4.2 Performance

| ID | Requirement |
|---|---|
| PERF-01 | Dashboard loads in under 2 seconds |
| PERF-02 | Allotment check for 15 PANs completes in under 5 minutes |
| PERF-03 | API response time under 500ms for non-scraping endpoints |

### 4.3 Reliability

| ID | Requirement |
|---|---|
| REL-01 | Scraper failure for one PAN does not fail others |
| REL-02 | All check job states persisted in DB — survives server restart |
| REL-03 | Failed checks are retried up to 3 times before marking manual |
| REL-04 | System sends notification even for partial results |

### 4.4 Usability

| ID | Requirement |
|---|---|
| USE-01 | Mobile-responsive UI (works on phone browsers) |
| USE-02 | PAN masked by default, revealed on click |
| USE-03 | Check progress shown in real-time |
| USE-04 | Clear error messages when manual check required |

---

## 5. Supported Registrars

| Registrar | Website | Priority |
|---|---|---|
| KFintech | ipostatus.kfintech.com | V1 (MVP) |
| Link Intime (MUFG) | linkintime.co.in | V1 (MVP) |
| Bigshare Services | bigshareonline.com | V2 |
| Cameo Corporate | cameoind.com | V2 |

---

## 6. Out of Scope (V1)

- Native mobile app (web-responsive only in V1)
- Telegram notifications (V2)
- Broker integrations (Zerodha, Groww API)
- GMP (Grey Market Premium) tracking
- Subscription / apply-for-IPO features
- SMS notifications
- Multiple languages

---

## 7. Versioning Plan

| Version | Scope |
|---|---|
| **V1 (MVP)** | Auth, PAN management, IPO tracking, KFintech + Link Intime scrapers, dashboard, history, email notifications |
| **V2** | Bigshare + Cameo scrapers, Telegram notifications, auto-IPO discovery from NSE, scheduled auto-check, 2captcha integration |
| **V3** | Mobile app, premium features, monetization |
