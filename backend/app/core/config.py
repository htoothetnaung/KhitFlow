from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "KhitFlow API"
    app_env: str = "development"
    debug: bool = False

    # Security
    secret_key: str = Field(default="dev-only-change-me-in-production-32-bytes")
    fernet_key: str = ""
    access_token_minutes: int = 30
    refresh_token_days: int = 7
    cookie_secure: bool = False

    # Database (PostgreSQL in production/docker; SQLite aiosqlite fallback for zero-docker local dev)
    database_url: str = "sqlite+aiosqlite:///./khitflow_dev.db"

    # CORS
    cors_origins: str = "http://localhost:5173,http://localhost:8080"

    # LLM & ADK 2.0 + TypeSafe Jev
    default_llm_model: str = "gemini/gemini-2.5-flash"
    gemini_api_key: str = ""
    openai_api_key: str = ""
    anthropic_api_key: str = ""
    typesafe_api_key: str = ""
    typesafe_model: str = "jev-latest"
    typesafe_base_url: str = "https://api.typesafe.ai"

    # Webhook defaults
    meta_verify_token: str = "khitflow-verify-token"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def has_any_llm_key(self) -> bool:
        return bool(self.gemini_api_key or self.openai_api_key or self.anthropic_api_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()
