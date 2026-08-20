"""add profile photo data to users

Revision ID: c2f4a8d1e6b7
Revises: 9e95093b3ebf
Create Date: 2026-08-20

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c2f4a8d1e6b7"
down_revision: Union[str, None] = "9e95093b3ebf"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("profile_photo_data", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "profile_photo_data")
