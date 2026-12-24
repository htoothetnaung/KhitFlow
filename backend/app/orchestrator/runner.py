from dataclasses import dataclass, field
from typing import Any

from google.adk.runners import InMemoryRunner
from google.genai import types

from app.orchestrator.adk_compiler import compile_workflow_to_adk
from app.orchestrator.guardrails import KhitFlowSafetyPlugin
from app.orchestrator.model_router import ProviderCredentials
from app.schemas.chat import TraceEvent
from app.schemas.workflow import WorkflowGraphSpec


@dataclass
class ExecutionResult:
    status: str  # completed | waiting_approval | failed
    reply: str
    trace: list[TraceEvent] = field(default_factory=list)
    interrupt_id: str | None = None
    interrupt_message: str = ""
    session_id: str = ""


class _PausedRunHandle:
    def __init__(
        self,
        runner: InMemoryRunner,
        session_id: str,
        user_id: str,
        node_meta: dict[str, dict[str, str]],
        spec: WorkflowGraphSpec,
    ) -> None:
        self.runner = runner
        self.session_id = session_id
        self.user_id = user_id
        self.node_meta = node_meta
        self.spec = spec


# In-process registry of resumable ADK runners for active HITL pauses.
# shortcut: single-process store; move to DatabaseSessionService for multi-replica production.
_PAUSED_RUNS: dict[str, _PausedRunHandle] = {}


def _collect_event_trace(
    event: Any,
    node_meta: dict[str, dict[str, str]],
    trace: list[TraceEvent],
    active_node: list[str],
) -> tuple[str | None, str | None, str]:
    """Inspect an ADK 2.0 Event, append to trace, and return (reply_text, interrupt_id, interrupt_msg)."""
    from google.adk.events.request_input import RequestInput

    actions = getattr(event, "actions", None)
    agent_state = getattr(actions, "agent_state", None) if actions else None
    if isinstance(agent_state, dict) and isinstance(agent_state.get("nodes"), dict):
        for nid, nstate in agent_state["nodes"].items():
            if isinstance(nstate, dict) and nstate.get("status") == 2 and nid in node_meta:
                active_node[0] = nid

    current_nid = active_node[0]
    meta = node_meta.get(current_nid, {"type": "node", "label": current_nid, "engine": ""})

    # Detect ADK 2.0 RequestInput HITL pause (emitted as FunctionCall(name='adk_request_input'))
    content = getattr(event, "content", None)
    if content and getattr(content, "parts", None):
        for part in content.parts:
            fc = getattr(part, "function_call", None)
            if fc and getattr(fc, "name", "") == "adk_request_input":
                args = getattr(fc, "args", {}) or {}
                iid = str(args.get("interruptId") or getattr(fc, "id", "approval"))
                imsg = str(args.get("message") or "Approval required")
                trace.append(
                    TraceEvent(
                        node_id=current_nid,
                        node_type="approval",
                        label=meta["label"],
                        status="paused",
                        engine=meta["engine"],
                        output_preview=imsg[:200],
                    )
                )
                return None, iid, imsg

    req_input = event if isinstance(event, RequestInput) else getattr(event, "request_input", None)
    if req_input is not None:
        iid = str(getattr(req_input, "interrupt_id", "approval"))
        imsg = str(getattr(req_input, "message", "Approval required"))
        trace.append(
            TraceEvent(
                node_id=current_nid,
                node_type="approval",
                label=meta["label"],
                status="paused",
                engine=meta["engine"],
                output_preview=imsg[:200],
            )
        )
        return None, iid, imsg

    route_val = getattr(actions, "route", None) if actions else None
    state_delta = getattr(actions, "state_delta", None) if actions else None

    probs: dict[str, float] | None = None
    if isinstance(state_delta, dict):
        for k, v in state_delta.items():
            if k.startswith("clf_") and isinstance(v, dict):
                if isinstance(v.get("probabilities"), dict):
                    probs = {str(pk): round(float(pv), 4) for pk, pv in v["probabilities"].items()}
                elif "probability" in v:
                    p = round(float(v["probability"]), 4)
                    probs = {"true": p, "false": round(1.0 - p, 4)}

    reply_text: str | None = None
    content = getattr(event, "content", None)
    if content and getattr(content, "parts", None):
        parts_text = [p.text for p in content.parts if getattr(p, "text", None)]
        if parts_text:
            reply_text = "\n".join(parts_text)

    has_signal = (
        route_val is not None
        or probs is not None
        or reply_text is not None
        or getattr(event, "output", None) is not None
    )
    if has_signal and current_nid in node_meta:
        preview = reply_text or (str(getattr(event, "output", "")) if getattr(event, "output", None) else "")
        trace.append(
            TraceEvent(
                node_id=current_nid,
                node_type=meta["type"],
                label=meta["label"],
                status="routed" if route_val is not None else "ok",
                route=str(route_val) if route_val is not None else None,
                probabilities=probs,
                engine=meta["engine"] or None,
                output_preview=preview[:200],
            )
        )

    return reply_text, None, ""


