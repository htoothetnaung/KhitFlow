# KhitFlow — Coding Agent Instructions (`AGENTS.md`)

> Any coding agent (Antigravity, Claude Code, Codex, Gemini CLI) working on KhitFlow MUST read this file and `.agents/conventions.md` before making changes.

## 1. Official Google ADK 2.0 Workflow
- **Follow [`adk.dev/setup.md`](https://adk.dev/setup.md)** and the `google-agents-cli-*` skill lifecycle:
  - Phase 0: Read `.agents-cli-spec.md` before modifying agent orchestration.
  - Phase 1–3: Use **Python-only `google-adk >= 2.17`** (`Workflow`, `FunctionNode`, `LlmAgent`, `LiteLlm`, `RequestInput`, `App`, `ResumabilityConfig`) and **`google.adk.labs.classifiers.ClassifierNode`** with **`google.adk.integrations.typesafe.TypesafeClassifier` (`jev-latest`)** + `LlmClassifier` fallback.
  - Phase 4: Never write brittle unit tests asserting exact LLM prose; test deterministic graph compilation, Pydantic schemas, mock classifier routing, and HITL pause/resume in `pytest`, and evaluate real LLM behavior with `backend/eval/`.
- **Never couple the UI to ADK internals.** The frontend edits `WorkflowGraphSpec` JSON; `backend/app/orchestrator/adk_compiler.py` compiles it to ADK 2.0.

## 2. Code Philosophy (`/ponytail`)
- Smallest complete change that solves the task cleanly.
- No speculative abstractions, wrapper classes, or unused config flags.
- Strict Pydantic v2 models at every API & workflow boundary; async SQLAlchemy 2 with tenant (`workspace_id`) scoping on every query.
- Never cut: input validation, Argon2id/JWT auth, HMAC webhook verification, tenant isolation, or accessibility.

## 3. Frontend & Visual Design Rules
- Design tokens live in `frontend/src/styles/tokens.css` (Crisp Light-First Editorial: `#FAFAF9` ground, `#FFFFFF` surface, `#141413` ink, `#0F766E` Burmese jade accent).
- **Never** introduce violet/lavender accents, generic gradient washes, or scroll-triggered fade-in card grids.
- Every user-visible string MUST exist in both `en` and `my` (`frontend/src/i18n/translations.ts`). Keep Myanmar copy in natural SME business phrasing with generous line-height (`1.75`).
- Prefer optimistic UI updates (`useMutation` with `onMutate` rollback) for chat sends, flow toggles, and inbox approvals.

## 4. Verification Commands
```bash
# Backend lint, security scan, and tests
cd backend && uv run ruff check . && uv run bandit -r app && uv run pytest -v

# Frontend typecheck, tests, and production build
cd frontend && npm run typecheck && npm test && npm run build

# Container compose check
docker compose config
```

## 5. Key Documentation
- `.agents-cli-spec.md` — ADK 2.0 agent specification
- `.agents/conventions.md` — Detailed coding conventions
- `.agents/skills/khitflow-dev/SKILL.md` — Project-local workflow for adding nodes, channels, and i18n copy
- `human_docs/` — Product, architecture, code design, and competitor analysis docs
