"""Casos de uso del módulo auth: registro, login, sesiones, roles y
recuperación de contraseña.

Reglas del slice:
- Solo este módulo lee y escribe las tablas de usuarios, perfiles y sesiones.
- Otros módulos obtienen datos de usuario llamando a funciones de este archivo,
  nunca importando sus modelos ni consultando sus tablas.

Convención de transacción: el `repository` hace `flush()`, este archivo hace el
`commit()`. Así el registro (usuario + sesión) es atómico: o entran las dos
filas o no entra ninguna.
"""

import hashlib
import hmac
import secrets
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import (
    ConflictError,
    ForbiddenError,
    InvalidPasswordResetCodeError,
    InvalidPasswordResetTokenError,
    NotFoundError,
    UnauthorizedError,
)
from app.core.security import create_access_token, hash_password, verify_password
from app.features.auth import repository
from app.features.auth.models import DeviceToken, User
from app.features.auth.schemas import (
    AdminMetricsResponse,
    AuthResponse,
    ConsultationStatusCount,
    CreateUserRequest,
    DiagnosisDayCount,
    LoginRequest,
    MessageResponse,
    PasswordResetConfirmRequest,
    PasswordResetRequest,
    PasswordResetVerifyRequest,
    PasswordResetVerifyResponse,
    PlanCount,
    RefreshRequest,
    RegisterDeviceTokenRequest,
    RegisterRequest,
    UpdateAgronomistProfileRequest,
)
from app.features.auth.schemas import User as UserSchema
from app.shared.schemas import ModuleHealth

MODULE = "auth"

PASSWORD_RESET_REQUEST_MESSAGE = (
    "Si el correo está registrado, recibirás un código de recuperación."
)
PASSWORD_RESET_INVALID_CODE_MESSAGE = "Código inválido o expirado"
PASSWORD_RESET_INVALID_TOKEN_MESSAGE = "El token de recuperación es inválido o expiró"
LOGOUT_MESSAGE = "Sesión cerrada correctamente."
REFRESH_INVALID_SESSION_MESSAGE = "Sesión inválida o expirada"


@dataclass(frozen=True)
class PasswordResetEmail:
    """Datos que el router envía en background (nunca salen en la respuesta)."""

    to: str
    code: str


_DUMMY_PASSWORD_HASH = hash_password("dummy-password-for-timing-only")


def health() -> ModuleHealth:
    return ModuleHealth(module=MODULE)


def _hash_refresh_token(token: str) -> str:
    """Hash del refresh token para guardarlo en la BD.

    SHA-256, no Argon2: el token ya tiene ~384 bits de entropía, así que no hay
    nada que proteger contra fuerza bruta, y se busca por `token_hash` en cada
    refresh. Argon2 aquí solo añadiría latencia en el camino caliente.
    """
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _generate_password_reset_code() -> str:
    """Código de 6 dígitos con ceros a la izquierda."""
    return f"{secrets.randbelow(1_000_000):06d}"


