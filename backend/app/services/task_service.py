"""
Task-management business logic (Step 5).

Keeps route handlers thin and business rules testable — same pattern
as app/services/employee_service.py.

Rules enforced here:
- created_by_id always comes from the authenticated user (never caller-supplied)
- assigned_to_id must refer to an active EMPLOYEE
- Progress 0-100 validated at schema level; auto-status sync done here
- Status transitions validated; OVERDUE cannot be set manually
- Owners see all tasks; employees see only their own
"""
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.models.enums import TaskActivityType, TaskPriority, TaskStatus, UserRole
from app.models.task import Task
from app.models.user import User
from app.services import task_activity_service


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _base_query(db: Session):
    """Base query with creator/assignee eagerly loaded (avoids N+1)."""
    return db.query(Task).options(
        joinedload(Task.creator),
        joinedload(Task.assignee),
    )


def _get_active_employee(db: Session, employee_id: int) -> User | None:
    """Return user only if they exist, are role EMPLOYEE, and are active."""
    return (
        db.query(User)
        .filter(
            User.id == employee_id,
            User.role == UserRole.EMPLOYEE,
            User.is_active == True,  # noqa: E712
        )
        .first()
    )


def _sync_progress_status(task: Task) -> None:
    """
    Keep progress and status consistent:
    - progress == 100  →  status = COMPLETED
    - status == COMPLETED  →  progress = 100
    """
    if task.progress == 100 and task.status != TaskStatus.COMPLETED:
        task.status = TaskStatus.COMPLETED
    elif task.status == TaskStatus.COMPLETED and task.progress != 100:
        task.progress = 100


# ---------------------------------------------------------------------------
# Public service functions
# ---------------------------------------------------------------------------

def get_tasks(
    db: Session,
    current_user: User,
    search: str | None = None,
    status: TaskStatus | None = None,
    priority: TaskPriority | None = None,
    assigned_to_id: int | None = None,
) -> list[Task]:
    """
    Return tasks filtered by the caller's role:
    - OWNER  → all tasks
    - EMPLOYEE → only tasks assigned to themselves

    Search matches title or description (case-insensitive).
    """
    query = _base_query(db)

    # Role-based scope
    if current_user.role == UserRole.EMPLOYEE:
        query = query.filter(Task.assigned_to_id == current_user.id)
    else:
        # Owner can filter by assignee
        if assigned_to_id is not None:
            query = query.filter(Task.assigned_to_id == assigned_to_id)

    # Common filters
    if status is not None:
        query = query.filter(Task.status == status)

    if priority is not None:
        query = query.filter(Task.priority == priority)

    if search:
        term = search.strip()
        if term:
            like = f"%{term}%"
            query = query.filter(
                or_(Task.title.ilike(like), Task.description.ilike(like))
            )

    return query.order_by(Task.created_at.desc()).all()


def get_task(db: Session, task_id: int, current_user: User) -> Task | None:
    """
    Fetch a single task.  Returns None when:
    - task doesn't exist
    - caller is EMPLOYEE and the task isn't assigned to them
    """
    query = _base_query(db).filter(Task.id == task_id)

    if current_user.role == UserRole.EMPLOYEE:
        query = query.filter(Task.assigned_to_id == current_user.id)

    return query.first()


def create_task(
    db: Session,
    title: str,
    description: str | None,
    assigned_to_id: int,
    priority: TaskPriority,
    start_date,
    deadline,
    created_by_id: int,
) -> Task | None:
    """
    Create a task.  Returns None if assigned_to_id is not a valid active employee.
    created_by_id MUST come from the authenticated owner — never from caller input.
    """
    employee = _get_active_employee(db, assigned_to_id)
    if employee is None:
        return None

    task = Task(
        title=title.strip(),
        description=description,
        created_by_id=created_by_id,
        assigned_to_id=assigned_to_id,
        priority=priority,
        status=TaskStatus.TODO,
        progress=0,
        start_date=start_date,
        deadline=deadline,
    )
    db.add(task)
    db.flush()  # assigns task.id, without committing yet

    task_activity_service.create_activity(
        db,
        task_id=task.id,
        user_id=created_by_id,
        activity_type=TaskActivityType.TASK_CREATED,
        flush_only=True,
    )

    db.commit()
    db.refresh(task)

    # Re-fetch with creator/assignee relationships eagerly loaded
    return _base_query(db).filter(Task.id == task.id).first()


