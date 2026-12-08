"""Contratos de entrada/salida del módulo consultations.

Los schemas HTTP (Pydantic) se añaden cuando existan los endpoints. Por ahora
solo se declara la forma mínima del diagnóstico que este módulo necesita copiar.
"""

import uuid
from decimal import Decimal
from typing import Protocol


class DiagnosisSnapshot(Protocol):
    """Lo que `consultations` lee de un diagnóstico para crear el caso.

    Es un `Protocol` y no el modelo de SQLAlchemy de `diagnosis` para no
    importar `models.py` de otro módulo (ver docs/arquitectura.md §4). El
    llamador pasa su instancia ORM directamente y aquí solo se acceden a estos
    atributos.
    """

    id: uuid.UUID
    image_path: str
    predicted_label: str
    confidence: Decimal
