"""
Owner Dashboard business logic — Step 7.

Follows the same thin-route/service-layer pattern as task_service.py and
employee_service.py: all aggregation SQL lives here, the route handler in
app/api/owner_dashboard.py just wires request -> service -> response.

Design notes (see Step 7 spec, Part K — Database Query Quality):
- Every count/aggregate is computed with a single grouped/conditional SQL
  query (func.count / func.sum(case(...))) rather than pulling rows into
  Python and looping. Nothing here loads the whole `tasks` table.
- "Overdue" is *computed*, not stored: TaskStatus.OVERDUE exists in the
  enum but nothing in Steps 1-6 (or this step) ever sets it — see
  task_service.py's `_sync_progress_status` and schemas/task.py's
  `TaskStatusUpdate.not_overdue` validator. Overdue here means
  `deadline < today AND status != COMPLETED`, matching that existing rule
  and the Step 7 spec's own definition (Part B #6, Part G).
- "Blocked" reuses the Step 6 model: a task is BLOCKED via its `status`
  column; the human-readable reason lives on the most recent
  BLOCKER_REPORTED TaskActivity for that task (see task_blocker_service.py)
  rather than a separate blockers table.
- Optional filters (status, priority, assigned_to_id, deadline_from,
  deadline_to) narrow the *lists* (recent/overdue/blocked tasks and the
  employee-workload table) so the Owner can drill in — Part I. The summary
  cards and status/priority distributions (Parts B-D) always reflect the
  whole organization, since that's the point of top-level KPIs; filtering
  those would make the numbers on the cards lie about "the organization".
"""
from __future__ import annotations

from datetime import date
from typing import Optional

from sqlalchemy import and_, case, func, or_
from sqlalchemy.orm import Session, joinedload

from app.models.enums import TaskActivityType, TaskPriority, TaskStatus, UserRole
from app.models.task import Task
from app.models.task_activity import TaskActivity
from app.models.user import User

# Caps on list sections so the dashboard never loads thousands of rows —
# the summary counters already convey the full totals (Part K).
RECENT_TASKS_LIMIT = 15
OVERDUE_TASKS_LIMIT = 50
BLOCKED_TASKS_LIMIT = 50


def _not_completed(*extra):
    return and_(Task.status != TaskStatus.COMPLETED, *extra)


def _overdue_condition(today: date):
    return and_(Task.deadline.isnot(None), Task.deadline < today, Task.status != TaskStatus.COMPLETED)


def get_summary(db: Session, today: date) -> dict:
    """Single-query organization-wide counters — Part B."""
    total_employees = (
        db.query(func.count(User.id))
        .filter(User.role == UserRole.EMPLOYEE, User.is_active == True)  # noqa: E712
        .scalar()
        or 0
    )

    row = db.query(
        func.count(Task.id),
        func.sum(case((Task.status == TaskStatus.TODO, 1), else_=0)),
        func.sum(case((Task.status == TaskStatus.IN_PROGRESS, 1), else_=0)),
        func.sum(case((Task.status == TaskStatus.COMPLETED, 1), else_=0)),
        func.sum(case((Task.status == TaskStatus.BLOCKED, 1), else_=0)),
        func.sum(case((_overdue_condition(today), 1), else_=0)),
        func.sum(
            case(
                (_not_completed(Task.priority == TaskPriority.HIGH), 1),
                else_=0,
            )
        ),
    ).one()

    (
        total_tasks,
        pending_tasks,
        in_progress_tasks,
        completed_tasks,
        blocked_tasks,
        overdue_tasks,
        high_priority_tasks,
    ) = row

    return {
        "total_employees": total_employees,
        "total_tasks": total_tasks or 0,
        "pending_tasks": pending_tasks or 0,
        "in_progress_tasks": in_progress_tasks or 0,
        "completed_tasks": completed_tasks or 0,
        "overdue_tasks": overdue_tasks or 0,
        "blocked_tasks": blocked_tasks or 0,
        "high_priority_tasks": high_priority_tasks or 0,
    }


def get_status_distribution(db: Session) -> list[dict]:
    """Task Status Overview — Part C. TODO / IN_PROGRESS / COMPLETED / BLOCKED."""
    rows = db.query(Task.status, func.count(Task.id)).group_by(Task.status).all()
    counts = {s: 0 for s in TaskStatus}
    total = 0
    for status_value, count in rows:
        counts[status_value] = count
        total += count

    display_order = [TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.BLOCKED, TaskStatus.COMPLETED]
    return [
        {
            "status": s,
            "count": counts[s],
            "percentage": round((counts[s] / total * 100), 1) if total else 0.0,
        }
        for s in display_order
    ]


