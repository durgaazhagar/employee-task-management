"""
Pydantic schemas for the authentication endpoints.

As noted in `schemas/base.py`, full CRUD schemas land in their own API
steps — this module only covers what `app/api/auth.py` needs.
"""
from pydantic import BaseModel, Field

from app.models.enums import UserRole
from app.schemas.base import ORMBase

# Note: email fields use `str` (not Pydantic's `EmailStr`) to avoid adding
# the optional `email-validator` dependency, which isn't in requirements.txt.
# The `users.email` column is likewise a plain unique String — no
# format constraint at the DB layer either.


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=8, max_length=128)
    # Defaults to EMPLOYEE so an open registration endpoint can't be used
    # to silently mint owner accounts.
    role: UserRole = UserRole.EMPLOYEE


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(ORMBase):
    id: int
    name: str
    email: str
    role: UserRole
    is_active: bool
    profile_photo_data: str | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
