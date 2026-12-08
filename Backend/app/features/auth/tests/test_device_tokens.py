"""Tests de tokens de dispositivo para notificaciones push (Bloque 7).

Cubren el contrato HTTP `POST/DELETE /users/me/device-tokens`, la capa
`service` y la lógica de alta/baja del `repository` (sin Postgres).

Igual que el resto del feature: `FakeSession` sustituye la sesión y la capa
`repository` se reemplaza con `monkeypatch` en los tests de service/router.
"""

import uuid
from datetime import UTC, datetime
from typing import cast
from urllib.parse import quote

import pytest
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.security import create_access_token
from app.features.auth import repository, service
from app.features.auth.models import DeviceToken
from app.features.auth.schemas import DevicePlatform, RegisterDeviceTokenRequest

API = "/api/v1"
DEVICE_TOKENS_URL = f"{API}/users/me/device-tokens"
DEVICE_TOKEN_URL = f"{API}/users/me/device-tokens/{{token}}"

TOKEN = "ExponentPushToken[abc123]"


def _bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _patch_current_user(monkeypatch, user) -> None:
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: user)


def _device_token(
    user_id: uuid.UUID,
    *,
    token: str = TOKEN,
    platform: str = "ios",
) -> DeviceToken:
    return DeviceToken(
        id=uuid.uuid4(),
        user_id=user_id,
        token=token,
        platform=platform,
        created_at=datetime.now(UTC),
    )


def _delete_url(token: str) -> str:
    return DEVICE_TOKEN_URL.format(token=quote(token, safe=""))


# ---------------------------------------------------------------------------
# Schema: lo que el cliente puede enviar
# ---------------------------------------------------------------------------


def test_register_device_token_trims_token() -> None:
    payload = RegisterDeviceTokenRequest(token=f"  {TOKEN}  ", platform="ios")

    assert payload.token == TOKEN


@pytest.mark.parametrize("platform", ["ios", "android"])
def test_register_device_token_accepts_supported_platforms(
    platform: DevicePlatform,
) -> None:
    payload = RegisterDeviceTokenRequest(token=TOKEN, platform=platform)

    assert payload.platform == platform


def test_register_device_token_rejects_unknown_platform() -> None:
    with pytest.raises(ValidationError):
        RegisterDeviceTokenRequest.model_validate({"token": TOKEN, "platform": "web"})


@pytest.mark.parametrize("token", ["", "   "])
def test_register_device_token_rejects_empty_token(token: str) -> None:
    with pytest.raises(ValidationError):
        RegisterDeviceTokenRequest(token=token, platform="ios")


def test_register_device_token_rejects_fields_outside_the_contract() -> None:
    with pytest.raises(ValidationError):
        RegisterDeviceTokenRequest.model_validate(
            {"token": TOKEN, "platform": "ios", "user_id": str(uuid.uuid4())}
        )


# ---------------------------------------------------------------------------
# Repository: alta, listado y baja sin Postgres
# ---------------------------------------------------------------------------


class _UpsertSession:
    """Sesión mínima para `upsert_device_token`."""

    def __init__(self, existing: DeviceToken | None) -> None:
        self.existing = existing
        self.added: list[DeviceToken] = []
        self.flushes = 0

    def scalar(self, _statement):
        return self.existing

    def add(self, row: DeviceToken) -> None:
        self.added.append(row)

    def flush(self) -> None:
        self.flushes += 1


class _DeleteSession:
    """Sesión mínima para `delete_device_token`."""

    def __init__(self, result: uuid.UUID | None) -> None:
        self.result = result
        self.flushes = 0

    def scalar(self, _statement):
        return self.result

    def flush(self) -> None:
        self.flushes += 1


class _ListSession:
    """Sesión mínima para `list_device_tokens`."""

    def __init__(self, rows: list[DeviceToken]) -> None:
        self.rows = rows

    def scalars(self, _statement):
        return self.rows


def test_upsert_device_token_creates_and_flushes() -> None:
    user_id = uuid.uuid4()
    db = _UpsertSession(existing=None)

    row = repository.upsert_device_token(
        cast(Session, db),
        user_id=user_id,
        token=TOKEN,
        platform="android",
    )

    assert row.user_id == user_id
    assert row.token == TOKEN
    assert row.platform == "android"
    assert db.added == [row]
    assert db.flushes == 1


def test_upsert_device_token_reassigns_token_to_current_user() -> None:
    previous_owner = uuid.uuid4()
    current_user = uuid.uuid4()
    existing = _device_token(previous_owner, platform="ios")
    db = _UpsertSession(existing=existing)

    row = repository.upsert_device_token(
        cast(Session, db),
        user_id=current_user,
        token=TOKEN,
        platform="android",
    )

    assert row is existing
    assert row.user_id == current_user
    assert row.platform == "android"
    assert db.added == []
    assert db.flushes == 1


def test_delete_device_token_returns_true_when_removed() -> None:
    db = _DeleteSession(result=uuid.uuid4())

    assert (
        repository.delete_device_token(cast(Session, db), user_id=uuid.uuid4(), token=TOKEN) is True
    )
    assert db.flushes == 1


