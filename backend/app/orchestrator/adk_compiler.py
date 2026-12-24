from typing import Any

from google.adk.agents import LlmAgent
from google.adk.agents.context import Context
from google.adk.apps import App, ResumabilityConfig
from google.adk.events.event import Event
from google.adk.events.request_input import RequestInput
from google.adk.labs.classifiers import Binary, Choice, ClassifierNode
from google.adk.workflow import DEFAULT_ROUTE, START, Edge, FunctionNode, Workflow
from google.genai import types

from app.orchestrator.classifier_factory import build_classifier
from app.orchestrator.guardrails import KhitFlowSafetyPlugin
from app.orchestrator.model_router import (
    ProviderCredentials,
    demo_bilingual_reply,
    resolve_adk_model,
)
from app.schemas.workflow import FlowNode, WorkflowGraphSpec


def _extract_text(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    if isinstance(value, types.Content) and value.parts:
        return " ".join(p.text for p in value.parts if getattr(p, "text", None))
    if isinstance(value, dict):
        return str(value.get("reply") or value.get("text") or value)
    return str(value)


def _make_trigger_node(node_spec: FlowNode) -> FunctionNode:
    def run_trigger(node_input: Any) -> Event:
        text = _extract_text(node_input)
        return Event(output=text, state={"original_input": text, "last_output": text})

    run_trigger.__name__ = node_spec.id
    return FunctionNode(name=node_spec.id, func=run_trigger)


def _make_classifier_node(
    node_spec: FlowNode,
    credentials: ProviderCredentials | None = None,
) -> tuple[ClassifierNode, str]:
    cfg = node_spec.classifier
    if cfg is None:
        raise ValueError(f"Classifier node '{node_spec.id}' missing classifier config.")
    classifier, engine_label = build_classifier(cfg, credentials=credentials)

    if cfg.question_type == "choice":
        cnode = ClassifierNode(
            name=node_spec.id,
            classifier=classifier,
            question=Choice(instructions=cfg.instructions, criteria=cfg.criteria),
            answer_key=f"clf_{node_spec.id}",
        )
    else:
        cnode = ClassifierNode(
            name=node_spec.id,
            classifier=classifier,
            question=Binary(
                instructions=cfg.instructions,
                criteria=cfg.binary_criteria or cfg.instructions,
            ),
            threshold=cfg.threshold,
            answer_key=f"clf_{node_spec.id}",
        )
    return cnode, engine_label


def _make_llm_node(
    node_spec: FlowNode,
    override_model: str | None = None,
    credentials: ProviderCredentials | None = None,
) -> Any:
    cfg = node_spec.llm_agent
    if cfg is None:
        raise ValueError(f"LLM node '{node_spec.id}' missing llm_agent config.")
    resolved = resolve_adk_model(override_model or cfg.model, credentials=credentials)

    if resolved is not None:
        lang_hint = (
            " Always reply in the same language as the customer (Myanmar or English)."
            if cfg.respond_in_user_language
            else ""
        )
        return LlmAgent(
            name=node_spec.id,
            model=resolved,
            instruction=cfg.system_prompt + lang_hint,
            output_key=f"llm_{node_spec.id}",
        )

    # Zero-key deterministic bilingual demo node
    def demo_llm(ctx: Context, node_input: Any) -> Event:
        user_text = str(ctx.state.get("original_input") or _extract_text(node_input))
        last_route = _last_classifier_route(ctx.state)
        reply = demo_bilingual_reply(node_spec.label, user_text, route=last_route)
        return Event(output=reply, state={"last_output": reply})

    demo_llm.__name__ = node_spec.id
    return FunctionNode(name=node_spec.id, func=demo_llm)


def _last_classifier_route(state: Any) -> str | None:
    data = state.to_dict() if hasattr(state, "to_dict") else dict(state)
    route: str | None = None
    for k, v in data.items():
        if k.startswith("clf_") and isinstance(v, dict):
            if "choice" in v:
                route = str(v["choice"])
            elif "probability" in v:
                route = "true" if float(v["probability"]) >= 0.5 else "false"
    return route


def _make_approval_node(node_spec: FlowNode) -> FunctionNode:
    cfg = node_spec.approval
    title = cfg.title if cfg else "Staff Approval Required"
    instructions = cfg.instructions if cfg else "Review and approve or reject."

    async def approval_gate(ctx: Context, node_input: Any):
        interrupt_id = f"approval_{node_spec.id}"
        if interrupt_id not in ctx.resume_inputs:
            draft = _extract_text(node_input)
            yield RequestInput(
                interrupt_id=interrupt_id,
                message=f"{title}: {instructions} | Draft: {draft[:240]}",
            )
            return

        decision = ctx.resume_inputs[interrupt_id]
        approved = str(decision).lower().startswith("approve")
        original = str(ctx.state.get("original_input", ""))
        is_my = any("\u1000" <= ch <= "\u109f" for ch in original)
        if approved:
            msg = (
                "ဝန်ထမ်းမှ အတည်ပြုပြီးပါပြီ။ သင့်အော်ဒါ/တောင်းဆိုမှုကို ဆက်လက်ဆောင်ရွက်ပေးနေပါပြီ။"
                if is_my
                else "Approved by staff. Your request is now confirmed and being processed."
            )
        else:
            msg = (
                "ဝန်ထမ်းစစ်ဆေးမှုအရ ထပ်မံအတည်ပြုရန် လိုအပ်ပါသည်။ ကျေးဇူးပြု၍ ဝန်ထမ်းနှင့် တိုက်ရိုက်ဆက်သွယ်ပေးပါ။"
                if is_my
                else "Our team needs additional verification on this request. A staff member will follow up shortly."
            )
        yield Event(output=msg, state={"approval_decision": decision, "last_output": msg})

    approval_gate.__name__ = node_spec.id
    return FunctionNode(name=node_spec.id, func=approval_gate, rerun_on_resume=True)


def _make_reply_node(node_spec: FlowNode) -> FunctionNode:
    template = node_spec.reply.template if node_spec.reply else "{{last_output}}"

    def send_reply(ctx: Context, node_input: Any):
        body = _extract_text(node_input) or str(ctx.state.get("last_output", ""))
        rendered = template.replace("{{last_output}}", body)
        yield Event(
            content=types.Content(role="model", parts=[types.Part.from_text(text=rendered)]),
            output=rendered,
            state={"final_reply": rendered},
        )

    send_reply.__name__ = node_spec.id
    return FunctionNode(name=node_spec.id, func=send_reply)


def compile_workflow_to_adk(
    spec: WorkflowGraphSpec,
    workflow_name: str = "khitflow_workflow",
    override_model: str | None = None,
    credentials: ProviderCredentials | None = None,
) -> tuple[App, dict[str, dict[str, str]]]:
    """Compile a KhitFlow WorkflowGraphSpec into an executable Google ADK 2.0 App."""
    adk_nodes: dict[str, Any] = {}
    node_meta: dict[str, dict[str, str]] = {}
    trigger_id = ""

    for n in spec.nodes:
        meta = {"type": n.type, "label": n.label, "engine": ""}
        if n.type == "trigger":
            trigger_id = n.id
            adk_nodes[n.id] = _make_trigger_node(n)
        elif n.type == "classifier":
            cnode, engine = _make_classifier_node(n, credentials=credentials)
            adk_nodes[n.id] = cnode
            meta["engine"] = engine
        elif n.type == "llm_agent":
            adk_nodes[n.id] = _make_llm_node(
                n, override_model=override_model, credentials=credentials
            )
            meta["engine"] = override_model or (n.llm_agent.model if n.llm_agent else "")
        elif n.type == "approval":
            adk_nodes[n.id] = _make_approval_node(n)
            meta["engine"] = "adk:RequestInput"
        elif n.type == "reply":
            adk_nodes[n.id] = _make_reply_node(n)
        node_meta[n.id] = meta

    edges: list[Any] = [(START, adk_nodes[trigger_id])]
    for e in spec.edges:
        src = adk_nodes[e.source]
        dst = adk_nodes[e.target]
        if e.route:
            route_val: Any = DEFAULT_ROUTE if e.route == "__DEFAULT__" else e.route
            if e.route.lower() == "true":
                route_val = True
            elif e.route.lower() == "false":
                route_val = False
            edges.append(Edge(from_node=src, to_node=dst, route=route_val))
        else:
            edges.append(Edge(from_node=src, to_node=dst))

    safe_name = "".join(ch if ch.isalnum() or ch == "_" else "_" for ch in workflow_name) or "wf"
    if not safe_name[0].isalpha():
        safe_name = f"wf_{safe_name}"

    workflow = Workflow(name=safe_name, edges=edges)
    app = App(
        name=f"app_{safe_name}",
        root_agent=workflow,
        plugins=[KhitFlowSafetyPlugin()],
        resumability_config=ResumabilityConfig(is_resumable=True),
    )
    return app, node_meta
