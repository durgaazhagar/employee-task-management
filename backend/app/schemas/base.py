"""
Minimal shared Pydantic base, kept here for architecture consistency only.

Full request/response CRUD schemas (UserCreate, TaskOut, etc.) are built in
the API steps once the corresponding endpoints exist. This step only needs
a common base so later schema modules don't each redefine ORM-mode config.
"""
from pydantic import BaseModel, ConfigDict


class ORMBase(BaseModel):
    """Base class for schemas that will be built from SQLAlchemy model instances."""

    model_config = ConfigDict(from_attributes=True)
