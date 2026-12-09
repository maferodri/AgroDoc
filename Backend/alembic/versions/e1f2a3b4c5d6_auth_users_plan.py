"""auth: plan de suscripción en users

Agrega `users.plan` con `basic` por defecto y restringe los valores a
`basic`/`premium`, que es lo que consume el frontend.

Revision ID: e1f2a3b4c5d6
Revises: d0e1f2a3b4c5
Create Date: 2026-12-08 00:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "e1f2a3b4c5d6"
down_revision: str | None = "d0e1f2a3b4c5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column(
            "plan",
            sa.String(length=20),
            nullable=False,
            server_default="basic",
        ),
    )
    op.create_check_constraint(
        "ck_users_plan_valid",
        "users",
        "plan IN ('basic', 'premium')",
    )


def downgrade() -> None:
    op.drop_constraint("ck_users_plan_valid", "users", type_="check")
    op.drop_column("users", "plan")
