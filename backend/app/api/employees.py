from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.session import get_db
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.employee import (
    EmployeeCreate,
    EmployeeDetailResponse,
    EmployeeResponse,
    EmployeeStatusUpdate,
    EmployeeUpdate,
)
from app.services import employee_service

router = APIRouter(prefix="/employees", tags=["employees"])

# Every route below is OWNER-only. Reuses the same require_roles() factory
# introduced in Step 3 (app/api/deps.py) rather than a second auth system.
owner_required = require_roles(UserRole.OWNER)


@router.get("", response_model=list[EmployeeResponse])
def list_employees(
    search: str | None = Query(default=None, description="Search by name or email"),
    is_active: bool | None = Query(default=None, description="Filter by active status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(owner_required),
):
    return employee_service.get_employees(db, search=search, is_active=is_active)


@router.post("", response_model=EmployeeResponse, status_code=status.HTTP_201_CREATED)
def create_employee(
    payload: EmployeeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(owner_required),
):
    if employee_service.email_taken(db, payload.email):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )
    return employee_service.create_employee(
        db, name=payload.name, email=payload.email, password=payload.password
    )


@router.get("/{employee_id}", response_model=EmployeeDetailResponse)
def get_employee(
    employee_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(owner_required),
):
    employee = employee_service.get_employee(db, employee_id)
    if employee is None:
        # Also hit for a valid OWNER id: get_employee() only ever looks up
        # role == EMPLOYEE, so the owner account can't be probed/modified
        # through this feature (see Step 4 spec, "protection of owner account").
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")

    stats = employee_service.get_employee_task_stats(db, employee_id)
    return EmployeeDetailResponse(
        id=employee.id,
        name=employee.name,
        email=employee.email,
        role=employee.role,
        is_active=employee.is_active,
        created_at=employee.created_at,
        task_stats=stats,
    )


@router.put("/{employee_id}", response_model=EmployeeResponse)
def update_employee(
    employee_id: int,
    payload: EmployeeUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(owner_required),
):
    employee = employee_service.get_employee(db, employee_id)
    if employee is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")

    if payload.email and employee_service.email_taken(db, payload.email, exclude_id=employee_id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    return employee_service.update_employee(db, employee, name=payload.name, email=payload.email)


@router.patch("/{employee_id}/status", response_model=EmployeeResponse)
def update_employee_status(
    employee_id: int,
    payload: EmployeeStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(owner_required),
):
    employee = employee_service.get_employee(db, employee_id)
    if employee is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")

    return employee_service.update_employee_status(db, employee, payload.is_active)
