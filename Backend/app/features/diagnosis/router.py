"""Endpoints HTTP del módulo diagnosis.

Contrato: `docs/openapi.yaml` (`/diagnoses/*`, `/pests/*`).
"""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.features.auth.dependency import get_current_user
from app.features.auth.models import User
from app.features.crops import service as crops_service
from app.features.diagnosis import service
from app.features.diagnosis.schemas import (
    DiagnosisListItem,
    DiagnosisResponse,
    PestDetailResponse,
    PestResponse,
)
from app.shared.schemas import ModuleHealth

router = APIRouter(tags=["diagnosis"])


@router.get(
    "/diagnoses/health",
    response_model=ModuleHealth,
    summary="Estado del módulo diagnosis",
)
def module_health() -> ModuleHealth:
    return service.health()


@router.post(
    "/diagnoses",
    response_model=DiagnosisResponse,
    status_code=201,
    summary="Diagnosticar foto de un cultivo (Inferencia + Guardado)",
)
async def create_diagnosis(
    crop_id: Annotated[uuid.UUID, Form()],
    image: Annotated[UploadFile, File()],
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DiagnosisResponse:
    # Valida que el cultivo pertenezca al usuario (vía crops.service, no su repo).
    if crops_service.get_crop_for_user(db, crop_id=crop_id, user_id=user.id) is None:
        raise NotFoundError("Cultivo no encontrado.")

    image_bytes = await image.read()
    return service.create_diagnosis(
        db,
        user_id=user.id,
        crop_id=crop_id,
        image_bytes=image_bytes,
        content_type=image.content_type,
    )


@router.get(
    "/diagnoses",
    response_model=list[DiagnosisListItem],
    summary="Listar diagnósticos del usuario autenticado",
)
def list_diagnoses(
    crop_id: uuid.UUID | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DiagnosisListItem]:
    return service.list_diagnoses(db, user_id=user.id, crop_id=crop_id)


@router.get(
    "/diagnoses/{id}",
    response_model=DiagnosisResponse,
    summary="Obtener un diagnóstico por ID",
)
def get_diagnosis(
    id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DiagnosisResponse:
    return service.get_diagnosis(db, user_id=user.id, diagnosis_id=id)


# Próximos endpoints del slice (ver contrato):
#   GET /pests, GET /pests/{id}


@router.get(
    "/pests",
    response_model=list[PestResponse],
    summary="Listar catálogo de plagas",
)
def list_pests(
    crop_type_code: str | None = None,
    db: Session = Depends(get_db),
) -> list[PestResponse]:
    # Catálogo público: el frontend lo consulta sin token.
    return service.list_pests(db, crop_type_code=crop_type_code)


@router.get(
    "/pests/{id}",
    response_model=PestDetailResponse,
    summary="Detalle de plaga con sus tratamientos",
)
def get_pest(
    id: int,
    db: Session = Depends(get_db),
) -> PestDetailResponse:
    return service.get_pest_detail(db, pest_id=id)