def _hash_password_reset_code(code: str) -> str:
    """HMAC-SHA256 del código con una clave del servidor.

    6 dígitos tienen muy poca entropía: un SHA-256 simple sería reversible con
    una tabla de un millón de filas. La clave del servidor evita ese ataque si
    la tabla se filtra.
    """
    return hmac.new(
        settings.jwt_secret.encode("utf-8"),
        code.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def _hash_reset_token(token: str) -> str:
    """SHA-256 del reset_token (tiene ~384 bits de entropía)."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _issue_tokens(db: Session, user: User) -> AuthResponse:
    """Emite access (JWT) + refresh (opaco), registra la sesión y arma la respuesta.

    No hace commit: el llamador decide cuándo cerrar la transacción. Lo comparten
    registro y login para que ambos emitan exactamente lo mismo.
    """
    refresh_token = secrets.token_urlsafe(48)
    repository.add_refresh_token(
        db,
        user=user,
        token_hash=_hash_refresh_token(refresh_token),
        expires_at=datetime.now(UTC) + timedelta(days=settings.refresh_token_expire_days),
    )
    return AuthResponse(
        # PyJWT exige `sub` como string (RFC 7519); el id es un UUID.
        access_token=create_access_token(str(user.id), role=user.role),
        refresh_token=refresh_token,
        user=UserSchema.model_validate(user),
    )


def register(db: Session, payload: RegisterRequest) -> AuthResponse:
    """Crea la cuenta y abre sesión. Lanza `ConflictError` si el correo ya existe."""
    # Antes de hashear: si el correo ya está, no gastamos 50-100 ms de CPU.
    if repository.get_user_by_email(db, payload.email) is not None:
        raise ConflictError("El correo ya está registrado.")

    user = repository.create_user(
        db,
        email=payload.email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
    )

    response = _issue_tokens(db, user)
    db.commit()
    return response


def _authenticate(db: Session, email: str, password: str) -> User:
    user = repository.get_user_by_email(db, email)
    if user is None:
        verify_password(password, _DUMMY_PASSWORD_HASH)
        raise UnauthorizedError("Credenciales inválidas")
    if not verify_password(password, user.password_hash):
        raise UnauthorizedError("Credenciales inválidas")
    return user


def login(db: Session, payload: LoginRequest) -> AuthResponse:
    user = _authenticate(db, payload.email, payload.password)
    if not user.is_active:
        raise ForbiddenError("La cuenta está desactivada")
    response = _issue_tokens(db, user)
    db.commit()
    return response


def refresh_session(db: Session, payload: RefreshRequest) -> AuthResponse:
    """Renueva la sesión a partir de un refresh token vigente.

    Rota el refresh token: revoca el anterior y emite uno nuevo. Así un token
    robado solo puede usarse una vez y el cliente siempre queda con un token
    fresco.
    """
    now = datetime.now(UTC)
    token_hash = _hash_refresh_token(payload.refresh_token)
    stored = repository.get_refresh_token_by_hash(db, token_hash=token_hash)

    if stored is None or stored.revoked_at is not None or stored.expires_at <= now:
        raise UnauthorizedError(REFRESH_INVALID_SESSION_MESSAGE)

    user = repository.get_user_by_id(db, stored.user_id)
    if user is None or not user.is_active:
        raise UnauthorizedError(REFRESH_INVALID_SESSION_MESSAGE)

    consumed = repository.revoke_refresh_token(
        db,
        user_id=user.id,
        token_hash=token_hash,
        revoked_at=now,
    )
    if not consumed:
        # Otra petición rotó el mismo token entre la lectura y el UPDATE.
        raise UnauthorizedError(REFRESH_INVALID_SESSION_MESSAGE)

    response = _issue_tokens(db, user)
    db.commit()
    return response


def logout(db: Session, *, current_user: User, refresh_token: str) -> MessageResponse:
    """Cierra la sesión del refresh token enviado por el usuario autenticado.

    Es idempotente: si el token ya estaba revocado, expiró o no pertenece al
    usuario, igual responde 200. Así el cliente puede limpiar su estado local
    sin que un cierre de sesión repetido falle, y la respuesta no revela si el
    token existía.
    """
    repository.revoke_refresh_token(
        db,
        user_id=current_user.id,
        token_hash=_hash_refresh_token(refresh_token),
        revoked_at=datetime.now(UTC),
    )
    db.commit()
    return MessageResponse(message=LOGOUT_MESSAGE)


def request_password_reset(
    db: Session,
    payload: PasswordResetRequest,
) -> PasswordResetEmail | None:
    """Genera un código y devuelve lo necesario para enviarlo por correo.

    Devuelve `None` tanto si el correo no existe como si se superó el rate
    limit. El router responde siempre lo mismo, así que la respuesta no revela
    qué cuentas están registradas.
    """
    now = datetime.now(UTC)
    user = repository.get_user_by_email(db, payload.email)

    if user is None or not user.is_active:
        # Mantiene un camino con trabajo de hash y de BD para no delatar por
        # tiempo si el correo existe o no.
        _hash_password_reset_code(_generate_password_reset_code())
        repository.count_password_reset_codes_since(
            db,
            user_id=uuid.uuid4(),
            since=now - timedelta(minutes=settings.password_reset_rate_limit_window_minutes),
        )
        db.commit()
        return None

    window_start = now - timedelta(minutes=settings.password_reset_rate_limit_window_minutes)
    recent_requests = repository.count_password_reset_codes_since(
        db,
        user_id=user.id,
        since=window_start,
    )
    if recent_requests >= settings.password_reset_max_requests_per_window:
        return None

    repository.invalidate_pending_password_reset_codes(db, user_id=user.id, now=now)

    code = _generate_password_reset_code()
    repository.create_password_reset_code(
        db,
        user_id=user.id,
        code_hash=_hash_password_reset_code(code),
        expires_at=now + timedelta(minutes=settings.password_reset_code_ttl_minutes),
    )
    db.commit()

    return PasswordResetEmail(to=user.email, code=code)


def verify_password_reset_code(
    db: Session,
    payload: PasswordResetVerifyRequest,
) -> PasswordResetVerifyResponse:
    """Valida el código y emite un reset_token de un solo uso."""
    now = datetime.now(UTC)
    user = repository.get_user_by_email(db, payload.email)

    if user is None or not user.is_active:
        hmac.compare_digest(
            _hash_password_reset_code(payload.code),
            _hash_password_reset_code(_generate_password_reset_code()),
        )
        raise InvalidPasswordResetCodeError(PASSWORD_RESET_INVALID_CODE_MESSAGE)

    latest = repository.get_latest_password_reset_code(db, user_id=user.id)
    if (
        latest is None
        or latest.used_at is not None
        or latest.verified_at is not None
        or latest.attempts >= settings.password_reset_max_attempts
    ):
        raise InvalidPasswordResetCodeError(PASSWORD_RESET_INVALID_CODE_MESSAGE)

    if latest.expires_at <= now:
        raise InvalidPasswordResetCodeError(PASSWORD_RESET_INVALID_CODE_MESSAGE)

    candidate_hash = _hash_password_reset_code(payload.code)
    if not hmac.compare_digest(candidate_hash, latest.code_hash):
        attempts = latest.attempts + 1
        repository.increment_password_reset_attempts(
            db,
            code=latest,
            invalidated_at=now if attempts >= settings.password_reset_max_attempts else None,
        )
        db.commit()
        raise InvalidPasswordResetCodeError(PASSWORD_RESET_INVALID_CODE_MESSAGE)

    reset_token = secrets.token_urlsafe(48)
    ttl_minutes = settings.password_reset_token_ttl_minutes
    repository.mark_password_reset_code_verified(
        db,
        code=latest,
        reset_token_hash=_hash_reset_token(reset_token),
        reset_token_expires_at=now + timedelta(minutes=ttl_minutes),
        verified_at=now,
    )
    db.commit()

    return PasswordResetVerifyResponse(
        reset_token=reset_token,
        expires_in=ttl_minutes * 60,
    )


def confirm_password_reset(
    db: Session,
    payload: PasswordResetConfirmRequest,
) -> MessageResponse:
    """Cambia la contraseña y revoca todas las sesiones del usuario."""
    now = datetime.now(UTC)
    code = repository.get_password_reset_code_by_reset_token_hash(
        db,
        reset_token_hash=_hash_reset_token(payload.reset_token),
    )

    if code is None:
        raise InvalidPasswordResetTokenError(PASSWORD_RESET_INVALID_TOKEN_MESSAGE)

    if (
        code.verified_at is None
        or code.used_at is not None
        or code.reset_token_expires_at is None
        or code.reset_token_expires_at <= now
    ):
        raise InvalidPasswordResetTokenError(PASSWORD_RESET_INVALID_TOKEN_MESSAGE)

    user = repository.get_user_by_id(db, code.user_id)
    if user is None or not user.is_active:
        raise InvalidPasswordResetTokenError(PASSWORD_RESET_INVALID_TOKEN_MESSAGE)

    repository.update_user_password(
        db,
        user=user,
        password_hash=hash_password(payload.new_password),
    )
    repository.mark_password_reset_code_used(db, code=code, used_at=now)
    repository.revoke_all_refresh_tokens(db, user_id=user.id, revoked_at=now)
    db.commit()

    return MessageResponse(message="Contraseña actualizada correctamente.")


def update_user_role(
    db: Session,
    *,
    actor: User,
    target_id: uuid.UUID,
    new_role: str,
) -> User:
    if actor.role != "admin":
        raise ForbiddenError("No tienes permisos para realizar esta acción")

    target = repository.get_user_by_id(db, target_id)

    if target is None:
        raise NotFoundError("Usuario no encontrado")

    updated = repository.update_user_role(db, user=target, role=new_role)
    _sync_agronomist_profile(db, user=updated)
    db.commit()
    return updated


def _sync_agronomist_profile(db: Session, *, user: User) -> None:
    """Crea el perfil al promover a agronomist y lo elimina al retirar el rol."""
    profile = repository.get_agronomist_profile(db, user_id=user.id)

    if user.role == "agronomist":
        if profile is None:
            repository.create_agronomist_profile(db, user_id=user.id)
    elif profile is not None:
        repository.delete_agronomist_profile(db, profile=profile)


def list_available_agronomists(db: Session, *, available_only: bool = True) -> list[User]:
    """Agrónomos activos (opcionalmente solo los disponibles), con su perfil."""
    return repository.list_agronomists(db, available_only=available_only)


def get_agronomist(db: Session, *, user_id: uuid.UUID) -> User:
    """Agrónomo activo con su perfil cargado (`GET /agronomists/me`).

    Lo usa el propio agrónomo para leer su especialidad, colegiación y
    disponibilidad. Si el usuario no existe, no está activo o no tiene rol
    `agronomist`, se responde 404 para no filtrar cuentas ajenas.
    """
    user = repository.get_agronomist_with_profile(db, user_id=user_id)
    if user is None or not user.is_active or user.role != "agronomist":
        raise NotFoundError("Agrónomo no encontrado")
    return user


def get_user_name(db: Session, *, user_id: uuid.UUID) -> str | None:
    """Nombre completo de un usuario, o `None` si no existe.

    Lo usa `consultations` para mostrar al agricultor solicitante sin acoplarse
    a la tabla `users` (ver docs/arquitectura.md §4).
    """
    user = repository.get_user_by_id(db, user_id)
    return user.full_name if user is not None else None


def update_agronomist_profile(
    db: Session,
    *,
    actor: User,
    agronomist_id: uuid.UUID,
    payload: UpdateAgronomistProfileRequest,
) -> User:
    """Edita especialidad, colegiación o disponibilidad. Solo administradores."""
    if actor.role != "admin":
        raise ForbiddenError("No tienes permisos para realizar esta acción")

    target = repository.get_user_by_id(db, agronomist_id)
    if target is None or target.role != "agronomist":
        raise NotFoundError("Agrónomo no encontrado")

    profile = repository.get_agronomist_profile(db, user_id=agronomist_id)
    if profile is None:
        raise NotFoundError("Perfil de agrónomo no encontrado")

    repository.update_agronomist_profile(
        db,
        profile=profile,
        changes=payload.model_dump(exclude_unset=True),
    )
    db.commit()
    return target


def update_own_agronomist_profile(
    db: Session,
    *,
    actor: User,
    payload: UpdateAgronomistProfileRequest,
) -> User:
    """El agrónomo edita su propio perfil (`PATCH /agronomists/me`).

    Solo cambia los campos enviados. Exige rol `agronomist` (404 si no). Si la
    disponibilidad pasa a `True`, el router reparte las consultas en espera.
    """
    if actor.role != "agronomist":
        raise NotFoundError("Agrónomo no encontrado")

    profile = repository.get_agronomist_profile(db, user_id=actor.id)
    if profile is None:
        raise NotFoundError("Perfil de agrónomo no encontrado")

    repository.update_agronomist_profile(
        db,
        profile=profile,
        changes=payload.model_dump(exclude_unset=True),
    )
    db.commit()
    return actor


def create_user(db: Session, *, actor: User, payload: CreateUserRequest) -> User:
    """Crea una cuenta con el rol indicado. Solo administradores."""
    if actor.role != "admin":
        raise ForbiddenError("No tienes permisos para realizar esta acción")

    if repository.get_user_by_email(db, payload.email) is not None:
        raise ConflictError("El correo ya está registrado.")

    user = repository.create_user(
        db,
        email=payload.email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role=payload.role,
    )
    _sync_agronomist_profile(db, user=user)
    db.commit()
    return user


def get_user(db: Session, *, actor: User, user_id: uuid.UUID) -> User:
    """Devuelve una cuenta por id. Solo administradores."""
    if actor.role != "admin":
        raise ForbiddenError("No tienes permisos para realizar esta acción")

    user = repository.get_user_by_id(db, user_id)
    if user is None:
        raise NotFoundError("Usuario no encontrado")
    return user


def list_users(
    db: Session,
    *,
    actor: User,
    role: str | None = None,
    is_active: bool | None = None,
    plan: str | None = None,
    search: str | None = None,
    limit: int | None = None,
    offset: int = 0,
) -> list[User]:
    """Lista cuentas con filtros opcionales. Solo administradores."""
    if actor.role != "admin":
        raise ForbiddenError("No tienes permisos para realizar esta acción")

    has_filters = any(value is not None for value in (role, is_active, plan, search, limit))
    if not has_filters and not offset:
        # Mantiene compatible el caso sin filtros y facilita los dobles de prueba.
        return repository.list_users(db)

    return repository.list_users(
        db,
        role=role,
        is_active=is_active,
        plan=plan,
        search=search,
        limit=limit,
        offset=offset,
    )


def set_user_active(
    db: Session,
    *,
    actor: User,
    target_id: uuid.UUID,
    is_active: bool,
) -> User:
    """Activa o desactiva una cuenta. Solo administradores."""
    if actor.role != "admin":
        raise ForbiddenError("No tienes permisos para realizar esta acción")

    target = repository.get_user_by_id(db, target_id)
    if target is None:
        raise NotFoundError("Usuario no encontrado")

    updated = repository.set_user_active(db, user=target, is_active=is_active)

    # Al desactivar se cierran las sesiones para que no pueda renovar el token.
    # El access token deja de servir de inmediato porque `get_current_user`
    # comprueba `is_active` contra la base en cada petición.
    if not is_active:
        repository.revoke_all_refresh_tokens(
            db,
            user_id=target.id,
            revoked_at=datetime.now(UTC),
        )

    db.commit()
    return updated


def set_user_plan(
    db: Session,
    *,
    actor: User,
    target_id: uuid.UUID,
    plan: str,
) -> User:
    """Cambia el plan de una cuenta. Solo administradores."""
    if actor.role != "admin":
        raise ForbiddenError("No tienes permisos para realizar esta acción")

    target = repository.get_user_by_id(db, target_id)
    if target is None:
        raise NotFoundError("Usuario no encontrado")

    updated = repository.set_user_plan(db, user=target, plan=plan)
    db.commit()
    return updated


def get_admin_metrics(db: Session, *, actor: User) -> AdminMetricsResponse:
    """Métricas globales del panel. Solo administradores.

    Importa los servicios de `diagnosis` y `consultations` dentro de la función
    para no crear un ciclo de imports con `consultations.service`, que ya
    depende de `auth.service`.
    """
    if actor.role != "admin":
        raise ForbiddenError("No tienes permisos para realizar esta acción")

    from app.features.consultations import service as consultations_service
    from app.features.diagnosis import service as diagnosis_service

    diagnoses = diagnosis_service.diagnoses_by_day(db)
    low_confidence_pct = diagnosis_service.low_confidence_ratio(db)
    status_counts = consultations_service.consultation_status_counts(db)
    model_precision = consultations_service.model_accuracy(db)
    plan_counts = repository.count_users_by_plan(db)

    return AdminMetricsResponse(
        diagnoses_by_day=[DiagnosisDayCount(date=day, count=count) for day, count in diagnoses],
        low_confidence_pct=low_confidence_pct,
        consultations_by_status=[
            ConsultationStatusCount(status=status, count=count) for status, count in status_counts
        ],
        model_precision=model_precision,
        users_by_plan=[
            PlanCount(plan=plan, count=plan_counts.get(plan, 0)) for plan in ("basic", "premium")
        ],
    )


def register_device_token(
    db: Session,
    *,
    user: User,
    payload: RegisterDeviceTokenRequest,
) -> DeviceToken:
    """Registra el token de Expo Push del usuario autenticado."""
    row = repository.upsert_device_token(
        db,
        user_id=user.id,
        token=payload.token,
        platform=payload.platform,
    )
    db.commit()
    return row


def delete_device_token(db: Session, *, user: User, token: str) -> None:
    """Elimina el token del usuario autenticado (idempotente)."""
    repository.delete_device_token(db, user_id=user.id, token=token)
    db.commit()


def list_device_tokens(db: Session, *, user_id: uuid.UUID) -> list[str]:
    """Tokens de Expo Push del usuario; los usa el módulo consultations."""
    return [row.token for row in repository.list_device_tokens(db, user_id=user_id)]