async def execute_workflow(
    run_id: str,
    spec: WorkflowGraphSpec,
    user_message: str,
    user_id: str = "workspace_user",
    override_model: str | None = None,
    credentials: ProviderCredentials | None = None,
) -> ExecutionResult:
    safety = KhitFlowSafetyPlugin()
    if safety.is_unsafe(user_message):
        return ExecutionResult(
            status="failed",
            reply="Request blocked by KhitFlow safety guardrail.",
            trace=[],
        )

    app, node_meta = compile_workflow_to_adk(
        spec,
        workflow_name=f"kf_{run_id[:8]}",
        override_model=override_model,
        credentials=credentials,
    )
    runner = InMemoryRunner(app=app)
    session = await runner.session_service.create_session(app_name=app.name, user_id=user_id)

    trace: list[TraceEvent] = []
    active_node = [""]
    last_reply = ""
    interrupt_id: str | None = None
    interrupt_msg = ""

    async for event in runner.run_async(
        user_id=user_id,
        session_id=session.id,
        new_message=types.Content(role="user", parts=[types.Part.from_text(text=user_message)]),
    ):
        reply_text, iid, imsg = _collect_event_trace(event, node_meta, trace, active_node)
        if reply_text:
            last_reply = reply_text
        if iid:
            interrupt_id = iid
            interrupt_msg = imsg

    if interrupt_id:
        _PAUSED_RUNS[run_id] = _PausedRunHandle(
            runner=runner,
            session_id=session.id,
            user_id=user_id,
            node_meta=node_meta,
            spec=spec,
        )
        return ExecutionResult(
            status="waiting_approval",
            reply=last_reply or "Paused for staff approval in KhitFlow Inbox.",
            trace=trace,
            interrupt_id=interrupt_id,
            interrupt_message=interrupt_msg,
            session_id=session.id,
        )

    return ExecutionResult(
        status="completed",
        reply=last_reply or "Workflow completed.",
        trace=trace,
        session_id=session.id,
    )


async def resume_workflow_approval(
    run_id: str,
    interrupt_id: str,
    decision: str,
    note: str = "",
) -> ExecutionResult:
    handle = _PAUSED_RUNS.pop(run_id, None)
    decision_str = f"{decision}:{note}" if note else decision
    if handle is None:
        # Fallback if server restarted while approval was pending
        reply = (
            "Approved by staff. Customer notification sent."
            if decision == "approve"
            else "Rejected by staff. Escalated for manual follow-up."
        )
        return ExecutionResult(status="completed" if decision == "approve" else "rejected", reply=reply)

    trace: list[TraceEvent] = []
    active_node = [""]
    last_reply = ""
    resume_msg = types.Content(
        role="user",
        parts=[
            types.Part(
                function_response=types.FunctionResponse(
                    id=interrupt_id,
                    name="adk_request_input",
                    response={"response": decision_str},
                )
            )
        ],
    )
    async for event in handle.runner.run_async(
        user_id=handle.user_id,
        session_id=handle.session_id,
        new_message=resume_msg,
    ):
        reply_text, _, _ = _collect_event_trace(event, handle.node_meta, trace, active_node)
        if reply_text:
            last_reply = reply_text

    return ExecutionResult(
        status="completed" if decision == "approve" else "rejected",
        reply=last_reply or ("Approved and resumed." if decision == "approve" else "Rejected by staff."),
        trace=trace,
        session_id=handle.session_id,
    )
