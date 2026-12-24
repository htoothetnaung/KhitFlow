# KhitFlow — Gemini Agent Instructions (`GEMINI.md`)

Read and follow [AGENTS.md](./AGENTS.md) as the single source of truth for this repository.

Key reminders for Gemini / Antigravity sessions:
1. Follow [`adk.dev/setup.md`](https://adk.dev/setup.md) and Python-only `google-adk >= 2.17` (`Workflow` + `ClassifierNode` with TypeSafe Jev `TypesafeClassifier` + `LiteLlm` + `RequestInput` HITL).
2. Keep backend code clean, readable, and `/ponytail`-minimal with strict Pydantic v2 models.
3. Preserve the Crisp Light-First Editorial Jade design tokens (`frontend/src/styles/tokens.css`) and bilingual `en`/`my` parity (`frontend/src/i18n/translations.ts`).
4. Update `human_docs/` whenever a major product, architecture, or code-design decision changes.
