"""
Owner Dashboard API endpoint (Step 7).

Follows the same thin-route, service-layer pattern as app/api/tasks.py and
app/api/employees.py — all aggregation logic lives in
app/services/dashboard_service.py.

Endpoint:
  GET /api/owner/dashboard — owner only

Security (Part N):
- Requires a valid JWT (via get_current_user, reused from Step 3).
- Requires role == OWNER (via require_roles, reused from Step 3) — an
  EMPLOYEE token gets 403, no token / invalid token gets 401. This is
  enforced here on the backend regardless of what the frontend renders.
"""
from datetime import date

from fastapi import APIRouter, Depends, Query

from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.session import get_db
from app.models.enums import TaskPriority, TaskStatus, UserRole
from app.models.user import User
from app.schemas.dashboard import OwnerDashboardResponse
from app.services import dashboard_service

router = APIRouter(prefix="/owner", tags=["owner-dashboard"])

owner_required = require_roles(UserRole.OWNER)


@router.get("/dashboard", response_model=OwnerDashboardResponse)
def get_owner_dashboard(
    search: str | None = Query(default=None, description="Search task title, description, or assignee name"),
    status: TaskStatus | None = Query(
        default=None, description="Filter recent tasks by status"
    ),
    priority: TaskPriority | None = Query(
        default=None, description="Filter recent/overdue/blocked tasks and workload by priority"
    ),
    assigned_to_id: int | None = Query(
        default=None, description="Filter recent/overdue/blocked tasks and workload by employee"
    ),
    deadline_from: date | None = Query(
        default=None, description="Filter tasks with deadline on/after this date"
    ),
    deadline_to: date | None = Query(
        default=None, description="Filter tasks with deadline on/before this date"
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(owner_required),
):
    return dashboard_service.get_owner_dashboard(
        db,
        search=search,
        status=status,
        priority=priority,
        assigned_to_id=assigned_to_id,
        deadline_from=deadline_from,
        deadline_to=deadline_to,
    )
