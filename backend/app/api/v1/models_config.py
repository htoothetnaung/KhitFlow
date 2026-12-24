from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import decrypt_secret, encrypt_secret
from app.models.provider_key import AIProviderKey
from app.orchestrator.model_router import ProviderCredentials
from app.services.auth_service import CurrentAuth, get_current_auth

router = APIRouter(prefix="/models", tags=["ai-models"])

AIProviderName = Literal["openai", "gemini", "anthropic", "typesafe_jev"]

PROVIDER_CATALOG: list[dict[str, str]] = [
    {
        "provider": "openai",
        "display_name": "OpenAI (ChatGPT)",
        "default_model": "openai/gpt-6-luna",
        "base_url": "",
        "placeholder": "sk-proj-...",
    },
    {
        "provider": "typesafe_jev",
        "display_name": "TypeSafe Jev Classifier",
        "default_model": "jev-latest",
        "base_url": "https://api.typesafe.ai/v1",
        "placeholder": "ts_...",
    },
    {
        "provider": "gemini",
        "display_name": "Google Gemini",
        "default_model": "gemini/gemini-3.8-flash",
        "base_url": "",
        "placeholder": "AIza...",
    },
    {
        "provider": "anthropic",
        "display_name": "Anthropic Claude",
        "default_model": "anthropic/claude-haiku-5-5",
        "base_url": "",
        "placeholder": "sk-ant-...",
    },
]


def mask_api_key(raw: str) -> str:
    clean = raw.strip()
    if len(clean) <= 8:
        return "••••" if clean else ""
    return f"{clean[:4]}…{clean[-4:]}"


class ProviderKeyRead(BaseModel):
    provider: AIProviderName
    display_name: str
    has_key: bool
    key_hint: str = ""
    default_model: str = ""
    base_url: str = ""
    is_enabled: bool = True
    updated_at: datetime | None = None


class ProviderKeyUpsertRequest(BaseModel):
    api_key: str | None = Field(default=None, max_length=512)
    default_model: str | None = Field(default=None, max_length=120)
    base_url: str | None = Field(default=None, max_length=255)
    is_enabled: bool = True


async def load_workspace_credentials(
    db: AsyncSession, workspace_id: str
) -> ProviderCredentials:
    """Load decrypted BYOK provider keys from DB, falling back to env settings if absent."""
    settings = get_settings()
    rows = (
        await db.scalars(
            select(AIProviderKey).where(AIProviderKey.workspace_id == workspace_id)
        )
    ).all()
    by_provider = {r.provider: r for r in rows}

    def pick_key(provider: str, env_fallback: str) -> str:
        rec = by_provider.get(provider)
        if rec is not None:
            if not rec.is_enabled:
                return ""
            if rec.api_key_enc:
                return decrypt_secret(rec.api_key_enc)
        return env_fallback

    jev_rec = by_provider.get("typesafe_jev")
    jev_base_url = (
        jev_rec.base_url
        if jev_rec and jev_rec.base_url
        else settings.typesafe_base_url
    )
    return ProviderCredentials(
        openai_api_key=pick_key("openai", settings.openai_api_key),
        gemini_api_key=pick_key("gemini", settings.gemini_api_key),
        anthropic_api_key=pick_key("anthropic", settings.anthropic_api_key),
        typesafe_api_key=pick_key("typesafe_jev", settings.typesafe_api_key),
        typesafe_base_url=jev_base_url,
    )


