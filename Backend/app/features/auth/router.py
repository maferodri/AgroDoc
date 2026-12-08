"""Endpoints HTTP del módulo auth.

Contrato: `docs/openapi.yaml` (`/auth/*`, `/users/*`, `/agronomists`).
Este archivo solo traduce HTTP ↔ casos de uso; la lógica vive en `service.py`.
"""

import uuid
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.email_service import (
    EmailSender,
    get_email_sender,
    send_password_reset_code_safely,
)
from app.features.auth import service
from app.features.auth.dependency import get_current_user, require_admin
from app.features.auth.models import User
from app.features.auth.schemas import (
    AdminMetricsResponse,
    AgronomistUser,
    AuthResponse,
    CreateUserRequest,
    DeviceToken,
    LoginRequest,
    LogoutRequest,
    MessageResponse,
    PasswordResetConfirmRequest,
    PasswordResetRequest,
    PasswordResetVerifyRequest,
    PasswordResetVerifyResponse,
    RefreshRequest,
    RegisterDeviceTokenRequest,
    RegisterRequest,
    UpdateAgronomistProfileRequest,
    UpdateUserPlanRequest,
    UpdateUserRoleRequest,
    UpdateUserStatusRequest,
    UserPlan,
    UserRole,
)
from app.features.auth.schemas import User as UserSchema
from app.features.consultations import service as consultations_service
from app.shared.schemas import ModuleHealth

router = APIRouter(tags=["auth"])


@router.get("/auth/health", response_model=ModuleHealth, summary="Estado del módulo auth")
def module_health() -> ModuleHealth:
    return service.health()


# Post Registrar usuario
@router.post(
    "/auth/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
) -> AuthResponse:
    return service.register(db, payload)


@router.post("/auth/login", response_model=AuthResponse, summary="Iniciar sesión")
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    return service.login(db, payload)


@router.post(
    "/auth/refresh",
    response_model=AuthResponse,
    summary="Renovar token de acceso",
)
def refresh(
    payload: RefreshRequest,
    db: Session = Depends(get_db),
) -> AuthResponse:
    return service.refresh_session(db, payload)


