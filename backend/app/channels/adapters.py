import hashlib
import hmac
from typing import Any, Protocol

from app.schemas.channel import ChannelProvider, NormalizedInboundMessage


class ChannelAdapter(Protocol):
    provider: ChannelProvider

    def verify_signature(self, headers: dict[str, str], raw_body: bytes, secret: str) -> bool: ...

    def parse_inbound(self, payload: dict[str, Any]) -> NormalizedInboundMessage | None: ...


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
            # Messenger format
            for event in entry.get("messaging") or []:
                text = (event.get("message") or {}).get("text")
                if text:
                    return NormalizedInboundMessage(
                        provider="messenger",
                        external_user_id=str((event.get("sender") or {}).get("id", "fb-user")),
                        text=str(text),
                        message_id=str((event.get("message") or {}).get("mid", "")),
                    )
            # WhatsApp Cloud API format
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


_ADAPTERS: dict[str, ChannelAdapter] = {
    "telegram": TelegramAdapter(),
    "messenger": MetaAdapter("messenger"),
    "whatsapp": MetaAdapter("whatsapp"),
    "viber": ViberAdapter(),
}


def get_channel_adapter(provider: str) -> ChannelAdapter | None:
    return _ADAPTERS.get(provider)
