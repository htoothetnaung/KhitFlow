# KhitFlow Engineering Conventions

## Backend (FastAPI + Pydantic v2 + SQLAlchemy 2 + ADK 2.0)
- **Layer boundaries**: `api/v1/` (HTTP parsing & auth dependencies) → `services/` (business logic & DB transactions) → `orchestrator/` (ADK 2.0 compilation & execution) & `channels/` (webhook verification & outbound messaging).
- **Tenant isolation**: Every query on workflows, runs, approvals, channels, and conversations MUST filter by `workspace_id == current_user.workspace_id`.
- **Pydantic v2**: Use `BaseModel` with explicit field types, `Field(...)`, and `model_validator` for graph validation. Avoid untyped `dict[str, Any]` at public boundaries.
- **ADK 2.0 ClassifierNode**: Always supply `instructions` on `Choice` / `Binary` questions (required by TypeSafe Jev). Keep `TypesafeClassifier` inputs text/JSON only.
- **Secrets**: Never commit real keys. Encrypt channel credentials at rest with Fernet (`app/core/security.py`). Always verify webhooks with `hmac.compare_digest`.

## Frontend (React 19 + TypeScript + Tailwind 4)
- **Optimistic UI**: Chat messages, workflow active toggles, and inbox approve/reject actions update cache immediately via TanStack Query `onMutate` and roll back cleanly on error.
- **Design Tokens**: Use semantic CSS variables from `src/styles/tokens.css`. Never hardcode random hex values or violet colors.
- **Bilingual (`en` / `my`)**: Never hardcode English-only labels in components; add keys to `src/i18n/translations.ts`.
