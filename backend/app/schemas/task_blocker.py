"""
Pydantic schema for the blocker-reporting endpoint (Step 6).

The response reuses TaskResponse (schemas/task.py) since reporting a
blocker simply returns the updated task (now BLOCKED).
"""
from pydantic import BaseModel, Field, field_validator

MAX_REASON_LENGTH = 2000


class TaskBlockerCreate(BaseModel):
    """Payload for an employee reporting they're blocked on a task."""
    reason: str = Field(min_length=1, max_length=MAX_REASON_LENGTH)

    @field_validator("reason")
    @classmethod
    def reason_not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Blocker reason cannot be blank")
        return v
