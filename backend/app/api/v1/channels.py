from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.chat_inbox import run_workspace_workflow
from app.channels.adapters import TelegramAdapter, ViberAdapter, get_channel_adapter
from app.core.config import get_settings
from app.core.database import get_db
from app.core.rate_limit import client_ip, webhook_limiter
from app.core.security import decrypt_secret, encrypt_secret
from app.models.channel import ChannelConnection
from app.schemas.channel import ChannelProvider, ChannelRead, ChannelUpsertRequest
from app.services.auth_service import CurrentAuth, get_current_auth

router = APIRouter(tags=["channels-and-webhooks"])


class RegisterWebhookRequest(BaseModel):
    public_base_url: str = Field(min_length=8, max_length=255)


class TestChannelRequest(BaseModel):
    message: str = Field(default="မင်္ဂလာပါ။ Hello from Telegram/Viber test!", min_length=1, max_length=1000)
    recipient_id: str | None = Field(default=None, max_length=128)


def _to_channel_read(conn: ChannelConnection, base_url: str) -> ChannelRead:
    return ChannelRead(
        id=conn.id,
        provider=conn.provider,  # type: ignore[arg-type]
        display_name=conn.display_name,
        is_enabled=conn.is_enabled,
        has_webhook_secret=bool(conn.webhook_secret_enc),
        has_access_token=bool(conn.access_token_enc),
        external_page_id=conn.external_page_id,
        default_workflow_id=conn.default_workflow_id,
        webhook_url=f"{base_url.rstrip('/')}/api/v1/webhooks/{conn.provider}/{conn.workspace_id}",
        updated_at=conn.updated_at,
    )


