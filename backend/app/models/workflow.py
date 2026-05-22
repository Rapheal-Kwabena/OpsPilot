from pydantic import BaseModel
from datetime import datetime
from typing import Optional, Dict, Any
from enum import Enum


class WorkflowStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class ContentType(str, Enum):
    INVOICE = "invoice"
    MESSAGE = "message"
    REPORT = "report"
    TASK = "task"
    UNKNOWN = "unknown"


class WorkflowCreate(BaseModel):
    filename: str
    content: str
    content_type: Optional[str] = None


class WorkflowResponse(BaseModel):
    id: str
    user_id: str
    filename: str
    content_type: str
    status: str
    created_at: datetime
    processing_time: Optional[float] = None


class WorkflowResult(BaseModel):
    id: str
    workflow_id: str
    agent: str
    result: Dict[str, Any]
    processing_time: float
    created_at: datetime


class WorkflowDetailResponse(BaseModel):
    workflow: WorkflowResponse
    result: Optional[WorkflowResult] = None
