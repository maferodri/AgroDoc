"""Acceso a datos del módulo diagnosis.

Único archivo del slice que escribe SQL. No decide reglas de negocio, no lanza
errores HTTP y no conoce los schemas: recibe valores y devuelve objetos.

Contrato con el `service`:
- Buscar y no encontrar devuelve `None`, no una excepción: decidir qué
  responder es trabajo del service.
- Se usa `flush()`, nunca `commit()`: la transacción la cierra el service.
"""

import uuid
from datetime import date
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.features.diagnosis.models import Diagnosis, Pest, PestCrop


def get_diagnosis_for_user(
    db: Session,
    *,
    diagnosis_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Diagnosis | None:
    """Diagnóstico del usuario, con su plaga y tratamientos precargados.

    Se filtra por `user_id` para que cada usuario solo vea sus propios
    diagnósticos. `selectinload` evita consultas N+1 al leer los tratamientos.
    Devuelve `None` si no existe o no pertenece al usuario.
    """
    return db.scalar(
        select(Diagnosis)
        .options(selectinload(Diagnosis.pest).selectinload(Pest.treatments))
        .where(Diagnosis.id == diagnosis_id, Diagnosis.user_id == user_id)
    )


def get_diagnosis_by_id(db: Session, *, diagnosis_id: uuid.UUID) -> Diagnosis | None:
    """Diagnóstico por id, sin filtro de dueño.

    # TODO(pruebas): eliminar cuando se restaure la autenticación del endpoint.
    """
    return db.scalar(
        select(Diagnosis)
        .options(selectinload(Diagnosis.pest).selectinload(Pest.treatments))
        .where(Diagnosis.id == diagnosis_id)
    )


def get_pest_by_model_label(db: Session, *, model_label: str) -> Pest | None:
    """Plaga cuya clase coincide con la etiqueta que devuelve el modelo. `None` si no existe."""
    return db.scalar(select(Pest).where(Pest.model_label == model_label))


def list_pests(db: Session, *, crop_type_code: str | None = None) -> list[Pest]:
    """Catálogo de plagas, opcionalmente filtrado por tipo de cultivo.

    Orden estable por nombre común para que el selector del cliente no cambie
    entre llamadas.
    """
    query = select(Pest)
    if crop_type_code is not None:
        query = query.join(PestCrop).where(PestCrop.crop_type_code == crop_type_code)
    query = query.order_by(Pest.common_name, Pest.id)
    return list(db.scalars(query))


def get_pest(db: Session, *, pest_id: int) -> Pest | None:
    """Plaga con sus tratamientos precargados. `None` si no existe."""
    return db.scalar(select(Pest).options(selectinload(Pest.treatments)).where(Pest.id == pest_id))


def count_diagnoses_by_day(db: Session, *, since: date) -> dict[date, int]:
    """Diagnósticos agrupados por día desde `since` (inclusive)."""
    rows = db.execute(
        select(func.date(Diagnosis.created_at), func.count())
        .where(func.date(Diagnosis.created_at) >= since)
        .group_by(func.date(Diagnosis.created_at))
    ).all()
    return {day: total for day, total in rows}


def count_low_confidence(db: Session) -> tuple[int, int]:
    """Devuelve `(total, baja_confianza)` de todos los diagnósticos."""
    rows = db.execute(
        select(Diagnosis.low_confidence, func.count()).group_by(Diagnosis.low_confidence)
    ).all()
    total = 0
    low = 0
    for is_low, count in rows:
        total += count
        if is_low:
            low += count
    return total, low


def create_diagnosis(
    db: Session,
    *,
    user_id: uuid.UUID,
    crop_id: uuid.UUID,
    image_path: str,
    model_version: str,
    predicted_label: str,
    pest_id: int | None,
    confidence: Decimal,
    threshold_used: Decimal,
    top_k: list[dict] | None,
) -> Diagnosis:
    """Inserta un diagnóstico. Hace `flush`, no `commit` (lo cierra el service)."""
    diagnosis = Diagnosis(
        user_id=user_id,
        crop_id=crop_id,
        image_path=image_path,
        model_version=model_version,
        predicted_label=predicted_label,
        pest_id=pest_id,
        confidence=confidence,
        threshold_used=threshold_used,
        top_k=top_k,
    )
    db.add(diagnosis)
    db.flush()
    return diagnosis


def list_diagnoses_for_user(
    db: Session,
    *,
    user_id: uuid.UUID,
    crop_id: uuid.UUID | None = None,
) -> list[Diagnosis]:
    """Historial de diagnósticos del usuario, opcionalmente filtrado por cultivo.

    Orden estable: más recientes primero. Precarga la plaga para leer su nombre
    común sin consultas N+1.
    """
    query = (
        select(Diagnosis).options(selectinload(Diagnosis.pest)).where(Diagnosis.user_id == user_id)
    )
    if crop_id is not None:
        query = query.where(Diagnosis.crop_id == crop_id)
    query = query.order_by(Diagnosis.created_at.desc(), Diagnosis.id.desc())
    return list(db.scalars(query))


def set_consultation_id(
    db: Session,
    *,
    diagnosis_id: uuid.UUID,
    consultation_id: uuid.UUID,
) -> Diagnosis | None:
    """Vincula un diagnóstico a su consulta escalada. Hace `flush`, no `commit`.

    Devuelve `None` si el diagnóstico no existe.
    """
    diagnosis = db.get(Diagnosis, diagnosis_id)
    if diagnosis is None:
        return None
    diagnosis.consultation_id = consultation_id
    db.flush()
    return diagnosis
