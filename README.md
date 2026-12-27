# KhitFlow (ခေတ်ဖလိုး)

Bilingual (**Myanmar `my` + English `en`**) AI operations and workflow automation platform built for Myanmar SMEs and private-sector businesses.

KhitFlow combines a **simple direct AI chat**, a **5-block visual workflow canvas** (compiled to **Google ADK 2.0**), **TypeSafe Jev** (`ClassifierNode`) fast System-1 routing, **LiteLLM** multi-provider LLMs (OpenAI, Gemini, Anthropic), and **1-click human-in-the-loop approvals** across **Web Chat, Telegram, Meta Messenger, WhatsApp Cloud API, and Viber**.

> For a deep technical walkthrough with system diagrams, request flows, and database ER schema, see **[ARCHITECTURE.md](./ARCHITECTURE.md)**.

---

## Table of Contents

- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Day-1 Showcase Workflows](#day-1-showcase-workflows)
- [Repository Structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Setup & Installation Guide](#setup--installation-guide)
  - [Option A: Local Dev (Recommended While Coding)](#option-a-local-dev-recommended-while-coding)
  - [Option B: Full Stack via Docker Compose](#option-b-full-stack-via-docker-compose)
- [Environment Variables](#environment-variables)
- [Logging In & Demo Modes](#logging-in--demo-modes)
- [Viewing the Database (DBeaver)](#viewing-the-database-dbeaver)
- [Verification & Quality Checks](#verification--quality-checks)
- [API Overview](#api-overview)
- [Team Workflow & Conventions](#team-workflow--conventions)
- [Troubleshooting](#troubleshooting)
- [Further Reading](#further-reading)

---

## Key Features

- **Decoupled Visual Flow Canvas** — Edit `WorkflowGraphSpec` JSON visually with 5 block types (`trigger`, `classifier`, `llm_agent`, `approval`, `reply`) using `@xyflow/react` v13. The backend compiles graphs into runnable Google ADK 2.0 `Workflow` apps.
- **System-1 Routing + System-2 Reasoning** — Routes customer messages with `ClassifierNode` (TypeSafe Jev `jev-latest` → `LlmClassifier` → deterministic offline mock fallback via `ResilientClassifier`), then invokes `LlmAgent` only when needed.
- **Human-in-the-Loop (HITL) Approvals** — High-value KBZPay/WavePay slips or VIP escalations pause via ADK `RequestInput` and land in the workspace **Approvals Inbox** for 1-click approve/reject resume.
- **Multi-Channel Webhook Gateway** — Unified webhook handling with constant-time secret/HMAC verification for **Telegram**, **Viber**, **Meta Messenger**, and **WhatsApp Cloud API** (plus built-in **Web Chat**). Telegram and Viber support automatic webhook registration and outbound reply delivery.
- **BYOK AI Provider Keys** — Workspaces can store encrypted API keys (OpenAI, Gemini, Anthropic, TypeSafe Jev) in PostgreSQL via the **Models** page, falling back cleanly to `.env` defaults.
- **Bilingual (`en` / `my`) Throughout** — Every UI string has English and Myanmar parity enforced by automated Vitest checks.
- **Multi-Tenant Security** — Argon2id password hashing, HS256 JWT access tokens + HttpOnly refresh cookies, Fernet encryption for stored secrets, per-IP rate limiting, safety prompt-injection guardrails, and `workspace_id` scoping on every query.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 16 (App Router, `standalone` output), React 19, TypeScript 5.9, Tailwind CSS 4, TanStack Query v5, `@xyflow/react` v13, Lucide Icons, Zod |
| **Backend** | Python 3.11+ (Docker uses 3.13), FastAPI, Pydantic v2, SQLAlchemy 2 (async), `asyncpg`, `httpx`, `pwdlib[argon2]`, PyJWT, Cryptography (Fernet), `uvicorn` |
| **AI & Orchestration** | `google-adk >= 2.17` (`Workflow`, `ClassifierNode`, `LlmAgent`, `FunctionNode`, `RequestInput`, `ResumabilityConfig`), TypeSafe Jev (`jev-latest`), LiteLLM |
| **Database** | PostgreSQL 16 (`postgres:16-alpine` in Docker Compose; no SQLite fallback) |
| **Tooling & CI/CD** | `uv`, Ruff, Bandit, Pytest, Vitest, Docker multi-stage non-root images, GitHub Actions, Trivy, Terraform (GCP Cloud Run & AWS ECS Fargate) |

---

## Day-1 Showcase Workflows

Every new workspace (including the dev demo workspace) is auto-seeded with 4 Myanmar SME workflows and 5 channel slots:

1. **Online Shop Order & KBZPay/WavePay Verification** — Jev `Choice` triage + Jev `Binary` high-value gate + staff approval in Inbox.
2. **Bilingual Customer Support & VIP Escalation Desk** — Jev `Choice` triage + manager sign-off for refunds and VIP complaints.
3. **Clinic, Salon & Showroom Appointment Desk** — Natural Burmese/English appointment booking & FAQ handling.
4. **Logistics COD & Myanmar Address Completeness Gate** — Jev `Binary` gate checking township, street/ward, and phone completeness.

---

## Repository Structure

```text
KhitFlow_v1/
├── README.md                       # Team onboarding, setup & run guide (this file)
├── ARCHITECTURE.md                 # System architecture, Mermaid diagrams & ER schema
├── AGENTS.md / GEMINI.md           # Coding-agent rules and conventions
├── .agents-cli-spec.md             # ADK 2.0 agent specification
├── .env.example                    # Safe environment variable template (copy to .env)
├── docker-compose.yml              # PostgreSQL 16 (port 5433) + Backend (8000) + Frontend (8080)
├── .github/workflows/
│   ├── ci.yml                      # Backend (Postgres 16 service), Frontend & Trivy security scans
│   └── cd.yml                      # Manual dispatch deploy to GCP Cloud Run or AWS ECS Fargate
├── backend/
│   ├── Dockerfile                  # Multi-stage non-root Python 3.13 + uv image
│   ├── pyproject.toml / uv.lock    # Locked Python dependencies & tool config (Ruff, Pytest)
│   ├── alembic.ini                 # Alembic config (reserved for versioned migrations)
│   ├── eval/day1_eval.json         # Starter evaluation dataset
│   ├── tests/                      # Deterministic unit & integration tests (PostgreSQL)
│   └── app/
│       ├── main.py                 # FastAPI app factory, CORS, security headers, 503 DB handler
│       ├── core/                   # config.py, database.py, security.py, rate_limit.py
│       ├── models/                 # SQLAlchemy 2 ORM models (8 tables)
│       ├── schemas/                # Strict Pydantic v2 request/response & WorkflowGraphSpec models
│       ├── services/               # auth_service.py (register, login, demo seed, JWT issuance)
│       ├── channels/               # adapters.py (Telegram, Viber, Meta Messenger & WhatsApp)
│       ├── orchestrator/           # adk_compiler, classifier_factory, model_router, guardrails, runner, templates
│       └── api/v1/                 # auth, health, workflows, chat_inbox, channels, models_config
├── frontend/
│   ├── Dockerfile                  # Multi-stage non-root Next.js standalone image
│   ├── next.config.ts              # Next.js 16 config & security headers
│   ├── package.json / package-lock.json
│   ├── public/                     # Static assets
│   └── src/
│       ├── app/                    # App Router pages (/, /login, /register, /app/*, /api/[...path] proxy)
│       ├── components/             # LandingPage, AuthPage, WorkspaceLayout, FlowCanvasNode, HeroAgentStage
│       ├── i18n/                   # I18nContext, translations.ts (en/my), translations.test.ts
│       ├── lib/                    # api.ts, AuthContext.tsx
│       └── styles/tokens.css       # Editorial Jade design tokens
├── infra/
│   ├── README.md                   # Multi-cloud deployment guide
│   ├── gcp-cloud-run/main.tf       # Terraform IaC for GCP Cloud Run (asia-southeast1)
│   └── aws-ecs/main.tf             # Terraform IaC for AWS ECS Fargate (ap-southeast-1)
└── human_docs/                     # ADRs, product decisions, competitor analysis & UI research
```

---

## Prerequisites

Install these once on your machine before cloning:

- **Git**
- **Docker Desktop** (or Docker Engine + Compose v2) — required for PostgreSQL 16
- **Python 3.11+** and **[uv](https://docs.astral.sh/uv/getting-started/installation/)** — backend dependency & virtualenv manager
- **Node.js 22+** and **npm** — matches CI (`node-version: "22"`)
- *(Optional)* **DBeaver Community** — recommended GUI for inspecting PostgreSQL tables

---

## Setup & Installation Guide

### 1. Clone the repository & create `.env`

```bash
git clone https://github.com/htoothetnaung/KhitFlow.git
cd KhitFlow
cp .env.example .env
```

> **Never commit `.env`.** Keep real API keys and secrets local (or in GCP/AWS Secret Manager for deployment).
> For local dev, generate a strong `SECRET_KEY` (and optional `FERNET_KEY`) whenever you move beyond localhost:
> ```bash
> python3 -c "import secrets; print(secrets.token_urlsafe(48))"
> ```

### Option A: Local Dev (Recommended While Coding)

Gives you hot reload on both FastAPI and Next.js while running PostgreSQL 16 in Docker.

**Terminal 1 — Start PostgreSQL (exposed on `localhost:5433`):**
```bash
# Make sure Docker Desktop is running first
docker compose up -d postgres
docker compose ps
```
> Why port `5433`? `docker-compose.yml` maps `${POSTGRES_PORT:-5433}:5432` to avoid conflicting with any local Postgres instance on `5432`. Override `POSTGRES_PORT` and `DATABASE_URL` in `.env` if you prefer another port.

**Terminal 2 — Install & run Backend (FastAPI):**
```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload
```
On first startup, `init_db()` automatically creates all 8 PostgreSQL tables (if Docker Postgres is stopped, the backend logs a clear warning instead of falling back to SQLite).

**Terminal 3 — Install & run Frontend (Next.js 16):**
```bash
cd frontend
npm install
npm run dev
```

Open:
- **App & Landing Page:** `http://localhost:3000` (Next.js proxies `/api/*` → `http://localhost:8000`)
- **Backend OpenAPI Docs:** `http://localhost:8000/docs`
- **Readiness Check:** `http://localhost:8000/api/v1/health/ready`

### Option B: Full Stack via Docker Compose

Builds and runs PostgreSQL, Backend, and Frontend together in containers:

```bash
cp .env.example .env
docker compose up --build
```

Open:
- **App & Landing Page:** `http://localhost:8080`
- **Backend OpenAPI Docs:** `http://localhost:8000/docs`

Stop containers:
```bash
docker compose down        # Keeps Postgres data volume (pgdata)
docker compose down -v     # Stops AND wipes Postgres data
```

---

## Environment Variables

All defaults live in `.env.example` and `backend/app/core/config.py`. The backend loads both the root `.env` and any local `backend/.env` automatically.

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_ENV` | `development` | Set to `production` in deployed environments (disables `/api/v1/auth/demo`). |
| `SECRET_KEY` | dev placeholder | HS256 JWT signing key (and fallback seed for Fernet if `FERNET_KEY` is unset). Change in production. |
| `FERNET_KEY` | `""` | Dedicated Fernet key for encrypting channel secrets & BYOK AI provider keys. |
| `DATABASE_URL` | `postgresql+asyncpg://khitflow:khitflow@localhost:5433/khitflow` | **PostgreSQL only** — non-Postgres URLs (like SQLite) are rejected at startup. |
| `POSTGRES_PORT` | `5433` | Host port mapped by `docker-compose.yml` to container port `5432`. |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:8080` | Comma-separated allowed browser origins. |
| `DEFAULT_LLM_MODEL` | `openai/gpt-6-luna` | Default model used when a flow node doesn't override it. |
| `GEMINI_API_KEY` | `""` | Optional Google Gemini API key (can also be set per workspace in **Models**). |
| `OPENAI_API_KEY` | `""` | Optional OpenAI API key. |
| `ANTHROPIC_API_KEY` | `""` | Optional Anthropic Claude API key. |
| `TYPESAFE_API_KEY` | `""` | Optional TypeSafe Jev classifier key (`jev-latest`). |
| `TYPESAFE_MODEL` | `jev-latest` | TypeSafe Jev model name. |
| `TYPESAFE_BASE_URL` | `https://api.typesafe.ai` | TypeSafe API base URL. |
| `META_VERIFY_TOKEN` | `khitflow-verify-token` | Handshake token for Meta Messenger & WhatsApp webhook verification. |
| `BACKEND_URL` | `http://localhost:8000` | Frontend server-side proxy target (set to `http://backend:8000` in Docker Compose). |

---

## Logging In & Demo Modes

- **Dev-only 1-click Demo Workspace:** When `APP_ENV=development`, go to `/login` (or `/register`) and click **Enter demo workspace (dev)**. This calls `POST /api/v1/auth/demo`, seeds `demo@khitflow.mm` (`Yangon Style Shop (Demo)`) with a random unguessable password and all 4 Day-1 workflows, and issues real JWT tokens. In any other `APP_ENV`, this endpoint returns `404`.
- **Standard Signup:** Register any email at `/register` to create an isolated workspace.
- **Zero-Key Offline Mode:** Leaving `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, and `TYPESAFE_API_KEY` empty runs KhitFlow with `DeterministicDemoClassifier` + bilingual demo replies so teammates can test every workflow, routing branch, and HITL approval immediately without paying for API keys.

---

## Viewing the Database (DBeaver)

Install DBeaver Community on Ubuntu:
```bash
sudo snap install dbeaver-ce
```

Create a **PostgreSQL** connection with:
- **Host:** `localhost`
- **Port:** `5433`
- **Database:** `khitflow`
- **Username:** `khitflow`
- **Password:** `khitflow`

Browse tables at:
`khitflow → Databases → khitflow → Schemas → public → Tables`

Press **`F5`** to refresh after running actions in the app.

---

## Verification & Quality Checks

Run these before opening a PR (matches `.github/workflows/ci.yml`):

```bash
# Backend: lint, security scan (Medium/High), and tests
cd backend
uv run ruff check .
uv run bandit -r app -ll
uv run pytest -v

# Frontend: typecheck, unit tests (including en/my i18n parity), and production build
cd frontend
npm run typecheck
npm test
npm run build

# Docker Compose syntax check
docker compose config
```

> **Running DB integration tests locally:** `backend/tests/conftest.py` targets `khitflow_test` (never your dev `khitflow` DB) via `TEST_DATABASE_URL`. Create that DB once inside your running container if you want the full end-to-end DB test to run instead of skipping:
> ```bash
> docker compose exec postgres psql -U khitflow -d postgres -c "CREATE DATABASE khitflow_test;"
> ```

---

## API Overview

Base path: `/api/v1` (interactive docs at `http://localhost:8000/docs`)

| Group | Endpoints | Auth |
| --- | --- | --- |
| **Health** | `GET /health/live`, `GET /health/ready` | Public |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/demo` *(dev only)*, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` | Public / JWT |
| **Workflows** | `GET /workflows/templates`, `GET /workflows`, `POST /workflows`, `GET /workflows/{id}`, `PATCH /workflows/{id}`, `DELETE /workflows/{id}` | JWT |
| **Chat & Inbox** | `POST /chat`, `GET /inbox/approvals`, `POST /inbox/approvals/{id}/decide`, `GET /inbox/runs` | JWT |
| **Channels** | `GET /channels`, `PUT /channels/{provider}`, `POST /channels/{provider}/register-webhook`, `POST /channels/{provider}/test` | JWT |
| **Webhooks** | `GET /webhooks/{provider}/{workspace_id}` *(Meta verify)*, `POST /webhooks/{provider}/{workspace_id}` | Signature/HMAC |
| **AI Models (BYOK)** | `GET /models/providers`, `PUT /models/providers/{provider}`, `DELETE /models/providers/{provider}/key` | JWT |

---

## Team Workflow & Conventions

- **Read [AGENTS.md](./AGENTS.md)** and [`.agents/conventions.md`](./.agents/conventions.md) before making substantive changes (useful for both humans and AI coding tools).
- **Keep frontend decoupled from ADK internals:** UI edits `WorkflowGraphSpec` JSON; `backend/app/orchestrator/adk_compiler.py` handles compilation.
- **Bilingual parity is mandatory:** Every user-visible string must exist in both `en` and `my` inside `frontend/src/i18n/translations.ts` (`npm test` verifies key parity).
- **Design tokens:** Use `frontend/src/styles/tokens.css` (Light-First Editorial `#FAFAF9` ground, `#FFFFFF` surface, `#141413` ink, `#0F766E` jade accent).
- **Never skip security boundaries:** Always keep Pydantic v2 validation, Argon2id/JWT auth, HMAC webhook verification, encrypted stored secrets, and `workspace_id` tenant filters.

---

## Troubleshooting

| Symptom | Cause & Fix |
| --- | --- |
| `503 PostgreSQL is unreachable` / `ConnectionRefusedError` | Docker Desktop or the Postgres container is stopped. Run `docker compose up -d postgres` and re-check `http://localhost:8000/api/v1/health/ready`. |
| DBeaver `Connection to localhost:5432 refused` | Host port is **`5433`** (not `5432`), matching `docker-compose.yml` and `.env`. |
| `Value error, Only PostgreSQL is supported` | `DATABASE_URL` in `.env` uses SQLite or a non-Postgres scheme. Use `postgresql+asyncpg://...`. |
| Demo login button missing on `/login` | `APP_ENV` is not `development`, or the backend isn't reachable on port `8000`. |
| Telegram/Viber webhook registration fails | Telegram and Viber require a public `https://` URL (use `cloudflared` or `ngrok` pointing to port `8000` during local testing). |
| `docker compose up --build` fails on port `8000` or `8080` | Stop local `uvicorn`/`next` dev processes using those ports, or run only `docker compose up -d postgres` during local dev. |

---

## Further Reading

- **[ARCHITECTURE.md](./ARCHITECTURE.md)** — Detailed system design, compilation flow, sequence diagrams, ER schema, security model, and production roadmap
- **[infra/README.md](./infra/README.md)** — Deploying to GCP Cloud Run and AWS ECS Fargate
- **[human_docs/](./human_docs/)** — Architecture Decision Records (ADRs), code design decisions, product scope, and UI/competitor research
