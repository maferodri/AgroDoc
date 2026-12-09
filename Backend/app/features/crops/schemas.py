"""Esquemas Pydantic del módulo crops — contrato HTTP de `docs/openapi.yaml`.

Cubre la gestión de cultivos (`POST /crops`, `GET /crops`):
- `CreateCropRequest` → lo que ENVÍA el cliente al registrar un cultivo.
- `CropResponse`    → lo que RECIBE el cliente (representación pública).

Reglas de validación/sanitización:
- El lote (`name`) se recorta de extremos y no puede quedar vacío.
- La variedad es `crop_type_id` (referencia al catálogo), nunca texto libre.
- La ubicación son `latitude`/`longitude`, obligatorias y en rango, y solo se
  aceptan en la creación: no hay schema de actualización que las exponga, de
  modo que la ubicación es inmutable una vez creada.
"""

from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import (
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)

from app.features.auth.validators import strip_text

# Lote: texto recortado, obligatorio y acotado.
LotName = Annotated[str, BeforeValidator(strip_text)]

# Estados válidos del cultivo (coinciden con el CHECK de la base).
CropStatus = Literal["active", "harvested", "discarded"]


class CropTypeResponse(BaseModel):
    """Entrada del catálogo `crop_types` (maíz, café, frijol...)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name_es: str
    scientific_name: str | None = None


class CropResponse(BaseModel):
    """Detalle de un cultivo tal como se expone al frontend."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    owner_id: UUID
    farm_id: UUID | None = None
    crop_type_id: int
    name: str
    planted_on: date | None = None
    growth_stage: str | None = None
    status: str
    latitude: float
    longitude: float
    created_at: datetime
    updated_at: datetime


class CreateCropRequest(BaseModel):
    """Body de `POST /crops`.

    `extra="forbid"` rechaza campos no declarados, incluido cualquier intento de
    anticipar o forzar valores que no corresponden a la creación.
    """

    model_config = ConfigDict(extra="forbid")

    farm_id: UUID | None = Field(
        default=None,
        description="Finca a la que pertenece el cultivo. La ubicación (finca) queda fija.",
    )
    crop_type_id: int = Field(description="Variedad: ID del catálogo crop_types.")
    name: LotName = Field(min_length=1, max_length=255, description="Lote del cultivo.")
    latitude: float = Field(ge=-90, le=90, description="Latitud de la ubicación (inmutable).")
    longitude: float = Field(ge=-180, le=180, description="Longitud de la ubicación (inmutable).")
    planted_on: date | None = None
    growth_stage: str | None = Field(default=None, max_length=50)

    @field_validator("name")
    @classmethod
    def _name_not_blank(cls, value: str) -> str:
        if not value:
            raise ValueError("El lote no puede quedar vacío.")
        return value

    @field_validator("growth_stage")
    @classmethod
    def _trim_growth_stage(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        return value or None


class UpdateCropRequest(BaseModel):
    """Body de `PATCH /crops/{id}`.

    Solo permite editar variedad, estado y etapa. `latitude`/`longitude` no se
    declaran y `extra="forbid"` hace que enviarlas devuelva 422, igual que el
    resto de campos no editables.
    """

    model_config = ConfigDict(extra="forbid")

    crop_type_id: int | None = Field(default=None, description="ID del catálogo crop_types.")
    status: CropStatus | None = None
    growth_stage: str | None = Field(default=None, max_length=50)

    @field_validator("growth_stage")
    @classmethod
    def _trim_growth_stage(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        return value or None

    @model_validator(mode="after")
    def _editable_fields_only(self) -> "UpdateCropRequest":
        if not self.model_fields_set:
            raise ValueError("Envía al menos un campo editable.")
        if "crop_type_id" in self.model_fields_set and self.crop_type_id is None:
            raise ValueError("crop_type_id no puede ser nulo.")
        if "status" in self.model_fields_set and self.status is None:
            raise ValueError("status no puede ser nulo.")
        return self
