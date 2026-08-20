from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import DateTime, ForeignKey, Index, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.task import Task
    from app.models.user import User


class TaskReassignment(Base):
    """Audit record of a task moving from one assignee to another."""

    __tablename__ = "task_reassignments"
    __table_args__ = (
        Index("ix_task_reassignments_task_created", "task_id", "created_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    task_id: Mapped[int] = mapped_column(
        ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True
    )
    from_user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    to_user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    reassigned_by_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # --- Relationships -----------------------------------------------
    task: Mapped["Task"] = relationship("Task", back_populates="reassignments")
    from_user: Mapped["User"] = relationship(
        "User", back_populates="outgoing_reassignments", foreign_keys=[from_user_id]
    )
    to_user: Mapped["User"] = relationship(
        "User", back_populates="incoming_reassignments", foreign_keys=[to_user_id]
    )
    reassigned_by: Mapped["User"] = relationship(
        "User", back_populates="performed_reassignments", foreign_keys=[reassigned_by_id]
    )

    def __repr__(self) -> str:  # pragma: no cover - debugging helper
        return f"<TaskReassignment id={self.id} task_id={self.task_id} to={self.to_user_id}>"