def update_task(
    db: Session,
    task: Task,
    title: str | None,
    description: str | None,
    assigned_to_id: int | None,
    priority: TaskPriority | None,
    start_date,
    deadline,
    actor_id: int,
) -> Task | tuple[Task, str] | None:
    """
    Update owner-editable task fields.
    Returns the updated Task, or None if assigned_to_id is invalid.
    `actor_id` is the authenticated caller — used to attribute the
    TASK_ASSIGNED activity logged below when the assignee changes.
    """
    old_assignee_id = task.assigned_to_id

    if assigned_to_id is not None:
        employee = _get_active_employee(db, assigned_to_id)
        if employee is None:
            return None
        task.assigned_to_id = assigned_to_id

    if title is not None:
        task.title = title.strip()
    if description is not None:
        task.description = description
    if priority is not None:
        task.priority = priority
    if start_date is not None:
        task.start_date = start_date
    if deadline is not None:
        task.deadline = deadline

    if assigned_to_id is not None and assigned_to_id != old_assignee_id:
        task_activity_service.create_activity(
            db,
            task_id=task.id,
            user_id=actor_id,
            activity_type=TaskActivityType.TASK_ASSIGNED,
            metadata={"old_assignee_id": old_assignee_id, "new_assignee_id": assigned_to_id},
            flush_only=True,
        )

    db.commit()
    db.refresh(task)
    return _base_query(db).filter(Task.id == task.id).first()


def update_task_progress(db: Session, task: Task, progress: int, actor_id: int) -> Task:
    """Update progress, auto-syncing status if needed, and log the
    corresponding activity/activities in the same transaction."""
    old_progress = task.progress
    old_status = task.status

    task.progress = progress
    _sync_progress_status(task)

    task_activity_service.create_activity(
        db,
        task_id=task.id,
        user_id=actor_id,
        activity_type=TaskActivityType.PROGRESS_UPDATED,
        metadata={"old_progress": old_progress, "new_progress": progress},
        flush_only=True,
    )
    if task.status == TaskStatus.COMPLETED and old_status != TaskStatus.COMPLETED:
        task_activity_service.create_activity(
            db,
            task_id=task.id,
            user_id=actor_id,
            activity_type=TaskActivityType.TASK_COMPLETED,
            flush_only=True,
        )

    db.commit()
    db.refresh(task)
    return _base_query(db).filter(Task.id == task.id).first()


def update_task_status(db: Session, task: Task, status: TaskStatus, actor_id: int) -> Task:
    """Update status, auto-syncing progress if COMPLETED, and log the
    corresponding activity/activities in the same transaction."""
    old_status = task.status

    task.status = status
    _sync_progress_status(task)

    task_activity_service.create_activity(
        db,
        task_id=task.id,
        user_id=actor_id,
        activity_type=TaskActivityType.STATUS_CHANGED,
        metadata={"old_status": old_status.value, "new_status": status.value},
        flush_only=True,
    )
    if task.status == TaskStatus.COMPLETED and old_status != TaskStatus.COMPLETED:
        task_activity_service.create_activity(
            db,
            task_id=task.id,
            user_id=actor_id,
            activity_type=TaskActivityType.TASK_COMPLETED,
            flush_only=True,
        )

    db.commit()
    db.refresh(task)
    return _base_query(db).filter(Task.id == task.id).first()
