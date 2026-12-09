"""Tests del bloque 7: métricas del panel de administración.

Cubren los conteos de cada módulo, la composición en `auth.service` y el
endpoint `GET /admin/metrics` con la forma exacta que consume el frontend.
No requieren Postgres: se sustituyen repositorios y dependencias.
"""

from datetime import date
from types import SimpleNamespace
from typing import Any, cast

import pytest
from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError
from app.core.security import create_access_token
from app.features.auth import repository as auth_repository
from app.features.auth import service as auth_service
from app.features.consultations import repository as consultations_repository
from app.features.consultations import service as consultations_service
from app.features.diagnosis import repository as diagnosis_repository
from app.features.diagnosis import service as diagnosis_service

API = "/api/v1"
METRICS_URL = f"{API}/admin/metrics"


class RowsSession:
    """Sesión que devuelve filas ya preparadas para `db.execute(...).all()`."""

    def __init__(self, rows):
        self.rows = rows
        self.query: Any = None

    def execute(self, query):
        self.query = query
        return self

    def all(self):
        return self.rows


def as_session(db) -> Session:
    return cast(Session, db)


def _bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _admin_token(user) -> str:
    return create_access_token(str(user.id), role=user.role)


# ---------------------------------------------------------------------------
# Repositorios
# ---------------------------------------------------------------------------


def test_count_diagnoses_by_day_maps_rows():
    day = date(2026, 12, 8)
    session = RowsSession([(day, 3)])

    result = diagnosis_repository.count_diagnoses_by_day(as_session(session), since=day)

    assert result == {day: 3}


def test_count_low_confidence_returns_total_and_low():
    session = RowsSession([(True, 2), (False, 8)])

    assert diagnosis_repository.count_low_confidence(as_session(session)) == (10, 2)


def test_count_by_status_maps_rows():
    session = RowsSession([("open", 2), ("closed", 5)])

    assert consultations_repository.count_by_status(as_session(session)) == {
        "open": 2,
        "closed": 5,
    }


def test_count_model_correctness_returns_correct_and_resolved():
    session = RowsSession([(True, 3), (False, 1)])

    assert consultations_repository.count_model_correctness(as_session(session)) == (3, 4)


def test_count_users_by_plan_maps_rows():
    session = RowsSession([("basic", 2), ("premium", 1)])

    assert auth_repository.count_users_by_plan(as_session(session)) == {
        "basic": 2,
        "premium": 1,
    }


# ---------------------------------------------------------------------------
# Servicios
# ---------------------------------------------------------------------------


def test_diagnoses_by_day_fills_missing_days(monkeypatch):
    monkeypatch.setattr(
        diagnosis_service.repository,
        "count_diagnoses_by_day",
        lambda db, *, since: {date(2026, 12, 6): 1, date(2026, 12, 8): 3},
    )

    result = diagnosis_service.diagnoses_by_day(
        as_session(SimpleNamespace()),
        days=3,
        today=date(2026, 12, 8),
    )

    assert result == [
        (date(2026, 12, 6), 1),
        (date(2026, 12, 7), 0),
        (date(2026, 12, 8), 3),
    ]


def test_low_confidence_ratio(monkeypatch):
    monkeypatch.setattr(
        diagnosis_service.repository,
        "count_low_confidence",
        lambda db: (10, 3),
    )

    assert diagnosis_service.low_confidence_ratio(as_session(SimpleNamespace())) == 0.3


def test_low_confidence_ratio_without_diagnoses(monkeypatch):
    monkeypatch.setattr(
        diagnosis_service.repository,
        "count_low_confidence",
        lambda db: (0, 0),
    )

    assert diagnosis_service.low_confidence_ratio(as_session(SimpleNamespace())) == 0.0


def test_consultation_status_counts_includes_zero_statuses(monkeypatch):
    monkeypatch.setattr(
        consultations_service.repository,
        "count_by_status",
        lambda db: {"open": 2, "closed": 5},
    )

    result = consultations_service.consultation_status_counts(as_session(SimpleNamespace()))

    assert result == [
        ("open", 2),
        ("assigned", 0),
        ("answered", 0),
        ("closed", 5),
        ("cancelled", 0),
    ]


