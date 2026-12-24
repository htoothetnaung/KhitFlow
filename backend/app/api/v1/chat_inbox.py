from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.models_config import load_workspace_credentials
from app.core.database import get_db
from app.models.workflow import ApprovalRequest, WorkflowRecord, WorkflowRun
from app.orchestrator.runner import execute_workflow, resume_workflow_approval
from app.schemas.chat import (
    ApprovalDecisionRequest,
    ApprovalRead,
    ChatRequest,
    ChatResponse,
    RunRead,
)
from app.schemas.workflow import WorkflowGraphSpec
from app.services.auth_service import CurrentAuth, get_current_auth

router = APIRouter(tags=["chat-and-inbox"])


async def run_workspace_workflow(
    db: AsyncSession,
    workspace_id: str,
    user_id: str,
    message: str,
    workflow_id: str | None = None,
    channel: str = "web_chat",
    override_model: str | None = None,
) -> ChatResponse:
    if workflow_id:
        wf = await db.scalar(
            select(WorkflowRecord).where(
                WorkflowRecord.id == workflow_id,
                WorkflowRecord.workspace_id == workspace_id,
            )
        )
    else:
        wf = await db.scalar(
            select(WorkflowRecord)
            .where(WorkflowRecord.workspace_id == workspace_id, WorkflowRecord.is_active.is_(True))
            .order_by(WorkflowRecord.created_at.asc())
        )
    if not wf:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="No active workflow found in workspace"
        )

    run = WorkflowRun(
        workspace_id=workspace_id,
        workflow_id=wf.id,
        channel=channel,
        external_user_id=user_id,
        status="running",
        input_text=message,
    )
    db.add(run)
    await db.flush()

    spec = WorkflowGraphSpec.model_validate(wf.graph_spec)
    credentials = await load_workspace_credentials(db, workspace_id)
    result = await execute_workflow(
        run_id=run.id,
        spec=spec,
        user_message=message,
        user_id=user_id,
        override_model=override_model,
        credentials=credentials,
    )

    run.status = result.status
    run.output_text = result.reply
    run.trace_events = [t.model_dump() for t in result.trace]
    run.adk_session_id = result.session_id

    approval_id: str | None = None
    if result.status == "waiting_approval" and result.interrupt_id:
        approval = ApprovalRequest(
            workspace_id=workspace_id,
            run_id=run.id,
            workflow_id=wf.id,
            interrupt_id=result.interrupt_id,
            title=f"{wf.name} — Staff Review",
            summary=result.interrupt_message,
            payload={"input_text": message, "channel": channel, "trace": run.trace_events},
            status="pending",
        )
        db.add(approval)
        await db.flush()
        approval_id = approval.id

    await db.commit()
    return ChatResponse(
        run_id=run.id,
        workflow_id=wf.id,
        status=run.status,
        reply=run.output_text,
        approval_id=approval_id,
        trace=result.trace,
    )


@router.post("/chat", response_model=ChatResponse)
async def send_chat(
    body: ChatRequest,
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> ChatResponse:
    return await run_workspace_workflow(
        db=db,
        workspace_id=auth.workspace_id,
        user_id=auth.user_id,
        message=body.message,
        workflow_id=body.workflow_id,
        channel=body.channel,
        override_model=body.model,
    )


@router.get("/inbox/approvals", response_model=list[ApprovalRead])
async def list_approvals(
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> list[ApprovalRequest]:
    rows = await db.scalars(
        select(ApprovalRequest)
        .where(ApprovalRequest.workspace_id == auth.workspace_id)
        .order_by(desc(ApprovalRequest.created_at))
        .limit(50)
    )
    return list(rows.all())


@router.post("/inbox/approvals/{approval_id}/decide", response_model=ApprovalRead)
async def decide_approval(
    approval_id: str,
    body: ApprovalDecisionRequest,
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> ApprovalRequest:
    approval = await db.scalar(
        select(ApprovalRequest).where(
            ApprovalRequest.id == approval_id,
            ApprovalRequest.workspace_id == auth.workspace_id,
        )
    )
    if not approval:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Approval not found")
    if approval.status != "pending":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Approval already decided")

    resumed = await resume_workflow_approval(
        run_id=approval.run_id,
        interrupt_id=approval.interrupt_id,
        decision=body.decision,
        note=body.note,
    )

    approval.status = "approved" if body.decision == "approve" else "rejected"
    approval.decision_note = body.note
    approval.decided_by = auth.user_id

    run = await db.get(WorkflowRun, approval.run_id)
    if run:
        run.status = resumed.status
        run.output_text = resumed.reply
        if resumed.trace:
            run.trace_events = [*(run.trace_events or []), *[t.model_dump() for t in resumed.trace]]

    await db.commit()
    await db.refresh(approval)
    return approval


@router.get("/inbox/runs", response_model=list[RunRead])
async def list_runs(
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> list[WorkflowRun]:
    rows = await db.scalars(
        select(WorkflowRun)
        .where(WorkflowRun.workspace_id == auth.workspace_id)
        .order_by(desc(WorkflowRun.created_at))
        .limit(50)
    )
    return list(rows.all())
