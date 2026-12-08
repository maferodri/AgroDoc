"""Almacenamiento de imágenes de diagnóstico.

Guarda la foto en `storage/diagnoses/AAAA/MM/<uuid>.<ext>` y devuelve la ruta
servida por HTTP bajo `/media` (`/media/diagnoses/AAAA/MM/<uuid>.<ext>`).

Reglas:
- Solo se aceptan JPEG, PNG y WEBP, con un máximo de 10 MB.
- La ruta del archivo se construye con el año/mes en curso para no acumular
  miles de archivos en un mismo directorio.
- Este módulo no toca la base de datos: escribe en disco y expone la ruta.
"""

import uuid
from datetime import UTC, datetime
from pathlib import Path

from app.core.config import settings
from app.core.exceptions import BadRequestError

# Formato ↔ extensión de archivo.
_ALLOWED_EXTENSIONS = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

MAX_IMAGE_BYTES = 10 * 1024 * 1024

# Carpeta base en disco donde se guardan las imágenes.
_STORAGE_ROOT = Path(settings.storage_dir)


def _extension_for(content_type: str | None) -> str:
    """Extensión según el `content_type`. Lanza `BadRequestError` si no es soportado."""
    extension = _ALLOWED_EXTENSIONS.get(content_type or "")
    if extension is None:
        raise BadRequestError(
            "Formato de imagen no soportado. Usa JPEG, PNG o WEBP "
            f"(recibido: {content_type or 'desconocido'})."
        )
    return extension


def save_diagnosis_image(
    content: bytes,
    *,
    content_type: str | None,
) -> str:
    """Guarda la imagen y devuelve la ruta servida (`/media/...`).

    Valida tipo y tamaño antes de escribir. El nombre del archivo es un UUID y
    la carpeta sigue `diagnoses/AAAA/MM`.
    """
    if not content:
        raise BadRequestError("El archivo de imagen está vacío.")
    if len(content) > MAX_IMAGE_BYTES:
        raise BadRequestError("La imagen supera el máximo de 10 MB.")

    extension = _extension_for(content_type)

    now = datetime.now(UTC)
    relative_dir = Path("diagnoses") / str(now.year) / f"{now.month:02d}"
    directory = _STORAGE_ROOT / relative_dir
    directory.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid.uuid4()}{extension}"
    (directory / filename).write_bytes(content)

    # Ruta servida por HTTP: `/media/diagnoses/AAAA/MM/<uuid>.<ext>`.
    return f"{settings.media_url_path}/{relative_dir.as_posix()}/{filename}"
