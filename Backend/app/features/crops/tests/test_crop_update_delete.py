"""Tests del bloque 8: editar y eliminar cultivos.

Cubren el schema de actualización, la edición y el borrado lógico en service,
la exclusión de `discarded` en el listado y los endpoints con sus errores y
permisos. No requieren Postgres.
"""

import uuid
from datetime import UTC, datetime
from decimal import Decimal
from types import SimpleNamespace
from typing import Any, cast

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import NotFoundError, register_exception_handlers
from app.features.auth.dependency import get_current_user
from app.features.auth.models import User
from app.features.crops import repository, service
from app.features.crops.models import Crop
from app.features.crops.router import router
from app.features.crops.schemas import UpdateCropRequest


class FakeDB:
    """Sesión falsa que registra commits y flushes."""

    def __init__(self):
        self.commits = 0
        self.flushes = 0

    def commit(self) -> None:
        self.commits += 1

    def flush(self) -> None:
        self.flushes += 1


class CapturingSession:
    """Sesión que guarda la consulta que recibe `repository.list_crops`."""

    def __init__(self, rows):
        self.rows = rows
        self.query: Any = None

    def scalars(self, query):
        self.query = query
        return self.rows


def make_user(user_id=None) -> SimpleNamespace:
    return SimpleNamespace(id=user_id or uuid.uuid4(), role="farmer")


def as_user(user: SimpleNamespace) -> User:
    return cast(User, user)


def as_session(db) -> Session:
    return cast(Session, db)


def make_crop_row(**overrides) -> SimpleNamespace:
    now = datetime.now(UTC)
    data = {
        "id": uuid.uuid4(),
        "owner_id": uuid.uuid4(),
        "farm_id": None,
        "crop_type_id": 1,
        "name": "Lote Norte",
        "planted_on": None,
        "growth_stage": None,
        "status": "active",
        "latitude": Decimal("14.083300"),
        "longitude": Decimal("-86.583300"),
        "created_at": now,
        "updated_at": now,
    }
    data.update(overrides)
    return SimpleNamespace(**data)


def fake_update(db, *, crop, changes):
    for field, value in changes.items():
        setattr(crop, field, value)
    return crop


def build_app(*, authenticate: bool = True):
    api = FastAPI()
    api.include_router(router, prefix="/api/v1")
    register_exception_handlers(api)
    fake_db = FakeDB()
    api.dependency_overrides[get_db] = lambda: fake_db
    user = make_user()
    if authenticate:
        api.dependency_overrides[get_current_user] = lambda: user
    return api, fake_db, user


@pytest.fixture
def client():
    api, fake_db, user = build_app()
    with TestClient(api) as test_client:
        state = cast(Any, test_client.app).state
        state.fake_db = fake_db
        state.user = user
        yield test_client


# ---------------------------------------------------------------------------
# UpdateCropRequest
# ---------------------------------------------------------------------------


def test_update_crop_request_trims_growth_stage():
    payload = UpdateCropRequest(growth_stage="  Floración  ")
    assert payload.growth_stage == "Floración"


def test_update_crop_request_allows_clearing_growth_stage():
    payload = UpdateCropRequest(growth_stage=None)
    assert payload.growth_stage is None


def test_update_crop_request_rejects_empty_body():
    with pytest.raises(ValidationError):
        UpdateCropRequest()


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("latitude", 14.0833),
        ("longitude", -86.5833),
        ("owner_id", uuid.uuid4()),
    ],
)
def test_update_crop_request_rejects_non_editable_fields(field, value):
    with pytest.raises(ValidationError):
        UpdateCropRequest(**{field: value})


def test_update_crop_request_rejects_null_status():
    with pytest.raises(ValidationError):
        UpdateCropRequest(status=None)


def test_update_crop_request_rejects_null_crop_type():
    with pytest.raises(ValidationError):
        UpdateCropRequest(crop_type_id=None)


def test_update_crop_request_rejects_invalid_status():
    with pytest.raises(ValidationError):
        UpdateCropRequest(status="perdido")  # type: ignore[arg-type]


