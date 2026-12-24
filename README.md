# KhitFlow (ခေတ်ဖလိုး)

Bilingual (**Myanmar `my` + English `en`**) AI automation platform for Myanmar SMEs and private-sector businesses.

KhitFlow pairs a **simple direct agent chat** with a **simplified visual flow canvas** compiled into **Google ADK 2.0 (`google-adk`)** workflows, using **TypeSafe Jev (`ClassifierNode`)** for deterministic System-1 routing, **LiteLLM** for multi-provider LLMs (Gemini, OpenAI, Claude), and human-in-the-loop (`RequestInput`) approval gates across **Web Chat, Telegram, Meta Messenger, WhatsApp Cloud API, and Viber**.

## Architecture

```text
Landing Page & SME Workspace (React 19 + TS + Vite 8 + Tailwind 4 + @xyflow/react)
        │
        ▼
FastAPI + Pydantic v2 Backend (Argon2id + JWT/HttpOnly Cookie + Workspace RBAC)
  ├── Channel Gateway ── Telegram / Messenger / WhatsApp / Viber (HMAC/Token verified)
  ├── Workflow Compiler ── WorkflowGraphSpec JSON ─▶ Google ADK 2.0 Workflow
  │     ├── ClassifierNode (TypeSafe Jev `jev-latest` / LlmClassifier fallback)
  │     ├── LlmAgent (Gemini / OpenAI / Claude via LiteLLM)
  │     └── RequestInput HITL Approval Pause & Resume
  └── PostgreSQL 16 (async SQLAlchemy 2 + Alembic)
```

## Quick Start (Local)

### 1. With Docker Compose (recommended)
```bash
cp .env.example .env
docker compose up --build
```
- Frontend & Landing Page: `http://localhost:5173` (or `http://localhost:8080` in Docker)
- Backend API & OpenAPI Docs: `http://localhost:8000/docs`

### 2. Local Dev (uv + npm)
```bash
# Backend
cd backend && uv sync && uv run uvicorn app.main:app --reload

# Frontend
cd frontend && npm install && npm run dev
```

> **Zero-key Demo Mode**: If `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, and `TYPESAFE_API_KEY` are unset, KhitFlow runs with deterministic mock classifiers and bilingual demo responses so you can demo all 4 Day-1 workflows offline immediately.

## Day-1 Showcase Workflows
1. **Online Shop Order & KBZPay/WavePay Verification** — Jev `Choice` triage + Jev `Binary` high-value gate + Human Approval Inbox.
2. **Bilingual Customer Support & VIP Escalation Desk** — Jev `Choice` triage + manager-approved refunds/VIP responses.
3. **Clinic, Salon & Showroom Appointment Desk** — Natural Burmese/English appointment booking & FAQ.
4. **Logistics COD & Myanmar Address Completeness Gate** — Jev `Binary` threshold gate for township/street/phone completeness.

## Repository Map
- `backend/` — FastAPI + Pydantic v2 + Google ADK 2.0 + TypeSafe Jev + LiteLLM + PostgreSQL
- `frontend/` — React 19 + TypeScript + Vite 8 + Tailwind 4 (Landing Page + Optimistic SME Workspace)
- `infra/` — Cloud-portable Terraform IaC for **GCP Cloud Run** and **AWS ECS Fargate**
- `.github/workflows/` — Production CI (lint, typecheck, tests, Bandit, pip-audit, npm audit, Trivy) & multi-cloud CD
- `human_docs/` — Founder-reviewable product, architecture, code design, and competitor analysis docs
- `AGENTS.md`, `GEMINI.md`, `.agents/`, `.agents-cli-spec.md` — Coding-agent onboarding & ADK 2.0 guidelines
