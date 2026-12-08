"""Tests del bloque 5: catálogo de plagas, tratamientos y prevenciones.

Cubren `GET /pests` (público, con filtro por tipo de cultivo) y
`GET /pests/{id}` (detalle con curativos ordenados y prevenciones separadas).
No requieren Postgres: se sustituyen `get_db` y `repository` con dobles.
"""

import uuid
from types import SimpleNamespace
from typing import cast

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import NotFoundError, register_exception_handlers
from app.features.diagnosis import service
from app.features.diagnosis.router import router


def make_treatment(**overrides) -> SimpleNamespace:
    """Objeto tipo `Treatment` en memoria, sin persistir."""
    data = {
        "id": uuid.uuid4(),
        "treatment_type": "cultural",
        "title": "Poda para ventilación",
        "description": None,
        "recommendation": "Pode las ramas bajas y retire las hojas caídas.",
        "dose": "Una poda por ciclo.",
        "priority": "alta",
    }
    data.update(overrides)
    return SimpleNamespace(**data)


def make_pest(**overrides) -> SimpleNamespace:
    """Objeto tipo `Pest` en memoria, con sus tratamientos."""
    data = {
        "id": 1,
        "code": "cafe_cercospora",
        "model_label": "cafe_cercospora",
        "common_name": "Cercospora (Mancha de hierro) del café",
        "category": "Enfermedad (hongo)",
        "symptoms": "Manchas circulares oscuras con borde rojizo en las hojas.",
        "treatments": [],
    }
    data.update(overrides)
    return SimpleNamespace(**data)


def as_session(db: SimpleNamespace) -> Session:
    return cast(Session, db)


@pytest.fixture
def client():
    api = FastAPI()
    api.include_router(router, prefix="/api/v1")
    register_exception_handlers(api)
    api.dependency_overrides[get_db] = lambda: SimpleNamespace()

    with TestClient(api) as test_client:
        yield test_client


# ---------------------------------------------------------------------------
# service.list_pests
# ---------------------------------------------------------------------------


def test_list_pests_maps_catalog_without_treatments(monkeypatch):
    pest = make_pest()
    captured = {}

    def fake_list(db, *, crop_type_code=None):
        captured["crop_type_code"] = crop_type_code
        return [pest]

    monkeypatch.setattr(service.repository, "list_pests", fake_list)

    result = service.list_pests(as_session(SimpleNamespace()))

    assert captured["crop_type_code"] is None
    assert len(result) == 1
    assert result[0].code == "cafe_cercospora"
    assert result[0].category == "Enfermedad (hongo)"
    assert not hasattr(result[0], "treatments")


def test_list_pests_passes_crop_type_filter(monkeypatch):
    captured = {}

    def fake_list(db, *, crop_type_code=None):
        captured["crop_type_code"] = crop_type_code
        return []

    monkeypatch.setattr(service.repository, "list_pests", fake_list)

    service.list_pests(as_session(SimpleNamespace()), crop_type_code="coffee")

    assert captured["crop_type_code"] == "coffee"


# ---------------------------------------------------------------------------
# service.get_pest_detail
# ---------------------------------------------------------------------------


def test_get_pest_detail_splits_and_sorts_treatments(monkeypatch):
    pest = make_pest(
        treatments=[
            make_treatment(title="Químico", treatment_type="quimico", priority="media"),
            make_treatment(title="Prevención baja", treatment_type="prevencion", priority="baja"),
            make_treatment(title="Cultural alta", treatment_type="cultural", priority="alta"),
            make_treatment(title="Prevención alta", treatment_type="prevencion", priority="alta"),
            make_treatment(title="Cultural baja", treatment_type="cultural", priority="baja"),
        ]
    )
    monkeypatch.setattr(service.repository, "get_pest", lambda db, *, pest_id: pest)

    result = service.get_pest_detail(as_session(SimpleNamespace()), pest_id=1)

    assert [treatment.title for treatment in result.treatments] == [
        "Cultural alta",
        "Químico",
        "Cultural baja",
    ]
    assert [treatment.title for treatment in result.preventions] == [
        "Prevención alta",
        "Prevención baja",
    ]
    assert all(
        treatment.treatment_type != "prevencion" for treatment in result.treatments
    )


def test_get_pest_detail_not_found(monkeypatch):
    monkeypatch.setattr(service.repository, "get_pest", lambda db, *, pest_id: None)

    with pytest.raises(NotFoundError):
        service.get_pest_detail(as_session(SimpleNamespace()), pest_id=999)


def test_pest_response_uses_empty_string_for_null_category(monkeypatch):
    pest = make_pest(category=None, symptoms=None)
    monkeypatch.setattr(service.repository, "get_pest", lambda db, *, pest_id: pest)

    result = service.get_pest_detail(as_session(SimpleNamespace()), pest_id=1)

    assert result.category == ""
    assert result.symptoms == ""


# ---------------------------------------------------------------------------
# Endpoints públicos
# ---------------------------------------------------------------------------


def test_list_pests_endpoint_is_public(client, monkeypatch):
    monkeypatch.setattr(
        service.repository,
        "list_pests",
        lambda db, *, crop_type_code=None: [make_pest()],
    )

    response = client.get("/api/v1/pests")

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["code"] == "cafe_cercospora"
    assert "treatments" not in body[0]


def test_list_pests_endpoint_filters_by_crop_type(client, monkeypatch):
    captured = {}

    def fake_list(db, *, crop_type_code=None):
        captured["crop_type_code"] = crop_type_code
        return [make_pest()]

    monkeypatch.setattr(service.repository, "list_pests", fake_list)

    response = client.get("/api/v1/pests?crop_type_code=coffee")

    assert response.status_code == 200
    assert captured["crop_type_code"] == "coffee"


def test_get_pest_endpoint_returns_detail(client, monkeypatch):
    pest = make_pest(
        treatments=[
            make_treatment(title="Cultural alta", priority="alta"),
            make_treatment(title="Prevención", treatment_type="prevencion", priority="media"),
        ]
    )
    monkeypatch.setattr(service.repository, "get_pest", lambda db, *, pest_id: pest)

    response = client.get("/api/v1/pests/1")

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == 1
    assert [treatment["title"] for treatment in body["treatments"]] == ["Cultural alta"]
    assert [prevention["title"] for prevention in body["preventions"]] == ["Prevención"]


def test_get_pest_endpoint_not_found(client, monkeypatch):
    monkeypatch.setattr(service.repository, "get_pest", lambda db, *, pest_id: None)

    response = client.get("/api/v1/pests/999")

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


def test_pests_endpoints_do_not_require_auth(client, monkeypatch):
    # Sin cabecera Authorization: el catálogo público debe responder igual.
    monkeypatch.setattr(
        service.repository,
        "list_pests",
        lambda db, *, crop_type_code=None: [],
    )
    monkeypatch.setattr(service.repository, "get_pest", lambda db, *, pest_id: make_pest())

    assert client.get("/api/v1/pests").status_code == 200
    assert client.get("/api/v1/pests/1").status_code == 200
