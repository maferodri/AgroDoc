"""Endpoints HTTP del módulo consultations.

Contrato: `docs/openapi.yaml` (`/consultations/*`).
"""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.features.auth.dependency import get_current_user
from app.features.auth.models import User
from app.features.consultations import service
from app.features.consultations.schemas import (
    ConsultationResponse,
    CreateConsultationRequest,
)
from app.shared.schemas import ModuleHealth

router = APIRouter(tags=["consultations"])


@router.get(
    "/consultations/health",
    response_model=ModuleHealth,
    summary="Estado del módulo consultations",
)
def module_health() -> ModuleHealth:
    return service.health()


@router.post(
    "/consultations",
    response_model=ConsultationResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Escalar manualmente un diagnóstico a consulta",
)
def create_consultation(
    payload: CreateConsultationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConsultationResponse:
    consultation = service.create_manual_consultation(
        db,
        requester=current_user,
        diagnosis_id=payload.diagnosis_id,
        message=payload.mensaje,
    )
    return ConsultationResponse.model_validate(consultation)


# Próximos endpoints del slice (ver contrato):
#   GET /consultations, GET/PATCH /consultations/{id}
#   GET/POST /consultations/{id}/messages
