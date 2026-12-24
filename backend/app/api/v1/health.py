from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db

router = APIRouter(tags=["health"])


@router.get("/health/live")
async def live() -> dict:
    return {"status": "ok", "service": "khitflow-backend"}


@router.get("/health/ready")
async def ready(db: AsyncSession = Depends(get_db)) -> dict:
    await db.execute(text("SELECT 1"))
    settings = get_settings()
    return {
        "status": "ready",
        "llm_mode": "live" if settings.has_any_llm_key else "demo-mock",
        "classifier_mode": "typesafe-jev" if settings.typesafe_api_key else "demo-jev-mock",
    }
