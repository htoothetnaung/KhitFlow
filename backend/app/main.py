from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError

from app.api.v1 import auth, channels, chat_inbox, health, models_config, workflows
from app.core.config import get_settings
from app.core.database import init_db, log_db_unreachable


@asynccontextmanager
async def lifespan(_: FastAPI):
    await init_db()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.middleware("http")
    async def security_headers(request: Request, call_next) -> Response:
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    async def db_unreachable_handler(_: Request, exc: Exception) -> JSONResponse:
        log_db_unreachable(exc)
        return JSONResponse(
            status_code=503,
            content={
                "detail": "PostgreSQL is unreachable. Start Docker Postgres with: docker compose up -d postgres"
            },
        )

    app.add_exception_handler(OperationalError, db_unreachable_handler)
    app.add_exception_handler(ConnectionRefusedError, db_unreachable_handler)

    app.include_router(health.router, prefix="/api/v1")
    app.include_router(auth.router, prefix="/api/v1")
    app.include_router(workflows.router, prefix="/api/v1")
    app.include_router(chat_inbox.router, prefix="/api/v1")
    app.include_router(channels.router, prefix="/api/v1")
    app.include_router(models_config.router, prefix="/api/v1")
    return app


app = create_app()