def test_delete_device_token_returns_false_when_absent() -> None:
    db = _DeleteSession(result=None)

    assert (
        repository.delete_device_token(cast(Session, db), user_id=uuid.uuid4(), token=TOKEN)
        is False
    )


def test_list_device_tokens_returns_rows_in_order() -> None:
    user_id = uuid.uuid4()
    rows = [
        _device_token(user_id, token="ExponentPushToken[uno]"),
        _device_token(user_id, token="ExponentPushToken[dos]"),
    ]

    assert repository.list_device_tokens(cast(Session, _ListSession(rows)), user_id=user_id) == rows


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------


def test_register_device_token_delegates_and_commits(monkeypatch, fake_db, make_user) -> None:
    user = make_user()
    row = _device_token(user.id)
    captured: dict = {}

    def _upsert(db, *, user_id, token, platform):
        captured.update(user_id=user_id, token=token, platform=platform)
        return row

    monkeypatch.setattr(repository, "upsert_device_token", _upsert)

    result = service.register_device_token(
        fake_db,
        user=user,
        payload=RegisterDeviceTokenRequest(token=TOKEN, platform="ios"),
    )

    assert result is row
    assert captured == {"user_id": user.id, "token": TOKEN, "platform": "ios"}
    assert fake_db.commits == 1


def test_delete_device_token_only_deletes_current_users_token(
    monkeypatch, fake_db, make_user
) -> None:
    user = make_user()
    captured: dict = {}

    def _delete(db, *, user_id, token):
        captured.update(user_id=user_id, token=token)
        return True

    monkeypatch.setattr(repository, "delete_device_token", _delete)

    service.delete_device_token(fake_db, user=user, token=TOKEN)

    assert captured == {"user_id": user.id, "token": TOKEN}
    assert fake_db.commits == 1


def test_list_device_tokens_returns_only_the_token_values(monkeypatch, fake_db) -> None:
    user_id = uuid.uuid4()
    rows = [
        _device_token(user_id, token="ExponentPushToken[uno]"),
        _device_token(user_id, token="ExponentPushToken[dos]"),
    ]
    monkeypatch.setattr(repository, "list_device_tokens", lambda db, *, user_id: rows)

    assert service.list_device_tokens(fake_db, user_id=user_id) == [
        "ExponentPushToken[uno]",
        "ExponentPushToken[dos]",
    ]


# ---------------------------------------------------------------------------
# Router: contrato HTTP
# ---------------------------------------------------------------------------


def test_post_device_token_returns_201(client, fake_db, monkeypatch, make_user) -> None:
    user = make_user()
    _patch_current_user(monkeypatch, user)
    row = _device_token(user.id)
    monkeypatch.setattr(
        repository,
        "upsert_device_token",
        lambda db, **kwargs: row,
    )

    response = client.post(
        DEVICE_TOKENS_URL,
        json={"token": TOKEN, "platform": "ios"},
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 201
    body = response.json()
    assert body["token"] == TOKEN
    assert body["platform"] == "ios"
    assert body["id"] == str(row.id)
    assert fake_db.commits == 1


def test_post_device_token_requires_auth(client) -> None:
    response = client.post(
        DEVICE_TOKENS_URL,
        json={"token": TOKEN, "platform": "ios"},
    )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"


def test_post_device_token_rejects_unknown_platform(client, monkeypatch, make_user) -> None:
    user = make_user()
    _patch_current_user(monkeypatch, user)

    response = client.post(
        DEVICE_TOKENS_URL,
        json={"token": TOKEN, "platform": "web"},
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 400
    assert response.json()["error"] == "validation_error"
    assert response.json()["field"] == "platform"


def test_post_device_token_rejects_empty_token(client, monkeypatch, make_user) -> None:
    user = make_user()
    _patch_current_user(monkeypatch, user)

    response = client.post(
        DEVICE_TOKENS_URL,
        json={"token": "   ", "platform": "ios"},
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 400
    assert response.json()["field"] == "token"


def test_post_device_token_rejects_extra_fields(client, monkeypatch, make_user) -> None:
    user = make_user()
    _patch_current_user(monkeypatch, user)

    response = client.post(
        DEVICE_TOKENS_URL,
        json={"token": TOKEN, "platform": "ios", "user_id": str(uuid.uuid4())},
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 400
    assert response.json()["field"] == "user_id"


def test_delete_device_token_returns_204(client, fake_db, monkeypatch, make_user) -> None:
    user = make_user()
    _patch_current_user(monkeypatch, user)
    captured: dict = {}

    def _delete(db, *, user_id, token):
        captured.update(user_id=user_id, token=token)
        return True

    monkeypatch.setattr(repository, "delete_device_token", _delete)

    response = client.delete(
        _delete_url(TOKEN),
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 204
    assert response.content == b""
    assert captured == {"user_id": user.id, "token": TOKEN}
    assert fake_db.commits == 1


def test_delete_device_token_is_idempotent(client, monkeypatch, make_user) -> None:
    user = make_user()
    _patch_current_user(monkeypatch, user)
    monkeypatch.setattr(
        repository,
        "delete_device_token",
        lambda db, **kwargs: False,
    )

    response = client.delete(
        _delete_url(TOKEN),
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 204


def test_delete_device_token_requires_auth(client) -> None:
    response = client.delete(_delete_url(TOKEN))

    assert response.status_code == 401
