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
from pydantic import ValidationError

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
from app.features.consultations.schemas import ResolveConsultationRequest
from app.features.crops import service as crops_service
from app.features.diagnosis import service as diagnosis_service
from app.features.diagnosis.schemas import DiagnosisResponse, TreatmentResponse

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


# ---------------------------------------------------------------------------
# HU1: bandeja, detalle y conversación
# ---------------------------------------------------------------------------


def _consultation_obj(
    *,
    consultation_id: uuid.UUID | None = None,
    requester_id: uuid.UUID | None = None,
    agronomist_id: uuid.UUID | None = None,
    diagnosis_id: uuid.UUID | None = None,
    status: str = "assigned",
    image_path: str = "diagnoses/leaf.jpg",
    model_label: str = "rust",
    model_confidence: Decimal = Decimal("0.4200"),
) -> SimpleNamespace:
    now = datetime.now(UTC)
    return SimpleNamespace(
        id=consultation_id or uuid.uuid4(),
        diagnosis_id=diagnosis_id or uuid.uuid4(),
        requester_id=requester_id or uuid.uuid4(),
        agronomist_id=agronomist_id,
        status=status,
        image_path=image_path,
        model_label=model_label,
        model_confidence=model_confidence,
        verified_label=None,
        model_was_correct=None,
        created_at=now,
        updated_at=now,
    )


def _message_obj(
    *,
    consultation_id: uuid.UUID,
    author_id: uuid.UUID,
    author_role: str,
    body: str,
) -> SimpleNamespace:
    return SimpleNamespace(
        id=uuid.uuid4(),
        consultation_id=consultation_id,
        author_id=author_id,
        author_role=author_role,
        body=body,
        created_at=datetime.now(UTC),
    )


def _diagnosis_response(*, crop_id: uuid.UUID | None = None) -> DiagnosisResponse:
    return DiagnosisResponse(
        id=uuid.uuid4(),
        user_id=uuid.uuid4(),
        crop_id=crop_id,
        image_path="diagnoses/leaf.jpg",
        model_version="v1.0.0",
        predicted_label="rust",
        pest_id=None,
        confidence=0.42,
        threshold_used=0.7,
        low_confidence=True,
        top_k=[{"label": "rust", "confidence": 0.42}],
        consultation_id=None,
        created_at=datetime.now(UTC),
        treatments=[
            TreatmentResponse(
                id=uuid.uuid4(),
                treatment_type="Fungicida",
                title="Cobre",
                description=None,
                recommendation="Aplicar en el follaje.",
                dose=None,
                priority="alta",
            )
        ],
    )


@pytest.fixture
def detail_diagnosis(monkeypatch):
    state = SimpleNamespace(response=_diagnosis_response(crop_id=uuid.uuid4()))

    def _get(db, *, diagnosis_id):
        return state.response

    monkeypatch.setattr(diagnosis_service, "get_diagnosis_by_id", _get, raising=False)
    return state


@pytest.fixture
def crop_summary(monkeypatch):
    state = SimpleNamespace(value=SimpleNamespace(crop_type="Café", lot="Lote Norte"))

    def _get(db, *, crop_id):
        return state.value

    monkeypatch.setattr(crops_service, "get_crop_summary", _get, raising=False)
    return state


def test_list_consultations_farmer_solo_las_suyas(
    fake_db, monkeypatch, detail_diagnosis, crop_summary
) -> None:
    farmer = _user("farmer")
    consulting = _consultation_obj(requester_id=farmer.id)
    seen: dict = {}

    def _list(db, **kwargs):
        seen.update(kwargs)
        return [consulting]

    monkeypatch.setattr(repository, "list_consultations", _list)

    result = service.list_consultations(
        fake_db,
        actor=farmer,
        status="assigned",
        assigned_to_me=True,
        sort="urgency",
    )

    assert seen == {
        "requester_id": farmer.id,
        "agronomist_id": None,
        "status": "assigned",
        "sort": "urgency",
        "limit": None,
        "offset": 0,
    }
    assert len(result) == 1
    assert result[0].id == consulting.id