def get_priority_distribution(db: Session) -> list[dict]:
    """Priority Overview — Part D. LOW / MEDIUM / HIGH / CRITICAL."""
    rows = db.query(Task.priority, func.count(Task.id)).group_by(Task.priority).all()
    counts = {p: 0 for p in TaskPriority}
    total = 0
    for priority_value, count in rows:
        counts[priority_value] = count
        total += count

    display_order = [TaskPriority.LOW, TaskPriority.MEDIUM, TaskPriority.HIGH, TaskPriority.CRITICAL]
    return [
        {
            "priority": p,
            "count": counts[p],
            "percentage": round((counts[p] / total * 100), 1) if total else 0.0,
        }
        for p in display_order
    ]


def get_employee_workload(
    db: Session,
    today: date,
    assigned_to_id: Optional[int] = None,
    search: Optional[str] = None,
) -> list[dict]:
    """
    Per-employee task breakdown — Part E.

    One grouped, outer-joined query for every active employee (so employees
    with zero tasks still appear with all-zero counts), no per-employee
    round trips.
    """
    query = (
        db.query(
            User.id,
            User.name,
            func.count(Task.id).label("assigned"),
            func.sum(case((Task.status == TaskStatus.TODO, 1), else_=0)).label("pending"),
            func.sum(case((Task.status == TaskStatus.IN_PROGRESS, 1), else_=0)).label("in_progress"),
            func.sum(case((Task.status == TaskStatus.COMPLETED, 1), else_=0)).label("completed"),
            func.sum(case((Task.status == TaskStatus.BLOCKED, 1), else_=0)).label("blocked"),
            func.sum(case((_overdue_condition(today), 1), else_=0)).label("overdue"),
        )
        .select_from(User)
        .outerjoin(Task, Task.assigned_to_id == User.id)
        .filter(User.role == UserRole.EMPLOYEE, User.is_active == True)  # noqa: E712
    )

    if assigned_to_id is not None:
        query = query.filter(User.id == assigned_to_id)
    if search:
        term = search.strip()
        if term:
            like = f"%{term}%"
            query = query.filter(User.name.ilike(like))

    rows = query.group_by(User.id, User.name).order_by(User.name.asc()).all()

    return [
        {
            "employee_id": r.id,
            "employee_name": r.name,
            "assigned_tasks": r.assigned or 0,
            "pending_tasks": r.pending or 0,
            "in_progress_tasks": r.in_progress or 0,
            "completed_tasks": r.completed or 0,
            "blocked_tasks": r.blocked or 0,
            "overdue_tasks": r.overdue or 0,
        }
        for r in rows
    ]


def _apply_common_filters(
    query,
    *,
    priority: Optional[TaskPriority],
    assigned_to_id: Optional[int],
    deadline_from: Optional[date],
    deadline_to: Optional[date],
):
    if priority is not None:
        query = query.filter(Task.priority == priority)
    if assigned_to_id is not None:
        query = query.filter(Task.assigned_to_id == assigned_to_id)
    if deadline_from is not None:
        query = query.filter(Task.deadline >= deadline_from)
    if deadline_to is not None:
        query = query.filter(Task.deadline <= deadline_to)
    return query


def _serialize_task_row(task: Task) -> dict:
    return {
        "id": task.id,
        "title": task.title,
        "assignee_id": task.assigned_to_id,
        "assignee_name": task.assignee.name,
        "priority": task.priority,
        "status": task.status,
        "deadline": task.deadline,
        "updated_at": task.updated_at,
    }


def get_recent_tasks(
    db: Session,
    *,
    status: Optional[TaskStatus] = None,
    priority: Optional[TaskPriority] = None,
    assigned_to_id: Optional[int] = None,
    deadline_from: Optional[date] = None,
    deadline_to: Optional[date] = None,
    search: Optional[str] = None,
) -> list[dict]:
    """Recently created/updated tasks — Part F, filterable per Part I."""
    query = db.query(Task).options(joinedload(Task.assignee))

    if status is not None:
        query = query.filter(Task.status == status)
    if search:
        term = search.strip()
        if term:
            like = f"%{term}%"
            query = query.outerjoin(Task.assignee).filter(
                or_(Task.title.ilike(like), Task.description.ilike(like), User.name.ilike(like))
            )
    query = _apply_common_filters(
        query,
        priority=priority,
        assigned_to_id=assigned_to_id,
        deadline_from=deadline_from,
        deadline_to=deadline_to,
    )

    tasks = query.order_by(Task.updated_at.desc()).limit(RECENT_TASKS_LIMIT).all()
    return [_serialize_task_row(t) for t in tasks]


