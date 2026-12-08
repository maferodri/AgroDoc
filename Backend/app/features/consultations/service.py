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

import uuid
from typing import TYPE_CHECKING

from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, ConflictError, ForbiddenError
from app.features.auth import service as auth_service
from app.features.consultations import repository
from app.features.consultations.models import Consultation
from app.features.consultations.schemas import DiagnosisSnapshot
from app.shared.schemas import ModuleHealth

if TYPE_CHECKING:  # pragma: no cover - solo para anotaciones
    from app.features.auth.models import User

MODULE = "consultations"

CONSULTATION_ALREADY_EXISTS_MESSAGE = "Este diagnóstico ya tiene una consulta."
INVALID_TRANSITION_MESSAGE = "Transición de estado no permitida."
NOT_ASSIGNED_MESSAGE = "Solo el agrónomo asignado o un administrador puede gestionar esta consulta."

# Flujo permitido: open → assigned → answered → closed; cancelled desde un
# estado abierto. `assigned` también se alcanza aquí desde la asignación.
VALID_TRANSITIONS: dict[str, frozenset[str]] = {
    "open": frozenset({"assigned", "cancelled"}),
    "assigned": frozenset({"answered", "cancelled"}),
    "answered": frozenset({"closed", "cancelled"}),
    "closed": frozenset(),
    "cancelled": frozenset(),
}


def health() -> ModuleHealth:
    return ModuleHealth(module=MODULE)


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
    assigned = 0
    for consultation in pending:
        loads = repository.count_active_assignments(db, agronomist_ids=candidate_ids)
        chosen_id = _least_loaded_id(loads, candidate_ids)
        validate_transition(consultation.status, "assigned")
        repository.assign_consultation(db, consultation=consultation, agronomist_id=chosen_id)
        assigned += 1

    db.commit()
    return assigned