def test_list_consultations_agronomist_solo_asignadas(
    fake_db, monkeypatch, detail_diagnosis, crop_summary
) -> None:
    agronomist = _user("agronomist")
    seen: dict = {}

    def _list(db, **kwargs):
        seen.update(kwargs)
        return []

    monkeypatch.setattr(repository, "list_consultations", _list)

    service.list_consultations(fake_db, actor=agronomist)

    assert seen["requester_id"] is None
    assert seen["agronomist_id"] == agronomist.id


def test_list_consultations_admin_ve_todas(
    fake_db, monkeypatch, detail_diagnosis, crop_summary
) -> None:
    admin = _user("admin")
    seen: dict = {}

    def _list(db, **kwargs):
        seen.update(kwargs)
        return []

    monkeypatch.setattr(repository, "list_consultations", _list)

    service.list_consultations(fake_db, actor=admin)
    assert seen["requester_id"] is None
    assert seen["agronomist_id"] is None

    service.list_consultations(fake_db, actor=admin, assigned_to_me=True)
    assert seen["agronomist_id"] == admin.id


def test_list_consultations_item_incluye_imagen_porcentaje_y_cultivo(
    fake_db, monkeypatch, detail_diagnosis, crop_summary
) -> None:
    farmer = _user("farmer")
    consulting = _consultation_obj(
        requester_id=farmer.id,
        image_path="diagnoses/mancha.jpg",
        model_confidence=Decimal("0.4210"),
    )
    monkeypatch.setattr(repository, "list_consultations", lambda db, **kwargs: [consulting])

    item = service.list_consultations(fake_db, actor=farmer)[0]

    assert item.image_url == "diagnoses/mancha.jpg"
    assert item.model_confidence == 0.421
    assert item.confidence_percent == 42
    assert item.crop is not None
    assert item.crop.crop_type == "Café"
    assert item.crop.lot == "Lote Norte"


def test_list_consultations_sin_crop_summary_deja_crop_none(
    fake_db, monkeypatch, detail_diagnosis
) -> None:
    farmer = _user("farmer")
    consulting = _consultation_obj(requester_id=farmer.id)
    monkeypatch.setattr(repository, "list_consultations", lambda db, **kwargs: [consulting])
    monkeypatch.delattr(crops_service, "get_crop_summary", raising=False)

    item = service.list_consultations(fake_db, actor=farmer)[0]

    assert item.crop is None


def test_list_consultations_incluye_requester_name(
    fake_db, monkeypatch, detail_diagnosis
) -> None:
    farmer = _user("farmer")
    consulting = _consultation_obj(requester_id=farmer.id)
    monkeypatch.setattr(repository, "list_consultations", lambda db, **kwargs: [consulting])
    monkeypatch.delattr(crops_service, "get_crop_summary", raising=False)
    monkeypatch.setattr(
        auth_service,
        "get_user_name",
        lambda db, *, user_id: "María Agricultora",
    )

    item = service.list_consultations(fake_db, actor=farmer)[0]

    assert item.requester_name == "María Agricultora"


def test_get_consultation_detail_incluye_requester_name(
    fake_db, monkeypatch, detail_diagnosis
) -> None:
    farmer = _user("farmer")
    consulting = _consultation_obj(requester_id=farmer.id)
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    monkeypatch.delattr(crops_service, "get_crop_summary", raising=False)
    monkeypatch.setattr(
        auth_service,
        "get_user_name",
        lambda db, *, user_id: "María Agricultora",
    )

    detail = service.get_consultation_detail(fake_db, actor=farmer, consultation_id=consulting.id)

    assert detail.requester_name == "María Agricultora"


def test_get_consultation_detail_incluye_diagnostico_y_cultivo(
    fake_db, monkeypatch, detail_diagnosis, crop_summary
) -> None:
    farmer = _user("farmer")
    consulting = _consultation_obj(requester_id=farmer.id)
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)

    detail = service.get_consultation_detail(fake_db, actor=farmer, consultation_id=consulting.id)

    assert detail.id == consulting.id
    assert detail.confidence_percent == 42
    assert detail.crop is not None
    assert detail.crop.crop_type == "Café"
    assert detail.diagnosis is not None
    assert detail.diagnosis.top_k == [{"label": "rust", "confidence": 0.42}]
    assert detail.diagnosis.treatments[0].title == "Cobre"


