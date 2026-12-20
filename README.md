# CivicLens AI — Civic Issue Reporting & Complaint Management System

A complete full-stack MVP built with **React + Vite + Tailwind CSS**, **Java 21 + Spring Boot 3.3.2 + Spring Security + JWT**, **Spring Data JPA / Hibernate**, **MySQL**, **OpenStreetMap (Leaflet)**, **Spring Boot Mail (SMTP)**, and **Twilio SMS** integration.

---

## 1. Project Structure

```
d:\New folder (2)\
├── database/
│   ├── schema.sql          # Normalized MySQL schema (11 tables, FKs, unique & index constraints)
│   └── seed.sql            # Roles, bilingual categories, and municipal departments
├── backend/                # Spring Boot 3.3.2 REST API (Java 21, Maven)
├── frontend/               # React 18 + Vite + Tailwind CSS + Leaflet SPA
├── postman/
│   └── CivicLens_AI_API_Collection.json
└── .env.example
```

---

## 2. Reference Screen Mapping (All 11 Screens)

All 11 screens from the 6 uploaded reference images are reproduced faithfully:

| Screen | Route | Reference Source |
|---|---|---|
| Splash Screen | `/` | Blue-to-teal gradient with concentric pulsing rings & central emblem |
| Sign Up | `/register` | Curved royal-blue header, overlapping logo, pill floating-label inputs, strength meter, Terms link, teal pill CTA |
| Sign In | `/login` | Curved royal-blue header, Password + OTP Login tabs, Remember Me, Forgot Password, social links, teal pill CTA |
| Dual OTP Verification | `/verify-otp` | Email + Phone 6-digit OTP verification, 5-min expiry, cooldown, honest delivery status |
| Forgot Password | `/forgot-password` | OTP-verified password recovery flow |
| Report a Civic Issue | `/report` | Top brand bar, street/park backdrop, white card, category dropdown, dashed upload dropzone, Example Images, Detect My Location |
| Map & Upload At Site | `/report/map` | OpenStreetMap pin picker, emerald green Upload At Site bar, bilingual EN/HI offense list, Send bar |
| Department Selection Dialog | Modal on `/report/map` | Municipal department checklist modal (PWD, MCD, NDMC, DDA, DCB, Auto-Assign) |
| Issue Detail Submission | `/report/details` | Category title bar, situation textarea, photo preview & Recapture Image, VoiceRecorder note, blue Submit button |
| Complaints List (Started / Resolved) | `/complaints` | Amber-bordered pill search bar, horizontal status tabs, photo thumbnails, `Complaint registered By [Name]` |
| Complaint Information & Proofs | `/complaints/:id` | Officer/Provider card w/ call button, Status + Complaint No, Get Direction map toggle, Work Started & End Proof uploads, timeline |
| Complaint Status / Token Tracker | `/track` | Royal-blue `#0F6FC6` header, `Search Token Number`, category icon cards, 5-star ratings, `Similar Complaint >>` |

Additional role-based dashboards (styled in the same design system):
- **Citizen Dashboard** (`/dashboard`)
- **Officer Field Dashboard** (`/officer`)
- **Admin Command Center** (`/admin`)
- **Notifications** (`/notifications`) & **Profile** (`/profile`)

---

## 3. Database Setup (MySQL / MariaDB)

1. Start MySQL 8+ or MariaDB 10.4+ on port `3306`.
   - On this machine, MariaDB is available at `D:\files\New folder (2)\mysql\bin\mysqld.exe`.
2. Run `database/schema.sql` and `database/seed.sql`:
   ```sql
   SOURCE database/schema.sql;
   SOURCE database/seed.sql;
   ```
   *(Spring Boot also auto-creates/updates tables via Hibernate `ddl-auto=update` and seeds roles, categories, departments, and demo accounts via `DataInitializer`.)*

---

## 4. Configuring Email (SMTP) & SMS (Twilio)

CivicLens AI **never fakes delivery success**. If SMTP or Twilio credentials are not provided, the backend returns `deliveryStatus: "NOT_CONFIGURED"` and the frontend displays a clear amber notice explaining how to configure the provider.

### Email OTP & Notifications (Spring Boot Mail)
Set environment variables before starting the backend:
```powershell
$env:MAIL_ENABLED="true"
$env:MAIL_HOST="smtp.gmail.com"
$env:MAIL_PORT="587"
$env:MAIL_USERNAME="your-email@gmail.com"
$env:MAIL_PASSWORD="your-app-password"
$env:MAIL_FROM="your-email@gmail.com"
```

### Phone OTP (Twilio SMS)
Set environment variables before starting the backend:
```powershell
$env:SMS_PROVIDER="twilio"
$env:TWILIO_ACCOUNT_SID="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
$env:TWILIO_AUTH_TOKEN="your_auth_token"
$env:TWILIO_FROM_NUMBER="+1xxxxxxxxxx"
```

> **Local dev only:** To inspect generated OTP codes on the backend server console when SMTP/Twilio are unconfigured, set `$env:OTP_DEV_CONSOLE="true"`. OTP codes are **never** returned in HTTP API responses and are always stored BCrypt-hashed.

---

## 5. Running the Application

### Backend (Spring Boot)
```powershell
$env:JAVA_HOME = "C:\Users\sivak\.vscode\extensions\redhat.java-1.56.0-win32-x64\jre\21.0.12.1-win32-x86_64"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = ""   # set your MySQL password
cd "d:\New folder (2)\backend"
& "D:\files\aicte portal\smartbook\apache-maven-3.9.16-bin\apache-maven-3.9.16\bin\mvn.cmd" spring-boot:run
```
API runs at `http://localhost:8080/api`.

*(Optional zero-MySQL local evaluation profile: add `-Dspring-boot.run.profiles=h2`.)*

### Frontend (React + Vite)
```powershell
cd "d:\New folder (2)\frontend"
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` requests automatically to `http://localhost:8080`.

---

## 6. Seeded Demo Accounts (Dev Evaluation)

Created automatically when `SEED_DEMO_DATA=true` (default):

| Role | Email | Phone | Password |
|---|---|---|---|
| **Admin** | `admin@civiclens.ai` | `+919000000001` | `Admin@12345` |
| **Officer (PWD)** | `officer@civiclens.ai` | `+919000000002` | `Officer@12345` |
| **Officer (SWM)** | `ananya.officer@civiclens.ai` | `+919000000004` | `Officer@12345` |
| **Citizen** | `citizen@civiclens.ai` | `+919000000003` | `Citizen@12345` |

> Disable demo seeding in production by setting `SEED_DEMO_DATA=false` and rotating `JWT_SECRET`.

---

## 7. Security Highlights

- **BCrypt** password hashing and **BCrypt-hashed OTP storage** (zero plaintext secrets in DB).
- **OTP policy**: 6 digits (`SecureRandom`), 5-minute expiration, 60-second resend cooldown, max 5 attempts, invalidation on success/resend, single-use enforcement.
- **JWT revocation on logout** via `revoked_tokens` table (`jti` check on every request).
- **Role-based access control** (`CITIZEN`, `OFFICER`, `ADMIN`) enforced via Spring Security & `@PreAuthorize`; officers can only view/manage complaints assigned to them.
- **IP-based rate limiting** on `/api/auth/**` and OTP endpoints (`429 Too Many Requests`).
- **Upload hygiene**: MIME & extension allowlist, 10 MB limit, UUID filenames, path-traversal guards.

---

## 8. API Testing

Import `postman/CivicLens_AI_API_Collection.json` into Postman or Insomnia.

