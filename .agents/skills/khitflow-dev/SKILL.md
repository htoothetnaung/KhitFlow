---
name: khitflow-dev
description: Project-local guide for extending KhitFlow with new ADK 2.0 workflow node types, social channel adapters, Day-1 SME templates, or bilingual UI screens.
---

# KhitFlow Development Playbook

## Adding a New Workflow Node Type
1. Add the Pydantic node config model in `backend/app/schemas/workflow.py` and update `FlowNode` union + graph validator.
2. Add compilation support in `backend/app/orchestrator/adk_compiler.py` (prefer `FunctionNode`, `LlmAgent`, `ClassifierNode`, or `RequestInput`).
3. Add a deterministic test in `backend/tests/test_workflow_compiler.py`.
4. Add the plain-language SME block definition and bilingual labels (`en` + `my`) in `frontend/src/i18n/translations.ts` and `frontend/src/components/canvas/`.

## Adding a New Messaging Channel Adapter
1. Implement `ChannelAdapter` protocol in `backend/app/channels/<provider>.py` with strict signature verification (`hmac.compare_digest`) and `send_message`.
2. Register it in `backend/app/channels/registry.py`.
3. Add valid + forged-signature tests in `backend/tests/test_webhooks.py`.
4. Add setup copy & icon in `frontend/src/pages/ChannelsPage.tsx`.
