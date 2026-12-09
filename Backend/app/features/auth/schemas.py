"""Esquemas Pydantic del módulo auth — contrato HTTP de `docs/openapi.yaml`.

Cubre el registro de usuarios (`POST /auth/register`), el login y la
recuperación de contraseña (`POST /auth/password-reset/*`):
- RegisterRequest  → lo que ENVÍA el cliente.
- AuthResponse     → lo que RECIBE el cliente (tokens + usuario).
- User             → representación pública del usuario (sin password_hash).
- AgronomistProfile / AgronomistUser → perfil extendido y su combinación con User.
- UpdateAgronomistProfileRequest → edición del perfil por un administrador.
- CreateUserRequest → creación de cuentas por un administrador (`POST /admin/users`).
"""

from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import (
    BaseModel,
    BeforeValidator,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
)

from . import validators

# Restringe un String a un conjunto fijo de valores
UserRole = Literal["farmer", "agronomist", "admin"]
UserPlan = Literal["basic", "premium"]

# Roles que un administrador puede asignar al editar una cuenta
AssignableRole = Literal["farmer", "agronomist", "admin"]

# Tipos reutilizables
NormalizedEmail = Annotated[EmailStr, BeforeValidator(validators.normalize_email)]
TrimmedStr = Annotated[str, BeforeValidator(validators.strip_text)]


class User(BaseModel):
    """Representación pública del usuario. Nunca incluye `password_hash`."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    full_name: str
    role: UserRole
    plan: UserPlan = "basic"
    is_active: bool
    created_at: datetime

    @field_validator("plan", mode="before")
    @classmethod
    def _default_plan(cls, value: str | None) -> str:
        # Las cuentas creadas antes de la migración o en pruebas pueden no
        # traer `plan`; la respuesta siempre debe exponer uno válido.
        return value or "basic"


class AgronomistProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: UUID
    specialty: str | None = None
    license_number: str | None = None
    is_available: bool


class AgronomistUser(User):
    """User + su perfil de agrónomo (para `GET /agronomists`)."""

    profile: AgronomistProfile | None = Field(
        default=None,
        validation_alias="agronomist_profile",
    )


class UpdateAgronomistProfileRequest(BaseModel):
    """Body de `PATCH /admin/agronomists/{agronomist_id}` (solo administradores).

    Solo cambia los campos enviados (`exclude_unset` en el service).
    """

    model_config = ConfigDict(extra="forbid")

    specialty: TrimmedStr | None = Field(default=None, max_length=255)
    license_number: TrimmedStr | None = Field(default=None, max_length=100)
    is_available: bool | None = None


class UpdateUserRoleRequest(BaseModel):
    """Body de PATCH para admins"""

    model_config = ConfigDict(extra="forbid")
    role: AssignableRole


class UpdateUserStatusRequest(BaseModel):
    """Body de `PATCH /admin/users/{user_id}` (solo administradores)."""

    model_config = ConfigDict(extra="forbid")

    is_active: bool


class UpdateUserPlanRequest(BaseModel):
    """Body de `PATCH /admin/users/{user_id}/plan` (solo administradores)."""

    model_config = ConfigDict(extra="forbid")

    plan: UserPlan


class CreateUserRequest(BaseModel):
    """Body de `POST /admin/users` (solo administradores).

    Permite crear una cuenta con el rol asignado; los datos de perfil del
    agrónomo se pueden completar después con `PATCH /admin/agronomists/{id}`.
    """

    model_config = ConfigDict(extra="forbid")

    email: NormalizedEmail
    password: str = Field(min_length=8, max_length=128)
    full_name: TrimmedStr = Field(min_length=1, max_length=255)
    role: AssignableRole = "farmer"

    @field_validator("password")
    @classmethod
    def _check_password(cls, value: str) -> str:
        return validators.validate_password_policy(value)


class RegisterRequest(BaseModel):
    """Body de `POST /auth/register`."""

    model_config = ConfigDict(extra="forbid")

    email: NormalizedEmail
    password: str = Field(min_length=8, max_length=128)
    full_name: TrimmedStr = Field(min_length=1, max_length=255)

    @field_validator("password")
    @classmethod
    def _check_password(cls, value: str) -> str:
        return validators.validate_password_policy(value)


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: NormalizedEmail
    password: str = Field(min_length=1, max_length=128)


class PasswordResetRequest(BaseModel):
    """Body de `POST /auth/password-reset/request`."""

    model_config = ConfigDict(extra="forbid")

    email: NormalizedEmail


class PasswordResetVerifyRequest(BaseModel):
    """Body de `POST /auth/password-reset/verify`."""

    model_config = ConfigDict(extra="forbid")

    email: NormalizedEmail
    code: str = Field(min_length=1, max_length=64)


class PasswordResetConfirmRequest(BaseModel):
    """Body de `POST /auth/password-reset/confirm`."""

    model_config = ConfigDict(extra="forbid")

    reset_token: str = Field(min_length=1, max_length=512)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def _check_password(cls, value: str) -> str:
        return validators.validate_password_policy(value)


class PasswordResetVerifyResponse(BaseModel):
    """Token de un solo uso para completar el cambio de contraseña."""

    reset_token: str
    expires_in: int


class LogoutRequest(BaseModel):
    """Body de `POST /auth/logout`."""

    model_config = ConfigDict(extra="forbid")

    refresh_token: str = Field(min_length=1, max_length=512)


class RefreshRequest(BaseModel):
    """Body de `POST /auth/refresh`."""

    model_config = ConfigDict(extra="forbid")

    refresh_token: str = Field(min_length=1, max_length=512)


class MessageResponse(BaseModel):
    message: str


DevicePlatform = Literal["ios", "android"]


class RegisterDeviceTokenRequest(BaseModel):
    """Body de `POST /users/me/device-tokens`."""

    model_config = ConfigDict(extra="forbid")

    token: TrimmedStr = Field(min_length=1, max_length=255)
    platform: DevicePlatform


class DeviceToken(BaseModel):
    """Token de Expo Push registrado para el usuario autenticado."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    token: str
    platform: DevicePlatform
    created_at: datetime


class AuthResponse(BaseModel):
    """Respuesta de `POST /auth/register` (y, más adelante, de `POST /auth/login`)."""

    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    user: User


class DiagnosisDayCount(BaseModel):
    """Diagnósticos registrados en un día."""

    date: date
    count: int


class ConsultationStatusCount(BaseModel):
    """Consultas agrupadas por estado."""

    status: str
    count: int


class PlanCount(BaseModel):
    """Usuarios agrupados por plan."""

    plan: UserPlan
    count: int


class AdminMetricsResponse(BaseModel):
    """Métricas globales que consume el dashboard del administrador."""

    diagnoses_by_day: list[DiagnosisDayCount]
    low_confidence_pct: float = Field(ge=0, le=1)
    consultations_by_status: list[ConsultationStatusCount]
    model_precision: float | None = Field(default=None, ge=0, le=1)
    users_by_plan: list[PlanCount]
