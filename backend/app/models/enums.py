"""Shared Python enums backing the `*_enum` / VARCHAR-with-CHECK columns.

Kept in one module so API/schema code can import the same source of truth
that the ORM layer uses, without pulling in the model classes themselves.
"""
from enum import Enum


class UserRole(str, Enum):
    OWNER = "OWNER"
    EMPLOYEE = "EMPLOYEE"


class TaskPriority(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class TaskStatus(str, Enum):
    TODO = "TODO"
    IN_PROGRESS = "IN_PROGRESS"
    BLOCKED = "BLOCKED"
    COMPLETED = "COMPLETED"
    OVERDUE = "OVERDUE"


class TaskActivityType(str, Enum):
    TASK_CREATED = "TASK_CREATED"
    TASK_ASSIGNED = "TASK_ASSIGNED"
    TASK_VIEWED = "TASK_VIEWED"
    PROGRESS_UPDATED = "PROGRESS_UPDATED"
    STATUS_CHANGED = "STATUS_CHANGED"
    BLOCKER_REPORTED = "BLOCKER_REPORTED"
    COMMENT_ADDED = "COMMENT_ADDED"
    TASK_REASSIGNED = "TASK_REASSIGNED"
    TASK_COMPLETED = "TASK_COMPLETED"
    LEAVE_APPLIED = "LEAVE_APPLIED"
    LEAVE_APPROVED = "LEAVE_APPROVED"
    LEAVE_REJECTED = "LEAVE_REJECTED"


class LeaveStatus(str, Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class NotificationType(str, Enum):
    TASK_ASSIGNED = "TASK_ASSIGNED"
    TASK_REASSIGNED = "TASK_REASSIGNED"
    TASK_STATUS_CHANGED = "TASK_STATUS_CHANGED"
    TASK_DEADLINE_APPROACHING = "TASK_DEADLINE_APPROACHING"
    TASK_OVERDUE = "TASK_OVERDUE"
    COMMENT_ADDED = "COMMENT_ADDED"
    LEAVE_APPLIED = "LEAVE_APPLIED"
    LEAVE_APPROVED = "LEAVE_APPROVED"
    LEAVE_REJECTED = "LEAVE_REJECTED"
    GENERAL = "GENERAL"
