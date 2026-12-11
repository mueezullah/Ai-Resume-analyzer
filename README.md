# Resumind — AI Resume Analyzer

Full-stack monorepo with a React Router SPA frontend (`frontend/`) and a Fastify + PostgreSQL backend (`backend/`).

## Prerequisites

- Node.js 20+
- Docker & Docker Compose

## Setup

### 1. Start PostgreSQL

```bash
docker compose up -d
```

### 2. Configure & Run Backend

```bash
cd backend
cp .env.example .env
npm install
npm run db:migrate
npm run dev
```

The backend API will run on `http://localhost:4000`.

### 3. Configure & Run Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The frontend will run on `http://localhost:5173`.
