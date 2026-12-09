"""Tests del feature `auth`: registro, login, sesión autenticada y roles.

Todo lo de auth vive en este archivo, dentro de la carpeta del feature, para
que los tests de cada feature no se mezclen.

No se necesita Postgres: `FakeSession` sustituye la sesión (solo commit/rollback)
y los tests de service/router reemplazan la capa `repository` con `monkeypatch`.

Contrato vigente del registro: `email`, `password` y `full_name`.
`role`, `specialty` y `license_number` NO se aceptan desde el cliente
(`extra="forbid"`); el rol lo pone la base de datos (`farmer` por defecto).
"""

import hashlib
import uuid
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

import jwt
import pytest
from pydantic import ValidationError

from app.core.config import settings
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError, UnauthorizedError
from app.core.security import (
    create_access_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.features.auth import repository, service
from app.features.auth.dependency import require_roles
from app.features.auth.models import AgronomistProfile, RefreshToken
from app.features.auth.schemas import (
    AuthResponse,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    UpdateAgronomistProfileRequest,
    User,
)
from app.features.consultations import service as consultations_service

# Rutas definidas en `docs/openapi.yaml`.
API = "/api/v1"
REGISTER_URL = f"{API}/auth/register"
LOGIN_URL = f"{API}/auth/login"
ME_URL = f"{API}/users/me"
ROLE_URL = f"{API}/users/{{user_id}}/role"
ADMIN_USERS_URL = f"{API}/admin/users"
ADMIN_USER_URL = f"{API}/admin/users/{{user_id}}"
AGRONOMISTS_URL = f"{API}/agronomists"
ADMIN_AGRONOMIST_URL = f"{API}/admin/agronomists/{{agronomist_id}}"

REGISTER_BODY = {
    "email": "farmer@example.com",
    "password": "Secreta123!",
    "full_name": "Agricultor Demo",
}
LOGIN_BODY = {"email": "farmer@example.com", "password": "Secreta123"}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _register_payload(**overrides: object) -> RegisterRequest:
    return RegisterRequest(**{**REGISTER_BODY, **overrides})


def _login_payload(**overrides: object) -> LoginRequest:
    return LoginRequest(**{**LOGIN_BODY, **overrides})


def _bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _patch_register(monkeypatch, user) -> None:
    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: None)
    monkeypatch.setattr(repository, "create_user", lambda db, **kwargs: user)
    monkeypatch.setattr(repository, "add_refresh_token", lambda db, **kwargs: None)


def _patch_login(monkeypatch, user) -> None:
    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: user)
    monkeypatch.setattr(repository, "add_refresh_token", lambda db, **kwargs: None)


def _patch_current_user(monkeypatch, user) -> None:
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: user)


@pytest.fixture
def sessions(monkeypatch):
    """Captura las sesiones (refresh tokens) que el service intenta registrar."""
    recorded: list[dict] = []

    def _add_refresh_token(db, *, user, token_hash, expires_at):
        recorded.append({"user": user, "token_hash": token_hash, "expires_at": expires_at})

    monkeypatch.setattr(repository, "add_refresh_token", _add_refresh_token)
    return recorded


# ---------------------------------------------------------------------------
# Schemas: lo que el cliente puede enviar y lo que recibe
# ---------------------------------------------------------------------------


def test_register_normalizes_email_to_lowercase_and_trimmed() -> None:
    payload = _register_payload(email="  Juan.Perez@Example.COM ")

    assert payload.email == "juan.perez@example.com"


def test_register_trims_full_name() -> None:
    assert _register_payload(full_name="  Juan Pérez  ").full_name == "Juan Pérez"


def test_register_rejects_invalid_email() -> None:
    with pytest.raises(ValidationError):
        _register_payload(email="no-es-un-correo")


@pytest.mark.parametrize("password", ["Ab1", "A" * 129])
def test_register_password_length_is_bounded(password: str) -> None:
    with pytest.raises(ValidationError):
        _register_payload(password=password)


@pytest.mark.parametrize(
    ("password", "fragment"),
    [
        ("secreta123", "mayúscula"),
        ("SECRETA123", "minúscula"),
        ("SecretaSinNumeros", "número"),
        ("Secreta123", "carácter especial"),
    ],
)
def test_register_password_policy_reports_each_missing_rule(password: str, fragment: str) -> None:
    with pytest.raises(ValidationError) as exc_info:
        _register_payload(password=password)

    assert fragment in str(exc_info.value)


def test_register_accepts_valid_password() -> None:
    assert _register_payload(password="OtraClave9!").password == "OtraClave9!"


@pytest.mark.parametrize("special", ["!", "_", "#", "@"])
def test_register_accepts_special_characters(special: str) -> None:
    password = f"Clave123{special}"

    assert _register_payload(password=password).password == password


@pytest.mark.parametrize(
    "extra",
    [
        {"role": "agronomist"},
        {"specialty": "Fitopatología"},
        {"license_number": "AGR-123"},
        {"is_admin": True},
    ],
)
def test_register_rejects_fields_outside_the_contract(extra: dict) -> None:
    """El cliente no elige rol ni datos de perfil al registrarse."""
    with pytest.raises(ValidationError):
        _register_payload(**extra)


def test_login_normalizes_email_but_not_password_policy() -> None:
    payload = _login_payload(email=" USER@Example.com ", password="x")

    assert payload.email == "user@example.com"
    assert payload.password == "x"


def test_login_rejects_empty_password() -> None:
    with pytest.raises(ValidationError):
        _login_payload(password="")


def test_auth_response_token_type_defaults_to_bearer(make_user) -> None:
    response = AuthResponse(
        access_token="access",
        refresh_token="refresh",
        user=User.model_validate(make_user()),
    )

    assert response.token_type == "Bearer"


def test_public_user_never_exposes_password_hash(make_user) -> None:
    user = make_user()

    dumped = User.model_validate(user).model_dump()
    schema_properties = User.model_json_schema()["properties"]

    assert "password_hash" not in dumped
    assert "password_hash" not in schema_properties
    assert dumped["email"] == user.email


# ---------------------------------------------------------------------------
# Seguridad: contraseñas y JWT
# ---------------------------------------------------------------------------


def test_hash_password_does_not_return_plaintext() -> None:
    hashed = hash_password("Secreta123")

    assert hashed != "Secreta123"
    assert "Secreta123" not in hashed


def test_hash_password_is_salted() -> None:
    assert hash_password("Secreta123") != hash_password("Secreta123")


def test_verify_password_accepts_correct_and_rejects_wrong() -> None:
    hashed = hash_password("Secreta123")

    assert verify_password("Secreta123", hashed) is True
    assert verify_password("Secreta124", hashed) is False


def test_access_token_contains_subject_role_and_type() -> None:
    payload = decode_token(create_access_token("user-id", role="farmer"))

    assert payload["sub"] == "user-id"
    assert payload["role"] == "farmer"
    assert payload["type"] == "access"


def test_access_token_without_role_omits_claim() -> None:
    assert "role" not in decode_token(create_access_token("user-id"))


def test_access_token_uses_configured_expiration() -> None:
    before = datetime.now(UTC)

    payload = decode_token(create_access_token("user-id"))

    expires_at = datetime.fromtimestamp(payload["exp"], UTC)
    expected = before + timedelta(minutes=settings.access_token_expire_minutes)
    assert abs((expires_at - expected).total_seconds()) < 5


def test_expired_token_cannot_be_decoded() -> None:
    token = create_access_token("user-id", expires_delta=timedelta(seconds=-1))

    with pytest.raises(jwt.ExpiredSignatureError):
        decode_token(token)


def test_token_signed_with_another_secret_is_rejected() -> None:
    token = jwt.encode(
        {"sub": "user-id", "exp": datetime.now(UTC) + timedelta(minutes=5)},
        "otro-secreto",
        algorithm=settings.jwt_algorithm,
    )

    with pytest.raises(jwt.InvalidSignatureError):
        decode_token(token)