def test_get_consultation_detail_otro_usuario_403(fake_db, monkeypatch) -> None:
    other = _user("farmer")
    consulting = _consultation_obj(requester_id=uuid.uuid4(), agronomist_id=uuid.uuid4())
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)

    with pytest.raises(ForbiddenError) as exc_info:
        service.get_consultation_detail(fake_db, actor=other, consultation_id=consulting.id)

    assert exc_info.value.message == service.NOT_PARTICIPANT_MESSAGE


def test_get_consultation_detail_inexistente_404(fake_db, monkeypatch) -> None:
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: None)

    with pytest.raises(NotFoundError) as exc_info:
        service.get_consultation_detail(
            fake_db, actor=_user("farmer"), consultation_id=uuid.uuid4()
        )

    assert exc_info.value.message == service.CONSULTATION_NOT_FOUND_MESSAGE


def test_list_messages_requiere_participante(fake_db, monkeypatch) -> None:
    farmer = _user("farmer")
    consulting = _consultation_obj(requester_id=farmer.id)
    message = _message_obj(
        consultation_id=consulting.id,
        author_id=farmer.id,
        author_role="farmer",
        body="Hola",
    )
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    monkeypatch.setattr(
        repository,
        "list_messages",
        lambda db, *, consultation_id: [message],
    )

    assert service.list_messages(fake_db, actor=farmer, consultation_id=consulting.id) == [message]


def test_list_messages_otro_usuario_403(fake_db, monkeypatch) -> None:
    other = _user("farmer")
    consulting = _consultation_obj(requester_id=uuid.uuid4())
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)

    with pytest.raises(ForbiddenError):
        service.list_messages(fake_db, actor=other, consultation_id=consulting.id)


def test_post_message_farmer_guarda_como_farmer_sin_cambiar_estado(fake_db, monkeypatch) -> None:
    farmer = _user("farmer")
    consulting = _consultation_obj(requester_id=farmer.id, status="assigned")
    recorded: list[dict] = []

    def _add(db, **kwargs):
        recorded.append(kwargs)
        return _message_obj(**kwargs)

    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    monkeypatch.setattr(repository, "add_message", _add)

    message = service.post_message(
        fake_db,
        actor=farmer,
        consultation_id=consulting.id,
        body="  Hola  ",
    )

    assert recorded == [
        {
            "consultation_id": consulting.id,
            "author_id": farmer.id,
            "author_role": "farmer",
            "body": "Hola",
        }
    ]
    assert message.body == "Hola"
    assert consulting.status == "assigned"
    assert fake_db.flushes == 0
    assert fake_db.commits == 1


def test_post_message_agronomo_pasa_a_answered(fake_db, monkeypatch) -> None:
    agronomist = _user("agronomist")
    consulting = _consultation_obj(
        requester_id=uuid.uuid4(), agronomist_id=agronomist.id, status="assigned"
    )
    recorded: list[dict] = []

    def _add(db, **kwargs):
        recorded.append(kwargs)
        return _message_obj(**kwargs)

    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    monkeypatch.setattr(repository, "add_message", _add)

    service.post_message(
        fake_db,
        actor=agronomist,
        consultation_id=consulting.id,
        body="Aplicar cobre",
    )

    assert recorded[0]["author_role"] == "agronomist"
    assert consulting.status == "answered"
    assert fake_db.flushes == 1
    assert fake_db.commits == 1


def test_post_message_admin_responde_como_agronomo(fake_db, monkeypatch) -> None:
    admin = _user("admin")
    consulting = _consultation_obj(
        requester_id=uuid.uuid4(), agronomist_id=uuid.uuid4(), status="assigned"
    )
    recorded: list[dict] = []

    def _add(db, **kwargs):
        recorded.append(kwargs)
        return _message_obj(**kwargs)

    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    monkeypatch.setattr(repository, "add_message", _add)

    service.post_message(
        fake_db,
        actor=admin,
        consultation_id=consulting.id,
        body="Revisado",
    )

    assert recorded[0]["author_role"] == "agronomist"
    assert consulting.status == "answered"


