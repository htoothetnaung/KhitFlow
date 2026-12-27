from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db, log_db_unreachable

router = APIRouter(tags=["health"])


@router.get("/health/live")
async def live() -> dict:
    return {
        "status": "ok",
        "service": "khitflow-backend",
        "demo_login": get_settings().app_env.lower() == "development",
    }


@router.get("/health/ready")
async def ready(db: AsyncSession = Depends(get_db)) -> dict:
    try:
        await db.execute(text("SELECT 1"))
    except (SQLAlchemyError, OSError, TimeoutError) as exc:
        log_db_unreachable(exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="PostgreSQL is unreachable. Start Docker Postgres with: docker compose up -d postgres",
        ) from exc
    settings = get_settings()
    return {
        "status": "ready",
        "llm_mode": "live" if settings.has_any_llm_key else "demo-mock",
        "classifier_mode": "typesafe-jev" if settings.typesafe_api_key else "demo-jev-mock",
    }
