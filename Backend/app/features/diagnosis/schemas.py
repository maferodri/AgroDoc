"""Esquemas de salida del módulo diagnosis.

No hay esquemas de entrada todavía: el `POST /diagnoses` (imagen + crop_id) y
el resto de endpoints se implementarán aparte. Aquí solo se define la forma de
la respuesta del detalle de diagnóstico con sus tratamientos ya ordenados.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class TreatmentResponse(BaseModel):
    """Tratamiento tal como se expone al frontend."""

    id: UUID
    treatment_type: str
    title: str
    description: str | None = None
    recommendation: str
    dose: str | None = None
    priority: str


class PestResponse(BaseModel):
    """Entrada del catálogo de plagas (sin tratamientos)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    model_label: str
    common_name: str
    category: str
    symptoms: str


class PestDetailResponse(PestResponse):
    """Plaga con sus tratamientos curativos y sus prevenciones separadas."""

    treatments: list[TreatmentResponse]
    preventions: list[TreatmentResponse] = []


class DiagnosisResponse(BaseModel):
    """Detalle de un diagnóstico, incluidos sus tratamientos ordenados por prioridad."""

    id: UUID
    user_id: UUID
    crop_id: UUID | None = None
    image_path: str
    model_version: str
    predicted_label: str
    pest_id: int | None = None
    pest_common_name: str | None = None
    confidence: float
    threshold_used: float
    low_confidence: bool
    confidence_percent: int = 0
    top_k: list[dict] | None = None
    consultation_id: UUID | None = None
    created_at: datetime
    treatments: list[TreatmentResponse]
    preventions: list[TreatmentResponse] = []


class DiagnosisListItem(BaseModel):
    """Fila del historial de diagnósticos (sin tratamientos ni top_k)."""

    id: UUID
    crop_id: UUID | None = None
    pest_common_name: str | None = None
    confidence_percent: int
    image_url: str
    created_at: datetime