@pytest.mark.parametrize("status", ["closed", "cancelled"])
def test_post_message_consulta_cerrada_400(fake_db, monkeypatch, status: str) -> None:
    farmer = _user("farmer")
    consulting = _consultation_obj(requester_id=farmer.id, status=status)
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)

    with pytest.raises(BadRequestError) as exc_info:
        service.post_message(
            fake_db,
            actor=farmer,
            consultation_id=consulting.id,
            body="Hola",
        )

    assert exc_info.value.message == service.CLOSED_CONSULTATION_MESSAGE


@pytest.mark.parametrize("body", ["", "   "])
def test_post_message_vacio_400(fake_db, monkeypatch, body: str) -> None:
    farmer = _user("farmer")
    consulting = _consultation_obj(requester_id=farmer.id)
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)

    with pytest.raises(BadRequestError) as exc_info:
        service.post_message(
            fake_db,
            actor=farmer,
            consultation_id=consulting.id,
            body=body,
        )

    assert exc_info.value.message == service.EMPTY_MESSAGE_MESSAGE


def test_post_message_otro_usuario_403(fake_db, monkeypatch) -> None:
    other = _user("farmer")
    consulting = _consultation_obj(requester_id=uuid.uuid4())
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)

    with pytest.raises(ForbiddenError):
        service.post_message(
            fake_db,
            actor=other,
            consultation_id=consulting.id,
            body="Hola",
        )


# ---------------------------------------------------------------------------
# Endpoints de HU1
# ---------------------------------------------------------------------------


def test_get_consultations_200_para_agricultor(
    client, monkeypatch, detail_diagnosis, crop_summary
) -> None:
    farmer = _user("farmer")
    _patch_current_user(monkeypatch, farmer)
    consulting = _consultation_obj(requester_id=farmer.id)
    monkeypatch.setattr(repository, "list_consultations", lambda db, **kwargs: [consulting])

    response = client.get(
        CONSULTATIONS_URL,
        headers=_bearer(create_access_token(str(farmer.id), role=farmer.role)),
    )

    assert response.status_code == 200
    body = response.json()
    assert body[0]["id"] == str(consulting.id)
    assert body[0]["image_url"] == "diagnoses/leaf.jpg"
    assert body[0]["confidence_percent"] == 42
    assert body[0]["crop"] == {"crop_type": "Café", "lot": "Lote Norte"}


def test_get_consultations_requiere_token(client) -> None:
    assert client.get(CONSULTATIONS_URL).status_code == 401


def test_get_consultation_detail_200(client, monkeypatch, detail_diagnosis, crop_summary) -> None:
    farmer = _user("farmer")
    _patch_current_user(monkeypatch, farmer)
    consulting = _consultation_obj(requester_id=farmer.id)
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)

    response = client.get(
        f"{CONSULTATIONS_URL}/{consulting.id}",
        headers=_bearer(create_access_token(str(farmer.id), role=farmer.role)),
    )

    assert response.status_code == 200
    body = response.json()
    assert body["confidence_percent"] == 42
    assert body["crop"] == {"crop_type": "Café", "lot": "Lote Norte"}
    assert body["diagnosis"]["top_k"] == [{"label": "rust", "confidence": 0.42}]
    assert body["diagnosis"]["treatments"][0]["title"] == "Cobre"