def test_model_accuracy(monkeypatch):
    monkeypatch.setattr(
        consultations_service.repository,
        "count_model_correctness",
        lambda db: (3, 4),
    )

    assert consultations_service.model_accuracy(as_session(SimpleNamespace())) == 0.75


def test_model_accuracy_without_resolved_consultations(monkeypatch):
    monkeypatch.setattr(
        consultations_service.repository,
        "count_model_correctness",
        lambda db: (0, 0),
    )

    assert consultations_service.model_accuracy(as_session(SimpleNamespace())) is None


# ---------------------------------------------------------------------------
# auth.service.get_admin_metrics
# ---------------------------------------------------------------------------


def test_get_admin_metrics_composes_all_sources(monkeypatch, fake_db, make_user):
    admin = make_user(role="admin")
    monkeypatch.setattr(
        diagnosis_service,
        "diagnoses_by_day",
        lambda db: [(date(2026, 12, 8), 2)],
    )
    monkeypatch.setattr(diagnosis_service, "low_confidence_ratio", lambda db: 0.25)
    monkeypatch.setattr(
        consultations_service,
        "consultation_status_counts",
        lambda db: [("open", 1), ("closed", 2)],
    )
    monkeypatch.setattr(consultations_service, "model_accuracy", lambda db: 0.5)
    monkeypatch.setattr(
        auth_repository,
        "count_users_by_plan",
        lambda db: {"basic": 3},
    )

    result = auth_service.get_admin_metrics(fake_db, actor=admin)

    assert [item.model_dump() for item in result.diagnoses_by_day] == [
        {"date": date(2026, 12, 8), "count": 2}
    ]
    assert result.low_confidence_pct == 0.25
    assert [item.model_dump() for item in result.consultations_by_status] == [
        {"status": "open", "count": 1},
        {"status": "closed", "count": 2},
    ]
    assert result.model_precision == 0.5
    assert [item.model_dump() for item in result.users_by_plan] == [
        {"plan": "basic", "count": 3},
        {"plan": "premium", "count": 0},
    ]


def test_get_admin_metrics_rejects_non_admin(fake_db, make_user):
    farmer = make_user(role="farmer")

    with pytest.raises(ForbiddenError):
        auth_service.get_admin_metrics(fake_db, actor=farmer)


# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------


def test_admin_metrics_endpoint_returns_frontend_shape(client, monkeypatch, make_user):
    admin = make_user(role="admin")
    monkeypatch.setattr(auth_repository, "get_user_by_id", lambda db, user_id: admin)
    monkeypatch.setattr(diagnosis_service, "diagnoses_by_day", lambda db: [])
    monkeypatch.setattr(diagnosis_service, "low_confidence_ratio", lambda db: 0.0)
    monkeypatch.setattr(
        consultations_service,
        "consultation_status_counts",
        lambda db: [],
    )
    monkeypatch.setattr(consultations_service, "model_accuracy", lambda db: None)
    monkeypatch.setattr(
        auth_repository,
        "count_users_by_plan",
        lambda db: {"basic": 2, "premium": 1},
    )

    response = client.get(METRICS_URL, headers=_bearer(_admin_token(admin)))

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {
        "diagnoses_by_day",
        "low_confidence_pct",
        "consultations_by_status",
        "model_precision",
        "users_by_plan",
    }
    assert body["low_confidence_pct"] == 0.0
    assert body["model_precision"] is None
    assert body["users_by_plan"] == [
        {"plan": "basic", "count": 2},
        {"plan": "premium", "count": 1},
    ]


def test_admin_metrics_endpoint_requires_admin(client, monkeypatch, make_user):
    farmer = make_user(role="farmer")
    monkeypatch.setattr(auth_repository, "get_user_by_id", lambda db, user_id: farmer)

    response = client.get(
        METRICS_URL,
        headers=_bearer(create_access_token(str(farmer.id), role="farmer")),
    )

    assert response.status_code == 403


def test_admin_metrics_endpoint_requires_auth(client):
    assert client.get(METRICS_URL).status_code == 401
