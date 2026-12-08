"""Casos de uso del módulo diagnosis.

Orquesta el flujo: valida el cultivo con `crops.service`, pide la inferencia a
`detection.service`, guarda el diagnóstico y, si la confianza es baja, delega
la escalación a `consultations.service` (todo en proceso).

Reglas del slice:
- Solo este módulo lee y escribe `diagnoses`, `pests`, `pest_crops` y
  `treatments`.
- No importa modelos de otros módulos: usa sus funciones de servicio.
"""

import uuid
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from typing import TYPE_CHECKING, cast

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import NotFoundError
from app.features.diagnosis import repository, storage
from app.features.diagnosis.models import Diagnosis, Pest, Treatment
from app.features.diagnosis.schemas import (
    DiagnosisListItem,
    DiagnosisResponse,
    PestDetailResponse,
    PestResponse,
    TreatmentResponse,
)
from app.shared.schemas import ModuleHealth

if TYPE_CHECKING:  # pragma: no cover - solo para anotaciones
    from app.features.consultations.schemas import DiagnosisSnapshot

MODULE = "diagnosis"

# Orden de aplicación de un tratamiento: el número menor se lista primero.
TREATMENT_PRIORITY_ORDER = {"alta": 0, "media": 1, "baja": 2}

# `treatment_type` que corresponde a prevención (Bloque 5); se separa de los
# tratamientos curativos en la respuesta.
PREVENTION_TYPE = "prevencion"


def health() -> ModuleHealth:
    return ModuleHealth(module=MODULE)


def _sorted_treatments(treatments: list[Treatment]) -> list[Treatment]:
    """Ordena por prioridad (alta → media → baja) y desempata por título."""
    return sorted(
        treatments,
        key=lambda treatment: (
            TREATMENT_PRIORITY_ORDER.get(treatment.priority, 99),
            treatment.title.lower(),
        ),
    )


def _to_treatment_response(treatment: Treatment) -> TreatmentResponse:
    return TreatmentResponse(
        id=treatment.id,
        treatment_type=treatment.treatment_type,
        title=treatment.title,
        description=treatment.description,
        recommendation=treatment.recommendation,
        dose=treatment.dose,
        priority=treatment.priority,
    )


def _split_treatments(treatments: list[Treatment]) -> tuple[list[Treatment], list[Treatment]]:
    """Separa curativos de prevenciones (por `treatment_type`)."""
    curatives = [t for t in treatments if t.treatment_type != PREVENTION_TYPE]
    preventions = [t for t in treatments if t.treatment_type == PREVENTION_TYPE]
    return curatives, preventions


def _confidence_percent(confidence: Decimal) -> int:
    """Confianza como porcentaje entero, acotada a [0, 100]."""
    return max(0, min(100, round(float(confidence) * 100)))


def _to_diagnosis_response(diagnosis: Diagnosis) -> DiagnosisResponse:
    """Convierte un `Diagnosis` ORM (con su plaga y tratamientos) en la respuesta."""
    treatments: list[Treatment] = diagnosis.pest.treatments if diagnosis.pest else []
    curatives, preventions = _split_treatments(treatments)

    return DiagnosisResponse(
        id=diagnosis.id,
        user_id=diagnosis.user_id,
        crop_id=diagnosis.crop_id,
        image_path=diagnosis.image_path,
        model_version=diagnosis.model_version,
        predicted_label=diagnosis.predicted_label,
        pest_id=diagnosis.pest_id,
        pest_common_name=diagnosis.pest.common_name if diagnosis.pest else None,
        confidence=float(diagnosis.confidence),
        threshold_used=float(diagnosis.threshold_used),
        low_confidence=diagnosis.low_confidence,
        confidence_percent=_confidence_percent(diagnosis.confidence),
        top_k=diagnosis.top_k,
        consultation_id=diagnosis.consultation_id,
        created_at=diagnosis.created_at,
        treatments=[_to_treatment_response(t) for t in _sorted_treatments(curatives)],
        preventions=[_to_treatment_response(t) for t in _sorted_treatments(preventions)],
    )


def _to_list_item(diagnosis: Diagnosis) -> DiagnosisListItem:
    return DiagnosisListItem(
        id=diagnosis.id,
        crop_id=diagnosis.crop_id,
        pest_common_name=diagnosis.pest.common_name if diagnosis.pest else None,
        confidence_percent=_confidence_percent(diagnosis.confidence),
        image_url=diagnosis.image_path,
        created_at=diagnosis.created_at,
    )


