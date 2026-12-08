"""Casos de uso del módulo consultations: casos y mensajes.

Reglas del slice:
- Solo este módulo lee y escribe `consultations` y `consultation_messages`.
- Guarda una copia de la imagen, etiqueta y confianza del diagnóstico para que
  el agrónomo vea el caso completo sin depender de `diagnosis` en cada lectura.
- La asignación automática elige al agrónomo disponible con menos carga activa.

Convención de transacción (igual que `auth` y `crops`): el `repository` hace
`flush()`; el `commit()` lo decide el llamador. `create_consultation` NO hace
commit para que `diagnosis.service` pueda escalar dentro de la misma
transacción de `POST /diagnoses`. `assign_pending_consultations` sí cierra su
propia transacción porque se invoca desde un router.
"""

import logging
import uuid
from dataclasses import dataclass
from decimal import Decimal
from typing import TYPE_CHECKING, cast

from sqlalchemy.orm import Session

from app.core.exceptions import (
    BadRequestError,
    ConflictError,
    ForbiddenError,
    NotFoundError,
)
from app.core.push_service import get_push_sender, send_consultation_assigned_safely
from app.features.auth import service as auth_service
from app.features.consultations import repository
from app.features.consultations.models import Consultation, ConsultationMessage
from app.features.consultations.schemas import (
    ConsultationDetail,
    ConsultationListItem,
    ConsultationStatus,
    CropRef,
    DiagnosisSnapshot,
    ResolveConsultationRequest,
)
from app.shared.schemas import ModuleHealth

if TYPE_CHECKING:  # pragma: no cover - solo para anotaciones
    from app.features.auth.models import User

MODULE = "consultations"

logger = logging.getLogger(__name__)

CONSULTATION_ALREADY_EXISTS_MESSAGE = "Este diagnóstico ya tiene una consulta."
INVALID_TRANSITION_MESSAGE = "Transición de estado no permitida."
NOT_ASSIGNED_MESSAGE = "Solo el agrónomo asignado o un administrador puede gestionar esta consulta."
CONSULTATION_NOT_FOUND_MESSAGE = "Consulta no encontrada."
NOT_PARTICIPANT_MESSAGE = "No tienes acceso a esta consulta."
CLOSED_CONSULTATION_MESSAGE = "La consulta está cerrada."
EMPTY_MESSAGE_MESSAGE = "El mensaje no puede estar vacío."
NO_AGRONOMIST_REPLY_MESSAGE = (
    "La consulta necesita al menos una respuesta del agrónomo antes de cerrarse."
)

# Flujo permitido: open → assigned → answered → closed; cancelled desde un
# estado abierto. `assigned` también se alcanza aquí desde la asignación.
VALID_TRANSITIONS: dict[str, frozenset[str]] = {
    "open": frozenset({"assigned", "cancelled"}),
    "assigned": frozenset({"answered", "cancelled"}),
    "answered": frozenset({"closed", "cancelled"}),
    "closed": frozenset(),
    "cancelled": frozenset(),
}

# Orden estable para las gráficas del panel de administración.
CONSULTATION_STATUS_ORDER = ("open", "assigned", "answered", "closed", "cancelled")


def health() -> ModuleHealth:
    return ModuleHealth(module=MODULE)


def consultation_status_counts(db: Session) -> list[tuple[str, int]]:
    """Conteo de consultas por estado, incluyendo los estados en cero."""
    counts = repository.count_by_status(db)
    return [(status, counts.get(status, 0)) for status in CONSULTATION_STATUS_ORDER]


def model_accuracy(db: Session) -> float | None:
    """Precisión del modelo según `model_was_correct`; `None` sin resueltas."""
    correct, resolved = repository.count_model_correctness(db)
    return correct / resolved if resolved else None


