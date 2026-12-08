"""diagnosis: tipos de tratamiento, dosis y prevenciones

- Normaliza `treatment_type` a los valores del contrato.
- Completa `dose` en los tratamientos curativos que no la tenían.
- Agrega el CHECK de `treatment_type`.
- Inserta una prevención por cada plaga sembrada.

Revision ID: d0e1f2a3b4c5
Revises: a7b8c9d0e1f2
Create Date: 2026-12-08 00:00:00.000000

"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "d0e1f2a3b4c5"
down_revision: str | None = "a7b8c9d0e1f2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


# Tratamientos curativos que nacieron sin dosis en el seed original.
DOSES = [
    (1, "Poda para ventilación", "Una poda por ciclo; repetir si vuelve la humedad."),
    (2, "Liberación de parasitoides", "500 a 1000 individuos por hectárea."),
    (3, "Poda sanitaria", "Una poda por ciclo; retirar los restos cada vez."),
    (4, "Control cultural", "Recoger hojas cada 8 días durante la época de lluvias."),
    (5, "Semilla sana y rotación", "Una rotación por ciclo."),
    (
        6,
        "Variedades tolerantes y riego",
        "Riego moderado 2 veces por semana; evitar encharcamientos.",
    ),
    (8, "Rotación de cultivos", "Una rotación por ciclo."),
    (9, "Control de malezas", "Desmalezado cada 15 días."),
]

# Una prevención por plaga. `WHERE NOT EXISTS` evita duplicarlas si ya existen.
PREVENTIONS_SQL = """
INSERT INTO treatments
    (pest_id, treatment_type, title, description, recommendation, dose, priority)
SELECT v.pest_id, 'prevencion', v.title, NULL, v.recommendation, NULL, v.priority
FROM (VALUES
    (1, 'Recoger hojas y ventilar',
     'Recoja las hojas caídas y pode las ramas bajas; no lleve restos a otros lotes.',
     'media'),
    (2, 'Revisar el envés cada semana',
     'Revise el envés de las hojas y elimine las minadas; no transporte material a otros cultivos.',
     'media'),
    (3, 'Podar y desinfectar herramientas',
     'Pode las ramas secas, desinfecte la tijera entre plantas y entierre los restos lejos del cafetal.',
     'media'),
    (4, 'Sombra y variedades resistentes',
     'Mantenga sombra adecuada y siembre variedades resistentes; recoja las hojas con polvo anaranjado.',
     'media'),
    (5, 'Semilla certificada y rotación',
     'Use semilla certificada, rote con maíz y evite el riego por aspersión al atardecer.',
     'media'),
    (6, 'Manejo de la humedad',
     'Rote cultivos, evite el exceso de humedad y elimine las hojas con pústulas.',
     'media'),
    (7, 'Monitoreo temprano del cogollo',
     'Revise el cogollo desde la emergencia y destruya las masas de huevos; no mueva residuos a otros lotes.',
     'media'),
    (8, 'Rotación y limpieza de bordes',
     'Rote con cultivos no hospedantes y elimine malezas alrededor del lote.',
     'media'),
    (9, 'Bordes sin malezas',
     'Mantenga los bordes libres de malezas y revise posturas después de las lluvias.',
     'media')
) AS v(pest_id, title, recommendation, priority)
WHERE NOT EXISTS (
    SELECT 1
    FROM treatments t
    WHERE t.pest_id = v.pest_id AND t.treatment_type = 'prevencion'
);
"""


def upgrade() -> None:
    # 1. Unifica los valores que el seed original escribió con mayúsculas.
    op.execute(
        """
        UPDATE treatments
        SET treatment_type = CASE
            WHEN lower(treatment_type) = 'cultural' THEN 'cultural'
            WHEN lower(treatment_type) IN ('químico', 'quimico') THEN 'quimico'
            WHEN lower(treatment_type) IN ('biológico', 'biologico') THEN 'biologico'
            WHEN lower(treatment_type) IN ('prevención', 'prevencion') THEN 'prevencion'
            ELSE lower(treatment_type)
        END
        WHERE treatment_type <> lower(treatment_type)
           OR lower(treatment_type) IN ('químico', 'biológico', 'prevención');
        """
    )

    # 2. Todo tratamiento curativo debe tener dosis.
    for pest_id, title, dose in DOSES:
        op.execute(
            sa.text(
                "UPDATE treatments SET dose = :dose "
                "WHERE pest_id = :pest_id AND title = :title "
                "AND (dose IS NULL OR btrim(dose) = '')"
            ).bindparams(pest_id=pest_id, title=title, dose=dose)
        )

    # 3. Restringe el enum del contrato.
    op.create_check_constraint(
        "ck_treatments_treatment_type_valid",
        "treatments",
        "treatment_type IN ('biologico', 'quimico', 'cultural', 'prevencion')",
    )

    # 4. Al menos una prevención por plaga.
    op.execute(PREVENTIONS_SQL)


def downgrade() -> None:
    op.execute(
        "DELETE FROM treatments "
        "WHERE treatment_type = 'prevencion' AND pest_id BETWEEN 1 AND 9;"
    )
    op.drop_constraint(
        "ck_treatments_treatment_type_valid",
        "treatments",
        type_="check",
    )