@router.post("/auth/logout", response_model=MessageResponse, summary="Cerrar sesión")
def logout(
    payload: LogoutRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    return service.logout(
        db,
        current_user=current_user,
        refresh_token=payload.refresh_token,
    )


@router.post(
    "/auth/password-reset/request",
    response_model=MessageResponse,
    summary="Solicitar código de recuperación de contraseña",
)
def request_password_reset(
    payload: PasswordResetRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    email_sender: EmailSender = Depends(get_email_sender),
) -> MessageResponse:
    dispatch = service.request_password_reset(db, payload)
    if dispatch is not None:
        background_tasks.add_task(
            send_password_reset_code_safely,
            email_sender,
            to=dispatch.to,
            code=dispatch.code,
        )
    return MessageResponse(message=service.PASSWORD_RESET_REQUEST_MESSAGE)


@router.post(
    "/auth/password-reset/verify",
    response_model=PasswordResetVerifyResponse,
    summary="Validar código de recuperación",
)
def verify_password_reset_code(
    payload: PasswordResetVerifyRequest,
    db: Session = Depends(get_db),
) -> PasswordResetVerifyResponse:
    return service.verify_password_reset_code(db, payload)


@router.post(
    "/auth/password-reset/confirm",
    response_model=MessageResponse,
    summary="Definir nueva contraseña",
)
def confirm_password_reset(
    payload: PasswordResetConfirmRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    return service.confirm_password_reset(db, payload)


@router.get("/users/me", response_model=UserSchema, summary="Usuario autenticado")
def me(current_user: User = Depends(get_current_user)) -> UserSchema:
    return UserSchema.model_validate(current_user)


@router.post(
    "/users/me/device-tokens",
    response_model=DeviceToken,
    status_code=status.HTTP_201_CREATED,
    summary="Registrar token de dispositivo para notificaciones push",
)
def register_device_token(
    payload: RegisterDeviceTokenRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DeviceToken:
    row = service.register_device_token(db, user=current_user, payload=payload)
    return DeviceToken.model_validate(row)


@router.delete(
    "/users/me/device-tokens/{token}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Eliminar token de dispositivo",
)
def delete_device_token(
    token: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    service.delete_device_token(db, user=current_user, token=token)


@router.patch(
    "/users/{user_id}/role",
    response_model=UserSchema,
    summary="Cambiar rol de un usuario (solo administradores)",
)
def update_user_role(
    user_id: uuid.UUID,
    payload: UpdateUserRoleRequest,
    actor: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserSchema:
    updated = service.update_user_role(db, actor=actor, target_id=user_id, new_role=payload.role)
    if updated.role == "agronomist":
        # El perfil nace disponible: reparte las consultas que esperaban agrónomo.
        consultations_service.assign_pending_consultations(db)
    return UserSchema.model_validate(updated)


@router.get(
    "/agronomists",
    response_model=list[AgronomistUser],
    summary="Listar agrónomos (opcionalmente solo los disponibles)",
)
def list_agronomists(
    available_only: bool = True,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AgronomistUser]:
    agronomists = service.list_available_agronomists(db, available_only=available_only)
    return [AgronomistUser.model_validate(agronomist) for agronomist in agronomists]


@router.get(
    "/agronomists/me",
    response_model=AgronomistUser,
    summary="Perfil del agrónomo autenticado",
)
def get_my_agronomist_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AgronomistUser:
    agronomist = service.get_agronomist(db, user_id=current_user.id)
    return AgronomistUser.model_validate(agronomist)


@router.patch(
    "/agronomists/me",
    response_model=AgronomistUser,
    summary="Actualizar el propio perfil del agrónomo",
)
def update_my_agronomist_profile(
    payload: UpdateAgronomistProfileRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AgronomistUser:
    updated = service.update_own_agronomist_profile(
        db,
        actor=current_user,
        payload=payload,
    )
    if payload.is_available is True:
        # Al pasar a disponible se asignan las consultas que estaban en `open`.
        consultations_service.assign_pending_consultations(db)
    return AgronomistUser.model_validate(updated)


@router.patch(
    "/admin/agronomists/{agronomist_id}",
    response_model=AgronomistUser,
    summary="Actualizar perfil de agrónomo (solo administradores)",
)
def update_agronomist_profile(
    agronomist_id: uuid.UUID,
    payload: UpdateAgronomistProfileRequest,
    actor: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AgronomistUser:
    updated = service.update_agronomist_profile(
        db,
        actor=actor,
        agronomist_id=agronomist_id,
        payload=payload,
    )
    if payload.is_available is True:
        # Al pasar a disponible se asignan las consultas que estaban en `open`.
        consultations_service.assign_pending_consultations(db)
    return AgronomistUser.model_validate(updated)


@router.post(
    "/admin/users",
    response_model=UserSchema,
    status_code=status.HTTP_201_CREATED,
    summary="Crear usuario (solo administradores)",
)
def create_user(
    payload: CreateUserRequest,
    actor: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserSchema:
    user = service.create_user(db, actor=actor, payload=payload)
    return UserSchema.model_validate(user)


@router.get(
    "/admin/users/{user_id}",
    response_model=UserSchema,
    summary="Obtener un usuario por id (solo administradores)",
)
def get_user(
    user_id: uuid.UUID,
    actor: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserSchema:
    user = service.get_user(db, actor=actor, user_id=user_id)
    return UserSchema.model_validate(user)


@router.get(
    "/admin/users",
    response_model=list[UserSchema],
    summary="Listar todos los usuarios (solo administradores)",
)
def list_users(
    actor: User = Depends(require_admin),
    db: Session = Depends(get_db),
    role: Annotated[UserRole | None, Query()] = None,
    is_active: Annotated[bool | None, Query()] = None,
    plan: Annotated[UserPlan | None, Query()] = None,
    search: Annotated[str | None, Query(max_length=255)] = None,
    limit: Annotated[int | None, Query(ge=1, le=100)] = None,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[UserSchema]:
    users = service.list_users(
        db,
        actor=actor,
        role=role,
        is_active=is_active,
        plan=plan,
        search=search,
        limit=limit,
        offset=offset,
    )
    return [UserSchema.model_validate(user) for user in users]


@router.patch(
    "/admin/users/{user_id}",
    response_model=UserSchema,
    summary="Activar o desactivar una cuenta (solo administradores)",
)
def set_user_active(
    user_id: uuid.UUID,
    payload: UpdateUserStatusRequest,
    actor: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserSchema:
    updated = service.set_user_active(
        db,
        actor=actor,
        target_id=user_id,
        is_active=payload.is_active,
    )
    return UserSchema.model_validate(updated)


@router.patch(
    "/admin/users/{user_id}/plan",
    response_model=UserSchema,
    summary="Cambiar plan de un usuario (solo administradores)",
)
def set_user_plan(
    user_id: uuid.UUID,
    payload: UpdateUserPlanRequest,
    actor: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserSchema:
    updated = service.set_user_plan(
        db,
        actor=actor,
        target_id=user_id,
        plan=payload.plan,
    )
    return UserSchema.model_validate(updated)


@router.get(
    "/admin/metrics",
    response_model=AdminMetricsResponse,
    summary="Métricas globales (solo administradores)",
)
def get_admin_metrics(
    actor: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminMetricsResponse:
    return service.get_admin_metrics(db, actor=actor)
