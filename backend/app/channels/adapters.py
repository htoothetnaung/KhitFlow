import hashlib
import hmac
from typing import Any, Protocol

import httpx

from app.schemas.channel import ChannelProvider, NormalizedInboundMessage


class ChannelAdapter(Protocol):
    provider: ChannelProvider

    def verify_signature(self, headers: dict[str, str], raw_body: bytes, secret: str) -> bool: ...

    def parse_inbound(self, payload: dict[str, Any]) -> NormalizedInboundMessage | None: ...

    async def send_reply(
        self,
        recipient_id: str,
        text: str,
        access_token: str,
        metadata: dict[str, Any] | None = None,
    ) -> dict[str, Any]: ...


class TelegramAdapter:
    provider: ChannelProvider = "telegram"

    def verify_signature(self, headers: dict[str, str], raw_body: bytes, secret: str) -> bool:
        if not secret:
            return False
        token = headers.get("x-telegram-bot-api-secret-token", "")
        return hmac.compare_digest(token, secret)

    def parse_inbound(self, payload: dict[str, Any]) -> NormalizedInboundMessage | None:
        msg = payload.get("message") or payload.get("edited_message")
        if not isinstance(msg, dict) or not msg.get("text"):
            return None
        sender = msg.get("from", {})
        return NormalizedInboundMessage(
            provider="telegram",
            external_user_id=str(sender.get("id", "telegram-user")),
            text=str(msg["text"]),
            message_id=str(msg.get("message_id", "")),
            raw_metadata={"chat_id": msg.get("chat", {}).get("id")},
        )

    async def send_reply(
        self,
        recipient_id: str,
        text: str,
        access_token: str,
        metadata: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        chat_id = (metadata or {}).get("chat_id") or recipient_id
        url = f"https://api.telegram.org/bot{access_token}/sendMessage"
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(url, json={"chat_id": chat_id, "text": text})
            data = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
            ok = bool(resp.is_success and data.get("ok", False))
            return {
                "sent": ok,
                "provider": "telegram",
                "status_code": resp.status_code,
                "detail": data.get("description") if not ok else "delivered",
            }

    async def register_webhook(
        self, access_token: str, webhook_url: str, secret_token: str = ""
    ) -> dict[str, Any]:
        url = f"https://api.telegram.org/bot{access_token}/setWebhook"
        payload: dict[str, Any] = {"url": webhook_url}
        if secret_token:
            payload["secret_token"] = secret_token
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(url, json=payload)
            data = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
            return {
                "ok": bool(resp.is_success and data.get("ok", False)),
                "status_code": resp.status_code,
                "detail": data.get("description", resp.text[:200]),
            }


class MetaAdapter:
    """Handles both Meta Messenger and WhatsApp Cloud API (X-Hub-Signature-256)."""

    def __init__(self, provider: ChannelProvider) -> None:
        self.provider = provider

    def verify_signature(self, headers: dict[str, str], raw_body: bytes, secret: str) -> bool:
        if not secret:
            return False
        sig_header = headers.get("x-hub-signature-256", "")
        if not sig_header.startswith("sha256="):
            return False
        expected = "sha256=" + hmac.new(secret.encode(), raw_body, hashlib.sha256).hexdigest()
        return hmac.compare_digest(sig_header, expected)

    def parse_inbound(self, payload: dict[str, Any]) -> NormalizedInboundMessage | None:
        entries = payload.get("entry") or []
        for entry in entries:
            for event in entry.get("messaging") or []:
                text = (event.get("message") or {}).get("text")
                if text:
                    return NormalizedInboundMessage(
                        provider="messenger",
                        external_user_id=str((event.get("sender") or {}).get("id", "fb-user")),
                        text=str(text),
                        message_id=str((event.get("message") or {}).get("mid", "")),
                    )
            for change in entry.get("changes") or []:
                value = change.get("value") or {}
                for msg in value.get("messages") or []:
                    text = (msg.get("text") or {}).get("body")
                    if text:
                        return NormalizedInboundMessage(
                            provider="whatsapp",
                            external_user_id=str(msg.get("from", "wa-user")),
                            text=str(text),
                            message_id=str(msg.get("id", "")),
                        )
        return None

    async def send_reply(
        self,
        recipient_id: str,
        text: str,
        access_token: str,
        metadata: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        return {
            "sent": False,
            "provider": self.provider,
            "status_code": 0,
            "detail": "Meta outbound delivery requires Graph API page/phone setup.",
        }


class ViberAdapter:
    provider: ChannelProvider = "viber"

    def verify_signature(self, headers: dict[str, str], raw_body: bytes, secret: str) -> bool:
        if not secret:
            return False
        sig_header = headers.get("x-viber-content-signature", "")
        expected = hmac.new(secret.encode(), raw_body, hashlib.sha256).hexdigest()
        return hmac.compare_digest(sig_header, expected)

    def parse_inbound(self, payload: dict[str, Any]) -> NormalizedInboundMessage | None:
        if payload.get("event") != "message":
            return None
        msg = payload.get("message") or {}
        text = msg.get("text")
        if not text:
            return None
        sender = payload.get("sender") or {}
        return NormalizedInboundMessage(
            provider="viber",
            external_user_id=str(sender.get("id", "viber-user")),
            text=str(text),
            message_id=str(payload.get("message_token", "")),
        )

    async def send_reply(
        self,
        recipient_id: str,
        text: str,
        access_token: str,
        metadata: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        url = "https://chatapi.viber.com/pa/send_message"
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                url,
                headers={"X-Viber-Auth-Token": access_token},
                json={
                    "receiver": recipient_id,
                    "min_api_version": 1,
                    "sender": {"name": "KhitFlow AI"},
                    "type": "text",
                    "text": text,
                },
            )
            data = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
            ok = bool(resp.is_success and data.get("status") == 0)
            return {
                "sent": ok,
                "provider": "viber",
                "status_code": resp.status_code,
                "detail": data.get("status_message", "delivered" if ok else resp.text[:200]),
            }

    async def register_webhook(self, access_token: str, webhook_url: str) -> dict[str, Any]:
        url = "https://chatapi.viber.com/pa/set_webhook"
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                url,
                headers={"X-Viber-Auth-Token": access_token},
                json={
                    "url": webhook_url,
                    "event_types": ["message", "conversation_started"],
                },
            )
            data = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
            return {
                "ok": bool(resp.is_success and data.get("status") == 0),
                "status_code": resp.status_code,
                "detail": data.get("status_message", resp.text[:200]),
            }


_ADAPTERS: dict[str, ChannelAdapter] = {
    "telegram": TelegramAdapter(),
    "messenger": MetaAdapter("messenger"),
    "whatsapp": MetaAdapter("whatsapp"),
    "viber": ViberAdapter(),
}


def get_channel_adapter(provider: str) -> ChannelAdapter | None:
    return _ADAPTERS.get(provider)
