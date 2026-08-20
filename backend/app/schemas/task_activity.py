"""
Pydantic schemas for the task activity (audit trail) endpoint (Step 6).

Follows the same conventions as schemas/task.py — ORMBase response
schema, never expose password_hash or other sensitive user fields.
"""
from datetime import datetime
from typing import Any, Optional

from pydantic import Field

from app.models.enums import TaskActivityType
from app.schemas.base import ORMBase
from app.schemas.task import UserSummary


class TaskActivityResponse(ORMBase):
    """A single audit-trail entry for a task."""
    id: int
    task_id: int
    user: UserSummary
    activity_type: TaskActivityType
    # The ORM attribute is `activity_metadata` (the DB column itself is
    # named "metadata", which SQLAlchemy's declarative base reserves as an
    # attribute name — see app/models/task_activity.py). validation_alias
    # reads it from the model; the API field stays named "metadata".
    metadata: Optional[dict[str, Any]] = Field(default=None, validation_alias="activity_metadata")
    created_at: datetime
