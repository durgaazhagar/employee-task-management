"""
Employee-management business logic (Step 4).

Kept separate from `app/api/employees.py` so the route handlers stay thin
and this logic is reusable/testable on its own — matching the separation
already established between `app/core/security.py` (hashing/JWT) and
`app/api/auth.py` (routes).

An "employee" is simply a `User` whose role is EMPLOYEE; there is no
separate Employee table (see `app/models/user.py`).
"""
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.enums import TaskStatus, UserRole
from app.models.task import Task
from app.models.user import User


def get_employees(
    db: Session,
    search: str | None = None,
    is_active: bool | None = None,
) -> list[User]:
    """List EMPLOYEE-role users only, optionally filtered/searched."""
    query = db.query(User).filter(User.role == UserRole.EMPLOYEE)

    if search:
        term = search.strip()
        if term:
            like = f"%{term}%"
            query = query.filter(or_(User.name.ilike(like), User.email.ilike(like)))

    if is_active is not None:
        query = query.filter(User.is_active == is_active)

    return query.order_by(User.name.asc()).all()


def get_employee(db: Session, employee_id: int) -> User | None:
    """Fetch a single EMPLOYEE-role user by id.

    Scoped to role == EMPLOYEE so an OWNER's id (including the caller's
    own account) can never be looked up, edited, or deactivated through
    these employee-management endpoints — it simply won't be found.
    """
    return (
        db.query(User)
        .filter(User.id == employee_id, User.role == UserRole.EMPLOYEE)
        .first()
    )


def email_taken(db: Session, email: str, exclude_id: int | None = None) -> bool:
    query = db.query(User.id).filter(User.email == email)
    if exclude_id is not None:
        query = query.filter(User.id != exclude_id)
    return db.query(query.exists()).scalar()


def create_employee(db: Session, name: str, email: str, password: str) -> User:
    employee = User(
        name=name,
        email=email,
        password_hash=hash_password(password),
        role=UserRole.EMPLOYEE,
    )
    db.add(employee)
    db.commit()
    db.refresh(employee)
    return employee


def update_employee(
    db: Session,
    employee: User,
    name: str | None,
    email: str | None,
) -> User:
    if name is not None:
        employee.name = name
    if email is not None:
        employee.email = email
    db.commit()
    db.refresh(employee)
    return employee


def update_employee_status(db: Session, employee: User, is_active: bool) -> User:
    employee.is_active = is_active
    db.commit()
    db.refresh(employee)
    return employee


def get_employee_task_stats(db: Session, employee_id: int) -> dict:
    """Basic task counts for an employee, grouped by status.

    Only aggregates existing Task rows — Task *management* (creation,
    assignment UI, etc.) is out of scope for this step.
    """
    rows = (
        db.query(Task.status, func.count(Task.id))
        .filter(Task.assigned_to_id == employee_id)
        .group_by(Task.status)
        .all()
    )

    counts = {status.value: 0 for status in TaskStatus}
    for status_value, count in rows:
        key = status_value.value if hasattr(status_value, "value") else status_value
        counts[key] = count

    return {
        "total_tasks": sum(counts.values()),
        "completed_tasks": counts[TaskStatus.COMPLETED.value],
        "pending_tasks": counts[TaskStatus.TODO.value] + counts[TaskStatus.IN_PROGRESS.value],
        "blocked_tasks": counts[TaskStatus.BLOCKED.value],
    }
