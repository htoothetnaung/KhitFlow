import hashlib
import hmac
import json

import pytest
from httpx import AsyncClient

from app.orchestrator.runner import execute_workflow, resume_workflow_approval
from app.orchestrator.templates import get_day1_templates
from app.schemas.workflow import WorkflowGraphSpec


@pytest.mark.asyncio
async def test_adk2_jev_classifier_and_hitl_pause_resume():
    """Verify real ADK 2.0 Workflow + ClassifierNode (Choice + Binary) + RequestInput HITL."""
    retail_spec = WorkflowGraphSpec.model_validate(get_day1_templates()[0]["graph_spec"])

    # High-value KBZPay slip in Burmese -> Jev Choice(payment_slip) -> Jev Binary(true) -> HITL pause
    res = await execute_workflow(
        run_id="test-run-001",
        spec=retail_spec,
        user_message="KBZPay နဲ့ 150,000 MMK ငွေလွှဲစလစ်ပို့လိုက်ပါတယ်",
    )
    assert res.status == "waiting_approval"
    assert res.interrupt_id == "approval_staff_approve"
    clf_traces = [t for t in res.trace if t.node_type == "classifier"]
    assert len(clf_traces) >= 1
    assert clf_traces[0].route == "payment_slip"
    assert clf_traces[0].probabilities is not None

    # Resume with staff approval
    resumed = await resume_workflow_approval(
        run_id="test-run-001",
        interrupt_id=res.interrupt_id,
        decision="approve",
        note="Verified in KBZPay app",
    )
    assert resumed.status == "completed"
    assert "အတည်ပြု" in resumed.reply


@pytest.mark.asyncio
async def test_logistics_jev_binary_address_gate():
    logistics_spec = WorkflowGraphSpec.model_validate(get_day1_templates()[3]["graph_spec"])
    incomplete = await execute_workflow(
        run_id="test-cod-1",
        spec=logistics_spec,
        user_message="ပစ္စည်းပို့ပေးပါ",
    )
    assert incomplete.status == "completed"
    assert any(t.node_type == "classifier" and t.route == "False" for t in incomplete.trace)

    complete = await execute_workflow(
        run_id="test-cod-2",
        spec=logistics_spec,
        user_message="Hledan Township, Yangon, 09-791234567",
    )
    assert complete.status == "completed"
    assert any(t.node_type == "classifier" and t.route == "True" for t in complete.trace)


@pytest.mark.asyncio
async def test_auth_chat_inbox_and_webhooks_end_to_end(client: AsyncClient):
    # 1. Register workspace (auto-seeds 4 Day-1 workflows & 5 channel slots)
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "founder@khitflow.mm",
            "password": "StrongPassword123!",
            "full_name": "Htoo Thet Naung",
            "workspace_name": "Yangon Style Shop",
            "preferred_locale": "my",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    workspace_id = reg.json()["user"]["workspace_id"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Verify 4 Day-1 workflows exist
    wfs = await client.get("/api/v1/workflows", headers=headers)
    assert wfs.status_code == 200
    assert len(wfs.json()) == 4
    retail_id = wfs.json()[0]["id"]

    # 3. Chat triggers Jev Classifier + HITL Approval Pause
    chat = await client.post(
        "/api/v1/chat",
        headers=headers,
        json={
            "workflow_id": retail_id,
            "message": "KBZPay transfer 200,000 MMK slip attached",
            "locale": "en",
        },
    )
    assert chat.status_code == 200
    data = chat.json()
    assert data["status"] == "waiting_approval"
    assert data["approval_id"] is not None

    # 4. Approve in Inbox -> resumes ADK 2.0 workflow
    decide = await client.post(
        f"/api/v1/inbox/approvals/{data['approval_id']}/decide",
        headers=headers,
        json={"decision": "approve", "note": "Confirmed"},
    )
    assert decide.status_code == 200
    assert decide.json()["status"] == "approved"

    # 5. Configure Telegram & Meta Messenger webhooks with real signature verification
    tg_secret = "tg-super-secret"
    await client.put(
        "/api/v1/channels/telegram",
        headers=headers,
        json={
            "display_name": "Shop Telegram Bot",
            "is_enabled": True,
            "webhook_secret": tg_secret,
            "default_workflow_id": retail_id,
        },
    )
    # Forged Telegram webhook -> 401
    bad_tg = await client.post(
        f"/api/v1/webhooks/telegram/{workspace_id}",
        headers={"X-Telegram-Bot-Api-Secret-Token": "wrong"},
        json={"message": {"text": "order 1 shirt", "from": {"id": 1}}},
    )
    assert bad_tg.status_code == 401

    # Valid Telegram webhook -> 200
    good_tg = await client.post(
        f"/api/v1/webhooks/telegram/{workspace_id}",
        headers={"X-Telegram-Bot-Api-Secret-Token": tg_secret},
        json={"message": {"text": "I want to order 2 shirts", "from": {"id": 42}}},
    )
    assert good_tg.status_code == 200
    assert good_tg.json()["status"] == "processed"

    # Meta Messenger HMAC-SHA256 verification
    meta_secret = "meta-app-secret"
    await client.put(
        "/api/v1/channels/messenger",
        headers=headers,
        json={
            "display_name": "Shop Facebook Page",
            "is_enabled": True,
            "webhook_secret": meta_secret,
            "default_workflow_id": retail_id,
        },
    )
    raw = json.dumps(
        {"entry": [{"messaging": [{"sender": {"id": "psid-9"}, "message": {"text": "price?"}}]}]}
    ).encode()
    sig = "sha256=" + hmac.new(meta_secret.encode(), raw, hashlib.sha256).hexdigest()
    good_meta = await client.post(
        f"/api/v1/webhooks/messenger/{workspace_id}",
        content=raw,
        headers={"Content-Type": "application/json", "X-Hub-Signature-256": sig},
    )
    assert good_meta.status_code == 200
    assert good_meta.json()["status"] == "processed"
