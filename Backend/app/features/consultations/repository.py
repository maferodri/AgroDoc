"""Acceso a datos del módulo consultations.

Único archivo del slice que escribe SQL. No decide reglas de negocio, no lanza
errores HTTP y no conoce los schemas: recibe valores y devuelve objetos.

Contrato con el `service` (igual que en los módulos `auth` y `crops`):
- Se usa `flush()`, nunca `commit()`: la transacción la cierra el service.
- Buscar y no encontrar devuelve `None`, no una excepción.
"""

import uuid
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.features.consultations.models import Consultation


def get_consultation_by_diagnosis_id(
    db: Session,
    *,
    diagnosis_id: uuid.UUID,
) -> Consultation | None:
    """Consulta asociada a un diagnóstico. `None` si aún no se escaló."""
    return db.scalar(select(Consultation).where(Consultation.diagnosis_id == diagnosis_id))


def create_consultation(
    db: Session,
    *,
    diagnosis_id: uuid.UUID,
    requester_id: uuid.UUID,
    image_path: str,
    model_label: str,
    model_confidence: Decimal,
) -> Consultation:
    """Inserta la consulta en estado `open`. Hace `flush`, no `commit`.

    El `flush` es necesario: `id` y las fechas las genera Postgres, y hasta que
    sale el INSERT no existen en el objeto.
    """
    consultation = Consultation(
        diagnosis_id=diagnosis_id,
        requester_id=requester_id,
        status="open",
        image_path=image_path,
        model_label=model_label,
        model_confidence=model_confidence,
    )
    db.add(consultation)
    db.flush()
    return consultation
