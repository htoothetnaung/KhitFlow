from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    workflow_id: str | None = None
    model: str | None = None
    locale: Literal["en", "my"] = "my"
    channel: str = "web_chat"


class TraceEvent(BaseModel):
    node_id: str
    node_type: str
    label: str
    status: Literal["ok", "routed", "paused", "error"]
    route: str | None = None
    probabilities: dict[str, float] | None = None
    engine: str | None = None
    output_preview: str = ""


class ChatResponse(BaseModel):
    run_id: str
    workflow_id: str | None
    status: str
    reply: str
    approval_id: str | None = None
    trace: list[TraceEvent] = Field(default_factory=list)


class ApprovalDecisionRequest(BaseModel):
    decision: Literal["approve", "reject"]
    note: str = Field(default="", max_length=500)


class ApprovalRead(BaseModel):
    id: str
    run_id: str
    workflow_id: str
    interrupt_id: str
    title: str
    summary: str
    payload: dict[str, Any]
    status: str
    decision_note: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class RunRead(BaseModel):
    id: str
    workflow_id: str
    channel: str
    external_user_id: str
    status: str
    input_text: str
    output_text: str
    trace_events: list[dict[str, Any]]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
