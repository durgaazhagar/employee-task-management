"""
Blocker-reporting business logic — Step 6.

A "blocker" is not a separate table for this step (see Step 6 spec, §14):
reporting one (a) flips the task's status to BLOCKED and (b) writes a
BLOCKER_REPORTED TaskActivity carrying the reason in its metadata. Both
happen in one transaction so a task is never left marked BLOCKED without
the matching activity record (or vice versa).
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.enums import TaskActivityType, TaskStatus
from app.models.task import Task
from app.services import task_activity_service


def report_blocker(db: Session, task: Task, reason: str, actor_id: int) -> Task:
    task.status = TaskStatus.BLOCKED

    task_activity_service.create_activity(
        db,
        task_id=task.id,
        user_id=actor_id,
        activity_type=TaskActivityType.BLOCKER_REPORTED,
        metadata={"reason": reason.strip()},
        flush_only=True,
    )

    db.commit()
    db.refresh(task)
    return task
