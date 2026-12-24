from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, model_validator

NodeType = Literal["trigger", "classifier", "llm_agent", "approval", "reply"]
ClassifierEngine = Literal["jev", "llm", "auto"]
ClassifierQuestionType = Literal["choice", "binary"]


class NodePosition(BaseModel):
    x: float = 0.0
    y: float = 0.0


class ClassifierConfig(BaseModel):
    engine: ClassifierEngine = "auto"
    jev_model: str = "jev-latest"
    llm_model: str = "gemini/gemini-2.5-flash"
    question_type: ClassifierQuestionType = "choice"
    instructions: str = Field(min_length=3, max_length=600)
    criteria: dict[str, str] = Field(default_factory=dict)
    binary_criteria: str = ""
    threshold: float = Field(default=0.75, ge=0.0, le=1.0)


class LlmAgentConfig(BaseModel):
    model: str = "gemini/gemini-2.5-flash"
    system_prompt: str = Field(min_length=3, max_length=4000)
    extract_fields: list[str] = Field(default_factory=list)
    respond_in_user_language: bool = True


class ApprovalConfig(BaseModel):
    title: str = Field(default="Staff Approval Required", max_length=200)
    instructions: str = Field(default="Review and approve or reject this request.", max_length=600)


class ReplyConfig(BaseModel):
    template: str = Field(default="{{last_output}}", max_length=2000)


class TriggerConfig(BaseModel):
    channels: list[str] = Field(default_factory=lambda: ["web_chat", "messenger", "viber"])


class FlowNode(BaseModel):
    id: str = Field(min_length=1, max_length=64, pattern="^[a-zA-Z][a-zA-Z0-9_-]*$")
    type: NodeType
    label: str = Field(min_length=1, max_length=120)
    label_my: str = Field(default="", max_length=120)
    position: NodePosition = Field(default_factory=NodePosition)
    trigger: TriggerConfig | None = None
    classifier: ClassifierConfig | None = None
    llm_agent: LlmAgentConfig | None = None
    approval: ApprovalConfig | None = None
    reply: ReplyConfig | None = None


class FlowEdge(BaseModel):
    id: str = Field(min_length=1, max_length=80)
    source: str
    target: str
    route: str | None = None


class WorkflowGraphSpec(BaseModel):
    version: str = "1.0"
    nodes: list[FlowNode] = Field(min_length=2)
    edges: list[FlowEdge] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_adk_graph(self) -> "WorkflowGraphSpec":
        node_map = {n.id: n for n in self.nodes}
        if len(node_map) != len(self.nodes):
            raise ValueError("Duplicate node IDs are not allowed.")

        triggers = [n for n in self.nodes if n.type == "trigger"]
        if len(triggers) != 1:
            raise ValueError("Workflow must have exactly one trigger node.")
        trigger_id = triggers[0].id

        default_routes_per_source: dict[str, int] = {}
        adjacency: dict[str, list[str]] = {n.id: [] for n in self.nodes}
        for edge in self.edges:
            if edge.source not in node_map or edge.target not in node_map:
                raise ValueError(f"Edge {edge.id} references unknown node.")
            if edge.target == trigger_id:
                raise ValueError("Trigger node cannot have incoming edges.")
            if edge.route == "__DEFAULT__":
                default_routes_per_source[edge.source] = (
                    default_routes_per_source.get(edge.source, 0) + 1
                )
                if default_routes_per_source[edge.source] > 1:
                    raise ValueError(f"Node {edge.source} has multiple __DEFAULT__ routes.")
            adjacency[edge.source].append(edge.target)

        # Verify reachability from trigger
        visited: set[str] = set()
        stack = [trigger_id]
        while stack:
            curr = stack.pop()
            if curr not in visited:
                visited.add(curr)
                stack.extend(adjacency[curr])
        unreachable = set(node_map) - visited
        if unreachable:
            raise ValueError(f"Unreachable nodes: {sorted(unreachable)}")

        return self


class WorkflowCreate(BaseModel):
    name: str = Field(min_length=2, max_length=140)
    name_my: str = Field(default="", max_length=140)
    description: str = Field(default="", max_length=600)
    description_my: str = Field(default="", max_length=600)
    category: str = Field(default="custom", max_length=48)
    is_active: bool = True
    graph_spec: WorkflowGraphSpec


class WorkflowUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=140)
    name_my: str | None = Field(default=None, max_length=140)
    description: str | None = Field(default=None, max_length=600)
    description_my: str | None = Field(default=None, max_length=600)
    is_active: bool | None = None
    graph_spec: WorkflowGraphSpec | None = None


class WorkflowRead(BaseModel):
    id: str
    workspace_id: str
    name: str
    name_my: str
    description: str
    description_my: str
    category: str
    is_active: bool
    graph_spec: dict[str, Any]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
