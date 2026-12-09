"""Tests del flujo `POST /diagnoses` (inferencia + guardado + escalado).

No requieren Postgres: se sustituyen `repository`, `storage`, `detection.service`
y `consultations.service` por dobles. Cubre éxito, plaga no catalogada, escalado
por baja confianza, historial y errores de la ruta.
"""

import uuid
from datetime import UTC, datetime
from decimal import Decimal
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.core.database import get_db
from app.core.exceptions import UnauthorizedError
from app.features.auth.dependency import get_current_user
from app.features.diagnosis import repository, service, storage
from app.main import app


class FakePrediction:
    def __init__(self, label, confidence, model_version="v1.0.0"):
        self.label = label
        self.confidence = confidence
        self.model_version = model_version
        self.top_k = []


class FakeDB:
    """Sesión falsa que registra commits y simula `flush`/`get`."""

    def __init__(self):
        self.commits = 0
        self.flushes = 0

    def commit(self):
        self.commits += 1

    def flush(self):
        self.flushes += 1


def make_pest(pest_id=1, label="cafe_roya", common_name="Roya del café"):
    return SimpleNamespace(id=pest_id, model_label=label, common_name=common_name, treatments=[])


def make_diagnosis(**overrides):
    data = {
        "id": uuid.uuid4(),
        "user_id": uuid.uuid4(),
        "crop_id": uuid.uuid4(),
        "image_path": "/media/diagnoses/2026/12/x.jpg",
        "model_version": "v1.0.0",
        "predicted_label": "cafe_roya",
        "pest_id": 1,
        "confidence": Decimal("0.9000"),
        "threshold_used": Decimal("0.70"),
        "low_confidence": False,
        "top_k": None,
        "consultation_id": None,
        "created_at": datetime.now(UTC),
        "pest": make_pest(),
    }
    data.update(overrides)
    return SimpleNamespace(**data)


# ---------------------------------------------------------------------------
# service.create_diagnosis
# ---------------------------------------------------------------------------


def test_create_diagnosis_high_confidence_no_escalation(monkeypatch):
    db = FakeDB()
    user_id = uuid.uuid4()
    crop_id = uuid.uuid4()

    prediction = FakePrediction("cafe_roya", 0.90)
    pest = make_pest(label="cafe_roya")
    created = make_diagnosis(user_id=user_id, crop_id=crop_id, pest=pest)

    monkeypatch.setattr(
        storage, "save_diagnosis_image", lambda content, content_type: created.image_path
    )
    monkeypatch.setattr("app.features.detection.service.predict", lambda image_bytes: prediction)
    monkeypatch.setattr(repository, "get_pest_by_model_label", lambda db, *, model_label: pest)
    monkeypatch.setattr(repository, "create_diagnosis", lambda db, **kwargs: created)
    monkeypatch.setattr(
        repository, "get_diagnosis_for_user", lambda db, *, diagnosis_id, user_id: created
    )

    result = service.create_diagnosis(
        db,
        user_id=user_id,
        crop_id=crop_id,
        image_bytes=b"img",
        content_type="image/jpeg",
    )

    assert result.predicted_label == "cafe_roya"
    assert result.low_confidence is False
    assert db.commits == 1


def test_create_diagnosis_low_confidence_escalates(monkeypatch):
    db = FakeDB()
    user_id = uuid.uuid4()
    crop_id = uuid.uuid4()

    prediction = FakePrediction("cafe_roya", 0.40)
    pest = make_pest(label="cafe_roya")
    created = make_diagnosis(
        user_id=user_id,
        crop_id=crop_id,
        pest=pest,
        confidence=Decimal("0.4000"),
        low_confidence=True,
    )

    consultation = SimpleNamespace(id=uuid.uuid4())
    calls = {}

    monkeypatch.setattr(
        storage, "save_diagnosis_image", lambda content, content_type: created.image_path
    )
    monkeypatch.setattr("app.features.detection.service.predict", lambda image_bytes: prediction)
    monkeypatch.setattr(repository, "get_pest_by_model_label", lambda db, *, model_label: pest)
    monkeypatch.setattr(repository, "create_diagnosis", lambda db, **kwargs: created)
    monkeypatch.setattr(
        repository, "get_diagnosis_for_user", lambda db, *, diagnosis_id, user_id: created
    )

    def _create_consultation(db, *, diagnosis, requester_id):
        calls["consultation"] = (diagnosis, requester_id)
        return consultation

    monkeypatch.setattr(
        "app.features.consultations.service.create_consultation", _create_consultation
    )

    def _set_consultation_id(db, *, diagnosis_id, consultation_id):
        calls["link"] = (diagnosis_id, consultation_id)

    monkeypatch.setattr(repository, "set_consultation_id", _set_consultation_id)

    service.create_diagnosis(
        db,
        user_id=user_id,
        crop_id=crop_id,
        image_bytes=b"img",
        content_type="image/jpeg",
    )

    assert calls["consultation"][0].id == created.id
    assert calls["consultation"][1] == user_id
    assert calls["link"] == (created.id, consultation.id)


