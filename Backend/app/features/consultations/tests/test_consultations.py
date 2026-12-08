"""Tests del módulo consultations: servicio base y asignación automática.

No hay endpoints HTTP de consultations todavía (solo health), así que estas
pruebas cubren `service` + `repository`. Las de perfiles y endpoints de
agrónomos viven en `app/features/auth/tests/test_auth.py`.

No se necesita Postgres: `fake_db` sustituye la sesión y `auth.service` /
`repository` se reemplazan con `monkeypatch`.
"""

import uuid
from collections import Counter
from decimal import Decimal
from types import SimpleNamespace

import pytest

from app.core.exceptions import BadRequestError, ConflictError, ForbiddenError
from app.features.auth import service as auth_service
from app.features.auth.models import User
from app.features.consultations import repository, service
from app.features.consultations.models import Consultation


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


@pytest.fixture
def assignment(monkeypatch):
    """Simula la disponibilidad de agrónomos y la carga activa de cada uno.

    Por defecto no hay agrónomos disponibles: cada test decide a quién ofrecer
    con `assignment.set_available(...)`.
    """
    state = SimpleNamespace(available=[], loads={}, assignments=[])

    def _list(db, *, available_only=True):
        return [SimpleNamespace(id=agronomist_id) for agronomist_id in state.available]

    def _count(db, *, agronomist_ids):
        return {
            agronomist_id: state.loads.get(agronomist_id, 0) for agronomist_id in agronomist_ids
        }

    def _assign(db, *, consultation, agronomist_id):
        consultation.agronomist_id = agronomist_id
        consultation.status = "assigned"
        state.assignments.append((consultation, agronomist_id))
        state.loads[agronomist_id] = state.loads.get(agronomist_id, 0) + 1
        return consultation

    def _set_available(*agronomist_ids: uuid.UUID) -> None:
        state.available = list(agronomist_ids)

    state.set_available = _set_available
    monkeypatch.setattr(auth_service, "list_available_agronomists", _list)
    monkeypatch.setattr(repository, "count_active_assignments", _count)
    monkeypatch.setattr(repository, "assign_consultation", _assign)
    return state


def _consultation() -> SimpleNamespace:
    return SimpleNamespace(id=uuid.uuid4(), status="open", agronomist_id=None)


def _user(role: str) -> User:
    identifier = uuid.uuid4()
    return User(
        id=identifier,
        email=f"{identifier}@example.com",
        password_hash="hash",
        full_name="Usuario Demo",
        role=role,
        is_active=True,
    )


def _consultation_model(agronomist_id: uuid.UUID | None) -> Consultation:
    return Consultation(
        diagnosis_id=uuid.uuid4(),
        requester_id=uuid.uuid4(),
        agronomist_id=agronomist_id,
        image_path="diagnoses/leaf.jpg",
        model_label="rust",
        model_confidence=Decimal("0.4200"),
    )


# ---------------------------------------------------------------------------
# Servicio base: copia del diagnóstico
# ---------------------------------------------------------------------------