def create_diagnosis(
    db: Session,
    *,
    user_id: uuid.UUID,
    crop_id: uuid.UUID,
    image_bytes: bytes,
    content_type: str | None,
) -> DiagnosisResponse:
    """Crea un diagnóstico a partir de la imagen de un cultivo del usuario.

    Ordena el flujo:
    1. Guarda la imagen (valida tipo/tamaño) en `storage`.
    2. Pide la inferencia a `detection.service`.
    3. Busca la plaga por `model_label` (clase exacta del ONNX).
    4. Persiste el `Diagnosis` con `threshold_used = settings.confidence_threshold`.
    5. Si la confianza es baja, escala a `consultations.service` y vincula la consulta.

    El `crop_id` ya viene validado como propiedad del usuario por el router (o el
    llamador) mediante `crops.service`.
    """
    from app.features.detection import service as detection_service

    image_path = storage.save_diagnosis_image(image_bytes, content_type=content_type)

    prediction = detection_service.predict(image_bytes)

    pest = repository.get_pest_by_model_label(db, model_label=prediction.label)
    pest_id = pest.id if pest else None

    diagnosis = repository.create_diagnosis(
        db,
        user_id=user_id,
        crop_id=crop_id,
        image_path=image_path,
        model_version=prediction.model_version,
        predicted_label=prediction.label,
        pest_id=pest_id,
        confidence=Decimal(str(prediction.confidence)),
        threshold_used=Decimal(str(settings.confidence_threshold)),
        top_k=[item.model_dump() for item in prediction.top_k],
    )

    # Confianza baja: escalar a un agrónomo. Se llama tras el `flush` del
    # diagnóstico (misma transacción), y `create_consultation` copia sus campos.
    if diagnosis.low_confidence:
        from app.features.consultations import service as consultations_service

        consultation = consultations_service.create_consultation(
            db,
            # El ORM expone los mismos atributos que el protocolo, pero mypy no
            # puede verificarlo por los descriptores `Mapped[...]`.
            diagnosis=cast("DiagnosisSnapshot", diagnosis),
            requester_id=user_id,
        )
        repository.set_consultation_id(
            db,
            diagnosis_id=diagnosis.id,
            consultation_id=consultation.id,
        )

    db.commit()
    # Volvemos a leer con la plaga precargada para armar la respuesta completa.
    return get_diagnosis(db, user_id=user_id, diagnosis_id=diagnosis.id)


def get_diagnosis(db: Session, *, user_id: uuid.UUID, diagnosis_id: uuid.UUID) -> DiagnosisResponse:
    """Detalle de un diagnóstico del usuario, con sus tratamientos ordenados.

    Lanza `NotFoundError` si no existe o no pertenece al usuario (sin distinguir
    entre ambos casos para no filtrar qué diagnósticos existen).
    """
    diagnosis = repository.get_diagnosis_for_user(
        db,
        diagnosis_id=diagnosis_id,
        user_id=user_id,
    )
    if diagnosis is None:
        raise NotFoundError("Diagnóstico no encontrado.")
    return _to_diagnosis_response(diagnosis)


def list_diagnoses(
    db: Session,
    *,
    user_id: uuid.UUID,
    crop_id: uuid.UUID | None = None,
) -> list[DiagnosisListItem]:
    """Historial de diagnósticos del usuario (más recientes primero)."""
    diagnoses = repository.list_diagnoses_for_user(
        db,
        user_id=user_id,
        crop_id=crop_id,
    )
    return [_to_list_item(diagnosis) for diagnosis in diagnoses]


DIAGNOSIS_METRICS_DAYS = 14


def diagnoses_by_day(
    db: Session,
    *,
    days: int = DIAGNOSIS_METRICS_DAYS,
    today: date | None = None,
) -> list[tuple[date, int]]:
    """Diagnósticos por día de los últimos `days`, rellenando con 0."""
    end = today or datetime.now(UTC).date()
    start = end - timedelta(days=days - 1)
    counts = repository.count_diagnoses_by_day(db, since=start)
    return [
        (start + timedelta(days=offset), counts.get(start + timedelta(days=offset), 0))
        for offset in range(days)
    ]


def low_confidence_ratio(db: Session) -> float:
    """Proporción (0–1) de diagnósticos con baja confianza."""
    total, low = repository.count_low_confidence(db)
    return low / total if total else 0.0


def _to_pest_response(pest: Pest) -> PestResponse:
    # El modelo permite nulos, pero el contrato y el frontend esperan strings.
    return PestResponse(
        id=pest.id,
        code=pest.code,
        model_label=pest.model_label,
        common_name=pest.common_name,
        category=pest.category or "",
        symptoms=pest.symptoms or "",
    )


def list_pests(
    db: Session,
    *,
    crop_type_code: str | None = None,
) -> list[PestResponse]:
    """Catálogo de plagas, opcionalmente filtrado por tipo de cultivo."""
    pests = repository.list_pests(db, crop_type_code=crop_type_code)
    return [_to_pest_response(pest) for pest in pests]


def get_pest_detail(db: Session, *, pest_id: int) -> PestDetailResponse:
    """Detalle de una plaga con tratamientos curativos y prevenciones separados.

    Ambos grupos se ordenan por prioridad (alta → media → baja). Lanza
    `NotFoundError` si la plaga no existe.
    """
    pest = repository.get_pest(db, pest_id=pest_id)
    if pest is None:
        raise NotFoundError("Plaga no encontrada.")

    curatives, preventions = _split_treatments(pest.treatments)
    base = _to_pest_response(pest)
    return PestDetailResponse(
        **base.model_dump(),
        treatments=[_to_treatment_response(t) for t in _sorted_treatments(curatives)],
        preventions=[_to_treatment_response(t) for t in _sorted_treatments(preventions)],
    )


def set_consultation_id(
    db: Session,
    *,
    diagnosis_id: uuid.UUID,
    consultation_id: uuid.UUID,
) -> None:
    """Vincula un diagnóstico a su consulta escalada (la usa `consultations`)."""
    repository.set_consultation_id(
        db,
        diagnosis_id=diagnosis_id,
        consultation_id=consultation_id,
    )