def get_overdue_tasks(
    db: Session,
    today: date,
    *,
    priority: Optional[TaskPriority] = None,
    assigned_to_id: Optional[int] = None,
    deadline_from: Optional[date] = None,
    deadline_to: Optional[date] = None,
    search: Optional[str] = None,
) -> list[dict]:
    """Overdue tasks (deadline passed, not completed) — Part G."""
    query = (
        db.query(Task)
        .options(joinedload(Task.assignee))
        .filter(_overdue_condition(today))
    )
    if search:
        term = search.strip()
        if term:
            like = f"%{term}%"
            query = query.outerjoin(Task.assignee).filter(
                or_(Task.title.ilike(like), Task.description.ilike(like), User.name.ilike(like))
            )
    query = _apply_common_filters(
        query,
        priority=priority,
        assigned_to_id=assigned_to_id,
        deadline_from=deadline_from,
        deadline_to=deadline_to,
    )

    tasks = query.order_by(Task.deadline.asc()).limit(OVERDUE_TASKS_LIMIT).all()
    return [_serialize_task_row(t) for t in tasks]


def get_blocked_tasks(
    db: Session,
    *,
    priority: Optional[TaskPriority] = None,
    assigned_to_id: Optional[int] = None,
    deadline_from: Optional[date] = None,
    deadline_to: Optional[date] = None,
    search: Optional[str] = None,
) -> list[dict]:
    """Blocked tasks with their latest reported reason — Part H."""
    query = (
        db.query(Task)
        .options(joinedload(Task.assignee))
        .filter(Task.status == TaskStatus.BLOCKED)
    )
    if search:
        term = search.strip()
        if term:
            like = f"%{term}%"
            query = query.outerjoin(Task.assignee).filter(
                or_(Task.title.ilike(like), Task.description.ilike(like), User.name.ilike(like))
            )
    query = _apply_common_filters(
        query,
        priority=priority,
        assigned_to_id=assigned_to_id,
        deadline_from=deadline_from,
        deadline_to=deadline_to,
    )

    tasks = query.order_by(Task.updated_at.desc()).limit(BLOCKED_TASKS_LIMIT).all()
    if not tasks:
        return []

    task_ids = [t.id for t in tasks]
    # One query for every blocker-reported activity across the whole
    # blocked-task set, newest first; first hit per task_id wins below.
    activities = (
        db.query(TaskActivity)
        .filter(
            TaskActivity.task_id.in_(task_ids),
            TaskActivity.activity_type == TaskActivityType.BLOCKER_REPORTED,
        )
        .order_by(TaskActivity.created_at.desc())
        .all()
    )
    latest_reason_by_task: dict[int, str] = {}
    for activity in activities:
        if activity.task_id not in latest_reason_by_task:
            meta = activity.activity_metadata or {}
            latest_reason_by_task[activity.task_id] = meta.get("reason")

    rows = []
    for t in tasks:
        row = _serialize_task_row(t)
        row["blocker_reason"] = latest_reason_by_task.get(t.id)
        rows.append(row)
    return rows


def get_owner_dashboard(
    db: Session,
    *,
    search: Optional[str] = None,
    status: Optional[TaskStatus] = None,
    priority: Optional[TaskPriority] = None,
    assigned_to_id: Optional[int] = None,
    deadline_from: Optional[date] = None,
    deadline_to: Optional[date] = None,
) -> dict:
    """Assemble the full Owner Dashboard payload — Part J."""
    today = date.today()

    return {
        "summary": get_summary(db, today),
        "status_distribution": get_status_distribution(db),
        "priority_distribution": get_priority_distribution(db),
        "employee_workload": get_employee_workload(
            db,
            today,
            assigned_to_id=assigned_to_id,
            search=search,
        ),
        "recent_tasks": get_recent_tasks(
            db,
            status=status,
            priority=priority,
            assigned_to_id=assigned_to_id,
            deadline_from=deadline_from,
            deadline_to=deadline_to,
            search=search,
        ),
        "overdue_tasks": get_overdue_tasks(
            db,
            today,
            priority=priority,
            assigned_to_id=assigned_to_id,
            deadline_from=deadline_from,
            deadline_to=deadline_to,
            search=search,
        ),
        "blocked_tasks": get_blocked_tasks(
            db,
            priority=priority,
            assigned_to_id=assigned_to_id,
            deadline_from=deadline_from,
            deadline_to=deadline_to,
            search=search,
        ),
    }
