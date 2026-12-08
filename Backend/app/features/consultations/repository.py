"""Acceso a datos del módulo consultations.

Único archivo del slice que escribe SQL. No decide reglas de negocio, no lanza
errores HTTP y no conoce los schemas: recibe valores y devuelve objetos.

Contrato con el `service` (igual que en los módulos `auth` y `crops`):
- Se usa `flush()`, nunca `commit()`: la transacción la cierra el service.
- Buscar y no encontrar devuelve `None`, no una excepción.
"""

import uuid
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.features.consultations.models import (
    ACTIVE_ASSIGNMENT_STATUSES,
    Consultation,
    ConsultationMessage,
)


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


def add_message(
    db: Session,
    *,
    consultation_id: uuid.UUID,
    author_id: uuid.UUID,
    author_role: str,
    body: str,
) -> ConsultationMessage:
    """Agrega un mensaje a la conversación. Hace `flush`, no `commit`."""
    message = ConsultationMessage(
        consultation_id=consultation_id,
        author_id=author_id,
        author_role=author_role,
        body=body,
    )
    db.add(message)
    db.flush()
    return message


def list_open_consultations(db: Session) -> list[Consultation]:
    """Consultas sin agrónomo, de la más antigua a la más reciente."""
    return list(
        db.scalars(
            select(Consultation)
            .where(Consultation.status == "open")
            .order_by(Consultation.created_at.asc(), Consultation.id.asc())
        )
    )


def count_active_assignments(
    db: Session,
    *,
    agronomist_ids: list[uuid.UUID],
) -> dict[uuid.UUID, int]:
    """Carga activa (assigned/answered) por agrónomo.

    Los agrónomos sin casos no aparecen en el resultado: el service los trata
    como 0.
    """
    if not agronomist_ids:
        return {}

    rows = db.execute(
        select(Consultation.agronomist_id, func.count())
        .where(
            Consultation.agronomist_id.in_(agronomist_ids),
            Consultation.status.in_(ACTIVE_ASSIGNMENT_STATUSES),
        )
        .group_by(Consultation.agronomist_id)
    ).all()

    loads: dict[uuid.UUID, int] = {}
    for agronomist_id, total in rows:
        # El WHERE ya excluye NULL; el chequeo satisface al type checker.
        if agronomist_id is not None:
            loads[agronomist_id] = total
    return loads


def assign_consultation(
    db: Session,
    *,
    consultation: Consultation,
    agronomist_id: uuid.UUID,
) -> Consultation:
    """Asigna la consulta a un agrónomo y la pasa a `assigned`. Hace `flush`."""
    consultation.agronomist_id = agronomist_id
    consultation.status = "assigned"
    db.flush()
    return consultation
