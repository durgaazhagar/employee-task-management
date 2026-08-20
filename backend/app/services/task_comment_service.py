"""
Task comment business logic — Step 6.

Same thin-service pattern as task_service.py: routes stay thin, rules live
here. `user_id` (the author) always comes from the authenticated caller —
it is never accepted from the request body (enforced in app/api).
"""
from __future__ import annotations

from sqlalchemy.orm import Session, joinedload

from app.models.enums import TaskActivityType
from app.models.task_comment import TaskComment
from app.services import task_activity_service


def get_comments(db: Session, task_id: int) -> list[TaskComment]:
    """Chronological order (oldest first) — how a comment thread reads naturally."""
    return (
        db.query(TaskComment)
        .options(joinedload(TaskComment.user))
        .filter(TaskComment.task_id == task_id)
        .order_by(TaskComment.created_at.asc())
        .all()
    )


def get_comment(db: Session, task_id: int, comment_id: int) -> TaskComment | None:
    """Fetch a comment, scoped to the given task so a comment can't be
    edited via the wrong task_id in the URL."""
    return (
        db.query(TaskComment)
        .options(joinedload(TaskComment.user))
        .filter(TaskComment.id == comment_id, TaskComment.task_id == task_id)
        .first()
    )


def create_comment(db: Session, *, task_id: int, user_id: int, content: str) -> TaskComment:
    """Create a comment and log the corresponding COMMENT_ADDED activity
    in the same transaction (metadata carries only the comment id — never
    the comment body itself)."""
    comment = TaskComment(task_id=task_id, user_id=user_id, content=content.strip())
    db.add(comment)
    db.flush()  # assigns comment.id, without committing yet

    task_activity_service.create_activity(
        db,
        task_id=task_id,
        user_id=user_id,
        activity_type=TaskActivityType.COMMENT_ADDED,
        metadata={"comment_id": comment.id},
        flush_only=True,
    )

    db.commit()
    db.refresh(comment)
    return get_comment(db, task_id, comment.id)


def update_comment(db: Session, comment: TaskComment, content: str) -> TaskComment:
    """Edit a comment's content. Caller (app/api) has already verified the
    requester owns this comment."""
    comment.content = content.strip()
    db.commit()
    db.refresh(comment)
    return comment
