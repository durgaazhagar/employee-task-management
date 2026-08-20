"""
Task-management API endpoints (Step 5).

Follows the same thin-route, service-layer pattern as app/api/employees.py.
All business logic lives in app/services/task_service.py.

Endpoints:
  POST   /api/tasks                        — owner: create task
  GET    /api/tasks                        — owner: all; employee: own
  GET    /api/tasks/{task_id}              — owner: any; employee: own only
  PUT    /api/tasks/{task_id}              — owner: full update
  PATCH  /api/tasks/{task_id}/progress     — owner or assigned employee
  PATCH  /api/tasks/{task_id}/status       — owner or assigned employee
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models.enums import TaskPriority, TaskStatus, UserRole
from app.models.user import User
from app.schemas.task import (
    TaskCreate,
    TaskProgressUpdate,
    TaskResponse,
    TaskStatusUpdate,
    TaskUpdate,
)
from app.services import task_activity_service, task_service

router = APIRouter(prefix="/tasks", tags=["tasks"])

owner_required = require_roles(UserRole.OWNER)


# ---------------------------------------------------------------------------
# POST /tasks  — owner only
# ---------------------------------------------------------------------------

@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(owner_required),
):
    task = task_service.create_task(
        db,
        title=payload.title,
        description=payload.description,
        assigned_to_id=payload.assigned_to_id,
        priority=payload.priority,
        start_date=payload.start_date,
        deadline=payload.deadline,
        # created_by_id is ALWAYS the authenticated user — never caller-supplied
        created_by_id=current_user.id,
    )
    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned employee not found or is not an active employee",
        )
    return task


# ---------------------------------------------------------------------------
# GET /tasks  — owner: all; employee: own assigned tasks
# ---------------------------------------------------------------------------

@router.get("", response_model=list[TaskResponse])
def list_tasks(
    search: str | None = Query(default=None, description="Search title or description"),
    status: TaskStatus | None = Query(default=None, description="Filter by status"),
    priority: TaskPriority | None = Query(default=None, description="Filter by priority"),
    assigned_to_id: int | None = Query(
        default=None, description="Filter by assignee (owner only)"
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return task_service.get_tasks(
        db,
        current_user=current_user,
        search=search,
        status=status,
        priority=priority,
        assigned_to_id=assigned_to_id,
    )


# ---------------------------------------------------------------------------
# GET /tasks/{task_id}  — owner: any; employee: own only
# ---------------------------------------------------------------------------

@router.get("/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = task_service.get_task(db, task_id, current_user)
    if task is None:
        # Don't leak whether it exists if the employee isn't the assignee
        if current_user.role == UserRole.EMPLOYEE:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to view this task",
            )
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    task_activity_service.record_task_viewed(db, task_id=task.id, user_id=current_user.id)
    return task


# ---------------------------------------------------------------------------
# PUT /tasks/{task_id}  — owner only
# ---------------------------------------------------------------------------

@router.put("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(owner_required),
):
    task = task_service.get_task(db, task_id, current_user)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    updated = task_service.update_task(
        db,
        task,
        title=payload.title,
        description=payload.description,
        assigned_to_id=payload.assigned_to_id,
        priority=payload.priority,
        start_date=payload.start_date,
        deadline=payload.deadline,
        actor_id=current_user.id,
    )
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned employee not found or is not an active employee",
        )
    return updated


# ---------------------------------------------------------------------------
# PATCH /tasks/{task_id}/progress  — owner or the assigned employee
# ---------------------------------------------------------------------------

@router.patch("/{task_id}/progress", response_model=TaskResponse)
def update_progress(
    task_id: int,
    payload: TaskProgressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = task_service.get_task(db, task_id, current_user)
    if task is None:
        if current_user.role == UserRole.EMPLOYEE:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to update this task",
            )
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    # Employee can only update their own assigned task (already enforced by get_task),
    # but double-check explicitly for non-owner callers.
    if current_user.role == UserRole.EMPLOYEE and task.assigned_to_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update progress on tasks assigned to you",
        )

    return task_service.update_task_progress(db, task, payload.progress, actor_id=current_user.id)


# ---------------------------------------------------------------------------
# PATCH /tasks/{task_id}/status  — owner or the assigned employee
# ---------------------------------------------------------------------------

@router.patch("/{task_id}/status", response_model=TaskResponse)
def update_status(
    task_id: int,
    payload: TaskStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = task_service.get_task(db, task_id, current_user)
    if task is None:
        if current_user.role == UserRole.EMPLOYEE:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to update this task",
            )
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    if current_user.role == UserRole.EMPLOYEE and task.assigned_to_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update status on tasks assigned to you",
        )

    return task_service.update_task_status(db, task, payload.status, actor_id=current_user.id)
