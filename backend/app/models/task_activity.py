from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Any, Optional

from sqlalchemy import DateTime, Enum, ForeignKey, Index, JSON, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.enums import TaskActivityType

if TYPE_CHECKING:
    from app.models.task import Task
    from app.models.user import User


class TaskActivity(Base):
    """Append-only audit trail entry for a task (drives the activity feed)."""

    __tablename__ = "task_activities"
    __table_args__ = (
        Index("ix_task_activities_task_created", "task_id", "created_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    task_id: Mapped[int] = mapped_column(
        ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    activity_type: Mapped[TaskActivityType] = mapped_column(
        Enum(TaskActivityType, name="task_activity_type", native_enum=False, length=30),
        nullable=False,
        index=True,
    )
    # Stored as JSONB on PostgreSQL (falls back to generic JSON elsewhere,
    # e.g. SQLite in tests). Attribute is named `activity_metadata` because
    # `metadata` is reserved by SQLAlchemy's declarative machinery, but the
    # underlying column is still named `metadata`.
    activity_metadata: Mapped[Optional[dict[str, Any]]] = mapped_column(
        "metadata", JSON().with_variant(JSONB, "postgresql"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # --- Relationships -----------------------------------------------
    task: Mapped["Task"] = relationship("Task", back_populates="activities")
    user: Mapped["User"] = relationship("User", back_populates="task_activities")

    def __repr__(self) -> str:  # pragma: no cover - debugging helper
        return f"<TaskActivity id={self.id} task_id={self.task_id} type={self.activity_type}>"
