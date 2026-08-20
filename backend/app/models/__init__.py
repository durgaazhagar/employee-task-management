"""
Central import point for all SQLAlchemy models.

Importing this module registers every model's table on `Base.metadata`,
which is what Alembic's `env.py` (and anything else needing the full
schema, e.g. `Base.metadata.create_all()` in tests) relies on.

Keep this list in sync whenever a new model is added.
"""
from app.db.base import Base
from app.models.leave_request import LeaveRequest
from app.models.notification import Notification
from app.models.task import Task
from app.models.task_activity import TaskActivity
from app.models.task_comment import TaskComment
from app.models.task_reassignment import TaskReassignment
from app.models.user import User

__all__ = [
    "Base",
    "User",
    "Task",
    "TaskActivity",
    "TaskComment",
    "LeaveRequest",
    "Notification",
    "TaskReassignment",
]