def test_get_consultation_detail_403(client, monkeypatch) -> None:
    user = _user("farmer")
    _patch_current_user(monkeypatch, user)
    consulting = _consultation_obj(requester_id=uuid.uuid4(), agronomist_id=uuid.uuid4())
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)

    response = client.get(
        f"{CONSULTATIONS_URL}/{consulting.id}",
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden"


def test_get_consultation_detail_404(client, monkeypatch) -> None:
    user = _user("farmer")
    _patch_current_user(monkeypatch, user)
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: None)

    response = client.get(
        f"{CONSULTATIONS_URL}/{uuid.uuid4()}",
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


def test_get_messages_200(client, monkeypatch) -> None:
    farmer = _user("farmer")
    _patch_current_user(monkeypatch, farmer)
    consulting = _consultation_obj(requester_id=farmer.id)
    message = _message_obj(
        consultation_id=consulting.id,
        author_id=farmer.id,
        author_role="farmer",
        body="Hola",
    )
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    monkeypatch.setattr(repository, "list_messages", lambda db, *, consultation_id: [message])

    response = client.get(
        f"{CONSULTATIONS_URL}/{consulting.id}/messages",
        headers=_bearer(create_access_token(str(farmer.id), role=farmer.role)),
    )

    assert response.status_code == 200
    body = response.json()
    assert body[0]["body"] == "Hola"
    assert body[0]["author_role"] == "farmer"


def test_post_message_201(client, monkeypatch) -> None:
    agronomist = _user("agronomist")
    _patch_current_user(monkeypatch, agronomist)
    consulting = _consultation_obj(
        requester_id=uuid.uuid4(), agronomist_id=agronomist.id, status="assigned"
    )

    def _add(db, **kwargs):
        return _message_obj(**kwargs)

    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    monkeypatch.setattr(repository, "add_message", _add)

    response = client.post(
        f"{CONSULTATIONS_URL}/{consulting.id}/messages",
        json={"body": "Aplicar cobre"},
        headers=_bearer(create_access_token(str(agronomist.id), role=agronomist.role)),
    )

    assert response.status_code == 201
    body = response.json()
    assert body["author_role"] == "agronomist"
    assert body["body"] == "Aplicar cobre"
    assert consulting.status == "answered"


def test_post_message_consulta_cerrada_endpoint_400(client, monkeypatch) -> None:
    farmer = _user("farmer")
    _patch_current_user(monkeypatch, farmer)
    consulting = _consultation_obj(requester_id=farmer.id, status="closed")
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)

    response = client.post(
        f"{CONSULTATIONS_URL}/{consulting.id}/messages",
        json={"body": "Hola"},
        headers=_bearer(create_access_token(str(farmer.id), role=farmer.role)),
    )

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "bad_request"


def test_post_message_body_vacio_400(client, monkeypatch) -> None:
    farmer = _user("farmer")
    _patch_current_user(monkeypatch, farmer)

    response = client.post(
        f"{CONSULTATIONS_URL}/{uuid.uuid4()}/messages",
        json={"body": ""},
        headers=_bearer(create_access_token(str(farmer.id), role=farmer.role)),
    )

    assert response.status_code == 400
    assert response.json()["error"] == "validation_error"


# ---------------------------------------------------------------------------
# HU5: marcar como resuelta
# ---------------------------------------------------------------------------


def _resolve_payload(
    *,
    verified_label: str = "coffee_leaf_rust",
    model_was_correct: bool = True,
) -> ResolveConsultationRequest:
    return ResolveConsultationRequest(
        status="closed",
        verified_label=verified_label,
        model_was_correct=model_was_correct,
    )


def _patch_agronomist_messages(monkeypatch, total: int) -> None:
    monkeypatch.setattr(
        repository,
        "count_agronomist_messages",
        lambda db, *, consultation_id: total,
    )


@pytest.mark.parametrize(
    "payload",
    [
        {"status": "closed"},
        {"status": "closed", "verified_label": "rust"},
        {"status": "answered", "verified_label": "rust", "model_was_correct": True},
        {"status": "closed", "verified_label": "   ", "model_was_correct": True},
        {"status": "closed", "verified_label": "rust", "model_was_correct": True, "otro": 1},
    ],
)
def test_resolve_request_valida_body(payload: dict) -> None:
    with pytest.raises(ValidationError):
        ResolveConsultationRequest(**payload)


def test_resolve_request_recorta_etiqueta() -> None:
    payload = ResolveConsultationRequest(
        status="closed",
        verified_label="  coffee_leaf_rust  ",
        model_was_correct=False,
    )

    assert payload.verified_label == "coffee_leaf_rust"
    assert payload.model_was_correct is False


def test_resolve_consultation_cierra_y_guarda_etiqueta(fake_db, monkeypatch) -> None:
    agronomist = _user("agronomist")
    consulting = _consultation_obj(
        requester_id=uuid.uuid4(),
        agronomist_id=agronomist.id,
        status="answered",
    )
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    _patch_agronomist_messages(monkeypatch, 1)

    result = service.resolve_consultation(
        fake_db,
        actor=agronomist,
        consultation_id=consulting.id,
        payload=_resolve_payload(),
    )

    assert result.status == "closed"
    assert result.verified_label == "coffee_leaf_rust"
    assert result.model_was_correct is True
    assert fake_db.flushes == 1
    assert fake_db.commits == 1


