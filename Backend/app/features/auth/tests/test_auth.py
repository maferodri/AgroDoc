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
from app.features.auth.models import RefreshToken
from app.features.auth.schemas import (
    AuthResponse,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    User,
)

# Rutas definidas en `docs/openapi.yaml`.
API = "/api/v1"
REGISTER_URL = f"{API}/auth/register"
LOGIN_URL = f"{API}/auth/login"
ME_URL = f"{API}/users/me"
ROLE_URL = f"{API}/users/{{user_id}}/role"
ADMIN_USERS_URL = f"{API}/admin/users"
ADMIN_USER_URL = f"{API}/admin/users/{{user_id}}"

REGISTER_BODY = {
    "email": "farmer@example.com",
    "password": "Secreta123",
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
    ],
)
def test_register_password_policy_reports_each_missing_rule(password: str, fragment: str) -> None:
    with pytest.raises(ValidationError) as exc_info:
        _register_payload(password=password)

    assert fragment in str(exc_info.value)


def test_register_accepts_valid_password() -> None:
    assert _register_payload(password="OtraClave9").password == "OtraClave9"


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
    assert verify_password("Secreta123", create_calls["password_hash"])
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
    updated_calls: dict = {}

    def _update(db, **kwargs):
        updated_calls.update(kwargs)

    monkeypatch.setattr(repository, "update_user_role", _update)

    service.update_user_role(fake_db, actor=admin, target_id=farmer.id, new_role=new_role)

    assert updated_calls == {"user": farmer, "role": new_role}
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


def test_update_user_role_endpoint_returns_updated_user(client, make_user, monkeypatch) -> None:
    admin = make_user(email="admin@example.com", role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    def _get_user_by_id(db, user_id):
        return admin if user_id == admin.id else farmer

    monkeypatch.setattr(repository, "get_user_by_id", _get_user_by_id)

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
# Panel de administración: listar usuarios y activar/desactivar cuentas
# ---------------------------------------------------------------------------


def _admin_user_url(user_id: uuid.UUID) -> str:
    return ADMIN_USER_URL.format(user_id=user_id)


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
