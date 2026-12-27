# KhitFlow System Architecture

This document explains how **KhitFlow (ခေတ်ဖလိုး)** is designed end-to-end so engineers and teammates share the same mental model when extending workflows, channels, AI providers, UI screens, or deployment infrastructure.

Every diagram and file reference below maps directly to the current codebase.

---

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Clients["Users & External Channels"]
        Web["Browser (SME Staff & Owners)"]
        TG["Telegram Bot API"]
        Viber["Viber Bot API"]
        Meta["Meta Messenger & WhatsApp Cloud API"]
    end

    subgraph Frontend["Frontend — Next.js 16 (App Router)"]
        UI["Landing Page + Workspace UI (Chat, Flows, Inbox, Channels, Models)"]
        Proxy["Next.js API Proxy (/api/[...path]/route.ts)"]
    end

    subgraph Backend["Backend — FastAPI + Pydantic v2"]
        API["REST & Webhook Routers (/api/v1/*)"]
        Auth["Auth & Tenant Isolation (Argon2id + HS256 JWT + workspace_id)"]
        Adapters["Channel Adapters (Signature/HMAC verify + parse + outbound send)"]
        Compiler["Workflow Compiler (adk_compiler.py)"]
        Runner["ADK 2.0 Runner + Safety Plugin (runner.py / guardrails.py)"]
    end

    subgraph AI["AI & Routing Providers (BYOK or Env Fallback)"]
        Jev["TypeSafe Jev (jev-latest)"]
        LLM["LiteLLM / Native Gemini (OpenAI, Gemini, Anthropic)"]
        Mock["Deterministic Demo Mode (Zero-Key Fallback)"]
    end

    DB[("PostgreSQL 16 (async SQLAlchemy 2 + asyncpg)")]

    Web --> UI
    UI --> Proxy
    Proxy -->|"HTTP + HttpOnly Cookie / Bearer JWT"| API
    TG -->|"POST /api/v1/webhooks/telegram/{wid}"| API
    Viber -->|"POST /api/v1/webhooks/viber/{wid}"| API
    Meta -->|"GET/POST /api/v1/webhooks/{provider}/{wid}"| API

    API --> Auth
    API --> Adapters
    API --> Compiler
    API --> DB
    Adapters -->|"NormalizedInboundMessage"| Compiler
    Compiler --> Runner
    Runner --> Jev
    Runner --> LLM
    Runner --> Mock
    Adapters -.->|"Outbound sendMessage (Telegram / Viber)"| TG
    Adapters -.->|"Outbound send_message (Viber)"| Viber
