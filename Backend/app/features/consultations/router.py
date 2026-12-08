"""Endpoints HTTP del módulo consultations.

Contrato: `docs/openapi.yaml` (`/consultations/*`).
"""

import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query
from fastapi import status as http_status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.features.auth.dependency import get_current_user
from app.features.auth.models import User
from app.features.consultations import service
from app.features.consultations.schemas import (
    ConsultationDetail,
    ConsultationListItem,
    ConsultationMessageResponse,
    ConsultationResponse,
    ConsultationStatus,
    CreateConsultationRequest,
    CreateMessageRequest,
    ResolveConsultationRequest,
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


@router.get(
    "/consultations",
    response_model=list[ConsultationListItem],
    summary="Bandeja de consultas (HU1)",
)
def list_consultations(
    status: ConsultationStatus | None = None,
    assigned_to_me: bool = False,
    sort: Literal["oldest", "urgency"] = "oldest",
    limit: Annotated[int | None, Query(ge=1, le=100)] = None,
    offset: Annotated[int, Query(ge=0)] = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ConsultationListItem]:
    return service.list_consultations(
        db,
        actor=current_user,
        status=status,
        assigned_to_me=assigned_to_me,
        sort=sort,
        limit=limit,
        offset=offset,
    )


@router.post(
    "/consultations",
    response_model=ConsultationResponse,
    status_code=http_status.HTTP_201_CREATED,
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


@router.get(
    "/consultations/{id}",
    response_model=ConsultationDetail,
    summary="Detalle de una consulta (HU1)",
)
def get_consultation_detail(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConsultationDetail:
    return service.get_consultation_detail(db, actor=current_user, consultation_id=id)


@router.patch(
    "/consultations/{id}",
    response_model=ConsultationResponse,
    summary="Marcar consulta como resuelta (HU5)",
)
def resolve_consultation(
    id: uuid.UUID,
    payload: ResolveConsultationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConsultationResponse:
    consultation = service.resolve_consultation(
        db,
        actor=current_user,
        consultation_id=id,
        payload=payload,
    )
    return ConsultationResponse.model_validate(consultation)


@router.get(
    "/consultations/{id}/messages",
    response_model=list[ConsultationMessageResponse],
    summary="Mensajes de la consulta",
)
def list_messages(
    id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ConsultationMessageResponse]:
    messages = service.list_messages(db, actor=current_user, consultation_id=id)
    return [ConsultationMessageResponse.model_validate(message) for message in messages]


@router.post(
    "/consultations/{id}/messages",
    response_model=ConsultationMessageResponse,
    status_code=http_status.HTTP_201_CREATED,
    summary="Enviar mensaje en la consulta",
)
def post_message(
    id: uuid.UUID,
    payload: CreateMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConsultationMessageResponse:
    message = service.post_message(
        db,
        actor=current_user,
        consultation_id=id,
        body=payload.body,
    )
    return ConsultationMessageResponse.model_validate(message)


# Próximo endpoint del slice (ver contrato):
#   GET /consultations con paginación e historial (Bloque 6)
