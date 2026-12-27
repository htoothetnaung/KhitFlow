import os
from collections.abc import AsyncIterator

import pytest
from httpx import ASGITransport, AsyncClient

# Ensure tests target PostgreSQL (never SQLite) and zero-key deterministic mock mode
os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+asyncpg://khitflow:khitflow@localhost:5432/khitflow_test",
)
os.environ["SECRET_KEY"] = "test-secret-key-at-least-32-bytes-long"
os.environ["GEMINI_API_KEY"] = ""
os.environ["OPENAI_API_KEY"] = ""
os.environ["ANTHROPIC_API_KEY"] = ""
os.environ["TYPESAFE_API_KEY"] = ""

from app.core.database import engine, init_db  # noqa: E402
from app.main import create_app  # noqa: E402
from app.models.base import Base  # noqa: E402


@pytest.fixture
async def client() -> AsyncIterator[AsyncClient]:
    if not await init_db():
        pytest.skip("PostgreSQL is unreachable; start Docker with: docker compose up -d postgres")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await init_db()
    app = create_app()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