def test_create_diagnosis_unknown_pest_still_persists(monkeypatch):
    db = FakeDB()
    user_id = uuid.uuid4()
    crop_id = uuid.uuid4()

    prediction = FakePrediction("clase_desconocida", 0.90)
    created = make_diagnosis(
        user_id=user_id,
        crop_id=crop_id,
        pest_id=None,
        predicted_label="clase_desconocida",
        pest=None,
    )

    monkeypatch.setattr(
        storage, "save_diagnosis_image", lambda content, content_type: created.image_path
    )
    monkeypatch.setattr("app.features.detection.service.predict", lambda image_bytes: prediction)
    monkeypatch.setattr(repository, "get_pest_by_model_label", lambda db, *, model_label: None)
    monkeypatch.setattr(repository, "create_diagnosis", lambda db, **kwargs: created)
    monkeypatch.setattr(
        repository, "get_diagnosis_for_user", lambda db, *, diagnosis_id, user_id: created
    )

    result = service.create_diagnosis(
        db,
        user_id=user_id,
        crop_id=crop_id,
        image_bytes=b"img",
        content_type="image/jpeg",
    )

    assert result.pest_id is None
    assert result.pest_common_name is None


# ---------------------------------------------------------------------------
# service.list_diagnoses y set_consultation_id
# ---------------------------------------------------------------------------


def test_list_diagnoses_maps_items(monkeypatch):
    user_id = uuid.uuid4()
    row = SimpleNamespace(
        id=uuid.uuid4(),
        crop_id=uuid.uuid4(),
        pest=SimpleNamespace(common_name="Roya del café"),
        confidence=Decimal("0.8734"),
        image_path="/media/diagnoses/2026/12/x.jpg",
        created_at=datetime.now(UTC),
    )
    monkeypatch.setattr(
        repository, "list_diagnoses_for_user", lambda db, *, user_id, crop_id: [row]
    )

    result = service.list_diagnoses(None, user_id=user_id, crop_id=None)

    assert result[0].pest_common_name == "Roya del café"
    assert result[0].confidence_percent == 87
    assert result[0].image_url == "/media/diagnoses/2026/12/x.jpg"


def test_set_consultation_id_delegates(monkeypatch):
    db = FakeDB()
    diagnosis_id = uuid.uuid4()
    consultation_id = uuid.uuid4()
    calls = {}

    monkeypatch.setattr(
        repository,
        "set_consultation_id",
        lambda db, *, diagnosis_id, consultation_id: calls.update(
            {"diagnosis_id": diagnosis_id, "consultation_id": consultation_id}
        ),
    )

    service.set_consultation_id(db, diagnosis_id=diagnosis_id, consultation_id=consultation_id)

    assert calls == {"diagnosis_id": diagnosis_id, "consultation_id": consultation_id}


# ---------------------------------------------------------------------------
# Router: errores y autenticación (usa app.main, que registra los handlers)
# ---------------------------------------------------------------------------


@pytest.fixture
def client(monkeypatch):
    app.dependency_overrides[get_db] = lambda: None
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(
        id=uuid.uuid4(), role="farmer"
    )
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_post_diagnoses_crop_not_found_returns_404(client, monkeypatch):
    monkeypatch.setattr(
        "app.features.crops.service.get_crop_for_user",
        lambda db, *, crop_id, user_id: None,
    )

    response = client.post(
        "/api/v1/diagnoses",
        data={"crop_id": str(uuid.uuid4())},
        files={"image": ("leaf.jpg", b"jpeg", "image/jpeg")},
    )

    assert response.status_code == 404


def test_post_diagnoses_requires_auth(monkeypatch):
    """Sin token válido, `get_current_user` lanza `UnauthorizedError` → 401."""
    app.dependency_overrides[get_db] = lambda: None

    def _reject():
        raise UnauthorizedError("No autenticado")

    app.dependency_overrides[get_current_user] = _reject

    try:
        with TestClient(app) as test_client:
            response = test_client.post(
                "/api/v1/diagnoses",
                data={"crop_id": str(uuid.uuid4())},
                files={"image": ("leaf.jpg", b"jpeg", "image/jpeg")},
            )
        assert response.status_code == 401
    finally:
        app.dependency_overrides.clear()
