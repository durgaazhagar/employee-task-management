"""
Pydantic schemas for task-management endpoints (Step 5).

Follows the same conventions as schemas/employee.py:
- ORMBase for response schemas (from_attributes=True)
- plain BaseModel for request schemas
- Pydantic v2 style validators
- Never expose password_hash or internal DB fields
"""
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, Field, field_validator, model_validator

from app.models.enums import TaskPriority, TaskStatus
from app.schemas.base import ORMBase


# ---------------------------------------------------------------------------
# Nested user summary used inside task responses
# ---------------------------------------------------------------------------

class UserSummary(ORMBase):
    """Minimal user info embedded in task responses."""
    id: int
    name: str
    email: str


# ---------------------------------------------------------------------------
# Request schemas
# ---------------------------------------------------------------------------

class TaskCreate(BaseModel):
    """Owner-submitted payload to create a new task."""
    title: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    assigned_to_id: int
    priority: TaskPriority = TaskPriority.MEDIUM
    start_date: Optional[date] = None
    deadline: Optional[date] = None

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Title cannot be blank")
        return v

    @model_validator(mode="after")
    def deadline_after_start(self) -> "TaskCreate":
        if self.start_date and self.deadline:
            if self.deadline < self.start_date:
                raise ValueError("Deadline cannot be earlier than start date")
        return self


class TaskUpdate(BaseModel):
    """Owner-submitted payload to update a task.  All fields optional."""
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    assigned_to_id: Optional[int] = None
    priority: Optional[TaskPriority] = None
    start_date: Optional[date] = None
    deadline: Optional[date] = None

    @field_validator("title")
    @classmethod
    def title_not_blank(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            v = v.strip()
            if not v:
                raise ValueError("Title cannot be blank")
        return v

    @model_validator(mode="after")
    def deadline_after_start(self) -> "TaskUpdate":
        if self.start_date and self.deadline:
            if self.deadline < self.start_date:
                raise ValueError("Deadline cannot be earlier than start date")
        return self


class TaskProgressUpdate(BaseModel):
    """Employee (or owner) submits a new progress value 0-100."""
    progress: int = Field(ge=0, le=100)


class TaskStatusUpdate(BaseModel):
    """Employee submits a status change.  OVERDUE is excluded from manual selection."""
    status: TaskStatus

    @field_validator("status")
    @classmethod
    def not_overdue(cls, v: TaskStatus) -> TaskStatus:
        if v == TaskStatus.OVERDUE:
            raise ValueError(
                "OVERDUE status is set automatically and cannot be chosen manually"
            )
        return v


# ---------------------------------------------------------------------------
# Response schemas
# ---------------------------------------------------------------------------

class TaskResponse(ORMBase):
    """Full task response returned to the caller."""
    id: int
    title: str
    description: Optional[str]
    creator: UserSummary
    assignee: UserSummary
    priority: TaskPriority
    status: TaskStatus
    progress: int
    start_date: Optional[date]
    deadline: Optional[date]
    created_at: datetime
    updated_at: datetime