@router.get("/channels", response_model=list[ChannelRead])
async def list_channels(
    request: Request,
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> list[ChannelRead]:
    rows = await db.scalars(
        select(ChannelConnection)
        .where(ChannelConnection.workspace_id == auth.workspace_id)
        .order_by(ChannelConnection.created_at.asc())
    )
    base = str(request.base_url)
    return [_to_channel_read(c, base) for c in rows.all()]


@router.put("/channels/{provider}", response_model=ChannelRead)
async def upsert_channel(
    provider: ChannelProvider,
    body: ChannelUpsertRequest,
    request: Request,
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> ChannelRead:
    conn = await db.scalar(
        select(ChannelConnection).where(
            ChannelConnection.workspace_id == auth.workspace_id,
            ChannelConnection.provider == provider,
        )
    )
    if not conn:
        conn = ChannelConnection(
            workspace_id=auth.workspace_id,
            provider=provider,
            display_name=body.display_name,
        )
        db.add(conn)

    conn.display_name = body.display_name
    conn.is_enabled = body.is_enabled
    conn.external_page_id = body.external_page_id
    conn.default_workflow_id = body.default_workflow_id
    if body.webhook_secret:
        conn.webhook_secret_enc = encrypt_secret(body.webhook_secret)
    if body.access_token:
        conn.access_token_enc = encrypt_secret(body.access_token)

    await db.commit()
    await db.refresh(conn)
    return _to_channel_read(conn, str(request.base_url))


@router.post("/channels/{provider}/register-webhook")
async def register_channel_webhook(
    provider: ChannelProvider,
    body: RegisterWebhookRequest,
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Register the KhitFlow webhook URL directly with Telegram setWebhook or Viber set_webhook."""
    conn = await db.scalar(
        select(ChannelConnection).where(
            ChannelConnection.workspace_id == auth.workspace_id,
            ChannelConnection.provider == provider,
        )
    )
    if not conn or not conn.access_token_enc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Save your {provider} bot access token first.",
        )

    base = body.public_base_url.strip().rstrip("/")
    if not base.startswith("https://"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Telegram and Viber require an HTTPS public URL (e.g. ngrok or cloudflared).",
        )
    webhook_url = f"{base}/api/v1/webhooks/{provider}/{auth.workspace_id}"
    access_token = decrypt_secret(conn.access_token_enc)
    secret = decrypt_secret(conn.webhook_secret_enc)

    adapter = get_channel_adapter(provider)
    if isinstance(adapter, TelegramAdapter):
        res = await adapter.register_webhook(access_token, webhook_url, secret_token=secret)
    elif isinstance(adapter, ViberAdapter):
        res = await adapter.register_webhook(access_token, webhook_url)
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Automatic webhook registration is supported for Telegram and Viber.",
        )
    return {"webhook_url": webhook_url, **res}


@router.post("/channels/{provider}/test")
async def test_channel_pipeline(
    provider: ChannelProvider,
    body: TestChannelRequest,
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Simulate an inbound message on this channel, run the bound ADK 2.0 workflow,
    and optionally deliver the reply to a real Telegram chat_id or Viber user_id.
    """
    conn = await db.scalar(
        select(ChannelConnection).where(
            ChannelConnection.workspace_id == auth.workspace_id,
            ChannelConnection.provider == provider,
        )
    )
    workflow_id = conn.default_workflow_id if conn else None
    result = await run_workspace_workflow(
        db=db,
        workspace_id=auth.workspace_id,
        user_id=f"{provider}:test-user",
        message=body.message,
        workflow_id=workflow_id,
        channel=provider,
    )

    delivery: dict | None = None
    if body.recipient_id and conn and conn.access_token_enc and result.reply:
        adapter = get_channel_adapter(provider)
        if adapter:
            delivery = await adapter.send_reply(
                recipient_id=body.recipient_id.strip(),
                text=result.reply,
                access_token=decrypt_secret(conn.access_token_enc),
                metadata={"chat_id": body.recipient_id.strip()},
            )

    return {
        "status": "processed",
        "run_id": result.run_id,
        "workflow_id": result.workflow_id,
        "workflow_status": result.status,
        "reply": result.reply,
        "delivery": delivery,
    }


@router.get("/webhooks/{provider}/{workspace_id}")
async def verify_meta_webhook(
    provider: str,
    workspace_id: str,
    hub_mode: str = Query(default="", alias="hub.mode"),
    hub_verify_token: str = Query(default="", alias="hub.verify_token"),
    hub_challenge: str = Query(default="", alias="hub.challenge"),
) -> Response:
    """Meta Messenger & WhatsApp webhook verification handshake."""
    if provider not in ("messenger", "whatsapp"):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not applicable")
    settings = get_settings()
    if hub_mode == "subscribe" and hub_verify_token == settings.meta_verify_token:
        return Response(content=hub_challenge, media_type="text/plain")
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Webhook verification failed")


@router.post("/webhooks/{provider}/{workspace_id}")
async def receive_webhook(
    provider: ChannelProvider,
    workspace_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> dict:
    webhook_limiter.check(f"wh:{provider}:{client_ip(request)}")
    adapter = get_channel_adapter(provider)
    if not adapter:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported provider")

    conn = await db.scalar(
        select(ChannelConnection).where(
            ChannelConnection.workspace_id == workspace_id,
            ChannelConnection.provider == provider,
        )
    )
    if not conn or not conn.is_enabled:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Channel not active")

    raw_body = await request.body()
    headers = {k.lower(): v for k, v in request.headers.items()}

    # Viber signs webhooks with the bot's auth token when no separate webhook_secret is set
    secret = decrypt_secret(conn.webhook_secret_enc)
    if not secret and provider == "viber" and conn.access_token_enc:
        secret = decrypt_secret(conn.access_token_enc)

    if not adapter.verify_signature(headers, raw_body, secret):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid signature")

    payload = await request.json()
    # Viber webhook registration handshake expects {"status": 0, "status_message": "ok"}
    if provider == "viber" and payload.get("event") == "webhook":
        return {"status": 0, "status_message": "ok"}

    inbound = adapter.parse_inbound(payload)
    if inbound is None:
        return {"status": "ignored"}

    result = await run_workspace_workflow(
        db=db,
        workspace_id=workspace_id,
        user_id=f"{provider}:{inbound.external_user_id}",
        message=inbound.text,
        workflow_id=conn.default_workflow_id,
        channel=provider,
    )

    delivery: dict | None = None
    if conn.access_token_enc and result.reply:
        try:
            delivery = await adapter.send_reply(
                recipient_id=inbound.external_user_id,
                text=result.reply,
                access_token=decrypt_secret(conn.access_token_enc),
                metadata=inbound.raw_metadata,
            )
        except Exception as exc:  # noqa: BLE001
            delivery = {"sent": False, "provider": provider, "detail": str(exc)[:200]}

    return {
        "status": "processed",
        "run_id": result.run_id,
        "workflow_status": result.status,
        "reply": result.reply,
        "delivery": delivery,
    }
