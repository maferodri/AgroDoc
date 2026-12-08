"""Tests del módulo consultations: servicio base, asignación y HU3.

Cubren `service` + `repository` y el endpoint `POST /consultations`. Las de
perfiles y endpoints de agrónomos viven en `app/features/auth/tests/test_auth.py`.

No se necesita Postgres: `fake_db` sustituye la sesión y `auth.service` /
`repository` se reemplazan con `monkeypatch`.
"""

import uuid
from collections import Counter
from datetime import UTC, datetime
from decimal import Decimal
from types import SimpleNamespace

import pytest

from app.core.exceptions import (
    BadRequestError,
    ConflictError,
    ForbiddenError,
    NotFoundError,
)
from app.core.security import create_access_token
from app.features.auth import repository as auth_repository
from app.features.auth import service as auth_service
from app.features.auth.models import User
from app.features.consultations import repository, service
from app.features.consultations.models import Consultation
from app.features.diagnosis import service as diagnosis_service

API = "/api/v1"
CONSULTATIONS_URL = f"{API}/consultations"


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


def _bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _patch_current_user(monkeypatch, user: User) -> None:
    monkeypatch.setattr(auth_repository, "get_user_by_id", lambda db, user_id: user)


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


# ---------------------------------------------------------------------------
# HU3: creación manual (POST /consultations)
# ---------------------------------------------------------------------------


@pytest.fixture
def manual_diagnosis(monkeypatch, make_diagnosis):
    """`diagnosis.service.get_diagnosis` devuelve un diagnóstico del usuario."""
    diagnosis = make_diagnosis(
        image_path="diagnoses/manual.jpg",
        predicted_label="blight",
        confidence=Decimal("0.5500"),
    )

    def _get_diagnosis(db, *, user_id, diagnosis_id):
        return diagnosis

    monkeypatch.setattr(diagnosis_service, "get_diagnosis", _get_diagnosis)
    return diagnosis


@pytest.fixture
def messages(monkeypatch):
    """Captura los mensajes que el service envía a `repository.add_message`."""
    recorded: list[dict] = []

    def _add_message(db, **kwargs):
        recorded.append(kwargs)
        return SimpleNamespace(id=uuid.uuid4(), **kwargs)

    monkeypatch.setattr(repository, "add_message", _add_message)
    return recorded


@pytest.fixture
def linked(monkeypatch):
    """Captura las llamadas a `diagnosis.service.set_consultation_id`."""
    calls: list[tuple[uuid.UUID, uuid.UUID]] = []

    def _set_consultation_id(db, *, diagnosis_id, consultation_id):
        calls.append((diagnosis_id, consultation_id))

    monkeypatch.setattr(
        diagnosis_service,
        "set_consultation_id",
        _set_consultation_id,
        raising=False,
    )
    return calls


@pytest.fixture
def created_model(monkeypatch):
    """Como `created`, pero devuelve un ORM completo para validar la respuesta HTTP."""
    recorded: list[dict] = []

    def _create_consultation(db, **kwargs):
        recorded.append(kwargs)
        return Consultation(
            id=uuid.uuid4(),
            diagnosis_id=kwargs["diagnosis_id"],
            requester_id=kwargs["requester_id"],
            status="open",
            agronomist_id=None,
            image_path=kwargs["image_path"],
            model_label=kwargs["model_label"],
            model_confidence=kwargs["model_confidence"],
            created_at=datetime.now(UTC),
        )

    monkeypatch.setattr(repository, "create_consultation", _create_consultation)
    return recorded


def test_create_manual_consultation_crea_caso_y_primer_mensaje(
    fake_db, manual_diagnosis, created, no_existing, assignment, messages, linked
) -> None:
    requester = _user("farmer")

    result = service.create_manual_consultation(
        fake_db,
        requester=requester,
        diagnosis_id=manual_diagnosis.id,
        message="  Las hojas tienen manchas  ",
    )

    assert result.status == "open"
    assert created == [
        {
            "diagnosis_id": manual_diagnosis.id,
            "requester_id": requester.id,
            "image_path": "diagnoses/manual.jpg",
            "model_label": "blight",
            "model_confidence": Decimal("0.5500"),
        }
    ]
    assert messages == [
        {
            "consultation_id": result.id,
            "author_id": requester.id,
            "author_role": "farmer",
            "body": "Las hojas tienen manchas",
        }
    ]
    assert linked == [(manual_diagnosis.id, result.id)]
    assert fake_db.commits == 1


@pytest.mark.parametrize("message", [None, "", "   "])
def test_create_manual_consultation_sin_mensaje_no_inserta_mensaje(
    fake_db, manual_diagnosis, created, no_existing, assignment, messages, linked, message
) -> None:
    service.create_manual_consultation(
        fake_db,
        requester=_user("farmer"),
        diagnosis_id=manual_diagnosis.id,
        message=message,
    )

    assert messages == []
    assert fake_db.commits == 1


def test_create_manual_consultation_asigna_si_hay_disponibles(
    fake_db, manual_diagnosis, created, no_existing, assignment, messages, linked
) -> None:
    agronomist_id = uuid.uuid4()
    assignment.set_available(agronomist_id)

    result = service.create_manual_consultation(
        fake_db,
        requester=_user("farmer"),
        diagnosis_id=manual_diagnosis.id,
    )

    assert result.status == "assigned"
    assert result.agronomist_id == agronomist_id


