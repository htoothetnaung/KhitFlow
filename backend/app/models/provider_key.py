from sqlalchemy import Boolean, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin


class AIProviderKey(TimestampMixin, Base):
    """Per-workspace encrypted BYOK credentials for LLM & classifier providers."""

    __tablename__ = "ai_provider_keys"
    __table_args__ = (
        UniqueConstraint("workspace_id", "provider", name="uq_workspace_ai_provider"),
    )

    workspace_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), index=True
    )
    provider: Mapped[str] = mapped_column(
        String(32)
    )  # openai | gemini | anthropic | typesafe_jev
    api_key_enc: Mapped[str] = mapped_column(Text, default="")
    key_hint: Mapped[str] = mapped_column(String(32), default="")
    default_model: Mapped[str] = mapped_column(String(120), default="")
    base_url: Mapped[str] = mapped_column(String(255), default="")
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