def test_tampered_token_is_rejected() -> None:
    token = create_access_token("user-id")
    header, payload, signature = token.split(".")
    tampered = ".".join([header, payload, f"{signature[:-2]}xx"])

    with pytest.raises(jwt.PyJWTError):
        decode_token(tampered)


# ---------------------------------------------------------------------------
# Service: casos de uso (repository reemplazado)
# ---------------------------------------------------------------------------


def test_hash_refresh_token_is_deterministic_sha256() -> None:
    token = "token-opaco"

    digest = service._hash_refresh_token(token)

    assert digest == hashlib.sha256(token.encode("utf-8")).hexdigest()
    assert digest == service._hash_refresh_token(token)
    assert len(digest) == 64


def test_register_creates_user_without_role_and_commits_once(
    monkeypatch, fake_db, make_user, sessions
) -> None:
    created_user = make_user(email="farmer@example.com", role="farmer")
    create_calls: dict = {}

    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: None)

    def _create_user(db, **kwargs):
        create_calls.update(kwargs)
        return created_user

    monkeypatch.setattr(repository, "create_user", _create_user)

    response = service.register(fake_db, _register_payload())

    # El cliente solo aporta estos tres campos; el rol lo pone la base.
    assert set(create_calls) == {"email", "password_hash", "full_name"}
    assert create_calls["email"] == "farmer@example.com"
    assert verify_password("Secreta123!", create_calls["password_hash"])
    assert fake_db.commits == 1

    token_payload = decode_token(response.access_token)
    assert token_payload["sub"] == str(created_user.id)
    assert token_payload["role"] == "farmer"
    assert token_payload["type"] == "access"

    assert response.refresh_token != sessions[0]["token_hash"]
    assert (
        sessions[0]["token_hash"]
        == hashlib.sha256(response.refresh_token.encode("utf-8")).hexdigest()
    )
    assert sessions[0]["user"] is created_user

    expected_expiry = datetime.now(UTC) + timedelta(days=settings.refresh_token_expire_days)
    assert abs((sessions[0]["expires_at"] - expected_expiry).total_seconds()) < 60

    assert response.user.role == "farmer"
    assert response.token_type == "Bearer"


def test_register_existing_email_conflicts_without_hashing(
    monkeypatch, fake_db, make_user, sessions
) -> None:
    existing = make_user(email="farmer@example.com")

    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: existing)

    def _fail(*args, **kwargs):
        raise AssertionError("no debería hashear ni insertar si el correo ya existe")

    monkeypatch.setattr(service, "hash_password", _fail)
    monkeypatch.setattr(repository, "create_user", _fail)

    with pytest.raises(ConflictError, match="ya está registrado"):
        service.register(fake_db, _register_payload())

    assert fake_db.commits == 0
    assert sessions == []


def test_register_does_not_commit_when_repository_fails(monkeypatch, fake_db, sessions) -> None:
    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: None)

    def _conflict(db, **kwargs):
        # Así llega la carrera de dos registros simultáneos desde repository.
        raise ConflictError("El correo ya está registrado.")

    monkeypatch.setattr(repository, "create_user", _conflict)

    with pytest.raises(ConflictError):
        service.register(fake_db, _register_payload())

    assert fake_db.commits == 0
    assert sessions == []


def test_login_issues_new_session_and_commits(monkeypatch, fake_db, make_user, sessions) -> None:
    user = make_user(email="farmer@example.com", password="Secreta123")

    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: user)

    response = service.login(fake_db, _login_payload())

    assert fake_db.commits == 1
    assert len(sessions) == 1
    assert sessions[0]["user"] is user
    assert decode_token(response.access_token)["sub"] == str(user.id)
    assert response.user.id == user.id


def test_login_with_wrong_password_is_unauthorized(
    monkeypatch, fake_db, make_user, sessions
) -> None:
    user = make_user(email="farmer@example.com", password="Secreta123")

    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: user)

    with pytest.raises(UnauthorizedError, match="Credenciales inválidas"):
        service.login(fake_db, _login_payload(password="OtraClave9"))

    assert fake_db.commits == 0
    assert sessions == []


def test_login_with_unknown_email_verifies_dummy_hash(monkeypatch, fake_db, sessions) -> None:
    """No debe filtrarse qué correos existen y el tiempo debe ser similar."""
    verify_calls: list[tuple[str, str]] = []

    def _verify(password: str, password_hash: str) -> bool:
        verify_calls.append((password, password_hash))
        return False

    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: None)
    monkeypatch.setattr(service, "verify_password", _verify)

    with pytest.raises(UnauthorizedError, match="Credenciales inválidas"):
        service.login(fake_db, _login_payload(email="nadie@example.com"))

    assert verify_calls == [("Secreta123", service._DUMMY_PASSWORD_HASH)]
    assert fake_db.commits == 0
    assert sessions == []


def test_login_inactive_user_is_forbidden(monkeypatch, fake_db, make_user, sessions) -> None:
    user = make_user(email="farmer@example.com", password="Secreta123", is_active=False)

    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: user)

    with pytest.raises(ForbiddenError, match="desactivada"):
        service.login(fake_db, _login_payload())

    assert fake_db.commits == 0
    assert sessions == []


def test_two_logins_produce_different_refresh_tokens(
    monkeypatch, fake_db, make_user, sessions
) -> None:
    user = make_user(email="farmer@example.com", password="Secreta123")
    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: user)

    first = service.login(fake_db, _login_payload())
    second = service.login(fake_db, _login_payload())

    assert first.refresh_token != second.refresh_token
    assert sessions[0]["token_hash"] != sessions[1]["token_hash"]


def test_dummy_hash_is_verifiable_and_rejects_any_password() -> None:
    assert verify_password("cualquier-cosa", service._DUMMY_PASSWORD_HASH) is False


# ---------------------------------------------------------------------------
# Router: contrato HTTP
# ---------------------------------------------------------------------------


def test_register_returns_201_and_public_user(client, fake_db, monkeypatch, make_user) -> None:
    user = make_user(email="farmer@example.com", role="farmer")
    _patch_register(monkeypatch, user)

    response = client.post(REGISTER_URL, json=REGISTER_BODY)

    assert response.status_code == 201
    body = response.json()
    assert body["token_type"] == "Bearer"
    assert body["access_token"]
    assert body["refresh_token"]
    assert body["user"]["email"] == "farmer@example.com"
    assert body["user"]["role"] == "farmer"
    assert "password_hash" not in body["user"]
    assert fake_db.commits == 1


@pytest.mark.parametrize(
    "extra",
    [
        {"role": "farmer"},
        {"role": "agronomist"},
        {"specialty": "Fitopatología"},
        {"license_number": "AGR-123"},
    ],
)
def test_register_returns_400_for_fields_outside_the_contract(client, extra: dict) -> None:
    response = client.post(REGISTER_URL, json={**REGISTER_BODY, **extra})

    assert response.status_code == 400
    body = response.json()
    assert body["error"] == "validation_error"
    assert body["field"] in extra


def test_register_duplicate_email_returns_409(client, monkeypatch, make_user) -> None:
    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: make_user(email=email))

    response = client.post(REGISTER_URL, json=REGISTER_BODY)

    assert response.status_code == 409
    assert response.json() == {
        "error": {"code": "conflict", "message": "El correo ya está registrado."}
    }


def test_register_invalid_email_returns_400(client) -> None:
    response = client.post(REGISTER_URL, json={**REGISTER_BODY, "email": "no-es-correo"})

    assert response.status_code == 400
    body = response.json()
    assert body["error"] == "validation_error"
    assert body["field"] == "email"


def test_register_weak_password_returns_400_with_field(client) -> None:
    response = client.post(REGISTER_URL, json={**REGISTER_BODY, "password": "secreta123"})

    assert response.status_code == 400
    body = response.json()
    assert body["error"] == "validation_error"
    assert body["field"] == "password"
    assert "mayúscula" in body["message"]


