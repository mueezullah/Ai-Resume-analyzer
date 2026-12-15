# Resumind — AI Resume Analyzer

Full-stack AI resume analyzer built with a **React 19 + React Router v7 (SPA) + Tailwind CSS** frontend (`frontend/`) and an **Express 5 + PostgreSQL (Drizzle ORM) + Google Gemini** backend (`backend/`).

## Prerequisites

- **Node.js 20+** and `npm`
- **Docker & Docker Compose** (for local PostgreSQL 16), or a hosted PostgreSQL database (such as Neon)

## Setup from a Fresh Clone

### 1. Start PostgreSQL

Using Docker Compose from the repository root:

```bash
docker compose up -d
```

This starts PostgreSQL 16 on `localhost:5432` with database `resumind` and credentials `postgres` / `postgres`.

*(Alternatively, use any PostgreSQL 16+ instance such as Neon and set its connection string in `backend/.env`.)*

### 2. Configure Environment Variables

**Backend (`backend/.env`):**

```bash
cd backend
cp .env.example .env
```

Key variables in `backend/.env`:
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — Random secret (minimum 32 characters)
- `FRONTEND_URL` — Allowed CORS origin (default `http://localhost:5173`)
- `API_BASE_URL` — Public backend base URL for local file URLs (default `http://localhost:4000`)
- `AI_MOCK` — Set `true` for deterministic mock feedback without calling Gemini, or `false` with `GEMINI_API_KEY` set for real AI analysis
- `STORAGE_DRIVER` — `local` (writes to `backend/uploads/`) or `s3` (S3 / Cloudflare R2)

**Frontend (`frontend/.env`):**

```bash
cd frontend
cp .env.example .env
```

- `VITE_API_URL` — Backend API URL (default `http://localhost:4000`)

### 3. Install Dependencies & Run Migrations

```bash
# Backend
cd backend
npm install
npm run db:migrate

# Frontend
cd ../frontend
npm install
```

### 4. Run Both Services

**Development:**

```bash
# Terminal 1 (Backend on http://localhost:4000)
cd backend
npm run dev

# Terminal 2 (Frontend on http://localhost:5173)
cd frontend
npm run dev
```

**Backend Production Build & Start:**

```bash
cd backend
npm run build
npm start
```

## AI Mock vs. Real Gemini AI

- **`AI_MOCK=true`**: Returns valid structured `Feedback` immediately without calling Google Gemini—useful for local development and testing without an API key.
- **`AI_MOCK=false`**: Requires `GEMINI_API_KEY` and sends the uploaded PDF to Google Gemini (`gemini-2.5-flash`), validating the JSON response against `FeedbackSchema` with an automatic retry on parse/validation failure.

## Switching to S3 / Cloudflare R2 Storage

By default (`STORAGE_DRIVER=local`), uploaded PDFs and PNG previews are saved under `backend/uploads/` and served through `GET /api/files/*key` with ownership checks.

To use S3 or Cloudflare R2 in production, set in `backend/.env`:

```env
STORAGE_DRIVER=s3
S3_BUCKET=your-bucket-name
S3_REGION=us-east-1
S3_ENDPOINT=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_FORCE_PATH_STYLE=false
```

For AWS S3, leave `S3_ENDPOINT` empty and configure `S3_REGION` for the bucket. Static credentials are optional: when AWS IAM credentials are available to the runtime (for example, through an ECS task role or EC2 instance role), leave `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` empty. If static credentials are used, set both values.

For Cloudflare R2, set `S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com`, use `S3_REGION=auto`, and set `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`. R2 setup commonly also requires `S3_FORCE_PATH_STYLE=true`.

When `STORAGE_DRIVER=s3`, `imageUrl` and `resumeUrl` in API responses are 15-minute presigned URLs.

## API Overview

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Create account, set HTTP-only JWT cookie |
| `POST` | `/api/auth/login` | Public | Authenticate, set HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear auth cookie |
| `GET` | `/api/auth/me` | Required | Return current authenticated user |
| `GET` | `/api/resumes` | Required | List user's resumes (`created_at DESC`) |
| `GET` | `/api/resumes/:id` | Required | Get resume detail + `jobDescription` |
| `POST` | `/api/resumes/analyze` | Required | Upload `pdf` + `image` + job fields, run AI, save |
| `DELETE` | `/api/resumes/:id` | Required | Delete one resume and its stored files |
| `DELETE` | `/api/resumes` | Required | Wipe all of the user's resumes and files |
| `GET` | `/api/files/*key` | Required | Stream local file (ownership verified) |
