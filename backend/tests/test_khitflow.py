import hashlib
import hmac
import json
from unittest.mock import AsyncMock, patch

import pytest
from httpx import AsyncClient

from app.orchestrator.runner import execute_workflow, resume_workflow_approval
from app.orchestrator.templates import get_day1_templates
from app.schemas.workflow import WorkflowGraphSpec


def _tpl_by_category(category: str) -> dict:
    return next(t for t in get_day1_templates() if t["category"] == category)


@pytest.mark.asyncio
async def test_adk2_jev_classifier_and_hitl_pause_resume():
    """Verify real ADK 2.0 Workflow + ClassifierNode (Choice + Binary) + RequestInput HITL."""
    retail_spec = WorkflowGraphSpec.model_validate(_tpl_by_category("retail")["graph_spec"])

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
    logistics_spec = WorkflowGraphSpec.model_validate(_tpl_by_category("logistics")["graph_spec"])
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
    # 1. Register workspace (auto-seeds 5 Day-1 workflows & 5 channel slots)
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

    # 2. Verify 5 Day-1 workflows exist (including Telegram & Viber AI Auto-Reply)
    wfs = await client.get("/api/v1/workflows", headers=headers)
    assert wfs.status_code == 200
    wf_list = wfs.json()
    assert len(wf_list) == 5
    retail_id = next(w["id"] for w in wf_list if w["category"] == "retail")
    tg_viber_id = next(w["id"] for w in wf_list if w["category"] == "messaging")

    # 3. BYOK AI Provider Keys CRUD (encrypted at rest, never returns raw key)
    providers = await client.get("/api/v1/models/providers", headers=headers)
    assert providers.status_code == 200
    assert {p["provider"] for p in providers.json()} == {
        "openai",
        "gemini",
        "anthropic",
        "typesafe_jev",
    }

    save_key = await client.put(
        "/api/v1/models/providers/openai",
        headers=headers,
        json={
            "api_key": "sk-proj-secret-test-key-9876",
            "default_model": "openai/gpt-6-luna",
            "is_enabled": True,
        },
    )
    assert save_key.status_code == 200
    assert save_key.json()["has_key"] is True
    assert save_key.json()["key_hint"] == "sk-p…9876"
    assert "secret-test-key" not in save_key.text

    clear_key = await client.delete("/api/v1/models/providers/openai/key", headers=headers)
    assert clear_key.status_code == 204

    # 4. Chat triggers Jev Classifier + HITL Approval Pause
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

    # 5. Approve in Inbox -> resumes ADK 2.0 workflow
    decide = await client.post(
        f"/api/v1/inbox/approvals/{data['approval_id']}/decide",
        headers=headers,
        json={"decision": "approve", "note": "Confirmed"},
    )
    assert decide.status_code == 200
    assert decide.json()["status"] == "approved"

    # 6. Telegram webhook -> ADK 2.0 Auto-Reply -> outbound sendMessage delivery
    tg_secret = "tg-super-secret"
    await client.put(
        "/api/v1/channels/telegram",
        headers=headers,
        json={
            "display_name": "Shop Telegram Bot",
            "is_enabled": True,
            "access_token": "123456:TEST_BOT_TOKEN",
            "webhook_secret": tg_secret,
            "default_workflow_id": tg_viber_id,
        },
    )
    # Forged Telegram webhook -> 401
    bad_tg = await client.post(
        f"/api/v1/webhooks/telegram/{workspace_id}",
        headers={"X-Telegram-Bot-Api-Secret-Token": "wrong"},
        json={"message": {"text": "order 1 shirt", "from": {"id": 1}}},
    )
    assert bad_tg.status_code == 401

    # Valid Telegram webhook -> 200 + sends reply back to same chat_id
    with patch(
        "app.channels.adapters.TelegramAdapter.send_reply",
        new=AsyncMock(return_value={"sent": True, "provider": "telegram", "status_code": 200, "detail": "delivered"}),
    ) as mock_tg_send:
        good_tg = await client.post(
            f"/api/v1/webhooks/telegram/{workspace_id}",
            headers={"X-Telegram-Bot-Api-Secret-Token": tg_secret},
            json={
                "message": {
                    "message_id": 101,
                    "text": "မင်္ဂလာပါ ဆိုင်ဖွင့်ချိန်ဘယ်အချိန်လဲ",
                    "from": {"id": 42},
                    "chat": {"id": 999888},
                }
            },
        )
        assert good_tg.status_code == 200
        body = good_tg.json()
        assert body["status"] == "processed"
        assert body["delivery"]["sent"] is True
        mock_tg_send.assert_awaited_once()
        assert mock_tg_send.call_args.kwargs["metadata"]["chat_id"] == 999888

    # 7. Viber webhook handshake + inbound message -> ADK 2.0 Auto-Reply -> outbound Viber reply
    viber_token = "viber-bot-auth-token-123"
    await client.put(
        "/api/v1/channels/viber",
        headers=headers,
        json={
            "display_name": "Shop Viber Bot",
            "is_enabled": True,
            "access_token": viber_token,
            "default_workflow_id": tg_viber_id,
        },
    )
    # Viber verification ping (signed with auth token)
    ping_raw = json.dumps({"event": "webhook", "timestamp": 1700000000}).encode()
    ping_sig = hmac.new(viber_token.encode(), ping_raw, hashlib.sha256).hexdigest()
    viber_ping = await client.post(
        f"/api/v1/webhooks/viber/{workspace_id}",
        content=ping_raw,
        headers={"Content-Type": "application/json", "X-Viber-Content-Signature": ping_sig},
    )
    assert viber_ping.status_code == 200
    assert viber_ping.json()["status"] == 0

    # Viber inbound customer message -> outbound reply back to sender.id
    viber_msg = json.dumps(
        {
            "event": "message",
            "message_token": 555111,
            "sender": {"id": "viber-user-abc", "name": "Su Su"},
            "message": {"type": "text", "text": "Hello, do you deliver to Mandalay?"},
        }
    ).encode()
    viber_sig = hmac.new(viber_token.encode(), viber_msg, hashlib.sha256).hexdigest()
    with patch(
        "app.channels.adapters.ViberAdapter.send_reply",
        new=AsyncMock(return_value={"sent": True, "provider": "viber", "status_code": 200, "detail": "ok"}),
    ) as mock_viber_send:
        good_viber = await client.post(
            f"/api/v1/webhooks/viber/{workspace_id}",
            content=viber_msg,
            headers={"Content-Type": "application/json", "X-Viber-Content-Signature": viber_sig},
        )
        assert good_viber.status_code == 200
        vbody = good_viber.json()
        assert vbody["status"] == "processed"
        assert vbody["delivery"]["sent"] is True
        mock_viber_send.assert_awaited_once()
        assert mock_viber_send.call_args.kwargs["recipient_id"] == "viber-user-abc"

    # 8. Meta Messenger HMAC-SHA256 verification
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