def test_login_returns_tokens(client, fake_db, monkeypatch, make_user) -> None:
    user = make_user(email="farmer@example.com", password="Secreta123")
    _patch_login(monkeypatch, user)

    response = client.post(LOGIN_URL, json=LOGIN_BODY)

    assert response.status_code == 200
    body = response.json()
    assert body["user"]["id"] == str(user.id)
    assert body["access_token"]
    assert body["refresh_token"]
    assert fake_db.commits == 1


def test_login_unknown_email_and_wrong_password_look_the_same(
    client, monkeypatch, make_user
) -> None:
    """El cliente no debe poder distinguir si el correo existe."""
    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: None)
    unknown = client.post(LOGIN_URL, json=LOGIN_BODY)

    user = make_user(email="farmer@example.com", password="Secreta123")
    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: user)
    wrong_password = client.post(LOGIN_URL, json={**LOGIN_BODY, "password": "OtraClave9"})

    assert unknown.status_code == wrong_password.status_code == 401
    assert (
        unknown.json()
        == wrong_password.json()
        == {"error": {"code": "unauthorized", "message": "Credenciales inválidas"}}
    )


def test_login_inactive_user_returns_403(client, monkeypatch, make_user) -> None:
    user = make_user(email="farmer@example.com", password="Secreta123", is_active=False)
    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: user)

    response = client.post(LOGIN_URL, json=LOGIN_BODY)

    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden"


def test_login_empty_password_returns_400(client) -> None:
    response = client.post(LOGIN_URL, json={**LOGIN_BODY, "password": ""})

    assert response.status_code == 400
    assert response.json()["field"] == "password"


def test_me_requires_bearer_token(client) -> None:
    response = client.get(ME_URL)

    assert response.status_code == 401
    assert response.json() == {"error": {"code": "unauthorized", "message": "No autenticado"}}


@pytest.mark.parametrize("token", ["esto-no-es-un-jwt", "aaa.bbb.ccc"])
def test_me_rejects_malformed_tokens_with_401(client, token: str) -> None:
    response = client.get(ME_URL, headers=_bearer(token))

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"


def test_me_rejects_expired_token(client, make_user) -> None:
    user = make_user()
    token = create_access_token(str(user.id), expires_delta=timedelta(minutes=-1))

    response = client.get(ME_URL, headers=_bearer(token))

    assert response.status_code == 401


def test_me_rejects_token_signed_with_another_secret(client, make_user) -> None:
    user = make_user()
    token = jwt.encode(
        {"sub": str(user.id), "exp": datetime.now(UTC) + timedelta(minutes=5)},
        "otro-secreto",
        algorithm=settings.jwt_algorithm,
    )

    response = client.get(ME_URL, headers=_bearer(token))

    assert response.status_code == 401


def test_me_rejects_token_without_sub(client) -> None:
    token = jwt.encode(
        {"exp": datetime.now(UTC) + timedelta(minutes=5)},
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
    )

    response = client.get(ME_URL, headers=_bearer(token))

    assert response.status_code == 401


def test_me_rejects_sub_that_is_not_a_uuid(client) -> None:
    token = create_access_token("no-es-un-uuid")

    response = client.get(ME_URL, headers=_bearer(token))

    assert response.status_code == 401


def test_me_rejects_unknown_user(client, make_user, monkeypatch) -> None:
    user = make_user()
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: None)

    response = client.get(ME_URL, headers=_bearer(create_access_token(str(user.id))))

    assert response.status_code == 401


def test_me_rejects_inactive_user(client, make_user, monkeypatch) -> None:
    user = make_user(is_active=False)
    _patch_current_user(monkeypatch, user)

    response = client.get(ME_URL, headers=_bearer(create_access_token(str(user.id))))

    assert response.status_code == 401


def test_me_returns_authenticated_user(client, make_user, monkeypatch) -> None:
    user = make_user(email="farmer@example.com", role="farmer")
    _patch_current_user(monkeypatch, user)

    response = client.get(
        ME_URL, headers=_bearer(create_access_token(str(user.id), role=user.role))
    )

    assert response.status_code == 200
    body = response.json()
    assert body == {
        "id": str(user.id),
        "email": "farmer@example.com",
        "full_name": user.full_name,
        "role": "farmer",
        "plan": "basic",
        "is_active": True,
        "created_at": body["created_at"],
    }
    assert "password_hash" not in body


def test_me_looks_up_the_user_from_the_token_subject(client, make_user, monkeypatch) -> None:
    user = make_user()
    requested_ids: list = []

    def _get_user_by_id(db, user_id):
        requested_ids.append(user_id)
        return user

    monkeypatch.setattr(repository, "get_user_by_id", _get_user_by_id)

    client.get(ME_URL, headers=_bearer(create_access_token(str(user.id))))

    assert requested_ids == [user.id]


# ---------------------------------------------------------------------------
# Autorización por roles
# ---------------------------------------------------------------------------


def test_require_roles_allows_matching_role(make_user) -> None:
    admin = make_user(role="admin")
    dependency = require_roles("admin", "agronomist")

    assert dependency(current_user=admin) is admin


def test_require_roles_rejects_other_role(make_user) -> None:
    farmer = make_user(role="farmer")

    with pytest.raises(ForbiddenError, match="permisos"):
        require_roles("admin")(current_user=farmer)


# ---------------------------------------------------------------------------
# Cambio de rol de usuario (solo administradores)
# ---------------------------------------------------------------------------


def _role_url(user_id: uuid.UUID) -> str:
    return ROLE_URL.format(user_id=user_id)


@pytest.mark.parametrize("new_role", ["farmer", "agronomist", "admin"])
def test_update_user_role_changes_target_role_and_commits(
    monkeypatch, fake_db, make_user, new_role
) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)
    monkeypatch.setattr(repository, "get_agronomist_profile", lambda db, *, user_id: None)
    created_profiles: list[uuid.UUID] = []
    monkeypatch.setattr(
        repository,
        "create_agronomist_profile",
        lambda db, *, user_id: created_profiles.append(user_id),
    )

    def _update(db, *, user, role):
        user.role = role
        return user

    monkeypatch.setattr(repository, "update_user_role", _update)

    updated = service.update_user_role(fake_db, actor=admin, target_id=farmer.id, new_role=new_role)

    assert updated is farmer
    assert farmer.role == new_role
    assert created_profiles == ([farmer.id] if new_role == "agronomist" else [])
    assert fake_db.commits == 1


def test_update_user_role_rejects_non_admin(monkeypatch, fake_db, make_user) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")
    target = make_user(email="otro@example.com", role="farmer")

    called: list = []

    def _update(db, **kwargs):
        called.append(kwargs)

    monkeypatch.setattr(repository, "update_user_role", _update)

    with pytest.raises(ForbiddenError, match="permisos"):
        service.update_user_role(fake_db, actor=farmer, target_id=target.id, new_role="admin")

    assert called == []
    assert fake_db.commits == 0


def test_update_user_role_missing_target_raises_not_found(monkeypatch, fake_db, make_user) -> None:
    admin = make_user(email="admin@example.com", role="admin")

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: None)

    with pytest.raises(NotFoundError, match="no encontrado"):
        service.update_user_role(
            fake_db, actor=admin, target_id=uuid.uuid4(), new_role="agronomist"
        )

    assert fake_db.commits == 0


def test_update_user_role_endpoint_returns_updated_user(
    client, make_user, monkeypatch, assignment_calls
) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    def _get_user_by_id(db, user_id):
        return admin if user_id == admin.id else farmer

    monkeypatch.setattr(repository, "get_user_by_id", _get_user_by_id)
    monkeypatch.setattr(repository, "get_agronomist_profile", lambda db, *, user_id: None)
    monkeypatch.setattr(repository, "create_agronomist_profile", lambda db, **kwargs: None)

    def _update(db, *, user, role):
        user.role = role
        return user

    monkeypatch.setattr(repository, "update_user_role", _update)

    token = create_access_token(str(admin.id), role="admin")
    response = client.patch(
        _role_url(farmer.id),
        json={"role": "agronomist"},
        headers=_bearer(token),
    )

    assert response.status_code == 200
    body = response.json()
    assert body["role"] == "agronomist"
    assert body["id"] == str(farmer.id)
    assert "password_hash" not in body
    # Al promover a agrónomo se intenta repartir las consultas pendientes.
    assert len(assignment_calls) == 1