# ---------------------------------------------------------------------------
# repository.list_crops
# ---------------------------------------------------------------------------


def test_list_crops_excludes_discarded_by_default():
    session = CapturingSession([])

    repository.list_crops(as_session(session), owner_id=uuid.uuid4())

    sql = str(
        session.query.compile(
            dialect=postgresql.dialect(),
            compile_kwargs={"literal_binds": True},
        )
    )
    assert "crops.status != 'discarded'" in sql


def test_list_crops_can_filter_discarded():
    session = CapturingSession([])

    repository.list_crops(
        as_session(session),
        owner_id=uuid.uuid4(),
        status="discarded",
    )

    sql = str(
        session.query.compile(
            dialect=postgresql.dialect(),
            compile_kwargs={"literal_binds": True},
        )
    )
    assert "crops.status = 'discarded'" in sql
    assert "!= 'discarded'" not in sql


def test_repository_update_crop_applies_changes():
    db = FakeDB()
    crop = make_crop_row()

    repository.update_crop(
        as_session(db),
        crop=cast(Crop, crop),
        changes={"status": "harvested", "growth_stage": None},
    )

    assert crop.status == "harvested"
    assert crop.growth_stage is None
    assert db.flushes == 1


# ---------------------------------------------------------------------------
# service.update_crop / service.delete_crop
# ---------------------------------------------------------------------------


def test_update_crop_updates_fields_and_commits(monkeypatch):
    user = make_user()
    crop = make_crop_row(owner_id=user.id)
    db = FakeDB()
    monkeypatch.setattr(repository, "get_crop_for_user", lambda db, **kwargs: crop)
    monkeypatch.setattr(
        repository,
        "get_crop_type",
        lambda db, *, crop_type_id: SimpleNamespace(id=crop_type_id),
    )
    monkeypatch.setattr(repository, "update_crop", fake_update)

    result = service.update_crop(
        as_session(db),
        crop_id=crop.id,
        user=as_user(user),
        payload=UpdateCropRequest(
            crop_type_id=2,
            status="harvested",
            growth_stage="  Floración  ",
        ),
    )

    assert crop.crop_type_id == 2
    assert crop.status == "harvested"
    assert crop.growth_stage == "Floración"
    assert result.status == "harvested"
    assert db.commits == 1


def test_update_crop_unknown_crop_type(monkeypatch):
    user = make_user()
    crop = make_crop_row(owner_id=user.id)
    db = FakeDB()
    monkeypatch.setattr(repository, "get_crop_for_user", lambda db, **kwargs: crop)
    monkeypatch.setattr(repository, "get_crop_type", lambda db, *, crop_type_id: None)

    with pytest.raises(NotFoundError):
        service.update_crop(
            as_session(db),
            crop_id=crop.id,
            user=as_user(user),
            payload=UpdateCropRequest(crop_type_id=99),
        )

    assert db.commits == 0


def test_update_crop_not_found(monkeypatch):
    user = make_user()
    db = FakeDB()
    monkeypatch.setattr(repository, "get_crop_for_user", lambda db, **kwargs: None)

    with pytest.raises(NotFoundError):
        service.update_crop(
            as_session(db),
            crop_id=uuid.uuid4(),
            user=as_user(user),
            payload=UpdateCropRequest(status="harvested"),
        )

    assert db.commits == 0


def test_delete_crop_marks_discarded_and_commits(monkeypatch):
    user = make_user()
    crop = make_crop_row(owner_id=user.id)
    db = FakeDB()
    monkeypatch.setattr(repository, "get_crop_for_user", lambda db, **kwargs: crop)
    monkeypatch.setattr(repository, "update_crop", fake_update)

    service.delete_crop(as_session(db), crop_id=crop.id, user=as_user(user))

    assert crop.status == "discarded"
    assert db.commits == 1


def test_delete_crop_not_found(monkeypatch):
    user = make_user()
    db = FakeDB()
    monkeypatch.setattr(repository, "get_crop_for_user", lambda db, **kwargs: None)

    with pytest.raises(NotFoundError):
        service.delete_crop(as_session(db), crop_id=uuid.uuid4(), user=as_user(user))

    assert db.commits == 0


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