def test_resolve_consultation_admin_puede_cerrar(fake_db, monkeypatch) -> None:
    admin = _user("admin")
    consulting = _consultation_obj(
        requester_id=uuid.uuid4(),
        agronomist_id=uuid.uuid4(),
        status="answered",
    )
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    _patch_agronomist_messages(monkeypatch, 1)

    result = service.resolve_consultation(
        fake_db,
        actor=admin,
        consultation_id=consulting.id,
        payload=_resolve_payload(),
    )

    assert result.status == "closed"


def test_resolve_consultation_sin_respuesta_del_agronomo_400(fake_db, monkeypatch) -> None:
    agronomist = _user("agronomist")
    consulting = _consultation_obj(
        requester_id=uuid.uuid4(),
        agronomist_id=agronomist.id,
        status="assigned",
    )
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    _patch_agronomist_messages(monkeypatch, 0)

    with pytest.raises(BadRequestError) as exc_info:
        service.resolve_consultation(
            fake_db,
            actor=agronomist,
            consultation_id=consulting.id,
            payload=_resolve_payload(),
        )

    assert exc_info.value.message == service.NO_AGRONOMIST_REPLY_MESSAGE
    assert consulting.status == "assigned"
    assert fake_db.flushes == 0
    assert fake_db.commits == 0


def test_resolve_consultation_rechaza_transicion_invalida(fake_db, monkeypatch) -> None:
    agronomist = _user("agronomist")
    consulting = _consultation_obj(
        requester_id=uuid.uuid4(),
        agronomist_id=agronomist.id,
        status="assigned",
    )
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    _patch_agronomist_messages(monkeypatch, 1)

    with pytest.raises(BadRequestError) as exc_info:
        service.resolve_consultation(
            fake_db,
            actor=agronomist,
            consultation_id=consulting.id,
            payload=_resolve_payload(),
        )

    assert exc_info.value.message == service.INVALID_TRANSITION_MESSAGE
    assert consulting.status == "assigned"


def test_resolve_consultation_agricultor_403(fake_db, monkeypatch) -> None:
    farmer = _user("farmer")
    consulting = _consultation_obj(requester_id=farmer.id, status="answered")
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)

    with pytest.raises(ForbiddenError) as exc_info:
        service.resolve_consultation(
            fake_db,
            actor=farmer,
            consultation_id=consulting.id,
            payload=_resolve_payload(),
        )

    assert exc_info.value.message == service.NOT_ASSIGNED_MESSAGE


def test_resolve_consultation_inexistente_404(fake_db, monkeypatch) -> None:
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: None)

    with pytest.raises(NotFoundError) as exc_info:
        service.resolve_consultation(
            fake_db,
            actor=_user("admin"),
            consultation_id=uuid.uuid4(),
            payload=_resolve_payload(),
        )

    assert exc_info.value.message == service.CONSULTATION_NOT_FOUND_MESSAGE


def test_resolve_sale_de_pendientes_y_aparece_en_historial(
    fake_db, monkeypatch, detail_diagnosis, crop_summary
) -> None:
    agronomist = _user("agronomist")
    consulting = _consultation_obj(
        requester_id=uuid.uuid4(),
        agronomist_id=agronomist.id,
        status="answered",
    )
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    _patch_agronomist_messages(monkeypatch, 1)

    service.resolve_consultation(
        fake_db,
        actor=agronomist,
        consultation_id=consulting.id,
        payload=_resolve_payload(),
    )

    def _list(
        db,
        *,
        requester_id=None,
        agronomist_id=None,
        status=None,
        sort="oldest",
        limit=None,
        offset=0,
    ):
        return [consulting] if status in (None, consulting.status) else []

    monkeypatch.setattr(repository, "list_consultations", _list)

    pendientes = service.list_consultations(fake_db, actor=agronomist, status="assigned")
    historial = service.list_consultations(fake_db, actor=agronomist, status="closed")

    assert pendientes == []
    assert [item.id for item in historial] == [consulting.id]


