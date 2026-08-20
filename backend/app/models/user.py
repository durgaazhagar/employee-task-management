from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Enum, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.enums import UserRole
from app.models.mixins import TimestampMixin

if TYPE_CHECKING:
    from app.models.leave_request import LeaveRequest
    from app.models.notification import Notification
    from app.models.task import Task
    from app.models.task_activity import TaskActivity
    from app.models.task_comment import TaskComment
    from app.models.task_reassignment import TaskReassignment


class User(TimestampMixin, Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(
        String(255), unique=True, index=True, nullable=False
    )
    # Never store plain-text passwords. Hashing is wired up in the
    # authentication step; this column only ever holds the hash.
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, name="user_role", native_enum=False, length=20),
        nullable=False,
        default=UserRole.EMPLOYEE,
        server_default=UserRole.EMPLOYEE.value,
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default="true"
    )
    profile_photo_data: Mapped[str | None] = mapped_column(Text, nullable=True)

    # --- Relationships -----------------------------------------------
    created_tasks: Mapped[list["Task"]] = relationship(
        "Task",
        back_populates="creator",
        foreign_keys="Task.created_by_id",
    )
    assigned_tasks: Mapped[list["Task"]] = relationship(
        "Task",
        back_populates="assignee",
        foreign_keys="Task.assigned_to_id",
    )
    task_activities: Mapped[list["TaskActivity"]] = relationship(
        "TaskActivity", back_populates="user"
    )
    comments: Mapped[list["TaskComment"]] = relationship(
        "TaskComment", back_populates="user"
    )
    leave_requests: Mapped[list["LeaveRequest"]] = relationship(
        "LeaveRequest",
        back_populates="employee",
        foreign_keys="LeaveRequest.employee_id",
    )
    reviewed_leave_requests: Mapped[list["LeaveRequest"]] = relationship(
        "LeaveRequest",
        back_populates="reviewer",
        foreign_keys="LeaveRequest.reviewed_by_id",
    )
    notifications: Mapped[list["Notification"]] = relationship(
        "Notification", back_populates="user"
    )
    outgoing_reassignments: Mapped[list["TaskReassignment"]] = relationship(
        "TaskReassignment",
        back_populates="from_user",
        foreign_keys="TaskReassignment.from_user_id",
    )
    incoming_reassignments: Mapped[list["TaskReassignment"]] = relationship(
        "TaskReassignment",
        back_populates="to_user",
        foreign_keys="TaskReassignment.to_user_id",
    )
    performed_reassignments: Mapped[list["TaskReassignment"]] = relationship(
        "TaskReassignment",
        back_populates="reassigned_by",
        foreign_keys="TaskReassignment.reassigned_by_id",
    )

    def __repr__(self) -> str:  # pragma: no cover - debugging helper
        return f"<User id={self.id} email={self.email!r} role={self.role}>"
