"""Fixtures del feature `consultations`.

Igual que en `auth`: no se necesita Postgres. `FakeSession` sustituye la sesión
(solo commit/rollback) y los tests de service reemplazan la capa `repository`
con `monkeypatch`.
"""

import uuid
from decimal import Decimal
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.core.database import get_db
from app.main import app


class FakeSession:
    """Sesión de SQLAlchemy falsa: cuenta las transacciones cerradas."""

    def __init__(self) -> None:
        self.commits = 0
        self.rollbacks = 0
        self.flushes = 0

    def commit(self) -> None:
        self.commits += 1

    def rollback(self) -> None:
        self.rollbacks += 1

    def flush(self) -> None:
        self.flushes += 1


@pytest.fixture
def fake_db() -> FakeSession:
    return FakeSession()


@pytest.fixture
def client(fake_db: FakeSession):
    """Cliente de la app completa con la sesión sustituida por `FakeSession`."""
    app.dependency_overrides[get_db] = lambda: fake_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def make_diagnosis():
    """Fábrica de diagnósticos con los atributos que copia `consultations`."""

    def _make_diagnosis(
        *,
        diagnosis_id: uuid.UUID | None = None,
        image_path: str = "diagnoses/leaf.jpg",
        predicted_label: str = "rust",
        confidence: Decimal = Decimal("0.4200"),
    ) -> SimpleNamespace:
        return SimpleNamespace(
            id=diagnosis_id or uuid.uuid4(),
            image_path=image_path,
            predicted_label=predicted_label,
            confidence=confidence,
        )

    return _make_diagnosis