def test_patch_crop_endpoint_updates_fields(client, monkeypatch):
    user = cast(Any, client.app).state.user
    crop = make_crop_row(owner_id=user.id)
    monkeypatch.setattr(repository, "get_crop_for_user", lambda db, **kwargs: crop)
    monkeypatch.setattr(repository, "update_crop", fake_update)

    response = client.patch(
        f"/api/v1/crops/{crop.id}",
        json={"status": "harvested", "growth_stage": "Floración"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "harvested"
    assert body["growth_stage"] == "Floración"


@pytest.mark.parametrize("field", ["latitude", "longitude"])
def test_patch_crop_endpoint_rejects_coordinates(client, field):
    crop = make_crop_row()

    response = client.patch(
        f"/api/v1/crops/{crop.id}",
        json={field: 14.0833},
    )

    assert response.status_code == 422
    assert "detail" in response.json()


def test_patch_crop_endpoint_rejects_empty_body(client):
    crop = make_crop_row()

    response = client.patch(f"/api/v1/crops/{crop.id}", json={})

    assert response.status_code == 422


def test_patch_crop_endpoint_rejects_invalid_status(client):
    crop = make_crop_row()

    response = client.patch(
        f"/api/v1/crops/{crop.id}",
        json={"status": "perdido"},
    )

    assert response.status_code == 422


def test_patch_crop_endpoint_unknown_crop_type(client, monkeypatch):
    user = cast(Any, client.app).state.user
    crop = make_crop_row(owner_id=user.id)
    monkeypatch.setattr(repository, "get_crop_for_user", lambda db, **kwargs: crop)
    monkeypatch.setattr(repository, "get_crop_type", lambda db, *, crop_type_id: None)

    response = client.patch(
        f"/api/v1/crops/{crop.id}",
        json={"crop_type_id": 99},
    )

    assert response.status_code == 404


def test_patch_crop_endpoint_not_found(client, monkeypatch):
    monkeypatch.setattr(repository, "get_crop_for_user", lambda db, **kwargs: None)

    response = client.patch(
        f"/api/v1/crops/{uuid.uuid4()}",
        json={"status": "harvested"},
    )

    assert response.status_code == 404


def test_patch_crop_endpoint_requires_auth():
    api, _, _ = build_app(authenticate=False)

    with TestClient(api) as test_client:
        response = test_client.patch(
            f"/api/v1/crops/{uuid.uuid4()}",
            json={"status": "harvested"},
        )

    assert response.status_code == 401


def test_delete_crop_endpoint_returns_204(client, monkeypatch):
    user = cast(Any, client.app).state.user
    crop = make_crop_row(owner_id=user.id)
    monkeypatch.setattr(repository, "get_crop_for_user", lambda db, **kwargs: crop)
    monkeypatch.setattr(repository, "update_crop", fake_update)

    response = client.delete(f"/api/v1/crops/{crop.id}")

    assert response.status_code == 204
    assert response.content == b""
    assert crop.status == "discarded"


def test_delete_crop_endpoint_not_found(client, monkeypatch):
    monkeypatch.setattr(repository, "get_crop_for_user", lambda db, **kwargs: None)

    response = client.delete(f"/api/v1/crops/{uuid.uuid4()}")

    assert response.status_code == 404


def test_delete_crop_endpoint_requires_auth():
    api, _, _ = build_app(authenticate=False)

    with TestClient(api) as test_client:
        response = test_client.delete(f"/api/v1/crops/{uuid.uuid4()}")

    assert response.status_code == 401


def test_list_crops_endpoint_forwards_status_filter(client, monkeypatch):
    captured = {}

    def fake_list(db, **kwargs):
        captured.update(kwargs)
        return []

    monkeypatch.setattr(repository, "list_crops", fake_list)

    response = client.get("/api/v1/crops?status=discarded")

    assert response.status_code == 200
    assert captured["status"] == "discarded"
