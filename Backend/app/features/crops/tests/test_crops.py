"""Tests del slice `crops`.

No requieren Postgres: se sustituyen `repository`, `get_db` y `get_current_user`
por dobles para verificar la sanitización/validación del lote, la inmutabilidad
de las coordenadas y el flujo de creación/listado asociado al agricultor
autenticado.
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
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import register_exception_handlers
from app.features.auth.dependency import get_current_user
from app.features.auth.models import User
from app.features.crops import service
from app.features.crops.router import router
from app.features.crops.schemas import CreateCropRequest


class FakeDB:
    """Sesión falsa que solo registra commits y simula `db.get`."""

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


def as_session(db: FakeDB | SimpleNamespace) -> Session:
    """Casta el doble de prueba al tipo de sesión que espera el service."""
    return cast(Session, db)


def as_user(user: SimpleNamespace) -> User:
    """Casta el doble de usuario al tipo `User` que espera el service."""
    return cast(User, user)


# ---------------------------------------------------------------------------
# Schemas: sanitización y validación
# ---------------------------------------------------------------------------


class TestCreateCropRequest:
    def test_trim_name(self):
        payload = CreateCropRequest(
            crop_type_id=1,
            name="  Lote Norte  ",
            latitude=14.0,
            longitude=-86.0,
        )
        assert payload.name == "Lote Norte"

    def test_rejects_blank_name(self):
        with pytest.raises(ValidationError):
            CreateCropRequest(
                crop_type_id=1,
                name="   ",
                latitude=14.0,
                longitude=-86.0,
            )

    @pytest.mark.parametrize(
        ("latitude", "longitude"),
        [
            (91.0, -86.0),
            (-91.0, -86.0),
            (14.0, 181.0),
            (14.0, -181.0),
        ],
    )
    def test_rejects_out_of_range_coordinates(self, latitude, longitude):
        with pytest.raises(ValidationError):
            CreateCropRequest(
                crop_type_id=1,
                name="Lote Norte",
                latitude=latitude,
                longitude=longitude,
            )

    def test_rejects_extra_fields(self):
        with pytest.raises(ValidationError):
            CreateCropRequest(
                crop_type_id=1,
                name="Lote Norte",
                latitude=14.0,
                longitude=-86.0,
                owner_id=uuid.uuid4(),  # type: ignore[call-arg]
            )


# ---------------------------------------------------------------------------
# service.create_crop
# ---------------------------------------------------------------------------


def test_create_crop_unknown_farm(monkeypatch):
    fake = FakeDB()
    user = make_user()
    payload = CreateCropRequest(crop_type_id=1, name="Lote", latitude=14.0, longitude=-86.0)

    with pytest.raises(service.NotFoundError):
        service.create_crop(as_session(fake), user=as_user(user), payload=payload)


def test_create_crop_farm_not_owned(monkeypatch):
    other_owner = uuid.uuid4()
    farm = SimpleNamespace(id=uuid.uuid4(), owner_id=other_owner)
    fake = FakeDB(farms_by_id={farm.id: farm})
    user = make_user()
    payload = CreateCropRequest(
        farm_id=farm.id,
        crop_type_id=1,
        name="Lote",
        latitude=14.0,
        longitude=-86.0,
    )

    with pytest.raises(service.NotFoundError):
        service.create_crop(as_session(fake), user=as_user(user), payload=payload)


def test_create_crop_unknown_crop_type(monkeypatch):
    fake = FakeDB()
    user = make_user()
    payload = CreateCropRequest(crop_type_id=99, name="Lote", latitude=14.0, longitude=-86.0)

    with pytest.raises(service.NotFoundError):
        service.create_crop(as_session(fake), user=as_user(user), payload=payload)


def test_create_crop_success_binds_owner_and_coordinates(monkeypatch):
    user = make_user()
    crop_type = SimpleNamespace(id=1, code="maize")
    fake = FakeDB(crop_types_by_id={1: crop_type})

    created = make_crop_row(
        owner_id=user.id,
        crop_type_id=1,
        name="Lote Norte",
        latitude=Decimal("14.083300"),
        longitude=Decimal("-86.583300"),
    )
    monkeypatch.setattr(
        service.repository,
        "create_crop",
        lambda db, **kwargs: created,
    )

    payload = CreateCropRequest(
        crop_type_id=1,
        name="Lote Norte",
        latitude=14.0833,
        longitude=-86.5833,
    )
    result = service.create_crop(as_session(fake), user=as_user(user), payload=payload)

    assert result.id == created.id
    assert result.owner_id == user.id
    assert result.latitude == pytest.approx(14.0833)
    assert result.longitude == pytest.approx(-86.5833)
    assert fake.commits == 1


# ---------------------------------------------------------------------------
# service.list_crops
# ---------------------------------------------------------------------------


def test_list_crops_maps_latitude_longitude_to_float(monkeypatch):
    user = make_user()
    row = make_crop_row(owner_id=user.id)
    monkeypatch.setattr(
        service.repository,
        "list_crops",
        lambda db, **kwargs: [row],
    )

    result = service.list_crops(as_session(SimpleNamespace()), user=as_user(user))

    assert len(result) == 1
    assert isinstance(result[0].latitude, float)
    assert result[0].latitude == pytest.approx(14.0833)


# ---------------------------------------------------------------------------
# service.list_crop_types
# ---------------------------------------------------------------------------


def test_list_crop_types_maps_catalog(monkeypatch):
    rows = [
        SimpleNamespace(id=1, code="maize", name_es="Maíz", scientific_name="Zea mays"),
        SimpleNamespace(id=2, code="bean", name_es="Frijol", scientific_name=None),
    ]
    monkeypatch.setattr(
        service.repository,
        "list_crop_types",
        lambda db: rows,
    )

    result = service.list_crop_types(as_session(SimpleNamespace()))

    assert [item.code for item in result] == ["maize", "bean"]
    assert result[0].name_es == "Maíz"
    assert result[1].scientific_name is None


# ---------------------------------------------------------------------------
# Endpoints (con dependency_overrides)
# ---------------------------------------------------------------------------


@pytest.fixture
def client(monkeypatch):
    api = FastAPI()
    api.include_router(router, prefix="/api/v1")

    fake_db = FakeDB(
        crop_types_by_id={1: SimpleNamespace(id=1, code="maize")},
    )
    api.dependency_overrides[get_db] = lambda: fake_db

    user = make_user()
    api.dependency_overrides[get_current_user] = lambda: user

    with TestClient(api) as test_client:
        app_state = cast(Any, test_client.app).state
        app_state.fake_db = fake_db
        app_state.user = user
        yield test_client


def test_create_crop_endpoint(client, monkeypatch):
    user = cast(Any, client.app).state.user
    created = make_crop_row(owner_id=user.id, name="Lote Norte")
    monkeypatch.setattr(
        service.repository,
        "create_crop",
        lambda db, **kwargs: created,
    )

    response = client.post(
        "/api/v1/crops",
        json={
            "crop_type_id": 1,
            "name": "  Lote Norte  ",
            "latitude": 14.0833,
            "longitude": -86.5833,
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "Lote Norte"
    assert body["latitude"] == pytest.approx(14.0833)
    assert body["longitude"] == pytest.approx(-86.5833)


def test_create_crop_endpoint_validates_coordinates(client):
    response = client.post(
        "/api/v1/crops",
        json={
            "crop_type_id": 1,
            "name": "Lote Norte",
            "latitude": 999.0,
            "longitude": -86.0,
        },
    )

    assert response.status_code == 422


def test_list_crop_types_endpoint(client, monkeypatch):
    rows = [
        SimpleNamespace(id=1, code="maize", name_es="Maíz", scientific_name="Zea mays"),
        SimpleNamespace(id=2, code="bean", name_es="Frijol", scientific_name=None),
    ]
    monkeypatch.setattr(
        service.repository,
        "list_crop_types",
        lambda db: rows,
    )

    response = client.get("/api/v1/crop-types")

    assert response.status_code == 200
    body = response.json()
    assert isinstance(body, list)
    assert body[0] == {
        "id": 1,
        "code": "maize",
        "name_es": "Maíz",
        "scientific_name": "Zea mays",
    }
    assert body[1]["scientific_name"] is None


def test_list_crop_types_requires_auth():
    api = FastAPI()
    register_exception_handlers(api)
    api.include_router(router, prefix="/api/v1")
    api.dependency_overrides[get_db] = lambda: FakeDB()

    with TestClient(api) as test_client:
        response = test_client.get("/api/v1/crop-types")

    assert response.status_code == 401


def test_list_crops_endpoint(client, monkeypatch):
    user = cast(Any, client.app).state.user
    row = make_crop_row(owner_id=user.id, name="Lote Norte")
    monkeypatch.setattr(
        service.repository,
        "list_crops",
        lambda db, **kwargs: [row],
    )

    response = client.get("/api/v1/crops")

    assert response.status_code == 200
    body = response.json()
    assert isinstance(body, list)
    assert len(body) == 1
    assert body[0]["name"] == "Lote Norte"