def test_update_user_role_endpoint_rejects_invalid_role(client, make_user, monkeypatch) -> None:
    admin = make_user(email="admin@example.com", role="admin")

    def _get_user_by_id(db, user_id):
        return admin if user_id == admin.id else None

    monkeypatch.setattr(repository, "get_user_by_id", _get_user_by_id)

    token = create_access_token(str(admin.id), role="admin")
    response = client.patch(
        _role_url(uuid.uuid4()),
        json={"role": "owner"},
        headers=_bearer(token),
    )

    # `core/exceptions.py` reescribe los errores de validación Pydantic a 400.
    assert response.status_code == 400
    assert response.json()["error"] == "validation_error"


def test_update_user_role_endpoint_forbids_non_admin(client, make_user, monkeypatch) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")
    target = make_user(email="otro@example.com", role="farmer")

    def _get_user_by_id(db, user_id):
        return farmer if user_id == farmer.id else target

    monkeypatch.setattr(repository, "get_user_by_id", _get_user_by_id)

    token = create_access_token(str(farmer.id), role="farmer")
    response = client.patch(
        _role_url(target.id),
        json={"role": "admin"},
        headers=_bearer(token),
    )

    assert response.status_code == 403


def test_update_user_role_endpoint_requires_auth(client, make_user, monkeypatch) -> None:
    target = make_user(email="pepe@example.com", role="farmer")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: target)

    response = client.patch(_role_url(target.id), json={"role": "admin"})

    assert response.status_code == 401


# ---------------------------------------------------------------------------
# Perfiles de agrónomo y disponibilidad
# ---------------------------------------------------------------------------


@pytest.fixture
def assignment_calls(monkeypatch):
    """Evita tocar la BD de consultations y registra las llamadas de reparto."""
    calls: list[object] = []
    monkeypatch.setattr(
        consultations_service,
        "assign_pending_consultations",
        lambda db: calls.append(db),
    )
    return calls


def _profile(
    user_id: uuid.UUID,
    *,
    specialty: str | None = None,
    license_number: str | None = None,
    is_available: bool = True,
) -> AgronomistProfile:
    return AgronomistProfile(
        user_id=user_id,
        specialty=specialty,
        license_number=license_number,
        is_available=is_available,
    )


def _agronomist_url(agronomist_id: uuid.UUID) -> str:
    return ADMIN_AGRONOMIST_URL.format(agronomist_id=agronomist_id)


def test_list_available_agronomists_delegates_to_repository(
    monkeypatch, fake_db, make_user
) -> None:
    agronomist = make_user(role="agronomist")
    captured: dict = {}

    def _list(db, *, available_only):
        captured["available_only"] = available_only
        return [agronomist]

    monkeypatch.setattr(repository, "list_agronomists", _list)

    result = service.list_available_agronomists(fake_db, available_only=False)

    assert result == [agronomist]
    assert captured == {"available_only": False}


def test_promoting_to_agronomist_creates_profile(monkeypatch, fake_db, make_user) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)
    monkeypatch.setattr(repository, "get_agronomist_profile", lambda db, *, user_id: None)
    created: list[uuid.UUID] = []
    monkeypatch.setattr(
        repository,
        "create_agronomist_profile",
        lambda db, *, user_id: created.append(user_id),
    )

    def _update(db, *, user, role):
        user.role = role
        return user

    monkeypatch.setattr(repository, "update_user_role", _update)

    service.update_user_role(fake_db, actor=admin, target_id=farmer.id, new_role="agronomist")

    assert created == [farmer.id]
    assert fake_db.commits == 1


def test_promoting_keeps_existing_profile(monkeypatch, fake_db, make_user) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    agronomist = make_user(email="agro@example.com", role="agronomist")
    profile = _profile(agronomist.id)

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: agronomist)
    monkeypatch.setattr(repository, "get_agronomist_profile", lambda db, *, user_id: profile)
    created: list = []
    monkeypatch.setattr(
        repository,
        "create_agronomist_profile",
        lambda db, **kwargs: created.append(kwargs),
    )

    def _update(db, *, user, role):
        user.role = role
        return user

    monkeypatch.setattr(repository, "update_user_role", _update)

    service.update_user_role(fake_db, actor=admin, target_id=agronomist.id, new_role="agronomist")

    assert created == []


def test_demoting_from_agronomist_deletes_profile(monkeypatch, fake_db, make_user) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    agronomist = make_user(email="agro@example.com", role="agronomist")
    profile = _profile(agronomist.id)

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: agronomist)
    monkeypatch.setattr(repository, "get_agronomist_profile", lambda db, *, user_id: profile)
    deleted: list = []
    monkeypatch.setattr(
        repository,
        "delete_agronomist_profile",
        lambda db, *, profile: deleted.append(profile),
    )

    def _update(db, *, user, role):
        user.role = role
        return user

    monkeypatch.setattr(repository, "update_user_role", _update)

    service.update_user_role(fake_db, actor=admin, target_id=agronomist.id, new_role="farmer")

    assert deleted == [profile]
    assert fake_db.commits == 1


def test_update_agronomist_profile_updates_only_sent_fields(
    monkeypatch, fake_db, make_user
) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    agronomist = make_user(email="agro@example.com", role="agronomist")
    profile = _profile(agronomist.id, specialty="Vieja", license_number="AGR-1")

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: agronomist)
    monkeypatch.setattr(repository, "get_agronomist_profile", lambda db, *, user_id: profile)
    received: list[dict] = []

    def _update(db, *, profile, changes):
        received.append(changes)
        for field, value in changes.items():
            setattr(profile, field, value)
        return profile

    monkeypatch.setattr(repository, "update_agronomist_profile", _update)

    updated = service.update_agronomist_profile(
        fake_db,
        actor=admin,
        agronomist_id=agronomist.id,
        payload=UpdateAgronomistProfileRequest(specialty="Fitopatología"),
    )

    assert updated is agronomist
    assert received == [{"specialty": "Fitopatología"}]
    assert profile.license_number == "AGR-1"
    assert fake_db.commits == 1


def test_update_agronomist_profile_rejects_non_admin(monkeypatch, fake_db, make_user) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")
    target = make_user(email="agro@example.com", role="agronomist")
    called: list = []
    monkeypatch.setattr(
        repository,
        "update_agronomist_profile",
        lambda db, **kwargs: called.append(kwargs),
    )

    with pytest.raises(ForbiddenError, match="permisos"):
        service.update_agronomist_profile(
            fake_db,
            actor=farmer,
            agronomist_id=target.id,
            payload=UpdateAgronomistProfileRequest(is_available=False),
        )

    assert called == []
    assert fake_db.commits == 0


def test_update_agronomist_profile_missing_target_raises_not_found(
    monkeypatch, fake_db, make_user
) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: None)

    with pytest.raises(NotFoundError, match="Agrónomo no encontrado"):
        service.update_agronomist_profile(
            fake_db,
            actor=admin,
            agronomist_id=uuid.uuid4(),
            payload=UpdateAgronomistProfileRequest(),
        )

    assert fake_db.commits == 0


def test_update_agronomist_profile_rejects_user_without_agronomist_role(
    monkeypatch, fake_db, make_user
) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)

    with pytest.raises(NotFoundError, match="Agrónomo no encontrado"):
        service.update_agronomist_profile(
            fake_db,
            actor=admin,
            agronomist_id=farmer.id,
            payload=UpdateAgronomistProfileRequest(),
        )


