import secrets
from dataclasses import dataclass
from datetime import timedelta

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.security import create_token, decode_token, hash_password, verify_password
from app.models.channel import ChannelConnection
from app.models.user import User, Workspace, WorkspaceMember
from app.models.workflow import WorkflowRecord
from app.orchestrator.templates import get_day1_templates
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest, UserProfile

bearer_scheme = HTTPBearer(auto_error=False)


@dataclass
class CurrentAuth:
    user_id: str
    workspace_id: str
    role: str


async def get_current_auth(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> CurrentAuth:
    if creds is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing bearer token")
    try:
        payload = decode_token(creds.credentials, expected_type="access")
    except jwt.PyJWTError as err:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token"
        ) from err
    return CurrentAuth(
        user_id=str(payload["sub"]),
        workspace_id=str(payload["wid"]),
        role=str(payload.get("role", "member")),
    )


def _slugify(name: str) -> str:
    base = "".join(ch.lower() if ch.isalnum() else "-" for ch in name).strip("-")
    return base[:60] or "workspace"


async def register_user(db: AsyncSession, body: RegisterRequest) -> tuple[AuthResponse, str]:
    existing = await db.scalar(select(User).where(User.email == body.email.lower()))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = User(
        email=body.email.lower(),
        full_name=body.full_name,
        password_hash=hash_password(body.password),
        preferred_locale=body.preferred_locale,
    )
    db.add(user)
    await db.flush()

    slug = f"{_slugify(body.workspace_name)}-{user.id[:6]}"
    workspace = Workspace(name=body.workspace_name, slug=slug, default_locale=body.preferred_locale)
    db.add(workspace)
    await db.flush()

    member = WorkspaceMember(workspace_id=workspace.id, user_id=user.id, role="owner")
    db.add(member)

    # Seed the 4 Day-1 Myanmar SME showcase workflows automatically
    first_wf_id: str | None = None
    for idx, tpl in enumerate(get_day1_templates()):
        wf = WorkflowRecord(workspace_id=workspace.id, **tpl)
        db.add(wf)
        await db.flush()
        if idx == 0:
            first_wf_id = wf.id

    # Seed default channel entries so Channels page is ready immediately
    for provider, label, enabled in (
        ("web_chat", "Built-in Web Chat", True),
        ("messenger", "Meta Messenger", False),
        ("viber", "Viber Bot", False),
        ("telegram", "Telegram Bot", False),
        ("whatsapp", "WhatsApp Cloud API", False),
    ):
        db.add(
            ChannelConnection(
                workspace_id=workspace.id,
                provider=provider,
                display_name=label,
                is_enabled=enabled,
                default_workflow_id=first_wf_id,
            )
        )

    await db.commit()
    return _issue_tokens(user, workspace, "owner")


async def login_user(db: AsyncSession, body: LoginRequest) -> tuple[AuthResponse, str]:
    user = await db.scalar(select(User).where(User.email == body.email.lower()))
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    member = await db.scalar(select(WorkspaceMember).where(WorkspaceMember.user_id == user.id))
    if not member:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No workspace membership")
    workspace = await db.get(Workspace, member.workspace_id)
    if not workspace:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")

    return _issue_tokens(user, workspace, member.role)


async def login_or_seed_demo_user(db: AsyncSession) -> tuple[AuthResponse, str]:
    demo_email = "demo@khitflow.mm"
    user = await db.scalar(select(User).where(User.email == demo_email))
    if user:
        member = await db.scalar(select(WorkspaceMember).where(WorkspaceMember.user_id == user.id))
        if member:
            workspace = await db.get(Workspace, member.workspace_id)
            if workspace:
                return _issue_tokens(user, workspace, member.role)
    return await register_user(
        db,
        RegisterRequest(
            email=demo_email,
            password=secrets.token_urlsafe(32),
            full_name="Demo Owner",
            workspace_name="Yangon Style Shop (Demo)",
            preferred_locale="en",
        ),
    )


def _issue_tokens(user: User, workspace: Workspace, role: str) -> tuple[AuthResponse, str]:
    settings = get_settings()
    access = create_token(
        subject=user.id,
        workspace_id=workspace.id,
        role=role,
        token_type="access",
        expires_delta=timedelta(minutes=settings.access_token_minutes),
    )
    refresh = create_token(
        subject=user.id,
        workspace_id=workspace.id,
        role=role,
        token_type="refresh",
        expires_delta=timedelta(days=settings.refresh_token_days),
    )
    profile = UserProfile(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        preferred_locale=user.preferred_locale,
        workspace_id=workspace.id,
        workspace_name=workspace.name,
        role=role,
    )
    return AuthResponse(access_token=access, user=profile), refresh