def validate_transition(current: str, new: str) -> None:
    """Rechaza saltos de estado inválidos con `BadRequestError` (400)."""
    if new not in VALID_TRANSITIONS.get(current, frozenset()):
        raise BadRequestError(INVALID_TRANSITION_MESSAGE)


def ensure_can_manage(consultation: Consultation, *, actor: "User") -> None:
    """Solo el agrónomo asignado o un admin pueden responder o resolver."""
    if actor.role == "admin":
        return
    if consultation.agronomist_id != actor.id:
        raise ForbiddenError(NOT_ASSIGNED_MESSAGE)


def _least_loaded_id(
    loads: dict[uuid.UUID, int],
    agronomist_ids: list[uuid.UUID],
) -> uuid.UUID:
    """Agrónomo con menos casos activos; desempata por id para ser determinista."""
    return min(
        agronomist_ids, key=lambda agronomist_id: (loads.get(agronomist_id, 0), str(agronomist_id))
    )


def _try_assign(db: Session, consultation: Consultation) -> bool:
    """Asigna la consulta al agrónomo menos cargado. `False` si no hay disponibles.

    Hace `flush`, no `commit`: respeta la transacción del llamador.
    """
    candidates = auth_service.list_available_agronomists(db, available_only=True)
    if not candidates:
        return False

    candidate_ids = [agronomist.id for agronomist in candidates]
    loads = repository.count_active_assignments(db, agronomist_ids=candidate_ids)
    chosen_id = _least_loaded_id(loads, candidate_ids)

    validate_transition(consultation.status, "assigned")
    repository.assign_consultation(db, consultation=consultation, agronomist_id=chosen_id)
    return True


def create_consultation(
    db: Session,
    *,
    diagnosis: DiagnosisSnapshot,
    requester_id: uuid.UUID,
) -> Consultation:
    """Crea la consulta copiando imagen, etiqueta y confianza del diagnóstico.

    Si hay agrónomos disponibles la asigna al de menor carga (`assigned`); si no,
    nace `open` y se asignará cuando alguno pase a disponible.

    Lanza `ConflictError` (409) si el diagnóstico ya fue escalado; así el
    llamador no depende de la restricción UNIQUE de la base para responder.

    Hace `flush()`, no `commit()`: el llamador cierra la transacción.
    """
    if repository.get_consultation_by_diagnosis_id(db, diagnosis_id=diagnosis.id) is not None:
        raise ConflictError(CONSULTATION_ALREADY_EXISTS_MESSAGE)

    consultation = repository.create_consultation(
        db,
        diagnosis_id=diagnosis.id,
        requester_id=requester_id,
        image_path=diagnosis.image_path,
        model_label=diagnosis.predicted_label,
        model_confidence=diagnosis.confidence,
    )
    _try_assign(db, consultation)
    return consultation


@dataclass
class _DiagnosisData:
    """Adaptador de la respuesta de `diagnosis` a `DiagnosisSnapshot`."""

    id: uuid.UUID
    image_path: str
    predicted_label: str
    confidence: Decimal


def _link_consultation(
    db: Session,
    *,
    diagnosis_id: uuid.UUID,
    consultation_id: uuid.UUID,
) -> None:
    """Escribe `diagnoses.consultation_id` vía `diagnosis.service` (Hogla).

    Mientras `diagnosis.service` no exponga `set_consultation_id`, la consulta se
    crea igual y solo queda pendiente el vínculo inverso en el diagnóstico.
    """
    from app.features.diagnosis import service as diagnosis_service

    setter = getattr(diagnosis_service, "set_consultation_id", None)
    if setter is None:
        logger.warning(
            "diagnosis.service.set_consultation_id no existe; "
            "consulta %s sin enlazar al diagnóstico %s",
            consultation_id,
            diagnosis_id,
        )
        return
    setter(db, diagnosis_id=diagnosis_id, consultation_id=consultation_id)