def test_update_agronomist_profile_missing_profile_raises_not_found(
    monkeypatch, fake_db, make_user
) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    agronomist = make_user(email="agro@example.com", role="agronomist")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: agronomist)
    monkeypatch.setattr(repository, "get_agronomist_profile", lambda db, *, user_id: None)

    with pytest.raises(NotFoundError, match="Perfil de agrónomo no encontrado"):
        service.update_agronomist_profile(
            fake_db,
            actor=admin,
            agronomist_id=agronomist.id,
            payload=UpdateAgronomistProfileRequest(),
        )


def test_agronomists_endpoint_returns_profiles(client, make_user, monkeypatch) -> None:
    user_id = uuid.uuid4()
    profile = _profile(user_id, specialty="Café", license_number="AGR-1")
    agronomist = make_user(
        email="agro@example.com",
        role="agronomist",
        user_id=user_id,
        agronomist_profile=profile,
    )
    admin = make_user(email="admin@example.com", role="admin")

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: admin)
    monkeypatch.setattr(repository, "list_agronomists", lambda db, *, available_only: [agronomist])

    token = create_access_token(str(admin.id), role="admin")
    response = client.get(AGRONOMISTS_URL, headers=_bearer(token))

    assert response.status_code == 200
    body = response.json()
    assert [item["id"] for item in body] == [str(agronomist.id)]
    assert body[0]["profile"]["specialty"] == "Café"
    assert body[0]["profile"]["is_available"] is True


def test_agronomists_endpoint_passes_available_only(client, make_user, monkeypatch) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    captured: dict = {}

    def _list(db, *, available_only):
        captured["available_only"] = available_only
        return []

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: admin)
    monkeypatch.setattr(repository, "list_agronomists", _list)

    token = create_access_token(str(admin.id), role="admin")
    response = client.get(f"{AGRONOMISTS_URL}?available_only=false", headers=_bearer(token))

    assert response.status_code == 200
    assert captured == {"available_only": False}


def test_agronomists_endpoint_requires_auth(client) -> None:
    response = client.get(AGRONOMISTS_URL)

    assert response.status_code == 401


def test_get_agronomist_returns_active_agronomist(monkeypatch, fake_db, make_user) -> None:
    agronomist = make_user(email="agro@example.com", role="agronomist")
    monkeypatch.setattr(
        repository,
        "get_agronomist_with_profile",
        lambda db, *, user_id: agronomist,
    )

    result = service.get_agronomist(fake_db, user_id=agronomist.id)

    assert result is agronomist


def test_get_agronomist_rejects_non_agronomist(monkeypatch, fake_db, make_user) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")
    monkeypatch.setattr(
        repository,
        "get_agronomist_with_profile",
        lambda db, *, user_id: farmer,
    )

    with pytest.raises(NotFoundError, match="Agrónomo no encontrado"):
        service.get_agronomist(fake_db, user_id=farmer.id)


def test_get_agronomist_rejects_inactive_or_missing(monkeypatch, fake_db, make_user) -> None:
    inactive = make_user(email="baja@example.com", role="agronomist")
    inactive.is_active = False
    monkeypatch.setattr(
        repository,
        "get_agronomist_with_profile",
        lambda db, *, user_id: inactive if user_id == inactive.id else None,
    )

    with pytest.raises(NotFoundError, match="Agrónomo no encontrado"):
        service.get_agronomist(fake_db, user_id=inactive.id)

    with pytest.raises(NotFoundError, match="Agrónomo no encontrado"):
        service.get_agronomist(fake_db, user_id=uuid.uuid4())


def test_get_user_name_returns_full_name_or_none(monkeypatch, fake_db, make_user) -> None:
    user = make_user(email="agro@example.com", full_name="Carlos Agrónomo")
    monkeypatch.setattr(
        repository,
        "get_user_by_id",
        lambda db, user_id: user if user_id == user.id else None,
    )

    assert service.get_user_name(fake_db, user_id=user.id) == "Carlos Agrónomo"
    assert service.get_user_name(fake_db, user_id=uuid.uuid4()) is None


def test_agronomist_me_endpoint_returns_own_profile(client, make_user, monkeypatch) -> None:
    user_id = uuid.uuid4()
    profile = _profile(user_id, specialty="Café", license_number="AGR-1")
    agronomist = make_user(
        email="agro@example.com",
        role="agronomist",
        user_id=user_id,
        agronomist_profile=profile,
    )

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: agronomist)
    monkeypatch.setattr(
        repository,
        "get_agronomist_with_profile",
        lambda db, *, user_id: agronomist,
    )

    token = create_access_token(str(agronomist.id), role="agronomist")
    response = client.get(f"{AGRONOMISTS_URL}/me", headers=_bearer(token))

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == str(agronomist.id)
    assert body["profile"]["specialty"] == "Café"
    assert body["profile"]["is_available"] is True


def test_agronomist_me_endpoint_rejects_non_agronomist(client, make_user, monkeypatch) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)
    monkeypatch.setattr(
        repository,
        "get_agronomist_with_profile",
        lambda db, *, user_id: farmer,
    )

    token = create_access_token(str(farmer.id), role="farmer")
    response = client.get(f"{AGRONOMISTS_URL}/me", headers=_bearer(token))

    assert response.status_code == 404


def test_agronomist_me_endpoint_requires_auth(client) -> None:
    response = client.get(f"{AGRONOMISTS_URL}/me")

    assert response.status_code == 401


def test_update_agronomist_profile_endpoint_returns_updated_profile(
    client, make_user, monkeypatch, assignment_calls
) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    agronomist_id = uuid.uuid4()
    profile = _profile(agronomist_id)
    agronomist = make_user(
        email="agro@example.com",
        role="agronomist",
        user_id=agronomist_id,
        agronomist_profile=profile,
    )

    def _get_user_by_id(db, user_id):
        return admin if user_id == admin.id else agronomist

    def _update(db, *, profile, changes):
        for field, value in changes.items():
            setattr(profile, field, value)
        return profile

    monkeypatch.setattr(repository, "get_user_by_id", _get_user_by_id)
    monkeypatch.setattr(repository, "get_agronomist_profile", lambda db, *, user_id: profile)
    monkeypatch.setattr(repository, "update_agronomist_profile", _update)

    token = create_access_token(str(admin.id), role="admin")
    response = client.patch(
        _agronomist_url(agronomist.id),
        json={"specialty": "Fitopatología en café", "is_available": True},
        headers=_bearer(token),
    )

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == str(agronomist.id)
    assert body["profile"]["specialty"] == "Fitopatología en café"
    assert body["profile"]["is_available"] is True
    # Pasar a disponible dispara el reparto de consultas pendientes.
    assert len(assignment_calls) == 1


def test_update_agronomist_profile_endpoint_rejects_invalid_body(
    client, make_user, monkeypatch
) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: admin)

    token = create_access_token(str(admin.id), role="admin")
    response = client.patch(
        _agronomist_url(uuid.uuid4()),
        json={"licencia": "AGR-1"},
        headers=_bearer(token),
    )

    assert response.status_code == 400
    assert response.json()["error"] == "validation_error"


def test_update_agronomist_profile_endpoint_forbids_non_admin(
    client, make_user, monkeypatch
) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")
    agronomist = make_user(email="agro@example.com", role="agronomist")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)

    token = create_access_token(str(farmer.id), role="farmer")
    response = client.patch(
        _agronomist_url(agronomist.id),
        json={"is_available": False},
        headers=_bearer(token),
    )

    assert response.status_code == 403


def test_update_agronomist_profile_endpoint_missing_target_returns_404(
    client, make_user, monkeypatch
) -> None:
    admin = make_user(email="admin@example.com", role="admin")

    def _get_user_by_id(db, user_id):
        return admin if user_id == admin.id else None

    monkeypatch.setattr(repository, "get_user_by_id", _get_user_by_id)

    token = create_access_token(str(admin.id), role="admin")
    response = client.patch(
        _agronomist_url(uuid.uuid4()),
        json={"is_available": False},
        headers=_bearer(token),
    )

    assert response.status_code == 404


