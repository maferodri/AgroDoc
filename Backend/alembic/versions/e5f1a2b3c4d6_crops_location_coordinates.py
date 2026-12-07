"""crops: ubicación por coordenadas inmutable en crops

Añade `latitude` y `longitude` a `crops` con sus restricciones de rango. Las
columnas son NOT NULL: como la tabla puede tener filas en desarrollo, se añade
`server_default` temporal solo durante la migración y se retira al final para
que la aplicación exija siempre el valor (la ubicación es obligatoria y no
puede quedar en un cero por defecto).

Las coordenadas son **inmutables**: la protección contra cambios posteriores se
aplica en el `service` (no se expone PATCH de ubicación) y el schema de entrada
solo las acepta en la creación.

Revision ID: e5f1a2b3c4d6
Revises: b7a6c5d4e3f2
Create Date: 2026-12-06 00:00:00.000000

"""
from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e5f1a2b3c4d6'
down_revision: str | None = 'b7a6c5d4e3f2'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        'crops',
        sa.Column('latitude', sa.Numeric(precision=9, scale=6), nullable=False, server_default='0'),
    )
    op.add_column(
        'crops',
        sa.Column('longitude', sa.Numeric(precision=9, scale=6), nullable=False, server_default='0'),
    )
    op.create_check_constraint(
        'ck_crops_latitude_range',
        'crops',
        'latitude >= -90 AND latitude <= 90',
    )
    op.create_check_constraint(
        'ck_crops_longitude_range',
        'crops',
        'longitude >= -180 AND longitude <= 180',
    )
    # Retira el valor por defecto: la aplicación debe exigir las coordenadas.
    op.alter_column('crops', 'latitude', server_default=None)
    op.alter_column('crops', 'longitude', server_default=None)


def downgrade() -> None:
    op.drop_constraint('ck_crops_longitude_range', 'crops', type_='check')
    op.drop_constraint('ck_crops_latitude_range', 'crops', type_='check')
    op.drop_column('crops', 'longitude')
    op.drop_column('crops', 'latitude')