```

### Architectural Principles

1. **Frontend never couples to ADK internals.** The visual canvas edits a clean, versioned `WorkflowGraphSpec` JSON contract (`backend/app/schemas/workflow.py`). `adk_compiler.py` translates it into executable **Google ADK 2.0** objects at runtime.
2. **System-1 before System-2.** Fast, calibrated classification (`ClassifierNode` via TypeSafe Jev) decides routing and threshold gates before calling heavier generative `LlmAgent` nodes.
3. **Human sign-off as a first-class graph primitive.** Any `approval` node compiles to ADK `RequestInput`, pausing execution inside a resumable session until staff click **Approve** or **Reject** in the Inbox.
4. **PostgreSQL-only persistence.** No SQLite fallback — local dev uses Docker Compose `postgres:16-alpine` on host port `5433`, CI uses a `postgres:16-alpine` service container on `5432`, and production uses managed PostgreSQL 16 via `DATABASE_URL`.
5. **Graceful zero-key degradation.** Missing or failing LLM/classifier keys fall back cleanly so demos, CI tests, and onboarding never block on paid keys.

---

## 2. Core Components

### 2.1 Frontend (`frontend/`)

- **Framework:** Next.js 16 (App Router, `output: "standalone"`), React 19, TypeScript 5.9, Tailwind CSS 4.
- **API Proxy:** `src/app/api/[...path]/route.ts` forwards browser calls from `/api/*` to `BACKEND_URL` (default `http://localhost:8000`, Docker `http://backend:8000`) while preserving `Set-Cookie` headers for the HttpOnly refresh cookie. This avoids cross-origin cookie issues in both dev and Docker.
- **Auth State (`src/lib/AuthContext.tsx`):** Stores the access token client-side for `Authorization: Bearer` requests, hydrates the session via `GET /api/v1/auth/me`, and guards `/app/*` routes.
- **Bilingual i18n (`src/i18n/`):** `translations.ts` holds strictly matched `en` and `my` keys, enforced by `translations.test.ts` (Vitest).
- **Routes:**
  - `/` — Marketing landing page with interactive demo scenario runner (`LandingPage.tsx`, `HeroAgentStage.tsx`, `LandingVideoSections.tsx`).
  - `/login`, `/register` — Auth screens with dev-only 1-click **Enter demo workspace (dev)** button (shown only when `/api/v1/health/live` reports `demo_login: true`).
  - `/app/chat` — Direct bilingual agent chat with live execution trace inspection and model selector.
  - `/app/flows` — Visual 5-block workflow canvas (`@xyflow/react` v13 + `FlowCanvasNode.tsx`) with channel binding directly from the Trigger node.
  - `/app/inbox` — Pending HITL approval queue + recent workflow run history.
  - `/app/channels` — Channel credential management, automatic Telegram/Viber webhook registration, and pipeline test sender.
  - `/app/models` — Per-workspace encrypted BYOK API key management (OpenAI, Gemini, Anthropic, TypeSafe Jev).

### 2.2 Backend (`backend/app/`)

- **App Factory (`main.py`):** Configures CORS (`CORS_ORIGINS`), security response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), lifespan `init_db()`, and a global exception handler for `OperationalError` / `ConnectionRefusedError` that logs a redacted warning and returns `503` instead of an unhandled `500` traceback.
- **Config (`core/config.py`):** `pydantic-settings` reads both the repo root `.env` and local `.env`. Enforces PostgreSQL-only `DATABASE_URL` (`postgresql+asyncpg://` or `postgresql://`).
- **Database (`core/database.py`):** Async SQLAlchemy 2 engine with `pool_pre_ping=True` and `connect_args={"timeout": 5}`. `init_db()` runs `Base.metadata.create_all` for local dev and catches connection errors cleanly, logging the redacted target and Docker startup hint.
- **API Routers (`api/v1/`):**
  - `health.py` — Liveness (`demo_login` flag) and DB readiness (`SELECT 1` → `503` if down).
  - `auth.py` — Register (auto-seeds 4 workflows + 5 channels), login, dev-only demo login (`404` outside `development`), refresh rotation, logout, and `/me`.
  - `workflows.py` — Template listing + tenant-scoped workflow CRUD.
  - `chat_inbox.py` — Shared `run_workspace_workflow()` entry point used by both `/chat` and inbound webhooks, plus Inbox approvals list, HITL resume decision, and run log listing.
  - `channels.py` — Channel CRUD, encrypted secret storage, Telegram/Viber webhook registration, channel pipeline test endpoint, and public webhook receivers.
  - `models_config.py` — Workspace BYOK key CRUD with masked hints (`sk-p…1234`) and `load_workspace_credentials()` env fallback.

---

## 3. Workflow Compilation & AI Execution Pipeline

```mermaid
flowchart LR
    Spec["WorkflowGraphSpec JSON (5 node types + routed edges)"]
    Safety["KhitFlowSafetyPlugin (prompt-injection check)"]
    Trigger["trigger → FunctionNode (stores original_input)"]
    Clf["classifier → ClassifierNode (Choice or Binary)"]
    LLM["llm_agent → LlmAgent (or demo FunctionNode)"]
    Gate["approval → FunctionNode (yields RequestInput)"]
    Reply["reply → FunctionNode (renders template)"]

    Spec --> Safety --> Trigger --> Clf
    Clf -->|"route: choice / true / false"| LLM
    Clf -->|"route: high_value / urgent"| Gate
    LLM --> Gate
    LLM --> Reply
    Gate -->|"resume_inputs[interrupt_id]"| Reply
```

### Compiler Details (`orchestrator/adk_compiler.py`)

| `WorkflowGraphSpec` Node | Compiled ADK 2.0 Primitive | Notes |
| --- | --- | --- |
| `trigger` | `FunctionNode` | Extracts text and seeds `state["original_input"]` / `state["last_output"]`. |
| `classifier` | `ClassifierNode` | Supports `Choice(instructions, criteria)` and `Binary(instructions, criteria, threshold)`. Stores answers in `state["clf_<node_id>"]`. |
| `llm_agent` | `LlmAgent` (live) / `FunctionNode` (demo) | Uses workspace BYOK keys or `.env` keys via `model_router.py`. Adds bilingual reply hint when `respond_in_user_language=True`. |
| `approval` | `FunctionNode(rerun_on_resume=True)` | Yields `RequestInput(interrupt_id="approval_<node_id>", message=...)`. On resume, reads `ctx.resume_inputs[interrupt_id]` and responds in Myanmar or English matching the input. |
| `reply` | `FunctionNode` | Renders `{{last_output}}` into the final `model` `Content` event. |

The compiled `Workflow` is wrapped in an `App` with `plugins=[KhitFlowSafetyPlugin()]` and `ResumabilityConfig(is_resumable=True)`.

### Classifier & LLM Fallback Strategy

**Classifiers (`orchestrator/classifier_factory.py`):**
1. If `engine` is `"jev"` or `"auto"` and a TypeSafe API key exists → `TypesafeClassifier` (`jev-latest`).
2. In `"auto"` mode, wraps primary inside `ResilientClassifier` so auth/network errors automatically fall back to `LlmClassifier` (if an LLM key exists) or `DeterministicDemoClassifier` (keyword heuristics for Myanmar & English SME intents).
3. If `engine` is `"llm"` and an LLM key exists → `LlmClassifier`.
4. Otherwise → `DeterministicDemoClassifier`.

**LLMs (`orchestrator/model_router.py`):**
- Credential precedence: **Workspace DB (`ai_provider_keys`, decrypted via Fernet)** → **Environment variables (`.env`)** → **`None` (deterministic bilingual demo reply)**.
- Disabled provider rows (`is_enabled=False`) explicitly suppress the env fallback.
- `openai/*` and `anthropic/*` run through ADK `LiteLlm(...)`; `gemini/*` passes the stripped native Gemini model string directly to ADK.

---

## 4. Inbound Channel Webhook & HITL Approval Sequence

```mermaid
sequenceDiagram
    actor Customer
    participant Channel as "Telegram / Viber / Meta"
    participant API as "FastAPI /webhooks/{provider}/{wid}"
    participant DB as "PostgreSQL 16"
    participant ADK as "ADK 2.0 Runner"
    actor Staff as "SME Staff (Inbox UI)"

    Customer->>Channel: "KBZPay 150,000 MMK slip"
    Channel->>API: Signed webhook POST
    API->>DB: Load ChannelConnection (workspace_id + provider)
    API->>API: Decrypt secret & verify signature/HMAC
    API->>ADK: execute_workflow(spec, message, credentials)
    ADK->>ADK: ClassifierNode (payment_slip → high_value=true)
    ADK-->>API: RequestInput pause (interrupt_id)
    API->>DB: Save WorkflowRun (waiting_approval) + ApprovalRequest (pending)
    API-->>Channel: 200 processed (paused reply if present)

    Staff->>API: GET /api/v1/inbox/approvals
    API-->>Staff: Pending approval + Jev trace probabilities
    Staff->>API: POST /api/v1/inbox/approvals/{id}/decide (approve)
    API->>ADK: resume_workflow_approval(run_id, interrupt_id, decision)
    ADK-->>API: Completed event + bilingual confirmation
    API->>DB: Update ApprovalRequest (approved) + WorkflowRun (completed, trace appended)
    API-->>Staff: 200 approved
```

### Channel Adapter Verification (`channels/adapters.py`)

| Provider | Verification Header | Algorithm | Outbound Send | Auto `setWebhook` |
| --- | --- | --- | --- | --- |
| `telegram` | `X-Telegram-Bot-Api-Secret-Token` | `hmac.compare_digest` | Yes (`sendMessage`) | Yes |
| `viber` | `X-Viber-Content-Signature` | HMAC-SHA256 hex digest (falls back to bot auth token if no separate secret) | Yes (`pa/send_message`) | Yes |
| `messenger` | `X-Hub-Signature-256` | `sha256=` + HMAC-SHA256 hex digest | Stub (Graph API setup required) | Manual |
| `whatsapp` | `X-Hub-Signature-256` | `sha256=` + HMAC-SHA256 hex digest | Stub (Graph API setup required) | Manual |
| `web_chat` | JWT Bearer token (`/api/v1/chat`) | HS256 JWT | Synchronous JSON response | N/A |

---

## 5. Database Schema (PostgreSQL 16)

All tables inherit `TimestampMixin` (`id` UUID string `VARCHAR(36)` PK, `created_at` / `updated_at` timezone-aware timestamps). Every business table is indexed and scoped by `workspace_id` with `ON DELETE CASCADE`.

```mermaid
erDiagram
    users ||--o{ workspace_members : belongs_to
    workspaces ||--o{ workspace_members : has
    workspaces ||--o{ workflows : owns
    workspaces ||--o{ workflow_runs : records
    workspaces ||--o{ approval_requests : queues
    workspaces ||--o{ channel_connections : connects
    workspaces ||--o{ ai_provider_keys : stores
    workflows ||--o{ workflow_runs : executes
    workflows ||--o{ approval_requests : pauses_in
    workflow_runs ||--o{ approval_requests : creates

    users {
        string id PK
        string email UK
        string full_name
        string password_hash
        string preferred_locale
    }
    workspaces {
        string id PK
        string name
        string slug UK
        string default_locale
    }
    workspace_members {
        string id PK
        string workspace_id FK
        string user_id FK
        string role
    }
    workflows {
        string id PK
        string workspace_id FK
        string name
        string name_my
        string category
        boolean is_active
        json graph_spec
    }
    workflow_runs {
        string id PK
        string workspace_id FK
        string workflow_id FK
        string channel
        string external_user_id
        string status
        text input_text
        text output_text
        json trace_events
        string adk_session_id
    }
    approval_requests {
        string id PK
        string workspace_id FK
        string run_id FK
        string workflow_id FK
        string interrupt_id
        string title
        text summary
        json payload
        string status
        text decision_note
        string decided_by
    }
    channel_connections {
        string id PK
        string workspace_id FK
        string provider
        string display_name
        boolean is_enabled
        text webhook_secret_enc
        text access_token_enc
        string external_page_id
        string default_workflow_id
    }
    ai_provider_keys {
        string id PK
        string workspace_id FK
        string provider
        text api_key_enc
        string key_hint
        string default_model
        string base_url
        boolean is_enabled
    }
```

Unique constraints:
- `workspace_members`: `(workspace_id, user_id)` (`uq_workspace_user`)
- `channel_connections`: `(workspace_id, provider)` (`uq_workspace_provider`)
- `ai_provider_keys`: `(workspace_id, provider)` (`uq_workspace_ai_provider`)

---

## 6. Security & Multi-Tenancy Model

| Control | Implementation |
| --- | --- |
| **Password Hashing** | Argon2id via `pwdlib.PasswordHash.recommended()` (`core/security.py`). |
| **Sessions & Tokens** | Short-lived HS256 JWT access tokens (`access_token_minutes=30`) + HttpOnly `SameSite=Lax` refresh cookie (`kf_refresh`, `path=/api/v1/auth`, `7` days). `decode_token` enforces exact `type` (`access` vs `refresh`). |
| **Dev Demo Login** | `POST /api/v1/auth/demo` is strictly gated to `APP_ENV=development` (returns `404` otherwise) and uses a randomly generated 32-byte URL-safe password so no weak/hardcoded password exists. |
| **Secrets at Rest** | Channel tokens/secrets and BYOK AI keys are encrypted with Fernet (`FERNET_KEY`, or SHA-256-derived key from `SECRET_KEY` if unset). API responses return only booleans or masked hints (`key_hint`). |
| **Tenant Isolation** | Every authenticated query filters explicitly on `workspace_id == auth.workspace_id`. |
| **Webhook Integrity** | Constant-time `hmac.compare_digest` checks on Telegram secret token, Viber HMAC-SHA256, and Meta `X-Hub-Signature-256`. |
| **Rate Limiting** | Sliding-window in-memory limiters (`core/rate_limit.py`) for auth and webhook endpoints. |
| **Prompt Safety** | `KhitFlowSafetyPlugin` blocks obvious prompt-injection / exfiltration patterns in both `execute_workflow()` and ADK `before_run_callback`. |
| **HTTP Security Headers** | Set on both Next.js (`next.config.ts`) and FastAPI (`main.py`): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`. |
| **Container Hardening** | Multi-stage Docker builds running as non-root `appuser` (backend) and scanned with Trivy (`CRITICAL,HIGH`) in CI. |

---

## 7. Deployment & CI/CD

### CI Pipeline (`.github/workflows/ci.yml`)
Runs on every push and PR to `main`:
1. **`backend`** — Starts a `postgres:16-alpine` service (`khitflow_test`), installs locked deps via `uv sync --frozen`, runs `ruff check .`, `bandit -r app -ll`, and `pytest -v`.
2. **`frontend`** — Node 22, `npm ci`, `npm run typecheck`, `npm test`, and `npm run build`.
3. **`container-security`** — Builds both production Docker images and runs Trivy vulnerability scans (`CRITICAL,HIGH`, `exit-code: "1"`).

### CD & Infrastructure (`.github/workflows/cd.yml`, `infra/`)
Manual `workflow_dispatch` targets either:
- **GCP Cloud Run** (`infra/gcp-cloud-run/main.tf`, recommended region `asia-southeast1` Singapore for Myanmar latency)
- **AWS ECS Fargate** (`infra/aws-ecs/main.tf`, recommended region `ap-southeast-1` Singapore)

Secrets (`SECRET_KEY`, `FERNET_KEY`, `DATABASE_URL`, provider keys) must be injected via GCP Secret Manager or AWS Secrets Manager.

---

## 8. Known Shortcuts & Production Hardening Checklist

These items are intentionally documented so teammates know what must be upgraded before multi-replica production traffic:

1. **Resumable HITL sessions (`runner.py`):** `_PAUSED_RUNS` currently holds `InMemoryRunner` handles in a single-process dictionary. For multi-replica scaling or restarts without losing live ADK session state, swap to ADK's persistent `DatabaseSessionService` backed by PostgreSQL.
2. **Schema migrations (`core/database.py`, `alembic.ini`):** Tables are currently created via `Base.metadata.create_all` in `init_db()`. Initialize an `alembic/versions/` migration chain before altering tables with live customer data.
3. **Distributed rate limiting (`core/rate_limit.py`):** Current limiter is in-process memory; move to Redis or edge WAF limits when running multiple backend replicas.
4. **Separate encryption & signing secrets (`core/security.py`):** Always set a dedicated `FERNET_KEY` (separate from `SECRET_KEY`) and `COOKIE_SECURE=true` in production HTTPS environments.
5. **Meta outbound delivery (`channels/adapters.py`):** `MetaAdapter.send_reply()` is currently a stub pending Facebook Page / WhatsApp Business Graph API phone/page configuration; Telegram and Viber outbound delivery are fully wired.
6. **Managed PostgreSQL IaC (`infra/`):** Terraform currently defines compute services only; add Cloud SQL (GCP) or RDS PostgreSQL 16 (AWS) or connect to an external managed Postgres instance via `DATABASE_URL`.
7. **Asynchronous webhook processing:** Heavy LLM runs inside `POST /webhooks/*` currently execute inline; move to a background queue if providers enforce strict webhook response timeouts under load.