def test_update_agronomist_profile_endpoint_requires_auth(client) -> None:
    response = client.patch(_agronomist_url(uuid.uuid4()), json={"is_available": False})

    assert response.status_code == 401


# ---------------------------------------------------------------------------
# Panel de administración: listar usuarios y activar/desactivar cuentas
# ---------------------------------------------------------------------------


def _admin_user_url(user_id: uuid.UUID) -> str:
    return ADMIN_USER_URL.format(user_id=user_id)


def test_create_user_endpoint_creates_account_with_admin_role(
    client, make_user, monkeypatch
) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    created = make_user(email="nuevo@example.com", role="agronomist")
    received: dict = {}

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: admin)
    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: None)
    monkeypatch.setattr(repository, "get_agronomist_profile", lambda db, *, user_id: None)
    monkeypatch.setattr(repository, "create_agronomist_profile", lambda db, *, user_id: None)

    def _create_user(db, **kwargs):
        received.update(kwargs)
        return created

    monkeypatch.setattr(repository, "create_user", _create_user)

    token = create_access_token(str(admin.id), role="admin")
    response = client.post(
        ADMIN_USERS_URL,
        json={
            "email": "nuevo@example.com",
            "password": "NuevaClave9!",
            "full_name": "Nuevo Usuario",
            "role": "agronomist",
        },
        headers=_bearer(token),
    )

    assert response.status_code == 201
    assert response.json()["email"] == "nuevo@example.com"
    assert received["role"] == "agronomist"
    assert verify_password("NuevaClave9!", received["password_hash"])


def test_create_user_endpoint_rejects_weak_password(client, make_user, monkeypatch) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: admin)

    token = create_access_token(str(admin.id), role="admin")
    response = client.post(
        ADMIN_USERS_URL,
        json={
            "email": "nuevo@example.com",
            "password": "Secreta123",
            "full_name": "Nuevo Usuario",
        },
        headers=_bearer(token),
    )

    assert response.status_code == 400
    assert response.json()["field"] == "password"


def test_create_user_endpoint_forbids_non_admin(client, make_user, monkeypatch) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)

    token = create_access_token(str(farmer.id), role="farmer")
    response = client.post(
        ADMIN_USERS_URL,
        json={
            "email": "nuevo@example.com",
            "password": "NuevaClave9!",
            "full_name": "Nuevo Usuario",
        },
        headers=_bearer(token),
    )

    assert response.status_code == 403


def test_create_user_endpoint_duplicate_email_returns_409(client, make_user, monkeypatch) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    existing = make_user(email="nuevo@example.com")

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: admin)
    monkeypatch.setattr(repository, "get_user_by_email", lambda db, email: existing)

    token = create_access_token(str(admin.id), role="admin")
    response = client.post(
        ADMIN_USERS_URL,
        json={
            "email": "nuevo@example.com",
            "password": "NuevaClave9!",
            "full_name": "Nuevo Usuario",
        },
        headers=_bearer(token),
    )

    assert response.status_code == 409


def test_get_user_endpoint_returns_user_by_id(client, make_user, monkeypatch) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    def _get_user_by_id(db, user_id):
        return admin if user_id == admin.id else farmer

    monkeypatch.setattr(repository, "get_user_by_id", _get_user_by_id)

    token = create_access_token(str(admin.id), role="admin")
    response = client.get(_admin_user_url(farmer.id), headers=_bearer(token))

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == str(farmer.id)
    assert body["email"] == "pepe@example.com"
    assert "password_hash" not in body


def test_get_user_endpoint_missing_user_returns_404(client, make_user, monkeypatch) -> None:
    admin = make_user(email="admin@example.com", role="admin")

    def _get_user_by_id(db, user_id):
        return admin if user_id == admin.id else None

    monkeypatch.setattr(repository, "get_user_by_id", _get_user_by_id)

    token = create_access_token(str(admin.id), role="admin")
    response = client.get(_admin_user_url(uuid.uuid4()), headers=_bearer(token))

    assert response.status_code == 404


def test_get_user_endpoint_forbids_non_admin(client, make_user, monkeypatch) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")
    other = make_user(email="otro@example.com")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)

    token = create_access_token(str(farmer.id), role="farmer")
    response = client.get(_admin_user_url(other.id), headers=_bearer(token))

    assert response.status_code == 403


def test_get_user_endpoint_requires_auth(client) -> None:
    response = client.get(_admin_user_url(uuid.uuid4()))

    assert response.status_code == 401


def test_list_users_returns_all_users(monkeypatch, fake_db, make_user) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    monkeypatch.setattr(repository, "list_users", lambda db: [admin, farmer])

    users = service.list_users(fake_db, actor=admin)

    assert users == [admin, farmer]


def test_list_users_rejects_non_admin(monkeypatch, fake_db, make_user) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")

    called: list = []
    monkeypatch.setattr(repository, "list_users", lambda db: called.append(db))

    with pytest.raises(ForbiddenError, match="permisos"):
        service.list_users(fake_db, actor=farmer)

    assert called == []


def test_set_user_active_deactivates_and_revokes_sessions(monkeypatch, fake_db, make_user) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)

    received: list[dict] = []

    def _set_active(db, *, user, is_active):
        user.is_active = is_active
        received.append({"user": user, "is_active": is_active})
        return user

    revoked: list[uuid.UUID] = []
    monkeypatch.setattr(repository, "set_user_active", _set_active)
    monkeypatch.setattr(
        repository,
        "revoke_all_refresh_tokens",
        lambda db, *, user_id, revoked_at: revoked.append(user_id),
    )

    updated = service.set_user_active(fake_db, actor=admin, target_id=farmer.id, is_active=False)

    assert updated is farmer
    assert farmer.is_active is False
    assert received == [{"user": farmer, "is_active": False}]
    assert revoked == [farmer.id]
    assert fake_db.commits == 1


def test_set_user_active_reactivates_without_revoking_sessions(
    monkeypatch, fake_db, make_user
) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer", is_active=False)

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)

    def _set_active(db, *, user, is_active):
        user.is_active = is_active
        return user

    revoked: list[uuid.UUID] = []
    monkeypatch.setattr(repository, "set_user_active", _set_active)
    monkeypatch.setattr(
        repository,
        "revoke_all_refresh_tokens",
        lambda db, *, user_id, revoked_at: revoked.append(user_id),
    )

    service.set_user_active(fake_db, actor=admin, target_id=farmer.id, is_active=True)

    assert farmer.is_active is True
    assert revoked == []
    assert fake_db.commits == 1


def test_set_user_active_rejects_non_admin(monkeypatch, fake_db, make_user) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")
    target = make_user(email="otro@example.com", role="farmer")

    called: list = []
    monkeypatch.setattr(
        repository,
        "set_user_active",
        lambda db, **kwargs: called.append(kwargs),
    )

    with pytest.raises(ForbiddenError, match="permisos"):
        service.set_user_active(fake_db, actor=farmer, target_id=target.id, is_active=False)

    assert called == []
    assert fake_db.commits == 0


def test_set_user_active_missing_target_raises_not_found(monkeypatch, fake_db, make_user) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: None)

    with pytest.raises(NotFoundError, match="no encontrado"):
        service.set_user_active(fake_db, actor=admin, target_id=uuid.uuid4(), is_active=False)

    assert fake_db.commits == 0


def test_list_users_endpoint_returns_all_users(client, make_user, monkeypatch) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: admin)
    monkeypatch.setattr(repository, "list_users", lambda db: [admin, farmer])

    token = create_access_token(str(admin.id), role="admin")
    response = client.get(ADMIN_USERS_URL, headers=_bearer(token))

    assert response.status_code == 200
    body = response.json()
    assert [user["id"] for user in body] == [str(admin.id), str(farmer.id)]
    assert all("password_hash" not in user for user in body)


