"""Tests del bloque 4: catálogo de tipos de cultivo y detalle de cultivo.

Cubren el contrato de `GET /crop-types` (solo café, maíz y frijol),
`POST /crops` (lote, tipo y ubicación obligatorios) y `GET /crops/{id}`
(validación de dueño). No requieren Postgres: se sustituyen `get_db`,
`get_current_user` y la capa `repository` donde hace falta.
"""

import uuid
from datetime import UTC, datetime
from decimal import Decimal
from types import SimpleNamespace
from typing import Any, cast

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import register_exception_handlers
from app.features.auth.dependency import get_current_user
from app.features.crops import repository, service
from app.features.crops.models import SUPPORTED_CROP_TYPE_CODES
from app.features.crops.router import router


class FakeDB:
    """Sesión falsa para `create_crop` (simula `db.get`) y para el router."""

    def __init__(self, farms_by_id=None, crop_types_by_id=None):
        self.commits = 0
        self.farms_by_id = farms_by_id or {}
        self.crop_types_by_id = crop_types_by_id or {}

    def commit(self) -> None:
        self.commits += 1

    def get(self, model, pk):
        if model.__name__ == "Farm":
            return self.farms_by_id.get(pk)
        if model.__name__ == "CropType":
            return self.crop_types_by_id.get(pk)
        return None


class CapturingSession:
    """Sesión que guarda la consulta que recibe `repository.list_crop_types`."""

    def __init__(self, rows):
        self.rows = rows
        self.query: Any = None

    def scalars(self, query):
        self.query = query
        return self.rows


def make_user(user_id=None) -> SimpleNamespace:
    return SimpleNamespace(id=user_id or uuid.uuid4(), role="farmer")


def make_crop_row(**overrides) -> SimpleNamespace:
    """Objeto tipo `Crop` en memoria, sin persistir."""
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


def build_app(*, authenticate: bool = True):
    api = FastAPI()
    api.include_router(router, prefix="/api/v1")
    register_exception_handlers(api)

    fake_db = FakeDB(crop_types_by_id={1: SimpleNamespace(id=1, code="maize")})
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
# GET /crop-types
# ---------------------------------------------------------------------------


def test_supported_crop_types_are_coffee_maize_and_bean():
    assert SUPPORTED_CROP_TYPE_CODES == ("coffee", "maize", "bean")


def test_list_crop_types_filters_by_supported_codes():
    rows = [
        SimpleNamespace(
            id=1,
            code="coffee",
            name_es="Café",
            scientific_name="Coffea arabica",
        )
    ]
    session = CapturingSession(rows)

    result = repository.list_crop_types(cast(Session, session))

    assert result == rows
    sql = str(
        session.query.compile(
            dialect=postgresql.dialect(),
            compile_kwargs={"literal_binds": True},
        )
    )
    assert "crop_types.code IN" in sql
    for code in SUPPORTED_CROP_TYPE_CODES:
        assert f"'{code}'" in sql
    assert "'lettuce'" not in sql


def test_list_crop_types_endpoint_returns_catalog(client, monkeypatch):
    rows = [
        SimpleNamespace(id=1, code="coffee", name_es="Café", scientific_name="Coffea arabica"),
        SimpleNamespace(id=2, code="maize", name_es="Maíz", scientific_name="Zea mays"),
        SimpleNamespace(id=3, code="bean", name_es="Frijol", scientific_name="Phaseolus vulgaris"),
    ]
    monkeypatch.setattr(service.repository, "list_crop_types", lambda db: rows)

    response = client.get("/api/v1/crop-types")

    assert response.status_code == 200
    assert [item["code"] for item in response.json()] == ["coffee", "maize", "bean"]


# ---------------------------------------------------------------------------
# GET /crops/{id}
# ---------------------------------------------------------------------------


def test_get_crop_returns_owner_crop(client, monkeypatch):
    user = cast(Any, client.app).state.user
    row = make_crop_row(owner_id=user.id, name="Lote Norte")
    monkeypatch.setattr(
        service.repository,
        "get_crop_for_user",
        lambda db, **kwargs: row,
    )

    response = client.get(f"/api/v1/crops/{row.id}")

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == str(row.id)
    assert body["owner_id"] == str(user.id)
    assert body["name"] == "Lote Norte"
    assert body["crop_type_id"] == 1
    assert body["latitude"] == pytest.approx(14.0833)
    assert body["longitude"] == pytest.approx(-86.5833)


def test_get_crop_not_found(client, monkeypatch):
    monkeypatch.setattr(
        service.repository,
        "get_crop_for_user",
        lambda db, **kwargs: None,
    )

    response = client.get(f"/api/v1/crops/{uuid.uuid4()}")

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


def test_get_crop_hides_foreign_crop(client, monkeypatch):
    user = cast(Any, client.app).state.user
    other_user = make_user()
    row = make_crop_row(owner_id=other_user.id)
    monkeypatch.setattr(
        service.repository,
        "get_crop_for_user",
        lambda db, *, crop_id, owner_id: row if owner_id == row.owner_id else None,
    )

    response = client.get(f"/api/v1/crops/{row.id}")

    assert response.status_code == 404
    assert user.id != other_user.id


def test_get_crop_requires_auth():
    api, _, _ = build_app(authenticate=False)

    with TestClient(api) as test_client:
        response = test_client.get(f"/api/v1/crops/{uuid.uuid4()}")

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"


# ---------------------------------------------------------------------------
# POST /crops
# ---------------------------------------------------------------------------


def test_create_crop_requires_lot_type_and_location(client):
    response = client.post(
        "/api/v1/crops",
        json={"crop_type_id": 1, "name": "Lote Norte"},
    )

    assert response.status_code == 400
    assert response.json()["error"] == "validation_error"
    assert response.json()["field"] in {"latitude", "longitude"}


def test_create_crop_rejects_out_of_range_coordinates(client):
    response = client.post(
        "/api/v1/crops",
        json={
            "crop_type_id": 1,
            "name": "Lote Norte",
            "latitude": 999.0,
            "longitude": -86.0,
        },
    )

    assert response.status_code == 400
    assert response.json()["error"] == "validation_error"
    assert response.json()["field"] == "latitude"


def test_create_crop_rejects_unknown_crop_type(client):
    response = client.post(
        "/api/v1/crops",
        json={
            "crop_type_id": 99,
            "name": "Lote Norte",
            "latitude": 14.0833,
            "longitude": -86.5833,
        },
    )

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


def test_create_crop_requires_auth():
    api, _, _ = build_app(authenticate=False)

    with TestClient(api) as test_client:
        response = test_client.post(
            "/api/v1/crops",
            json={
                "crop_type_id": 1,
                "name": "Lote Norte",
                "latitude": 14.0833,
                "longitude": -86.5833,
            },
        )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"
