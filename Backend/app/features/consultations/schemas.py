"""Contratos de entrada/salida del módulo consultations.

Espejo de `docs/openapi.yaml`:
- `DiagnosisSnapshot` → forma mínima del diagnóstico que este módulo copia.
- `CreateConsultationRequest` → body de `POST /consultations`.
- `ConsultationResponse` → respuesta de una consulta.
- `ConsultationListItem` / `ConsultationDetail` → bandeja y detalle (HU1).
- `CreateMessageRequest` / `ConsultationMessageResponse` → conversación.
"""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import Literal, Protocol

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.features.diagnosis.schemas import DiagnosisResponse

ConsultationStatus = Literal["open", "assigned", "answered", "closed", "cancelled"]

MESSAGE_MAX_LENGTH = 2000


class DiagnosisSnapshot(Protocol):
    """Lo que `consultations` lee de un diagnóstico para crear el caso.

    Es un `Protocol` y no el modelo de SQLAlchemy de `diagnosis` para no
    importar `models.py` de otro módulo (ver docs/arquitectura.md §4). El
    llamador pasa su instancia ORM directamente y aquí solo se acceden a estos
    atributos.
    """

    id: uuid.UUID
    image_path: str
    predicted_label: str
    confidence: Decimal


class CreateConsultationRequest(BaseModel):
    """Body de `POST /consultations` (HU3)."""

    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={
            "example": {
                "diagnosis_id": "22222222-2222-2222-2222-222222222222",
                "mensaje": "Las hojas tienen manchas amarillas, ¿qué puedo aplicar?",
            }
        },
    )

    diagnosis_id: uuid.UUID
    mensaje: str | None = Field(default=None, min_length=1, max_length=MESSAGE_MAX_LENGTH)


class ConsultationResponse(BaseModel):
    """Consulta tal como la recibe el cliente."""

    model_config = ConfigDict(
        from_attributes=True,
        json_schema_extra={
            "example": {
                "id": "11111111-1111-1111-1111-111111111111",
                "diagnosis_id": "22222222-2222-2222-2222-222222222222",
                "requester_id": "33333333-3333-3333-3333-333333333333",
                "agronomist_id": "44444444-4444-4444-4444-444444444444",
                "status": "assigned",
                "image_path": "diagnoses/demo.jpg",
                "model_label": "coffee_leaf_rust",
                "model_confidence": 0.42,
                "verified_label": None,
                "model_was_correct": None,
                "created_at": "2026-12-08T07:00:47Z",
            }
        },
    )

    id: uuid.UUID
    diagnosis_id: uuid.UUID
    requester_id: uuid.UUID
    agronomist_id: uuid.UUID | None
    status: ConsultationStatus
    image_path: str
    model_label: str
    model_confidence: float
    verified_label: str | None
    model_was_correct: bool | None
    created_at: datetime


class CropRef(BaseModel):
    """Tipo de cultivo y lote que la bandeja muestra al agrónomo."""

    crop_type: str
    lot: str


class ConsultationListItem(BaseModel):
    """Fila de la bandeja de pendientes (HU1)."""

    id: uuid.UUID
    requester_id: uuid.UUID
    # Nombre del agricultor solicitante (para mostrarlo en la bandeja).
    requester_name: str | None = None
    agronomist_id: uuid.UUID | None
    status: ConsultationStatus
    image_url: str
    model_label: str
    model_confidence: float
    confidence_percent: int
    created_at: datetime
    verified_label: str | None = None
    crop: CropRef | None = None


class ConsultationDetail(ConsultationResponse):
    """Detalle completo: consulta + cultivo + diagnóstico automático."""

    # Nombre del agricultor solicitante, para el panel del agrónomo.
    requester_name: str | None = None
    confidence_percent: int
    updated_at: datetime
    crop: CropRef | None = None
    diagnosis: DiagnosisResponse | None = None


class CreateMessageRequest(BaseModel):
    """Body de `POST /consultations/{id}/messages`."""

    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={
            "example": {"body": "Le sugiero aplicar fungicida a base de cobre en el follaje."}
        },
    )

    body: str = Field(min_length=1, max_length=MESSAGE_MAX_LENGTH)


class ConsultationMessageResponse(BaseModel):
    """Mensaje de la conversación tal como lo recibe el cliente."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    consultation_id: uuid.UUID
    author_id: uuid.UUID
    author_role: Literal["farmer", "agronomist"]
    body: str
    created_at: datetime


class ResolveConsultationRequest(BaseModel):
    """Body de `PATCH /consultations/{id}` (HU5)."""

    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={
            "example": {
                "status": "closed",
                "verified_label": "coffee_leaf_rust",
                "model_was_correct": True,
            }
        },
    )

    status: Literal["closed"]
    verified_label: str = Field(min_length=1, max_length=255)
    model_was_correct: bool

    @field_validator("verified_label")
    @classmethod
    def _trim_verified_label(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("La etiqueta verificada no puede estar vacía.")
        return value
