"""Fixtures del feature `consultations`.

Igual que en `auth`: no se necesita Postgres. `FakeSession` sustituye la sesión
(solo commit/rollback) y los tests de service reemplazan la capa `repository`
con `monkeypatch`.
"""

import uuid
from decimal import Decimal
from types import SimpleNamespace

import pytest


class FakeSession:
    """Sesión de SQLAlchemy falsa: cuenta las transacciones cerradas."""

    def __init__(self) -> None:
        self.commits = 0
        self.rollbacks = 0

    def commit(self) -> None:
        self.commits += 1

    def rollback(self) -> None:
        self.rollbacks += 1


@pytest.fixture
def fake_db() -> FakeSession:
    return FakeSession()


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
