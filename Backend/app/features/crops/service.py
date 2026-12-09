"""Casos de uso del módulo crops: fincas, cultivos e historial.

Reglas del slice:
- Solo este módulo lee y escribe `farms`, `crops`, `crop_types` y `crop_events`.
- Cuando otro módulo necesita validar que un cultivo pertenece a un usuario,
  llama a una función pública de este archivo (no a su repositorio).

Regla de negocio clave de esta versión:
- La **ubicación por coordenadas** (`latitude`/`longitude`) es **inmutable** una
  vez creado el cultivo. No se expone ningún endpoint de actualización que la
  modifique, y el schema de creación es el único que la acepta. Si en el futuro
  se añade un `PATCH`, ese schema NO debe incluir `latitude` ni `longitude`.
"""

import uuid
from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.features.auth.models import User
from app.features.crops import repository
from app.features.crops.models import Farm
from app.features.crops.schemas import (
    CreateCropRequest,
    CropResponse,
    CropTypeResponse,
    UpdateCropRequest,
)
from app.shared.schemas import ModuleHealth

MODULE = "crops"


def health() -> ModuleHealth:
    return ModuleHealth(module=MODULE)


def _crop_to_response(crop) -> CropResponse:
    """Convierte un `Crop` ORM en el schema de salida.

    `latitude` y `longitude` son `Decimal` en el modelo; se convierten a `float`
    para que la respuesta JSON sea un número simple.
    """
    data = {
        "id": crop.id,
        "owner_id": crop.owner_id,
        "farm_id": crop.farm_id,
        "crop_type_id": crop.crop_type_id,
        "name": crop.name,
        "planted_on": crop.planted_on,
        "growth_stage": crop.growth_stage,
        "status": crop.status,
        "latitude": float(crop.latitude),
        "longitude": float(crop.longitude),
        "created_at": crop.created_at,
        "updated_at": crop.updated_at,
    }
    return CropResponse.model_validate(data)


def list_crop_types(db: Session) -> list[CropTypeResponse]:
    """Variedades soportadas (café, maíz y frijol) para poblar selectores."""
    crop_types = repository.list_crop_types(db)
    return [CropTypeResponse.model_validate(crop_type) for crop_type in crop_types]


def create_crop(
    db: Session,
    *,
    user: User,
    payload: CreateCropRequest,
) -> CropResponse:
    """Registra un cultivo asociado al agricultor autenticado.

    Validaciones de negocio:
    - Si se indica `farm_id`, la finca debe existir y pertenecer al usuario.
    - La variedad (`crop_type_id`) debe existir en el catálogo.
    Se guardan las coordenadas (inmutables) y se hace `commit`.
    """
    if payload.farm_id is not None:
        farm = db.get(Farm, payload.farm_id)
        if farm is None:
            raise NotFoundError("Finca no encontrada.")
        if farm.owner_id != user.id:
            raise NotFoundError("Finca no encontrada.")

    if repository.get_crop_type(db, crop_type_id=payload.crop_type_id) is None:
        raise NotFoundError("Tipo de cultivo no encontrado.")

    crop = repository.create_crop(
        db,
        owner_id=user.id,
        farm_id=payload.farm_id,
        crop_type_id=payload.crop_type_id,
        name=payload.name,
        latitude=Decimal(str(payload.latitude)),
        longitude=Decimal(str(payload.longitude)),
        planted_on=payload.planted_on,
        growth_stage=payload.growth_stage,
    )
    db.commit()
    return _crop_to_response(crop)


def list_crops(
    db: Session,
    *,
    user: User,
    farm_id: uuid.UUID | None = None,
    status: str | None = None,
) -> list[CropResponse]:
    """Cultivos del usuario para el dashboard, con filtros opcionales.

    Sin `status`, excluye los cultivos con borrado lógico (`discarded`).
    """
    crops = repository.list_crops(
        db,
        owner_id=user.id,
        farm_id=farm_id,
        status=status,
    )
    return [_crop_to_response(crop) for crop in crops]


def get_crop_for_user(
    db: Session,
    *,
    crop_id: uuid.UUID,
    user_id: uuid.UUID,
) -> CropResponse | None:
    """Cultivo del usuario por id. `None` si no existe o no es del dueño.

    Es la API pública que consume `diagnosis` (y más adelante `consultations`)
    para validar la propiedad de un cultivo sin importar el repositorio del
    módulo `crops`.
    """
    crop = repository.get_crop_for_user(db, crop_id=crop_id, owner_id=user_id)
    if crop is None:
        return None
    return _crop_to_response(crop)


def get_crop(
    db: Session,
    *,
    crop_id: uuid.UUID,
    user: User,
) -> CropResponse:
    """Detalle de un cultivo del usuario autenticado.

    Lanza `NotFoundError` tanto si el cultivo no existe como si pertenece a otro
    usuario, para no filtrar qué cultivos hay registrados.
    """
    crop = repository.get_crop_for_user(db, crop_id=crop_id, owner_id=user.id)
    if crop is None:
        raise NotFoundError("Cultivo no encontrado.")
    return _crop_to_response(crop)


def update_crop(
    db: Session,
    *,
    crop_id: uuid.UUID,
    user: User,
    payload: UpdateCropRequest,
) -> CropResponse:
    """Edita variedad, estado o etapa de un cultivo del usuario.

    La ubicación no se puede cambiar: `UpdateCropRequest` no la expone.
    """
    crop = repository.get_crop_for_user(db, crop_id=crop_id, owner_id=user.id)
    if crop is None:
        raise NotFoundError("Cultivo no encontrado.")

    changes = payload.model_dump(exclude_unset=True)
    if "crop_type_id" in changes:
        crop_type_id = payload.crop_type_id
        if crop_type_id is None or repository.get_crop_type(db, crop_type_id=crop_type_id) is None:
            raise NotFoundError("Tipo de cultivo no encontrado.")

    repository.update_crop(db, crop=crop, changes=changes)
    db.commit()
    return _crop_to_response(crop)


def delete_crop(
    db: Session,
    *,
    crop_id: uuid.UUID,
    user: User,
) -> None:
    """Borrado lógico: marca el cultivo como `discarded`."""
    crop = repository.get_crop_for_user(db, crop_id=crop_id, owner_id=user.id)
    if crop is None:
        raise NotFoundError("Cultivo no encontrado.")

    repository.update_crop(db, crop=crop, changes={"status": "discarded"})
    db.commit()
