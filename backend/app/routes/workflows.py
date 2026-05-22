from fastapi import APIRouter, HTTPException, status, UploadFile, File, Depends, Form, BackgroundTasks, Header
from typing import Optional
import pdfplumber
from app.models.workflow import WorkflowResponse, WorkflowDetailResponse
from app.services.workflow_service import (
    create_workflow,
    get_workflows,
    get_workflow,
    process_workflow,
    get_workflow_result,
    delete_workflow,
    get_workflow_stats,
    clear_all_workflows,
)
from app.services.auth_service import get_user_from_token

router = APIRouter(prefix="/api/workflows", tags=["workflows"])


def get_current_user(authorization: Optional[str] = Header(None)) -> str:
    """Extract user_id from the Supabase Bearer token in the Authorization header."""
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        scheme, token = authorization.split()
        if scheme.lower() != "bearer":
            raise ValueError("Invalid scheme")
        user = get_user_from_token(token)
        return str(user.id)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


@router.post("/upload", response_model=WorkflowResponse, status_code=status.HTTP_201_CREATED)
async def upload_file(
    background_tasks: BackgroundTasks,
    file: Optional[UploadFile] = File(None),
    text_content: Optional[str] = Form(None),
    user_id: str = Depends(get_current_user),
):
    """Upload a file or text snippet and kick off background AI processing."""
    if not file and not text_content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either a file or text_content is required",
        )

    # Extract text content
    if file:
        filename = file.filename or "upload"
        ext = filename.rsplit(".", 1)[-1].lower()
        if ext == "pdf":
            with pdfplumber.open(file.file) as pdf:
                content = "\n".join([page.extract_text() or "" for page in pdf.pages])
        else:
            content = (await file.read()).decode("utf-8", errors="ignore")
    else:
        filename = "text_upload"
        content = text_content

    # Persist workflow record
    workflow = create_workflow(user_id, filename, content)
    if not workflow:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create workflow record",
        )

    # Schedule AI processing as a background task (non-blocking)
    background_tasks.add_task(process_workflow, workflow["id"])

    return WorkflowResponse(**workflow)


@router.get("/stats")
async def get_stats(user_id: str = Depends(get_current_user)):
    """Return aggregate workflow counts for the authenticated user."""
    return get_workflow_stats(user_id)


@router.get("/", response_model=list[WorkflowResponse])
async def list_workflows(user_id: str = Depends(get_current_user)):
    workflows = get_workflows(user_id)
    return [WorkflowResponse(**w) for w in workflows]


@router.get("/{workflow_id}", response_model=WorkflowDetailResponse)
async def get_workflow_detail(
    workflow_id: str,
    user_id: str = Depends(get_current_user),
):
    workflow = get_workflow(workflow_id, user_id)
    if not workflow:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")

    result = get_workflow_result(workflow_id)
    return WorkflowDetailResponse(
        workflow=WorkflowResponse(**workflow),
        result=result,
    )


@router.delete("/{workflow_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_workflow_route(
    workflow_id: str,
    user_id: str = Depends(get_current_user),
):
    deleted = delete_workflow(workflow_id, user_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")


@router.delete("/", status_code=status.HTTP_204_NO_CONTENT)
async def clear_all_workflows_route(user_id: str = Depends(get_current_user)):
    """Delete all workflows for the authenticated user."""
    clear_all_workflows(user_id)

