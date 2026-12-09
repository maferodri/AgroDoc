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


def get_consultation_by_id(db: Session, *, consultation_id: uuid.UUID) -> Consultation | None:
    """Consulta por id. `None` si no existe."""
    return db.scalar(select(Consultation).where(Consultation.id == consultation_id))


def list_consultations(
    db: Session,
    *,
    requester_id: uuid.UUID | None = None,
    agronomist_id: uuid.UUID | None = None,
    status: str | None = None,
    sort: str = "oldest",
    limit: int | None = None,
    offset: int = 0,
) -> list[Consultation]:
    """Consultas filtradas para la bandeja y el historial.

    `oldest` ordena por fecha de creación ascendente; `urgency` pone primero las
    de menor confianza del modelo (más urgentes). El desempate por `id` mantiene
    el orden determinista. `limit`/`offset` pagina el historial.
    """
    stmt = select(Consultation)
    if requester_id is not None:
        stmt = stmt.where(Consultation.requester_id == requester_id)
    if agronomist_id is not None:
        stmt = stmt.where(Consultation.agronomist_id == agronomist_id)
    if status is not None:
        stmt = stmt.where(Consultation.status == status)

    if sort == "urgency":
        stmt = stmt.order_by(
            Consultation.model_confidence.asc(),
            Consultation.created_at.asc(),
            Consultation.id.asc(),
        )
    else:
        stmt = stmt.order_by(Consultation.created_at.asc(), Consultation.id.asc())

    stmt = stmt.offset(offset)
    if limit is not None:
        stmt = stmt.limit(limit)
    return list(db.scalars(stmt))


def list_messages(
    db: Session,
    *,
    consultation_id: uuid.UUID,
) -> list[ConsultationMessage]:
    """Mensajes de la conversación, del más antiguo al más reciente."""
    return list(
        db.scalars(
            select(ConsultationMessage)
            .where(ConsultationMessage.consultation_id == consultation_id)
            .order_by(ConsultationMessage.created_at.asc(), ConsultationMessage.id.asc())
        )
    )


def count_agronomist_messages(db: Session, *, consultation_id: uuid.UUID) -> int:
    """Cuántos mensajes del agrónomo tiene la conversación."""
    total = db.scalar(
        select(func.count())
        .select_from(ConsultationMessage)
        .where(
            ConsultationMessage.consultation_id == consultation_id,
            ConsultationMessage.author_role == "agronomist",
        )
    )
    return int(total or 0)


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


def count_by_status(db: Session) -> dict[str, int]:
    """Consultas agrupadas por estado."""
    rows = db.execute(select(Consultation.status, func.count()).group_by(Consultation.status)).all()
    return {status: total for status, total in rows}


def count_model_correctness(db: Session) -> tuple[int, int]:
    """Devuelve `(correctas, resueltas)` según `model_was_correct`.

    Solo cuentan las consultas resueltas con respuesta del agrónomo.
    """
    rows = db.execute(
        select(Consultation.model_was_correct, func.count())
        .where(Consultation.model_was_correct.is_not(None))
        .group_by(Consultation.model_was_correct)
    ).all()
    correct = sum(count for is_correct, count in rows if is_correct)
    resolved = sum(count for _, count in rows)
    return correct, resolved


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