def create_manual_consultation(
    db: Session,
    *,
    requester: "User",
    diagnosis_id: uuid.UUID,
    message: str | None = None,
) -> Consultation:
    """HU3: escala manualmente un diagnóstico propio a consulta.

    Valida la propiedad del diagnóstico con `diagnosis.service.get_diagnosis`
    (404 si no existe o no es del usuario), reutiliza `create_consultation`
    (409 si ya fue escalado y asignación automática), guarda la duda inicial
    como primer mensaje y enlaza el diagnóstico vía `diagnosis.service`.

    Hace `commit()` al final: lo invoca un router.
    """
    from app.features.diagnosis import service as diagnosis_service

    diagnosis = diagnosis_service.get_diagnosis(
        db,
        user_id=requester.id,
        diagnosis_id=diagnosis_id,
    )
    consultation = create_consultation(
        db,
        diagnosis=_DiagnosisData(
            id=diagnosis.id,
            image_path=diagnosis.image_path,
            predicted_label=diagnosis.predicted_label,
            confidence=Decimal(str(diagnosis.confidence)),
        ),
        requester_id=requester.id,
    )

    body = (message or "").strip()
    if body:
        repository.add_message(
            db,
            consultation_id=consultation.id,
            author_id=requester.id,
            author_role="farmer",
            body=body,
        )

    _link_consultation(db, diagnosis_id=diagnosis.id, consultation_id=consultation.id)
    db.commit()
    notify_consultation_assigned(db, consultation)
    return consultation


def notify_consultation_assigned(db: Session, consultation: Consultation) -> bool:
    """Envía el push al agrónomo asignado; nunca propaga errores.

    Se invoca después del `commit` que confirma la asignación. Cualquier fallo
    (leer tokens, construir el transporte o enviar) solo se registra en logs.
    """
    if consultation.agronomist_id is None:
        return False

    try:
        tokens = auth_service.list_device_tokens(db, user_id=consultation.agronomist_id)
        return send_consultation_assigned_safely(
            get_push_sender(),
            tokens=tokens,
            consultation_id=consultation.id,
        )
    except Exception:
        logger.exception(
            "No se pudo notificar la asignación de la consulta %s",
            consultation.id,
        )
        return False


def _confidence_percent(confidence: Decimal) -> int:
    """Confianza como porcentaje entero, acotada a [0, 100]."""
    return max(0, min(100, round(float(confidence) * 100)))


def _farmer_name(db: Session, requester_id: uuid.UUID) -> str | None:
    """Nombre del agricultor solicitante vía `auth.service`.

    `consultations` guarda `requester_id` como ref lógica; el nombre vive en
    `users`. Se delega en `auth.service.get_user_name` para no cruzar módulos.
    Si el usuario no existe (dato huérfano) se devuelve `None`.
    """
    getter = getattr(auth_service, "get_user_name", None)
    if getter is None:
        return None
    try:
        return getter(db, user_id=requester_id)
    except Exception:
        # El nombre es solo informativo: si auth no está disponible, la fila
        # sale sin nombre en vez de romper la bandeja.
        logger.exception("No se pudo leer el nombre del solicitante %s", requester_id)
        return None


def _diagnosis_for_consultation(db: Session, consultation: Consultation):
    """Diagnóstico completo (top_k + tratamientos) vía `diagnosis.service`."""
    from app.features.diagnosis import service as diagnosis_service

    getter = getattr(diagnosis_service, "get_diagnosis_by_id", None)
    if getter is None:
        logger.warning(
            "diagnosis.service.get_diagnosis_by_id no existe; consulta %s sin diagnóstico",
            consultation.id,
        )
        return None
    try:
        return getter(db, diagnosis_id=consultation.diagnosis_id)
    except NotFoundError:
        return None


