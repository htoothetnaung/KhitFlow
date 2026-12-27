from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.rate_limit import auth_limiter, client_ip
from app.core.security import decode_token
from app.models.user import User, Workspace, WorkspaceMember
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest, UserProfile
from app.services.auth_service import (
    CurrentAuth,
    _issue_tokens,
    get_current_auth,
    login_or_seed_demo_user,
    login_user,
    register_user,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_refresh_cookie(response: Response, refresh_token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key="kf_refresh",
        value=refresh_token,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        max_age=settings.refresh_token_days * 86400,
        path="/api/v1/auth",
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register(
    body: RegisterRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    auth_limiter.check(f"register:{client_ip(request)}")
    auth_resp, refresh_token = await register_user(db, body)
    _set_refresh_cookie(response, refresh_token)
    return auth_resp


@router.post("/login", response_model=AuthResponse)
async def login(
    body: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    auth_limiter.check(f"login:{client_ip(request)}")
    auth_resp, refresh_token = await login_user(db, body)
    _set_refresh_cookie(response, refresh_token)
    return auth_resp


@router.post("/demo", response_model=AuthResponse)
async def demo_login(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    if get_settings().app_env.lower() != "development":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
    auth_limiter.check(f"demo:{client_ip(request)}")
    auth_resp, refresh_token = await login_or_seed_demo_user(db)
    _set_refresh_cookie(response, refresh_token)
    return auth_resp


@router.post("/refresh", response_model=AuthResponse)
async def refresh(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    token = request.cookies.get("kf_refresh")
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing refresh cookie")
    try:
        payload = decode_token(token, expected_type="refresh")
    except Exception as err:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token") from err

    user = await db.get(User, payload["sub"])
    workspace = await db.get(Workspace, payload["wid"])
    if not user or not workspace:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account not found")
    auth_resp, new_refresh = _issue_tokens(user, workspace, str(payload.get("role", "member")))
    _set_refresh_cookie(response, new_refresh)
    return auth_resp


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(response: Response) -> None:
    response.delete_cookie("kf_refresh", path="/api/v1/auth")


@router.get("/me", response_model=UserProfile)
async def me(
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> UserProfile:
    user = await db.get(User, auth.user_id)
    workspace = await db.get(Workspace, auth.workspace_id)
    member = await db.scalar(
        select(WorkspaceMember).where(
            WorkspaceMember.user_id == auth.user_id,
            WorkspaceMember.workspace_id == auth.workspace_id,
        )
    )
    if not user or not workspace or not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    return UserProfile(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        preferred_locale=user.preferred_locale,
        workspace_id=workspace.id,
        workspace_name=workspace.name,
        role=member.role,
    )
