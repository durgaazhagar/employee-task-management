"""
Task Activity, Comments & Blocker Reporting endpoints (Step 6).

Extends the task-management API with sub-resources for a task's audit
trail, discussion, and blocker reporting. Kept in its own router file
(rather than added to app/api/tasks.py) so Step 5's tasks.py doesn't need
to be touched beyond wiring actor ids through; mounted under the same
"/tasks" prefix in app/api/router.py.

Endpoints:
  GET  /api/tasks/{task_id}/activities                 — owner: any task; employee: own only
  GET  /api/tasks/{task_id}/comments                    — owner: any task; employee: own only
  POST /api/tasks/{task_id}/comments                     — owner or assigned employee
  PUT  /api/tasks/{task_id}/comments/{comment_id}         — comment author only
  POST /api/tasks/{task_id}/blocker                       — assigned employee only
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models.enums import UserRole
from app.models.task import Task
from app.models.user import User
from app.schemas.task import TaskResponse
from app.schemas.task_activity import TaskActivityResponse
from app.schemas.task_blocker import TaskBlockerCreate
from app.schemas.task_comment import TaskCommentCreate, TaskCommentResponse, TaskCommentUpdate
from app.services import task_activity_service, task_blocker_service, task_comment_service, task_service

router = APIRouter(prefix="/tasks", tags=["task-collaboration"])

employee_required = require_roles(UserRole.EMPLOYEE)


def _get_authorized_task(db: Session, task_id: int, current_user: User) -> Task:
    """
    Shared task-visibility check (mirrors GET /tasks/{task_id} in tasks.py):
      - OWNER: any task
      - EMPLOYEE: only tasks assigned to them
    Raises 403 for an employee viewing an unrelated task (so existence
    of the task isn't leaked), 404 otherwise.
    """
    task = task_service.get_task(db, task_id, current_user)
    if task is None:
        if current_user.role == UserRole.EMPLOYEE:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this task",
            )
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task


# ---------------------------------------------------------------------------
# GET /tasks/{task_id}/activities  — owner: any; employee: own only
# ---------------------------------------------------------------------------

@router.get("/{task_id}/activities", response_model=list[TaskActivityResponse])
def list_task_activities(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_authorized_task(db, task_id, current_user)
    return task_activity_service.get_task_activities(db, task_id)


# ---------------------------------------------------------------------------
# GET /tasks/{task_id}/comments  — owner: any; employee: own only
# ---------------------------------------------------------------------------

@router.get("/{task_id}/comments", response_model=list[TaskCommentResponse])
def list_task_comments(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_authorized_task(db, task_id, current_user)
    return task_comment_service.get_comments(db, task_id)


# ---------------------------------------------------------------------------
# POST /tasks/{task_id}/comments  — owner or assigned employee
# ---------------------------------------------------------------------------

@router.post(
    "/{task_id}/comments",
    response_model=TaskCommentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_task_comment(
    task_id: int,
    payload: TaskCommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_authorized_task(db, task_id, current_user)
    return task_comment_service.create_comment(
        db, task_id=task_id, user_id=current_user.id, content=payload.content
    )


# ---------------------------------------------------------------------------
# PUT /tasks/{task_id}/comments/{comment_id}  — comment author only
# ---------------------------------------------------------------------------

@router.put("/{task_id}/comments/{comment_id}", response_model=TaskCommentResponse)
def update_task_comment(
    task_id: int,
    comment_id: int,
    payload: TaskCommentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_authorized_task(db, task_id, current_user)

    comment = task_comment_service.get_comment(db, task_id, comment_id)
    if comment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comment not found")

    if comment.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only edit your own comments",
        )

    return task_comment_service.update_comment(db, comment, payload.content)


# ---------------------------------------------------------------------------
# POST /tasks/{task_id}/blocker  — assigned employee only
# ---------------------------------------------------------------------------

@router.post("/{task_id}/blocker", response_model=TaskResponse)
def report_task_blocker(
    task_id: int,
    payload: TaskBlockerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(employee_required),
):
    # get_task() already scopes EMPLOYEE callers to their own assigned
    # tasks, so a None result here means "not assigned to you" — 403,
    # same convention as the progress/status update endpoints in tasks.py.
    task = task_service.get_task(db, task_id, current_user)
    if task is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only report a blocker on tasks assigned to you",
        )

    return task_blocker_service.report_blocker(db, task, payload.reason, current_user.id)
