from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

ChannelProvider = Literal["web_chat", "telegram", "messenger", "whatsapp", "viber"]


class ChannelUpsertRequest(BaseModel):
    display_name: str = Field(min_length=2, max_length=120)
    is_enabled: bool = True
    webhook_secret: str = Field(default="", max_length=512)
    access_token: str = Field(default="", max_length=1024)
    external_page_id: str = Field(default="", max_length=128)
    default_workflow_id: str | None = None


class ChannelRead(BaseModel):
    id: str
    provider: ChannelProvider
    display_name: str
    is_enabled: bool
    has_webhook_secret: bool
    has_access_token: bool
    external_page_id: str
    default_workflow_id: str | None
    webhook_url: str
    updated_at: datetime


class NormalizedInboundMessage(BaseModel):
    provider: ChannelProvider
    external_user_id: str
    text: str
    message_id: str = ""
    raw_metadata: dict = Field(default_factory=dict)
