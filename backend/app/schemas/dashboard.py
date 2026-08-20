"""
Pydantic schemas for the Owner Dashboard endpoint (Step 7).

Follows the same conventions as schemas/task.py / schemas/employee.py:
- plain BaseModel for response pieces built from dicts in the service layer
  (dashboard data is aggregated, not a single ORM row, so ORMBase's
  from_attributes mode doesn't apply here)
- Pydantic v2 style
- Never expose password_hash or other internal/sensitive user fields —
  only id/name are surfaced for employees in workload/task rows.
"""
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel

from app.models.enums import TaskPriority, TaskStatus


class SummaryStats(BaseModel):
    """Organization-wide counters — Part B of the Step 7 spec."""

    total_employees: int
    total_tasks: int
    pending_tasks: int
    in_progress_tasks: int
    completed_tasks: int
    overdue_tasks: int
    blocked_tasks: int
    high_priority_tasks: int


class StatusDistributionItem(BaseModel):
    """One row of the Task Status Overview — Part C."""

    status: TaskStatus
    count: int
    percentage: float


class PriorityDistributionItem(BaseModel):
    """One row of the Priority Overview — Part D."""

    priority: TaskPriority
    count: int
    percentage: float


class EmployeeWorkloadItem(BaseModel):
    """One row of the Employee Workload table — Part E."""

    employee_id: int
    employee_name: str
    assigned_tasks: int
    pending_tasks: int
    in_progress_tasks: int
    completed_tasks: int
    blocked_tasks: int
    overdue_tasks: int


class DashboardTaskItem(BaseModel):
    """Shared shape for Recent / Overdue task rows — Parts F and G."""

    id: int
    title: str
    assignee_id: int
    assignee_name: str
    priority: TaskPriority
    status: TaskStatus
    deadline: Optional[date]
    updated_at: datetime


class BlockedTaskItem(DashboardTaskItem):
    """Blocked task row — Part H. Adds the latest reported blocker reason."""

    blocker_reason: Optional[str] = None


class OwnerDashboardResponse(BaseModel):
    """Full payload for GET /api/owner/dashboard — Part J."""

    summary: SummaryStats
    status_distribution: list[StatusDistributionItem]
    priority_distribution: list[PriorityDistributionItem]
    employee_workload: list[EmployeeWorkloadItem]
    recent_tasks: list[DashboardTaskItem]
    overdue_tasks: list[DashboardTaskItem]
    blocked_tasks: list[BlockedTaskItem]