# ---------------------------------------------------------------------------
# Endpoint PATCH /consultations/{id}
# ---------------------------------------------------------------------------


def test_patch_consultation_200(client, monkeypatch) -> None:
    agronomist = _user("agronomist")
    _patch_current_user(monkeypatch, agronomist)
    consulting = _consultation_obj(
        requester_id=uuid.uuid4(),
        agronomist_id=agronomist.id,
        status="answered",
    )
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    _patch_agronomist_messages(monkeypatch, 1)

    response = client.patch(
        f"{CONSULTATIONS_URL}/{consulting.id}",
        json={
            "status": "closed",
            "verified_label": "coffee_leaf_rust",
            "model_was_correct": True,
        },
        headers=_bearer(create_access_token(str(agronomist.id), role=agronomist.role)),
    )

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "closed"
    assert body["verified_label"] == "coffee_leaf_rust"
    assert body["model_was_correct"] is True


def test_patch_consultation_sin_respuesta_400(client, monkeypatch) -> None:
    agronomist = _user("agronomist")
    _patch_current_user(monkeypatch, agronomist)
    consulting = _consultation_obj(
        requester_id=uuid.uuid4(),
        agronomist_id=agronomist.id,
        status="assigned",
    )
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)
    _patch_agronomist_messages(monkeypatch, 0)

    response = client.patch(
        f"{CONSULTATIONS_URL}/{consulting.id}",
        json={
            "status": "closed",
            "verified_label": "coffee_leaf_rust",
            "model_was_correct": True,
        },
        headers=_bearer(create_access_token(str(agronomist.id), role=agronomist.role)),
    )

    assert response.status_code == 400
    assert response.json()["error"]["message"] == service.NO_AGRONOMIST_REPLY_MESSAGE


def test_patch_consultation_agricultor_403(client, monkeypatch) -> None:
    farmer = _user("farmer")
    _patch_current_user(monkeypatch, farmer)
    consulting = _consultation_obj(requester_id=farmer.id, status="answered")
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: consulting)

    response = client.patch(
        f"{CONSULTATIONS_URL}/{consulting.id}",
        json={
            "status": "closed",
            "verified_label": "coffee_leaf_rust",
            "model_was_correct": True,
        },
        headers=_bearer(create_access_token(str(farmer.id), role=farmer.role)),
    )

    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden"


def test_patch_consultation_404(client, monkeypatch) -> None:
    admin = _user("admin")
    _patch_current_user(monkeypatch, admin)
    monkeypatch.setattr(repository, "get_consultation_by_id", lambda db, **kwargs: None)

    response = client.patch(
        f"{CONSULTATIONS_URL}/{uuid.uuid4()}",
        json={
            "status": "closed",
            "verified_label": "coffee_leaf_rust",
            "model_was_correct": True,
        },
        headers=_bearer(create_access_token(str(admin.id), role=admin.role)),
    )

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


def test_patch_consultation_requiere_token(client) -> None:
    response = client.patch(
        f"{CONSULTATIONS_URL}/{uuid.uuid4()}",
        json={
            "status": "closed",
            "verified_label": "coffee_leaf_rust",
            "model_was_correct": True,
        },
    )

    assert response.status_code == 401


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"status": "closed", "verified_label": "rust"},
        {"status": "answered", "verified_label": "rust", "model_was_correct": True},
        {"status": "closed", "verified_label": "   ", "model_was_correct": True},
        {"status": "closed", "verified_label": "rust", "model_was_correct": True, "otro": 1},
    ],
)
def test_patch_consultation_body_invalido_400(client, monkeypatch, body) -> None:
    admin = _user("admin")
    _patch_current_user(monkeypatch, admin)

    response = client.patch(
        f"{CONSULTATIONS_URL}/{uuid.uuid4()}",
        json=body,
        headers=_bearer(create_access_token(str(admin.id), role=admin.role)),
    )

    assert response.status_code == 400
    assert response.json()["error"] == "validation_error"


# ---------------------------------------------------------------------------
# Bloque 6: paginación e historial
# ---------------------------------------------------------------------------