async def seed_workspace_env_keys(db: AsyncSession, workspace_id: str) -> int:
    """One-time copy of any non-empty env provider keys into the workspace DB table."""
    settings = get_settings()
    env_map = {
        "openai": (settings.openai_api_key, "openai/gpt-6-luna", ""),
        "gemini": (settings.gemini_api_key, "gemini/gemini-3.8-flash", ""),
        "anthropic": (settings.anthropic_api_key, "anthropic/claude-haiku-5-5", ""),
        "typesafe_jev": (
            settings.typesafe_api_key,
            settings.typesafe_model,
            settings.typesafe_base_url,
        ),
    }
    existing = {
        r.provider: r
        for r in (
            await db.scalars(
                select(AIProviderKey).where(AIProviderKey.workspace_id == workspace_id)
            )
        ).all()
    }
    imported = 0
    for provider, (raw_key, default_model, base_url) in env_map.items():
        if not raw_key:
            continue
        rec = existing.get(provider)
        if rec and rec.api_key_enc:
            continue
        if not rec:
            rec = AIProviderKey(
                workspace_id=workspace_id,
                provider=provider,
                default_model=default_model,
                base_url=base_url,
                is_enabled=True,
            )
            db.add(rec)
        rec.api_key_enc = encrypt_secret(raw_key)
        rec.key_hint = mask_api_key(raw_key)
        imported += 1
    if imported:
        await db.flush()
    return imported


@router.get("/providers", response_model=list[ProviderKeyRead])
async def list_providers(
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> list[ProviderKeyRead]:
    rows = (
        await db.scalars(
            select(AIProviderKey).where(AIProviderKey.workspace_id == auth.workspace_id)
        )
    ).all()
    by_provider = {r.provider: r for r in rows}

    result: list[ProviderKeyRead] = []
    for meta in PROVIDER_CATALOG:
        rec = by_provider.get(meta["provider"])
        result.append(
            ProviderKeyRead(
                provider=meta["provider"],  # type: ignore[arg-type]
                display_name=meta["display_name"],
                has_key=bool(rec and rec.api_key_enc),
                key_hint=rec.key_hint if rec else "",
                default_model=(rec.default_model if rec and rec.default_model else meta["default_model"]),
                base_url=(rec.base_url if rec and rec.base_url else meta["base_url"]),
                is_enabled=rec.is_enabled if rec else True,
                updated_at=rec.updated_at if rec else None,
            )
        )
    return result


@router.put("/providers/{provider}", response_model=ProviderKeyRead)
async def upsert_provider_key(
    provider: AIProviderName,
    body: ProviderKeyUpsertRequest,
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> ProviderKeyRead:
    meta = next((m for m in PROVIDER_CATALOG if m["provider"] == provider), None)
    if not meta:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unknown provider")

    rec = await db.scalar(
        select(AIProviderKey).where(
            AIProviderKey.workspace_id == auth.workspace_id,
            AIProviderKey.provider == provider,
        )
    )
    if not rec:
        rec = AIProviderKey(
            workspace_id=auth.workspace_id,
            provider=provider,
            default_model=meta["default_model"],
            base_url=meta["base_url"],
        )
        db.add(rec)

    if body.api_key is not None and body.api_key.strip():
        clean = body.api_key.strip()
        rec.api_key_enc = encrypt_secret(clean)
        rec.key_hint = mask_api_key(clean)
    if body.default_model is not None:
        rec.default_model = body.default_model.strip() or meta["default_model"]
    if body.base_url is not None:
        rec.base_url = body.base_url.strip()
    rec.is_enabled = body.is_enabled

    await db.commit()
    await db.refresh(rec)
    return ProviderKeyRead(
        provider=provider,
        display_name=meta["display_name"],
        has_key=bool(rec.api_key_enc),
        key_hint=rec.key_hint,
        default_model=rec.default_model or meta["default_model"],
        base_url=rec.base_url or meta["base_url"],
        is_enabled=rec.is_enabled,
        updated_at=rec.updated_at,
    )


@router.delete("/providers/{provider}/key", status_code=status.HTTP_204_NO_CONTENT)
async def clear_provider_key(
    provider: AIProviderName,
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> None:
    rec = await db.scalar(
        select(AIProviderKey).where(
            AIProviderKey.workspace_id == auth.workspace_id,
            AIProviderKey.provider == provider,
        )
    )
    if rec:
        rec.api_key_enc = ""
        rec.key_hint = ""
        await db.commit()