def test_create_consultation_copia_imagen_etiqueta_y_confianza(
    fake_db, make_diagnosis, created, no_existing, assignment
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
    # Sin agrónomos disponibles nace abierta y sin asignar.
    assert result.status == "open"
    assert result.agronomist_id is None
    assert assignment.assignments == []


def test_create_consultation_no_hace_commit(
    fake_db, make_diagnosis, created, no_existing, assignment
) -> None:
    service.create_consultation(fake_db, diagnosis=make_diagnosis(), requester_id=uuid.uuid4())

    # El commit lo hace diagnosis.service al cerrar POST /diagnoses.
    assert fake_db.commits == 0


def test_create_consultation_busca_duplicado_por_diagnosis_id(
    fake_db, make_diagnosis, created, assignment, monkeypatch
) -> None:
    seen: list[uuid.UUID] = []

    def _get(db, *, diagnosis_id):
        seen.append(diagnosis_id)

    monkeypatch.setattr(repository, "get_consultation_by_diagnosis_id", _get)
    diagnosis = make_diagnosis()

    service.create_consultation(fake_db, diagnosis=diagnosis, requester_id=uuid.uuid4())

    assert seen == [diagnosis.id]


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


# ---------------------------------------------------------------------------
# Asignación automática
# ---------------------------------------------------------------------------


def test_create_consultation_asigna_al_agronomo_menos_cargado(
    fake_db, make_diagnosis, created, no_existing, assignment
) -> None:
    ocupado, libre = uuid.uuid4(), uuid.uuid4()
    assignment.set_available(ocupado, libre)
    assignment.loads = {ocupado: 3, libre: 1}

    result = service.create_consultation(
        fake_db,
        diagnosis=make_diagnosis(),
        requester_id=uuid.uuid4(),
    )

    assert result.status == "assigned"
    assert result.agronomist_id == libre
    assert assignment.assignments == [(result, libre)]
    assert fake_db.commits == 0


def test_assign_pending_consultations_reparte_por_carga(fake_db, assignment, monkeypatch) -> None:
    ag1, ag2 = uuid.uuid4(), uuid.uuid4()
    assignment.set_available(ag1, ag2)
    pending = [_consultation() for _ in range(4)]
    monkeypatch.setattr(repository, "list_open_consultations", lambda db: pending)

    total = service.assign_pending_consultations(fake_db)

    assert total == 4
    assert fake_db.commits == 1
    counts = Counter(agronomist_id for _, agronomist_id in assignment.assignments)
    assert counts == {ag1: 2, ag2: 2}


def test_assign_pending_consultations_sin_disponibles_deja_open(
    fake_db, assignment, monkeypatch
) -> None:
    pending = [_consultation()]
    monkeypatch.setattr(repository, "list_open_consultations", lambda db: pending)

    total = service.assign_pending_consultations(fake_db)

    assert total == 0
    assert fake_db.commits == 0
    assert pending[0].status == "open"
    assert pending[0].agronomist_id is None


def test_assign_pending_consultations_sin_pendientes_no_commitea(
    fake_db, assignment, monkeypatch
) -> None:
    monkeypatch.setattr(repository, "list_open_consultations", lambda db: [])

    assert service.assign_pending_consultations(fake_db) == 0
    assert fake_db.commits == 0


# ---------------------------------------------------------------------------
# Transiciones de estado
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("current", "new"),
    [
        ("open", "assigned"),
        ("assigned", "answered"),
        ("answered", "closed"),
        ("open", "cancelled"),
        ("assigned", "cancelled"),
        ("answered", "cancelled"),
    ],
)
def test_validate_transition_permite_el_flujo(current: str, new: str) -> None:
    service.validate_transition(current, new)


@pytest.mark.parametrize(
    ("current", "new"),
    [
        ("open", "closed"),
        ("open", "answered"),
        ("assigned", "open"),
        ("closed", "assigned"),
        ("cancelled", "open"),
    ],
)
def test_validate_transition_rechaza_saltos(current: str, new: str) -> None:
    with pytest.raises(BadRequestError) as exc_info:
        service.validate_transition(current, new)

    assert exc_info.value.status_code == 400
    assert exc_info.value.message == service.INVALID_TRANSITION_MESSAGE


# ---------------------------------------------------------------------------
# Permisos sobre la consulta
# ---------------------------------------------------------------------------


def test_ensure_can_manage_permite_al_admin() -> None:
    consultation = _consultation_model(uuid.uuid4())
    admin = _user("admin")

    service.ensure_can_manage(consultation, actor=admin)


def test_ensure_can_manage_permite_al_agronomo_asignado() -> None:
    agronomist = _user("agronomist")
    consultation = _consultation_model(agronomist.id)

    service.ensure_can_manage(consultation, actor=agronomist)


def test_ensure_can_manage_rechaza_otro_agronomo() -> None:
    assigned = _user("agronomist")
    other = _user("agronomist")
    consultation = _consultation_model(assigned.id)

    with pytest.raises(ForbiddenError) as exc_info:
        service.ensure_can_manage(consultation, actor=other)

    assert exc_info.value.status_code == 403
    assert exc_info.value.message == service.NOT_ASSIGNED_MESSAGE