def _crop_ref(db: Session, *, crop_id: uuid.UUID | None) -> CropRef | None:
    """Tipo de cultivo y lote vía `crops.service`.

    Dependencia de Hogla: `crops.service.get_crop_summary(db, crop_id=...)` debe
    devolver un objeto con `.crop_type` y `.lot`. Si aún no existe, la fila sale
    sin cultivo.
    """
    if crop_id is None:
        return None

    from app.features.crops import service as crops_service

    getter = getattr(crops_service, "get_crop_summary", None)
    if getter is None:
        logger.warning("crops.service.get_crop_summary no existe; consulta sin cultivo")
        return None
    try:
        summary = getter(db, crop_id=crop_id)
    except NotFoundError:
        return None
    if summary is None:
        return None
    return CropRef(crop_type=summary.crop_type, lot=summary.lot)


def _to_list_item(db: Session, consultation: Consultation) -> ConsultationListItem:
    diagnosis = _diagnosis_for_consultation(db, consultation)
    crop = _crop_ref(db, crop_id=diagnosis.crop_id) if diagnosis is not None else None
    return ConsultationListItem(
        id=consultation.id,
        requester_id=consultation.requester_id,
        requester_name=_farmer_name(db, consultation.requester_id),
        agronomist_id=consultation.agronomist_id,
        status=cast(ConsultationStatus, consultation.status),
        image_url=consultation.image_path,
        model_label=consultation.model_label,
        model_confidence=float(consultation.model_confidence),
        confidence_percent=_confidence_percent(consultation.model_confidence),
        created_at=consultation.created_at,
        verified_label=consultation.verified_label,
        crop=crop,
    )


def list_consultations(
    db: Session,
    *,
    actor: "User",
    status: ConsultationStatus | None = None,
    assigned_to_me: bool = False,
    sort: str = "oldest",
    limit: int | None = None,
    offset: int = 0,
) -> list[ConsultationListItem]:
    """Bandeja e historial: el agricultor ve las suyas; el agrónomo, las asignadas."""
    if actor.role == "farmer":
        requester_id, agronomist_id = actor.id, None
    elif actor.role == "agronomist":
        requester_id, agronomist_id = None, actor.id
    else:  # admin
        requester_id = None
        agronomist_id = actor.id if assigned_to_me else None

    consultations = repository.list_consultations(
        db,
        requester_id=requester_id,
        agronomist_id=agronomist_id,
        status=status,
        sort=sort,
        limit=limit,
        offset=offset,
    )
    return [_to_list_item(db, consultation) for consultation in consultations]


def ensure_can_view(consultation: Consultation, *, actor: "User") -> None:
    """Pueden ver la consulta el solicitante, el agrónomo asignado o un admin."""
    if actor.role == "admin":
        return
    if actor.id == consultation.requester_id or actor.id == consultation.agronomist_id:
        return
    raise ForbiddenError(NOT_PARTICIPANT_MESSAGE)


def get_consultation_detail(
    db: Session,
    *,
    actor: "User",
    consultation_id: uuid.UUID,
) -> ConsultationDetail:
    """Detalle con cultivo y diagnóstico automático completo (HU1)."""
    consultation = repository.get_consultation_by_id(db, consultation_id=consultation_id)
    if consultation is None:
        raise NotFoundError(CONSULTATION_NOT_FOUND_MESSAGE)
    ensure_can_view(consultation, actor=actor)

    diagnosis = _diagnosis_for_consultation(db, consultation)
    crop = _crop_ref(db, crop_id=diagnosis.crop_id) if diagnosis is not None else None
    return ConsultationDetail(
        id=consultation.id,
        diagnosis_id=consultation.diagnosis_id,
        requester_id=consultation.requester_id,
        requester_name=_farmer_name(db, consultation.requester_id),
        agronomist_id=consultation.agronomist_id,
        status=cast(ConsultationStatus, consultation.status),
        image_path=consultation.image_path,
        model_label=consultation.model_label,
        model_confidence=float(consultation.model_confidence),
        verified_label=consultation.verified_label,
        model_was_correct=consultation.model_was_correct,
        created_at=consultation.created_at,
        updated_at=consultation.updated_at,
        confidence_percent=_confidence_percent(consultation.model_confidence),
        crop=crop,
        diagnosis=diagnosis,
    )


