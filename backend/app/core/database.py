import logging
from collections.abc import AsyncIterator

from sqlalchemy.engine import make_url
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import get_settings
from app.models.base import Base

logger = logging.getLogger(__name__)
settings = get_settings()

engine = create_async_engine(
    settings.database_url,
    echo=settings.debug,
    pool_pre_ping=True,
    connect_args={"timeout": 5},
)
async_session_factory = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


async def get_db() -> AsyncIterator[AsyncSession]:
    async with async_session_factory() as session:
        yield session


def log_db_unreachable(exc: Exception) -> None:
    target = make_url(settings.database_url).render_as_string(hide_password=True)
    logger.error(
        "WARNING: PostgreSQL is unreachable at %s (%s). "
        "Make sure Docker is running and start Postgres with: docker compose up -d postgres",
        target,
        exc,
    )


async def init_db() -> bool:
    # Ensure tables exist for local dev; production uses Alembic migrations.
    import app.models  # noqa: F401

    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    except (SQLAlchemyError, OSError, TimeoutError) as exc:
        log_db_unreachable(exc)
        return False
    return True