def test_list_users_endpoint_forbids_non_admin(client, make_user, monkeypatch) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)

    token = create_access_token(str(farmer.id), role="farmer")
    response = client.get(ADMIN_USERS_URL, headers=_bearer(token))

    assert response.status_code == 403


def test_list_users_endpoint_requires_auth(client) -> None:
    response = client.get(ADMIN_USERS_URL)

    assert response.status_code == 401


def test_set_user_active_endpoint_returns_updated_user(client, make_user, monkeypatch) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    def _get_user_by_id(db, user_id):
        return admin if user_id == admin.id else farmer

    def _set_active(db, *, user, is_active):
        user.is_active = is_active
        return user

    monkeypatch.setattr(repository, "get_user_by_id", _get_user_by_id)
    monkeypatch.setattr(repository, "set_user_active", _set_active)
    monkeypatch.setattr(repository, "revoke_all_refresh_tokens", lambda db, **kwargs: None)

    token = create_access_token(str(admin.id), role="admin")
    response = client.patch(
        _admin_user_url(farmer.id),
        json={"is_active": False},
        headers=_bearer(token),
    )

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == str(farmer.id)
    assert body["is_active"] is False
    assert "password_hash" not in body


def test_set_user_active_endpoint_rejects_invalid_body(client, make_user, monkeypatch) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    target = make_user(email="pepe@example.com", role="farmer")

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: admin)

    token = create_access_token(str(admin.id), role="admin")
    response = client.patch(
        _admin_user_url(target.id),
        json={"is_active": "quizás"},
        headers=_bearer(token),
    )

    assert response.status_code == 400
    assert response.json()["error"] == "validation_error"


def test_set_user_active_endpoint_forbids_non_admin(client, make_user, monkeypatch) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")
    target = make_user(email="otro@example.com", role="farmer")

    def _get_user_by_id(db, user_id):
        return farmer if user_id == farmer.id else target

    monkeypatch.setattr(repository, "get_user_by_id", _get_user_by_id)

    token = create_access_token(str(farmer.id), role="farmer")
    response = client.patch(
        _admin_user_url(target.id),
        json={"is_active": True},
        headers=_bearer(token),
    )

    assert response.status_code == 403


def test_set_user_active_endpoint_missing_target_returns_404(
    client, make_user, monkeypatch
) -> None:
    admin = make_user(email="admin@example.com", role="admin")

    def _get_user_by_id(db, user_id):
        return admin if user_id == admin.id else None

    monkeypatch.setattr(repository, "get_user_by_id", _get_user_by_id)

    token = create_access_token(str(admin.id), role="admin")
    response = client.patch(
        _admin_user_url(uuid.uuid4()),
        json={"is_active": False},
        headers=_bearer(token),
    )

    assert response.status_code == 404


def test_set_user_active_endpoint_requires_auth(client, make_user, monkeypatch) -> None:
    target = make_user(email="pepe@example.com", role="farmer")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: target)

    response = client.patch(
        _admin_user_url(target.id),
        json={"is_active": False},
    )

    assert response.status_code == 401


# ---------------------------------------------------------------------------
# Router: cerrar sesión
# ---------------------------------------------------------------------------

LOGOUT_URL = f"{API}/auth/logout"