def list_messages(
    db: Session,
    *,
    actor: "User",
    consultation_id: uuid.UUID,
) -> list[ConsultationMessage]:
    """Mensajes de la conversación, del más antiguo al más reciente."""
    consultation = repository.get_consultation_by_id(db, consultation_id=consultation_id)
    if consultation is None:
        raise NotFoundError(CONSULTATION_NOT_FOUND_MESSAGE)
    ensure_can_view(consultation, actor=actor)
    return repository.list_messages(db, consultation_id=consultation_id)


def post_message(
    db: Session,
    *,
    actor: "User",
    consultation_id: uuid.UUID,
    body: str,
) -> ConsultationMessage:
    """Agrega un mensaje y, si responde el agrónomo, pasa a `answered`."""
    consultation = repository.get_consultation_by_id(db, consultation_id=consultation_id)
    if consultation is None:
        raise NotFoundError(CONSULTATION_NOT_FOUND_MESSAGE)
    ensure_can_view(consultation, actor=actor)

    if consultation.status in {"closed", "cancelled"}:
        raise BadRequestError(CLOSED_CONSULTATION_MESSAGE)
    text = body.strip()
    if not text:
        raise BadRequestError(EMPTY_MESSAGE_MESSAGE)

    author_role = "farmer" if actor.id == consultation.requester_id else "agronomist"
    message = repository.add_message(
        db,
        consultation_id=consultation.id,
        author_id=actor.id,
        author_role=author_role,
        body=text,
    )

    if author_role == "agronomist" and consultation.status == "assigned":
        validate_transition(consultation.status, "answered")
        consultation.status = "answered"
        db.flush()

    db.commit()
    return message


def resolve_consultation(
    db: Session,
    *,
    actor: "User",
    consultation_id: uuid.UUID,
    payload: ResolveConsultationRequest,
) -> Consultation:
    """HU5: cierra la consulta con la etiqueta verificada del agrónomo.

    Solo el agrónomo asignado o un admin. Exige al menos un mensaje del
    agrónomo y la transición válida hasta `closed`.
    """
    consultation = repository.get_consultation_by_id(db, consultation_id=consultation_id)
    if consultation is None:
        raise NotFoundError(CONSULTATION_NOT_FOUND_MESSAGE)
    ensure_can_manage(consultation, actor=actor)

    if repository.count_agronomist_messages(db, consultation_id=consultation.id) == 0:
        raise BadRequestError(NO_AGRONOMIST_REPLY_MESSAGE)

    validate_transition(consultation.status, "closed")
    consultation.status = "closed"
    consultation.verified_label = payload.verified_label
    consultation.model_was_correct = payload.model_was_correct
    db.flush()
    db.commit()
    return consultation


def assign_pending_consultations(db: Session) -> int:
    """Asigna las consultas `open` a los agrónomos disponibles y cierra la transacción.

    Se invoca cuando un agrónomo pasa a disponible (cambio de rol o de
    disponibilidad). Devuelve cuántas consultas se asignaron.
    """
    pending = repository.list_open_consultations(db)
    if not pending:
        return 0

    candidates = auth_service.list_available_agronomists(db, available_only=True)
    if not candidates:
        return 0

    candidate_ids = [agronomist.id for agronomist in candidates]
    assigned: list[Consultation] = []
    for consultation in pending:
        loads = repository.count_active_assignments(db, agronomist_ids=candidate_ids)
        chosen_id = _least_loaded_id(loads, candidate_ids)
        validate_transition(consultation.status, "assigned")
        repository.assign_consultation(db, consultation=consultation, agronomist_id=chosen_id)
        assigned.append(consultation)

    db.commit()
    for consultation in assigned:
        notify_consultation_assigned(db, consultation)
    return len(assigned)
