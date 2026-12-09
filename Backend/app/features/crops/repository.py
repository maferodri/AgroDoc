"""Acceso a datos del módulo crops.

Único archivo del slice que escribe SQL. No decide reglas de negocio, no lanza
errores HTTP y no conoce los schemas: recibe valores y devuelve objetos.

Contrato con el `service` (igual que en el módulo `auth`):
- Se usa `flush()`, nunca `commit()`: la transacción la cierra el service.
- Buscar y no encontrar devuelve `None`, no una excepción.
"""

import uuid
from datetime import date
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.features.crops.models import SUPPORTED_CROP_TYPE_CODES, Crop, CropType


def get_crop_for_user(
    db: Session,
    *,
    crop_id: uuid.UUID,
    owner_id: uuid.UUID,
) -> Crop | None:
    """Cultivo de un usuario por id. `None` si no existe o no es del dueño."""
    return db.scalar(select(Crop).where(Crop.id == crop_id, Crop.owner_id == owner_id))


def get_crop_type(db: Session, *, crop_type_id: int) -> CropType | None:
    """Tipo de cultivo (variedad) por id. `None` si no existe."""
    return db.get(CropType, crop_type_id)


def list_crop_types(db: Session) -> list[CropType]:
    """Tipos de cultivo soportados, ordenados por nombre visible.

    El catálogo completo puede tener más filas, pero el cliente solo admite los
    códigos de `SUPPORTED_CROP_TYPE_CODES`.
    """
    query = (
        select(CropType)
        .where(CropType.code.in_(SUPPORTED_CROP_TYPE_CODES))
        .order_by(CropType.name_es)
    )
    return list(db.scalars(query))


def create_crop(
    db: Session,
    *,
    owner_id: uuid.UUID,
    farm_id: uuid.UUID | None,
    crop_type_id: int,
    name: str,
    latitude: Decimal,
    longitude: Decimal,
    planted_on: date | None,
    growth_stage: str | None,
) -> Crop:
    """Inserta un cultivo. Hace `flush`, no `commit`.

    El `flush` es necesario: `id` y `created_at`/`updated_at` los genera
    Postgres, y hasta que sale el INSERT no existen en el objeto.
    """
    crop = Crop(
        owner_id=owner_id,
        farm_id=farm_id,
        crop_type_id=crop_type_id,
        name=name,
        latitude=latitude,
        longitude=longitude,
        planted_on=planted_on,
        growth_stage=growth_stage,
    )
    db.add(crop)
    db.flush()
    return crop


def list_crops(
    db: Session,
    *,
    owner_id: uuid.UUID,
    farm_id: uuid.UUID | None = None,
    status: str | None = None,
) -> list[Crop]:
    """Cultivos del usuario, opcionalmente filtrados por finca y estado.

    Orden estable para el dashboard: más recientes primero.
    """
    query = select(Crop).where(Crop.owner_id == owner_id)
    if farm_id is not None:
        query = query.where(Crop.farm_id == farm_id)
    if status is not None:
        query = query.where(Crop.status == status)
    else:
        # El borrado es lógico: por defecto no se listan los descartados.
        query = query.where(Crop.status != "discarded")
    query = query.order_by(Crop.created_at.desc())
    return list(db.scalars(query))


def update_crop(
    db: Session,
    *,
    crop: Crop,
    changes: dict[str, object],
) -> Crop:
    """Aplica solo los campos enviados. Hace `flush`, no `commit`."""
    for field, value in changes.items():
        setattr(crop, field, value)
    db.flush()
    return crop