def test_logout_revokes_the_session_and_commits(client, fake_db, monkeypatch, make_user) -> None:
    user = make_user()
    revoked: list[dict] = []

    def _revoke(db, *, user_id, token_hash, revoked_at):
        revoked.append({"user_id": user_id, "token_hash": token_hash, "revoked_at": revoked_at})

    _patch_current_user(monkeypatch, user)
    monkeypatch.setattr(repository, "revoke_refresh_token", _revoke)

    response = client.post(
        LOGOUT_URL,
        json={"refresh_token": "refresh-token"},
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 200
    assert response.json() == {"message": "Sesión cerrada correctamente."}
    assert fake_db.commits == 1
    assert len(revoked) == 1
    assert revoked[0]["user_id"] == user.id
    assert revoked[0]["token_hash"] == hashlib.sha256(b"refresh-token").hexdigest()


def test_logout_is_idempotent_when_the_session_was_already_revoked(
    client, fake_db, monkeypatch, make_user
) -> None:
    user = make_user()
    _patch_current_user(monkeypatch, user)
    monkeypatch.setattr(repository, "revoke_refresh_token", lambda db, **kwargs: False)

    response = client.post(
        LOGOUT_URL,
        json={"refresh_token": "refresh-token"},
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 200
    assert fake_db.commits == 1


def test_logout_requires_authentication(client) -> None:
    response = client.post(LOGOUT_URL, json={"refresh_token": "refresh-token"})

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"


def test_logout_requires_a_refresh_token(client, monkeypatch, make_user) -> None:
    user = make_user()
    _patch_current_user(monkeypatch, user)

    response = client.post(
        LOGOUT_URL,
        json={},
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 400
    assert response.json()["field"] == "refresh_token"


def test_logout_rejects_empty_refresh_token(client, monkeypatch, make_user) -> None:
    user = make_user()
    _patch_current_user(monkeypatch, user)

    response = client.post(
        LOGOUT_URL,
        json={"refresh_token": ""},
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 400
    assert response.json()["field"] == "refresh_token"


# ---------------------------------------------------------------------------
# Renovar sesión (refresh) con rotación
# ---------------------------------------------------------------------------

REFRESH_URL = f"{API}/auth/refresh"
REFRESH_BODY = {"refresh_token": "refresh-token"}


def _stored_refresh_token(user, *, token: str = "refresh-token", **overrides):
    now = datetime.now(UTC)
    defaults = {
        "id": uuid.uuid4(),
        "user_id": user.id,
        "token_hash": service._hash_refresh_token(token),
        "expires_at": now + timedelta(days=1),
        "revoked_at": None,
        "created_at": now,
    }
    return RefreshToken(**{**defaults, **overrides})


@pytest.fixture
def refresh_store(monkeypatch, make_user):
    user = make_user()
    stored = _stored_refresh_token(user)
    state = {"revoked": [], "issued": []}

    monkeypatch.setattr(
        repository,
        "get_refresh_token_by_hash",
        lambda db, *, token_hash: stored,
    )
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: user)

    def _revoke(db, *, user_id, token_hash, revoked_at):
        state["revoked"].append({"user_id": user_id, "token_hash": token_hash})
        stored.revoked_at = revoked_at
        return True

    def _add(db, *, user, token_hash, expires_at):
        state["issued"].append({"user": user, "token_hash": token_hash})

    monkeypatch.setattr(repository, "revoke_refresh_token", _revoke)
    monkeypatch.setattr(repository, "add_refresh_token", _add)

    return SimpleNamespace(user=user, stored=stored, state=state)


def test_refresh_rotates_the_session(fake_db, refresh_store) -> None:
    response = service.refresh_session(
        fake_db,
        RefreshRequest(refresh_token="refresh-token"),
    )

    assert fake_db.commits == 1
    assert len(refresh_store.state["revoked"]) == 1
    assert len(refresh_store.state["issued"]) == 1
    assert response.refresh_token != "refresh-token"
    assert decode_token(response.access_token)["sub"] == str(refresh_store.user.id)
    assert refresh_store.stored.revoked_at is not None


def test_refresh_token_cannot_be_reused(fake_db, refresh_store) -> None:
    service.refresh_session(fake_db, RefreshRequest(refresh_token="refresh-token"))

    with pytest.raises(UnauthorizedError, match="Sesión inválida o expirada"):
        service.refresh_session(fake_db, RefreshRequest(refresh_token="refresh-token"))

    assert fake_db.commits == 1
    assert len(refresh_store.state["issued"]) == 1


def test_refresh_rejects_unknown_token(fake_db, monkeypatch) -> None:
    monkeypatch.setattr(
        repository,
        "get_refresh_token_by_hash",
        lambda db, *, token_hash: None,
    )

    with pytest.raises(UnauthorizedError, match="Sesión inválida o expirada"):
        service.refresh_session(fake_db, RefreshRequest(refresh_token="no-existe"))

    assert fake_db.commits == 0


def test_refresh_rejects_revoked_token(fake_db, refresh_store) -> None:
    refresh_store.stored.revoked_at = datetime.now(UTC)

    with pytest.raises(UnauthorizedError, match="Sesión inválida o expirada"):
        service.refresh_session(fake_db, RefreshRequest(refresh_token="refresh-token"))

    assert fake_db.commits == 0


def test_refresh_rejects_expired_token(fake_db, refresh_store) -> None:
    refresh_store.stored.expires_at = datetime.now(UTC) - timedelta(seconds=1)

    with pytest.raises(UnauthorizedError, match="Sesión inválida o expirada"):
        service.refresh_session(fake_db, RefreshRequest(refresh_token="refresh-token"))

    assert fake_db.commits == 0


def test_refresh_rejects_inactive_user(fake_db, refresh_store) -> None:
    refresh_store.user.is_active = False

    with pytest.raises(UnauthorizedError, match="Sesión inválida o expirada"):
        service.refresh_session(fake_db, RefreshRequest(refresh_token="refresh-token"))

    assert fake_db.commits == 0


def test_refresh_rejects_concurrent_rotation(fake_db, refresh_store, monkeypatch) -> None:
    monkeypatch.setattr(repository, "revoke_refresh_token", lambda db, **kwargs: False)

    with pytest.raises(UnauthorizedError, match="Sesión inválida o expirada"):
        service.refresh_session(fake_db, RefreshRequest(refresh_token="refresh-token"))

    assert fake_db.commits == 0
    assert refresh_store.state["issued"] == []


def test_refresh_endpoint_returns_new_tokens(client, fake_db, refresh_store) -> None:
    response = client.post(REFRESH_URL, json=REFRESH_BODY)

    assert response.status_code == 200
    body = response.json()
    assert body["user"]["id"] == str(refresh_store.user.id)
    assert body["access_token"]
    assert body["refresh_token"] != "refresh-token"
    assert fake_db.commits == 1


def test_refresh_endpoint_invalid_token_returns_401(client, monkeypatch) -> None:
    monkeypatch.setattr(
        repository,
        "get_refresh_token_by_hash",
        lambda db, *, token_hash: None,
    )

    response = client.post(REFRESH_URL, json=REFRESH_BODY)

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"


def test_refresh_endpoint_requires_refresh_token(client) -> None:
    response = client.post(REFRESH_URL, json={})

    assert response.status_code == 400
    assert response.json()["field"] == "refresh_token"


def test_refresh_endpoint_rejects_empty_refresh_token(client) -> None:
    response = client.post(REFRESH_URL, json={"refresh_token": ""})

    assert response.status_code == 400
    assert response.json()["field"] == "refresh_token"


# ---------------------------------------------------------------------------
# PATCH /agronomists/me — el agrónomo edita su propio perfil
# ---------------------------------------------------------------------------


@pytest.fixture
def own_agronomist_setup(monkeypatch, make_user):
    """Agrónomo autenticado con perfil y su update aplicado en memoria."""
    agronomist = make_user(email="agro@example.com", role="agronomist")
    profile = _profile(agronomist.id, is_available=False)
    agronomist.agronomist_profile = profile

    def _update(db, *, profile, changes):
        for field, value in changes.items():
            setattr(profile, field, value)
        return profile

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: agronomist)
    monkeypatch.setattr(repository, "get_agronomist_profile", lambda db, *, user_id: profile)
    monkeypatch.setattr(repository, "update_agronomist_profile", _update)
    return agronomist, profile


def test_update_own_agronomist_profile_only_sent_fields(
    fake_db, make_user, own_agronomist_setup
) -> None:
    agronomist, profile = own_agronomist_setup

    result = service.update_own_agronomist_profile(
        fake_db,
        actor=agronomist,
        payload=UpdateAgronomistProfileRequest(is_available=True),
    )

    assert result is agronomist
    assert profile.is_available is True
    # No se tocó lo que no vino en el body.
    assert profile.specialty is None


def test_update_own_agronomist_profile_rejects_non_agronomist(
    fake_db, make_user, monkeypatch
) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")

    with pytest.raises(NotFoundError, match="Agrónomo no encontrado"):
        service.update_own_agronomist_profile(
            fake_db,
            actor=farmer,
            payload=UpdateAgronomistProfileRequest(is_available=True),
        )


def test_update_own_agronomist_profile_missing_profile_404(fake_db, make_user, monkeypatch) -> None:
    agronomist = make_user(email="agro@example.com", role="agronomist")
    monkeypatch.setattr(repository, "get_agronomist_profile", lambda db, *, user_id: None)

    with pytest.raises(NotFoundError, match="Perfil de agrónomo no encontrado"):
        service.update_own_agronomist_profile(
            fake_db,
            actor=agronomist,
            payload=UpdateAgronomistProfileRequest(is_available=True),
        )


def test_update_own_agronomist_profile_endpoint_returns_profile(
    client, make_user, monkeypatch, assignment_calls
) -> None:
    agronomist = make_user(email="agro@example.com", role="agronomist")
    profile = _profile(agronomist.id, specialty="Café", is_available=False)
    agronomist.agronomist_profile = profile

    def _update(db, *, profile, changes):
        for field, value in changes.items():
            setattr(profile, field, value)
        return profile

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: agronomist)
    monkeypatch.setattr(repository, "get_agronomist_profile", lambda db, *, user_id: profile)
    monkeypatch.setattr(repository, "update_agronomist_profile", _update)

    token = create_access_token(str(agronomist.id), role="agronomist")
    response = client.patch(
        f"{AGRONOMISTS_URL}/me",
        json={"is_available": True},
        headers=_bearer(token),
    )

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == str(agronomist.id)
    assert body["profile"]["is_available"] is True
    assert body["profile"]["specialty"] == "Café"
    # Pasar a disponible dispara el reparto de consultas pendientes.
    assert len(assignment_calls) == 1


def test_update_own_agronomist_profile_endpoint_not_available_does_not_assign(
    client, make_user, monkeypatch, assignment_calls
) -> None:
    agronomist = make_user(email="agro@example.com", role="agronomist")
    profile = _profile(agronomist.id, is_available=True)
    agronomist.agronomist_profile = profile

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: agronomist)
    monkeypatch.setattr(repository, "get_agronomist_profile", lambda db, *, user_id: profile)
    monkeypatch.setattr(
        repository,
        "update_agronomist_profile",
        lambda db, *, profile, changes: profile,
    )

    token = create_access_token(str(agronomist.id), role="agronomist")
    response = client.patch(
        f"{AGRONOMISTS_URL}/me",
        json={"is_available": False},
        headers=_bearer(token),
    )

    assert response.status_code == 200
    # Pasar a no disponible no reparte consultas.
    assert assignment_calls == []


def test_update_own_agronomist_profile_endpoint_forbids_farmer(
    client, make_user, monkeypatch
) -> None:
    farmer = make_user(email="pepe@example.com", role="farmer")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)

    token = create_access_token(str(farmer.id), role="farmer")
    response = client.patch(
        f"{AGRONOMISTS_URL}/me",
        json={"is_available": True},
        headers=_bearer(token),
    )

    assert response.status_code == 404


def test_update_own_agronomist_profile_endpoint_rejects_invalid_body(
    client, make_user, monkeypatch
) -> None:
    agronomist = make_user(email="agro@example.com", role="agronomist")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: agronomist)

    token = create_access_token(str(agronomist.id), role="agronomist")
    response = client.patch(
        f"{AGRONOMISTS_URL}/me",
        json={"disponible": True},
        headers=_bearer(token),
    )

    assert response.status_code == 400
    assert response.json()["error"] == "validation_error"


def test_update_own_agronomist_profile_endpoint_requires_auth(client) -> None:
    response = client.patch(f"{AGRONOMISTS_URL}/me", json={"is_available": True})

    assert response.status_code == 401
