"""
Pydantic schemas for task comment endpoints (Step 6).

Follows the same conventions as schemas/task.py.
"""
from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from app.schemas.base import ORMBase
from app.schemas.task import UserSummary

MAX_COMMENT_LENGTH = 3000


class TaskCommentCreate(BaseModel):
    """Payload to add a comment to a task."""
    content: str = Field(min_length=1, max_length=MAX_COMMENT_LENGTH)

    @field_validator("content")
    @classmethod
    def content_not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Comment cannot be blank")
        return v


class TaskCommentUpdate(BaseModel):
    """Payload to edit an existing comment."""
    content: str = Field(min_length=1, max_length=MAX_COMMENT_LENGTH)

    @field_validator("content")
    @classmethod
    def content_not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Comment cannot be blank")
        return v


class TaskCommentResponse(ORMBase):
    """Comment returned to the caller."""
    id: int
    task_id: int
    author: UserSummary = Field(validation_alias="user")
    content: str
    created_at: datetime
    updated_at: datetime
