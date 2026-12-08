"""Casos de uso del módulo consultations: casos y mensajes.

Reglas del slice:
- Solo este módulo lee y escribe `consultations` y `consultation_messages`.
- Guarda una copia de la imagen, etiqueta y confianza del diagnóstico para que
  el agrónomo vea el caso completo sin depender de `diagnosis` en cada lectura.

Convención de transacción (igual que `auth` y `crops`): el `repository` hace
`flush()`; el `commit()` lo decide el llamador. `create_consultation` NO hace
commit para que `diagnosis.service` pueda escalar dentro de la misma
transacción de `POST /diagnoses`.
"""

import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError
from app.features.consultations import repository
from app.features.consultations.models import Consultation
from app.features.consultations.schemas import DiagnosisSnapshot
from app.shared.schemas import ModuleHealth

MODULE = "consultations"

CONSULTATION_ALREADY_EXISTS_MESSAGE = "Este diagnóstico ya tiene una consulta."


def health() -> ModuleHealth:
    return ModuleHealth(module=MODULE)


def create_consultation(
    db: Session,
    *,
    diagnosis: DiagnosisSnapshot,
    requester_id: uuid.UUID,
) -> Consultation:
    """Crea la consulta copiando imagen, etiqueta y confianza del diagnóstico.

    La consulta nace en estado `open` y sin agrónomo: la asignación automática
    es responsabilidad de la feature `consultations-assignment`.

    Lanza `ConflictError` (409) si el diagnóstico ya fue escalado; así el
    llamador no depende de la restricción UNIQUE de la base para responder.

    Hace `flush()`, no `commit()`: el llamador cierra la transacción.
    """
    if repository.get_consultation_by_diagnosis_id(db, diagnosis_id=diagnosis.id) is not None:
        raise ConflictError(CONSULTATION_ALREADY_EXISTS_MESSAGE)

    return repository.create_consultation(
        db,
        diagnosis_id=diagnosis.id,
        requester_id=requester_id,
        image_path=diagnosis.image_path,
        model_label=diagnosis.predicted_label,
        model_confidence=diagnosis.confidence,
    )
