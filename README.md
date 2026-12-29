# Modular Management System

A production-ready, security-focused full-stack web application built with **Next.js (App Router + TypeScript + Tailwind CSS)**, **Python FastAPI (Pydantic v2)**, and **MongoDB (PyMongo Async)** featuring an integrated **Project Portfolio & Encrypted Technical Credential Vault**.

---

## 1. Implemented Modules

| Module | Route / Prefix | Status | Description |
| --- | --- | --- | --- |
| **Module 01 — Authentication** | `/login`, `/api/v1/auth/*` | Implemented | Email/password login, Argon2id verification, JWT + MongoDB-tracked sessions, HttpOnly cookie transport, logout invalidation, protected routes |
| **Module 02 — Application Layout** | `(protected)/*` | Implemented | Responsive collapsible sidebar (Dashboard, Project Management, Settings, Logout), header with active page title & profile dropdown |
| **Module 03 — Dashboard** | `/dashboard`, `/api/v1/dashboard/overview` | Implemented | Authenticated welcome banner, server date, real session & user overview, module registry, and empty activity/metric placeholders |
| **Module 06 — Project Management & Vault** | `/project-management/*`, `/api/v1/projects/*` | Implemented | Full project CRUD, image upload storage, tech stack, multi-server registry, URL & encrypted DB URI vault, AES-256-GCM credential vault with password re-auth reveal, audit logs, search/filter/sort/pagination, duplicate/archive/delete |
| **Module 05 — Settings** | `/settings` | Coming Soon | Provisioned protected route with Coming Soon UI (implementation deferred to next phase) |

---

## 2. Database Collections & Indexes

- **`users`**: `_id`, `full_name`, `email` (unique `uniq_users_email`), `password_hash`, `role` (`idx_users_role`), `is_active`, `created_at`, `updated_at`.
- **`sessions`**: `_id`, `jti` (unique `uniq_sessions_jti`), `user_id` (`idx_sessions_user_id`), `is_revoked`, `revoked_at`, `created_at`, `expires_at` (TTL `ttl_sessions_expires_at`).
- **`projects`**: `_id`, `name` (`idx_projects_name`), `slug` (unique `uniq_projects_slug`), `description`, `image_url`, `category`, `status` (`idx_projects_status`), `start_date`, `end_date`, `tags`, `technologies` (`idx_projects_tech_frontend`, `idx_projects_tech_backend`, `idx_projects_tech_database`), `servers`, `application_urls` (stores `encrypted_mongodb_uri`), `technical_notes`, `created_by` (`idx_projects_owner_updated`), `created_at`, `updated_at`, `archived_at`.
- **`project_credentials`**: `_id`, `project_id` (`idx_credentials_project_updated`), `title`, `platform`, `login_url`, `username`, `email`, `encrypted_password`, `encrypted_secret`, `category`, `description`, `created_by`, `created_at`, `updated_at`.
- **`project_audit_logs`**: `_id`, `project_id` (`idx_audit_project_timestamp`), `credential_id`, `action`, `performed_by`, `performed_by_email`, `metadata`, `timestamp`.

---

## 3. Security Architecture

- **Authentication**: Argon2id password hashing + JWT tokens backed by MongoDB session revocation (`HttpOnly`, `SameSite=Lax`, `Secure` in production).
- **Credential & DB URI Vault**: AES-256-GCM authenticated encryption (`cryptography.hazmat.primitives.ciphers.aead.AESGCM`) with per-owner/per-field AAD binding and 96-bit random nonces (`VAULT_ENCRYPTION_KEY` stored exclusively in backend env).
- **Zero-Leak API Responses**: Normal `GET` list and detail responses mask `mongodb_uri` and credential secrets (`••••••••••••`).
- **Fresh Re-Authentication & Audit Logging**: `POST .../reveal` and `POST .../reveal-db-uri` verify the user's current password via Argon2id, enforce a sliding-window rate limit (`10` req / `60s`), set `Cache-Control: no-store`, and log an immutable audit entry.
- **Image Upload Hardening**: Streams chunks up to `5 MB`, verifies both filename extension and binary magic headers (JPEG, PNG, WEBP), stores files with UUID names under `backend/uploads/projects/`, and gates media reads behind authentication & ownership checks.
- **Input Hygiene**: Blocks `javascript:` / `data:` URLs, validates IPv4/IPv6 addresses, and rejects SSH private keys in server/notes text fields.

---

## 4. Environment Configuration

Copy `.env.example` files and configure real secrets (never commit `.env` files):

### Backend (`backend/.env`)

```bash
cd backend
cp .env.example .env
python3 -c "import secrets; print(secrets.token_urlsafe(64))"       # JWT_SECRET_KEY
python3 -c "import base64, secrets; print(base64.urlsafe_b64encode(secrets.token_bytes(32)).decode())"  # VAULT_ENCRYPTION_KEY
```

### Frontend (`frontend/.env.local`)

```bash
cd frontend
cp .env.example .env.local
```

---

## 5. Setup, Seeding, and Running

```bash
# 1. Seed initial administrator account from backend/.env
cd backend
.venv/bin/python -m scripts.seed_admin

# 2. Run Backend API (http://localhost:8000, OpenAPI at /docs)
.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# 3. Run Frontend App (http://localhost:3000)
cd ../frontend
npm run dev
```

---

## 6. API Endpoints

### Auth, Dashboard & System
- `GET /api/v1/health`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `GET /api/v1/dashboard/overview`

### Projects & Media
- `POST /api/v1/projects/upload-image`
- `GET /api/v1/projects/media/{filename}`
- `POST /api/v1/projects`
- `GET /api/v1/projects` (`search`, `status`, `frontend_tech`, `backend_tech`, `database_tech`, `sort`, `page`, `page_size`)
- `GET /api/v1/projects/{project_id}`
- `PUT /api/v1/projects/{project_id}`
- `DELETE /api/v1/projects/{project_id}`
- `POST /api/v1/projects/{project_id}/duplicate`
- `PATCH /api/v1/projects/{project_id}/archive`
- `POST /api/v1/projects/{project_id}/reveal-db-uri`
- `GET /api/v1/projects/{project_id}/audit-logs`

### Credential Vault
- `POST /api/v1/projects/{project_id}/credentials`
- `GET /api/v1/projects/{project_id}/credentials`
- `GET /api/v1/projects/{project_id}/credentials/{credential_id}`
- `PUT /api/v1/projects/{project_id}/credentials/{credential_id}`
- `DELETE /api/v1/projects/{project_id}/credentials/{credential_id}`
- `POST /api/v1/projects/{project_id}/credentials/{credential_id}/reveal`

---

## 7. Running Tests & Checks

```bash
# Backend (Pytest + real MongoDB)
cd backend && .venv/bin/pytest -v

# Frontend (Vitest, TypeScript, ESLint, Next.js production build)
cd frontend && npm test && npm run typecheck && npm run lint && npm run build
```
