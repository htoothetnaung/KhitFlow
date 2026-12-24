from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.workflow import WorkflowRecord
from app.orchestrator.templates import get_day1_templates
from app.schemas.workflow import WorkflowCreate, WorkflowRead, WorkflowUpdate
from app.services.auth_service import CurrentAuth, get_current_auth

router = APIRouter(prefix="/workflows", tags=["workflows"])


@router.get("", response_model=list[WorkflowRead])
async def list_workflows(
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> list[WorkflowRecord]:
    rows = await db.scalars(
        select(WorkflowRecord)
        .where(WorkflowRecord.workspace_id == auth.workspace_id)
        .order_by(WorkflowRecord.created_at.asc())
    )
    return list(rows.all())


@router.get("/templates")
async def list_templates() -> list[dict]:
    return get_day1_templates()


@router.post("", response_model=WorkflowRead, status_code=status.HTTP_201_CREATED)
async def create_workflow(
    body: WorkflowCreate,
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> WorkflowRecord:
    wf = WorkflowRecord(
        workspace_id=auth.workspace_id,
        name=body.name,
        name_my=body.name_my,
        description=body.description,
        description_my=body.description_my,
        category=body.category,
        is_active=body.is_active,
        graph_spec=body.graph_spec.model_dump(),
    )
    db.add(wf)
    await db.commit()
    await db.refresh(wf)
    return wf


@router.get("/{workflow_id}", response_model=WorkflowRead)
async def get_workflow(
    workflow_id: str,
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> WorkflowRecord:
    wf = await db.scalar(
        select(WorkflowRecord).where(
            WorkflowRecord.id == workflow_id,
            WorkflowRecord.workspace_id == auth.workspace_id,
        )
    )
    if not wf:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")
    return wf


@router.patch("/{workflow_id}", response_model=WorkflowRead)
async def update_workflow(
    workflow_id: str,
    body: WorkflowUpdate,
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> WorkflowRecord:
    wf = await db.scalar(
        select(WorkflowRecord).where(
            WorkflowRecord.id == workflow_id,
            WorkflowRecord.workspace_id == auth.workspace_id,
        )
    )
    if not wf:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")

    if body.name is not None:
        wf.name = body.name
    if body.name_my is not None:
        wf.name_my = body.name_my
    if body.description is not None:
        wf.description = body.description
    if body.description_my is not None:
        wf.description_my = body.description_my
    if body.is_active is not None:
        wf.is_active = body.is_active
    if body.graph_spec is not None:
        wf.graph_spec = body.graph_spec.model_dump()

    await db.commit()
    await db.refresh(wf)
    return wf


@router.delete("/{workflow_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_workflow(
    workflow_id: str,
    auth: CurrentAuth = Depends(get_current_auth),
    db: AsyncSession = Depends(get_db),
) -> None:
    wf = await db.scalar(
        select(WorkflowRecord).where(
            WorkflowRecord.id == workflow_id,
            WorkflowRecord.workspace_id == auth.workspace_id,
        )
    )
    if not wf:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")
    await db.delete(wf)
    await db.commit()