def test_list_consultations_pasa_limit_y_offset(
    fake_db, monkeypatch, detail_diagnosis, crop_summary
) -> None:
    farmer = _user("farmer")
    seen: dict = {}

    def _list(db, **kwargs):
        seen.update(kwargs)
        return []

    monkeypatch.setattr(repository, "list_consultations", _list)

    service.list_consultations(fake_db, actor=farmer, limit=10, offset=20)

    assert seen["limit"] == 10
    assert seen["offset"] == 20


def test_list_consultations_pagina_resultados(
    fake_db, monkeypatch, detail_diagnosis, crop_summary
) -> None:
    farmer = _user("farmer")
    consultations = [_consultation_obj(requester_id=farmer.id) for _ in range(3)]

    def _list(
        db,
        *,
        requester_id=None,
        agronomist_id=None,
        status=None,
        sort="oldest",
        limit=None,
        offset=0,
    ):
        end = None if limit is None else offset + limit
        return consultations[offset:end]

    monkeypatch.setattr(repository, "list_consultations", _list)

    page = service.list_consultations(fake_db, actor=farmer, limit=2, offset=1)

    assert [item.id for item in page] == [consultations[1].id, consultations[2].id]


def test_list_consultations_historial_incluye_verified_label(
    fake_db, monkeypatch, detail_diagnosis, crop_summary
) -> None:
    agronomist = _user("agronomist")
    consulting = _consultation_obj(
        requester_id=uuid.uuid4(),
        agronomist_id=agronomist.id,
        status="closed",
    )
    consulting.verified_label = "coffee_leaf_rust"
    monkeypatch.setattr(repository, "list_consultations", lambda db, **kwargs: [consulting])

    item = service.list_consultations(fake_db, actor=agronomist, status="closed")[0]

    assert item.status == "closed"
    assert item.verified_label == "coffee_leaf_rust"
    assert item.created_at == consulting.created_at


def test_get_consultations_pasa_limit_y_offset(client, monkeypatch) -> None:
    farmer = _user("farmer")
    _patch_current_user(monkeypatch, farmer)
    seen: dict = {}

    def _list(db, **kwargs):
        seen.update(kwargs)
        return []

    monkeypatch.setattr(repository, "list_consultations", _list)

    response = client.get(
        f"{CONSULTATIONS_URL}?limit=5&offset=10",
        headers=_bearer(create_access_token(str(farmer.id), role=farmer.role)),
    )

    assert response.status_code == 200
    assert seen["limit"] == 5
    assert seen["offset"] == 10


def test_get_consultations_historial_cerrado(
    client, monkeypatch, detail_diagnosis, crop_summary
) -> None:
    agronomist = _user("agronomist")
    _patch_current_user(monkeypatch, agronomist)
    consulting = _consultation_obj(
        requester_id=uuid.uuid4(),
        agronomist_id=agronomist.id,
        status="closed",
    )
    consulting.verified_label = "coffee_leaf_rust"
    seen: dict = {}

    def _list(db, **kwargs):
        seen.update(kwargs)
        return [consulting]

    monkeypatch.setattr(repository, "list_consultations", _list)

    response = client.get(
        f"{CONSULTATIONS_URL}?assigned_to_me=true&status=closed&limit=20&offset=0",
        headers=_bearer(create_access_token(str(agronomist.id), role=agronomist.role)),
    )

    assert response.status_code == 200
    body = response.json()
    assert seen["agronomist_id"] == agronomist.id
    assert seen["status"] == "closed"
    assert body[0]["status"] == "closed"
    assert body[0]["verified_label"] == "coffee_leaf_rust"
    assert "created_at" in body[0]


@pytest.mark.parametrize(
    ("query", "field"),
    [
        ("limit=0", "limit"),
        ("limit=101", "limit"),
        ("offset=-1", "offset"),
    ],
)
def test_get_consultations_paginacion_invalida_400(
    client, monkeypatch, query: str, field: str
) -> None:
    farmer = _user("farmer")
    _patch_current_user(monkeypatch, farmer)

    response = client.get(
        f"{CONSULTATIONS_URL}?{query}",
        headers=_bearer(create_access_token(str(farmer.id), role=farmer.role)),
    )

    assert response.status_code == 400
    body = response.json()
    assert body["error"] == "validation_error"
    assert body["field"] == field