def test_create_manual_consultation_diagnostico_ajeno_lanza_404(
    fake_db, monkeypatch, created, messages, linked
) -> None:
    def _get_diagnosis(db, *, user_id, diagnosis_id):
        raise NotFoundError("Diagnóstico no encontrado.")

    monkeypatch.setattr(diagnosis_service, "get_diagnosis", _get_diagnosis)

    with pytest.raises(NotFoundError) as exc_info:
        service.create_manual_consultation(
            fake_db,
            requester=_user("farmer"),
            diagnosis_id=uuid.uuid4(),
        )

    assert exc_info.value.status_code == 404
    assert created == []
    assert messages == []
    assert linked == []
    assert fake_db.commits == 0


def test_create_manual_consultation_rechaza_diagnostico_ya_escalado(
    fake_db, manual_diagnosis, created, assignment, messages, linked, monkeypatch
) -> None:
    monkeypatch.setattr(
        repository,
        "get_consultation_by_diagnosis_id",
        lambda db, *, diagnosis_id: SimpleNamespace(id=uuid.uuid4()),
    )

    with pytest.raises(ConflictError) as exc_info:
        service.create_manual_consultation(
            fake_db,
            requester=_user("farmer"),
            diagnosis_id=manual_diagnosis.id,
        )

    assert exc_info.value.message == service.CONSULTATION_ALREADY_EXISTS_MESSAGE
    assert exc_info.value.status_code == 409
    assert created == []
    assert messages == []
    assert fake_db.commits == 0


def test_create_manual_consultation_sin_setter_de_diagnosis_continua(
    fake_db, manual_diagnosis, created, no_existing, assignment, monkeypatch
) -> None:
    monkeypatch.delattr(diagnosis_service, "set_consultation_id", raising=False)
    logged: list[str] = []
    monkeypatch.setattr(
        service.logger,
        "warning",
        lambda message, *args: logged.append(message % args),
    )

    result = service.create_manual_consultation(
        fake_db,
        requester=_user("farmer"),
        diagnosis_id=manual_diagnosis.id,
    )

    assert result.status == "open"
    assert fake_db.commits == 1
    assert "set_consultation_id" in logged[0]


# ---------------------------------------------------------------------------
# Endpoint POST /consultations
# ---------------------------------------------------------------------------


def test_post_consultations_201_devuelve_la_consulta(
    client,
    monkeypatch,
    manual_diagnosis,
    created_model,
    no_existing,
    assignment,
    messages,
    linked,
) -> None:
    user = _user("farmer")
    _patch_current_user(monkeypatch, user)

    response = client.post(
        CONSULTATIONS_URL,
        json={"diagnosis_id": str(manual_diagnosis.id), "mensaje": "Manchas en las hojas"},
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 201
    body = response.json()
    assert body["diagnosis_id"] == str(manual_diagnosis.id)
    assert body["requester_id"] == str(user.id)
    assert body["status"] == "open"
    assert body["agronomist_id"] is None
    assert body["model_label"] == "blight"
    assert body["model_confidence"] == 0.55
    assert messages[0]["body"] == "Manchas en las hojas"
    assert linked[0][0] == manual_diagnosis.id


def test_post_consultations_requiere_token(client) -> None:
    response = client.post(CONSULTATIONS_URL, json={"diagnosis_id": str(uuid.uuid4())})

    assert response.status_code == 401
    assert response.json() == {"error": {"code": "unauthorized", "message": "No autenticado"}}


def test_post_consultations_diagnostico_ajeno_404(client, monkeypatch) -> None:
    user = _user("farmer")
    _patch_current_user(monkeypatch, user)

    def _get_diagnosis(db, *, user_id, diagnosis_id):
        raise NotFoundError("Diagnóstico no encontrado.")

    monkeypatch.setattr(diagnosis_service, "get_diagnosis", _get_diagnosis)

    response = client.post(
        CONSULTATIONS_URL,
        json={"diagnosis_id": str(uuid.uuid4())},
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


def test_post_consultations_diagnostico_ya_escalado_409(
    client, monkeypatch, manual_diagnosis, assignment, messages, linked
) -> None:
    user = _user("farmer")
    _patch_current_user(monkeypatch, user)
    monkeypatch.setattr(
        repository,
        "get_consultation_by_diagnosis_id",
        lambda db, *, diagnosis_id: SimpleNamespace(id=uuid.uuid4()),
    )

    response = client.post(
        CONSULTATIONS_URL,
        json={"diagnosis_id": str(manual_diagnosis.id)},
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "conflict"
    assert messages == []


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"diagnosis_id": "no-es-uuid"},
        {"diagnosis_id": str(uuid.uuid4()), "campo_extra": 1},
        {"diagnosis_id": str(uuid.uuid4()), "mensaje": "x" * 2001},
    ],
)
def test_post_consultations_body_invalido_400(client, monkeypatch, body) -> None:
    user = _user("farmer")
    _patch_current_user(monkeypatch, user)

    response = client.post(
        CONSULTATIONS_URL,
        json=body,
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 400
    assert response.json()["error"] == "validation_error"
