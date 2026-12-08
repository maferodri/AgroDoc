"""consultations: índice en status

Revision ID: f6a7b8c9d0e1
Revises: e5f1a2b3c4d6
Create Date: 2026-12-07 00:00:00.000000

"""
from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = 'f6a7b8c9d0e1'
down_revision: str | None = 'e5f1a2b3c4d6'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Las bandejas e historiales filtran por estado; con el índice se evita el
    # recorrido secuencial de `consultations` al crecer el volumen.
    op.create_index(
        op.f('ix_consultations_status'),
        'consultations',
        ['status'],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f('ix_consultations_status'), table_name='consultations')
