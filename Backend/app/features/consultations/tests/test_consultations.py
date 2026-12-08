"""Tests de la feature 1: servicio base de consultations.

Todavía no hay endpoints HTTP, así que no hay pruebas de permisos ni de
Swagger: llegan con los endpoints de agrónomos (feature 2) y `POST
/consultations` (feature 4).
"""

import uuid
from decimal import Decimal
from types import SimpleNamespace

import pytest

from app.core.exceptions import ConflictError
from app.features.consultations import repository, service


@pytest.fixture
def created(monkeypatch):
    """Captura los kwargs que el service manda a `repository.create_consultation`."""
    recorded: list[dict] = []

    def _create_consultation(db, **kwargs):
        recorded.append(kwargs)
        return SimpleNamespace(id=uuid.uuid4(), status="open", agronomist_id=None, **kwargs)

    monkeypatch.setattr(repository, "create_consultation", _create_consultation)
    return recorded


@pytest.fixture
def no_existing(monkeypatch):
    monkeypatch.setattr(
        repository,
        "get_consultation_by_diagnosis_id",
        lambda db, *, diagnosis_id: None,
    )


# ---------------------------------------------------------------------------
# Caso de éxito
# ---------------------------------------------------------------------------


def test_create_consultation_copia_imagen_etiqueta_y_confianza(
    fake_db, make_diagnosis, created, no_existing
) -> None:
    diagnosis = make_diagnosis(
        image_path="diagnoses/hoja-cafe.jpg",
        predicted_label="coffee_leaf_rust",
        confidence=Decimal("0.3100"),
    )
    requester_id = uuid.uuid4()

    result = service.create_consultation(
        fake_db,
        diagnosis=diagnosis,
        requester_id=requester_id,
    )

    assert created == [
        {
            "diagnosis_id": diagnosis.id,
            "requester_id": requester_id,
            "image_path": "diagnoses/hoja-cafe.jpg",
            "model_label": "coffee_leaf_rust",
            "model_confidence": Decimal("0.3100"),
        }
    ]
    # Nace abierta y sin agrónomo: la asignación es de la feature 3.
    assert result.status == "open"
    assert result.agronomist_id is None


def test_create_consultation_no_hace_commit(fake_db, make_diagnosis, created, no_existing) -> None:
    service.create_consultation(fake_db, diagnosis=make_diagnosis(), requester_id=uuid.uuid4())

    # El commit lo hace diagnosis.service al cerrar POST /diagnoses.
    assert fake_db.commits == 0


def test_create_consultation_busca_duplicado_por_diagnosis_id(
    fake_db, make_diagnosis, created, monkeypatch
) -> None:
    seen: list[uuid.UUID] = []

    def _get(db, *, diagnosis_id):
        seen.append(diagnosis_id)

    monkeypatch.setattr(repository, "get_consultation_by_diagnosis_id", _get)
    diagnosis = make_diagnosis()

    service.create_consultation(fake_db, diagnosis=diagnosis, requester_id=uuid.uuid4())

    assert seen == [diagnosis.id]


# ---------------------------------------------------------------------------
# Errores
# ---------------------------------------------------------------------------


def test_create_consultation_rechaza_diagnostico_ya_escalado(
    fake_db, make_diagnosis, created, monkeypatch
) -> None:
    diagnosis = make_diagnosis()
    monkeypatch.setattr(
        repository,
        "get_consultation_by_diagnosis_id",
        lambda db, *, diagnosis_id: SimpleNamespace(id=uuid.uuid4(), diagnosis_id=diagnosis_id),
    )

    with pytest.raises(ConflictError) as exc_info:
        service.create_consultation(
            fake_db,
            diagnosis=diagnosis,
            requester_id=uuid.uuid4(),
        )

    assert exc_info.value.message == service.CONSULTATION_ALREADY_EXISTS_MESSAGE
    assert exc_info.value.status_code == 409
    # No debe insertar nada cuando ya existe la consulta.
    assert created == []
