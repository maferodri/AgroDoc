"""Endpoints HTTP del módulo crops.

Contrato: `docs/openapi.yaml` (`/crops`, `/crop-types`, `/farms`).
"""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Body, Depends, HTTPException, Query
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.features.auth.dependency import get_current_user
from app.features.auth.models import User
from app.features.crops import service
from app.features.crops.schemas import (
    CreateCropRequest,
    CropResponse,
    CropTypeResponse,
    UpdateCropRequest,
)
from app.shared.schemas import ModuleHealth

router = APIRouter(tags=["crops"])


@router.get("/crops/health", response_model=ModuleHealth, summary="Estado del módulo crops")
def module_health() -> ModuleHealth:
    return service.health()


@router.get(
    "/crop-types",
    response_model=list[CropTypeResponse],
    summary="Listar catálogo de tipos de cultivo",
)
def list_crop_types(
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> list[CropTypeResponse]:
    return service.list_crop_types(db)


@router.get(
    "/crops",
    response_model=list[CropResponse],
    summary="Listar cultivos del usuario autenticado",
)
def list_crops(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    farm_id: Annotated[UUID | None, Query()] = None,
    status: Annotated[str | None, Query(pattern="^(active|harvested|discarded)$")] = None,
) -> list[CropResponse]:
    return service.list_crops(db, user=user, farm_id=farm_id, status=status)


@router.post(
    "/crops",
    response_model=CropResponse,
    status_code=201,
    summary="Registrar nuevo cultivo",
)
def create_crop(
    payload: CreateCropRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CropResponse:
    return service.create_crop(db, user=user, payload=payload)


@router.get(
    "/crops/{id}",
    response_model=CropResponse,
    summary="Obtener detalle de un cultivo",
)
def get_crop(
    id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CropResponse:
    return service.get_crop(db, crop_id=id, user=user)


@router.patch(
    "/crops/{id}",
    response_model=CropResponse,
    summary="Editar un cultivo",
)
def update_crop(
    id: UUID,
    payload: Annotated[dict, Body()],
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CropResponse:
    # Se valida aquí para devolver 422, como exige el contrato, sin cambiar el
    # handler global de validación (que responde 400).
    try:
        parsed = UpdateCropRequest.model_validate(payload)
    except ValidationError as exc:
        raise HTTPException(
            status_code=422,
            detail=exc.errors(include_url=False, include_context=False),
        ) from exc
    return service.update_crop(db, crop_id=id, user=user, payload=parsed)


@router.delete(
    "/crops/{id}",
    status_code=204,
    summary="Eliminar (lógicamente) un cultivo",
)
def delete_crop(
    id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    service.delete_crop(db, crop_id=id, user=user)


# Próximos endpoints del slice (ver contrato):
#   GET/POST /crops/{id}/events, GET/POST /farms
