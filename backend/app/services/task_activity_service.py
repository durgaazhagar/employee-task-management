"""
Task activity (audit trail) business logic — Step 6.

Centralizes creation and retrieval of TaskActivity rows so route handlers
and the other Step 6 services (task_comment_service, task_blocker_service)
and task_service never build TaskActivity rows by hand. Same thin-service
pattern already used by task_service.py / employee_service.py.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from sqlalchemy.orm import Session, joinedload

from app.models.enums import TaskActivityType
from app.models.task_activity import TaskActivity

# How long a TASK_VIEWED activity "counts" before another view by the same
# user on the same task creates a new record. Keeps the timeline from being
# flooded by page refreshes while still tracking genuinely new views.
VIEW_DEDUP_WINDOW = timedelta(minutes=5)


def create_activity(
    db: Session,
    *,
    task_id: int,
    user_id: int,
    activity_type: TaskActivityType,
    metadata: Optional[dict[str, Any]] = None,
    flush_only: bool = False,
) -> TaskActivity:
    """
    Add a TaskActivity row.

    By default this commits immediately (safe when logging an activity as
    a standalone action). Pass flush_only=True when the caller is already
    inside a larger unit of work (e.g. updating the task itself) so the
    activity is committed atomically together with that change — the
    caller then owns the final db.commit().
    """
    activity = TaskActivity(
        task_id=task_id,
        user_id=user_id,
        activity_type=activity_type,
        activity_metadata=metadata,
    )
    db.add(activity)
    if flush_only:
        db.flush()
    else:
        db.commit()
        db.refresh(activity)
    return activity


def record_task_viewed(db: Session, *, task_id: int, user_id: int) -> None:
    """
    Record TASK_VIEWED, skipping it if this user already has a recent
    TASK_VIEWED activity for this task (avoids flooding the activity feed
    when a user repeatedly opens/refreshes the task detail view).
    """
    cutoff = datetime.now(timezone.utc) - VIEW_DEDUP_WINDOW
    recent = (
        db.query(TaskActivity)
        .filter(
            TaskActivity.task_id == task_id,
            TaskActivity.user_id == user_id,
            TaskActivity.activity_type == TaskActivityType.TASK_VIEWED,
            TaskActivity.created_at >= cutoff,
        )
        .first()
    )
    if recent is not None:
        return

    create_activity(
        db,
        task_id=task_id,
        user_id=user_id,
        activity_type=TaskActivityType.TASK_VIEWED,
    )


def get_task_activities(db: Session, task_id: int) -> list[TaskActivity]:
    """Most recent activity first — matches how the activity feed is displayed."""
    return (
        db.query(TaskActivity)
        .options(joinedload(TaskActivity.user))
        .filter(TaskActivity.task_id == task_id)
        .order_by(TaskActivity.created_at.desc())
        .all()
    )
