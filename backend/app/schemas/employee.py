"""
Pydantic schemas for the employee-management endpoints (Step 4).

Follows the same conventions as `schemas/auth.py`: plain `str` for email
(no `EmailStr`/`email-validator` dependency), Pydantic v2 style, and never
includes `password_hash`.
"""
import re
from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from app.models.enums import UserRole
from app.schemas.base import ORMBase

# Simple, dependency-free email format check (mirrors the intent of
# EmailStr without pulling in the optional `email-validator` package).
_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _validate_email_format(value: str) -> str:
    value = value.strip()
    if not _EMAIL_RE.match(value):
        raise ValueError("Enter a valid email address")
    return value


class EmployeeCreate(BaseModel):
    """Owner-submitted payload to create a new EMPLOYEE account.

    There is no `role` field here on purpose — the role is always forced
    to EMPLOYEE server-side (see `app/api/employees.py`), so the frontend
    can never request OWNER.
    """

    name: str = Field(min_length=1, max_length=150)
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Name cannot be empty")
        return v

    @field_validator("email")
    @classmethod
    def email_valid(cls, v: str) -> str:
        return _validate_email_format(v)


class EmployeeUpdate(BaseModel):
    """Fields an owner may edit. Role, id, password_hash, created_at are
    intentionally not part of this schema."""

    name: str | None = Field(default=None, min_length=1, max_length=150)
    email: str | None = Field(default=None, min_length=3, max_length=255)

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, v: str | None) -> str | None:
        if v is not None:
            v = v.strip()
            if not v:
                raise ValueError("Name cannot be empty")
        return v

    @field_validator("email")
    @classmethod
    def email_valid(cls, v: str | None) -> str | None:
        if v is None:
            return v
        return _validate_email_format(v)


class EmployeeStatusUpdate(BaseModel):
    is_active: bool


class EmployeeTaskStats(BaseModel):
    total_tasks: int
    completed_tasks: int
    pending_tasks: int
    blocked_tasks: int


class EmployeeResponse(ORMBase):
    """Safe, public employee-management fields. Never includes password_hash."""

    id: int
    name: str
    email: str
    role: UserRole
    is_active: bool
    created_at: datetime


class EmployeeDetailResponse(EmployeeResponse):
    # Only populated when the Task model/data is available for this
    # employee; left as None rather than a fabricated zero-count.
    task_stats: EmployeeTaskStats | None = None
