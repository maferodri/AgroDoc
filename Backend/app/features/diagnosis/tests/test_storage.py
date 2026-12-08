"""Tests del almacenamiento de imágenes de diagnóstico (`diagnosis/storage.py`).

No requieren Postgres: se usa un directorio temporal (`tmp_path`) para no escribir
en `storage/` real. Se cubre éxito (ruta servida), validación de tipo y tamaño,
y archivo vacío.
"""

from pathlib import Path

import pytest

from app.core.config import settings
from app.core.exceptions import BadRequestError
from app.features.diagnosis import storage


@pytest.fixture
def stub_storage_dir(tmp_path, monkeypatch):
    """Redirige el directorio de almacenamiento a un temporal."""
    monkeypatch.setattr(storage, "_STORAGE_ROOT", Path(tmp_path))
    return Path(tmp_path)


def _recent_year_month() -> tuple[str, str]:
    from datetime import UTC, datetime

    now = datetime.now(UTC)
    return str(now.year), f"{now.month:02d}"


# ---------------------------------------------------------------------------
# Éxito
# ---------------------------------------------------------------------------


def test_save_returns_served_media_path(stub_storage_dir):
    year, month = _recent_year_month()

    result = storage.save_diagnosis_image(b"jpeg-bytes", content_type="image/jpeg")

    assert result.startswith(f"{settings.media_url_path}/diagnoses/{year}/{month}/")
    assert result.endswith(".jpg")
    # La ruta servida no debe contener la carpeta física `storage`.
    assert "/storage" not in result


def test_save_writes_file_under_storage_tree(stub_storage_dir):
    year, month = _recent_year_month()

    result = storage.save_diagnosis_image(b"jpeg-bytes", content_type="image/jpeg")

    # Extrae <uuid>.jpg de la ruta servida.
    relative = result.removeprefix(f"{settings.media_url_path}/")
    written = stub_storage_dir / relative
    assert written.is_file()
    assert written.read_bytes() == b"jpeg-bytes"
    assert written.parent == stub_storage_dir / "diagnoses" / year / month


@pytest.mark.parametrize(
    ("content_type", "extension"),
    [
        ("image/jpeg", ".jpg"),
        ("image/png", ".png"),
        ("image/webp", ".webp"),
    ],
)
def test_save_maps_content_type_to_extension(stub_storage_dir, content_type, extension):
    result = storage.save_diagnosis_image(b"x", content_type=content_type)
    assert result.endswith(extension)


# ---------------------------------------------------------------------------
# Errores de validación
# ---------------------------------------------------------------------------


def test_save_rejects_unsupported_content_type(stub_storage_dir):
    with pytest.raises(BadRequestError) as exc_info:
        storage.save_diagnosis_image(b"x", content_type="image/gif")

    assert "Formato de imagen no soportado" in str(exc_info.value)


def test_save_rejects_missing_content_type(stub_storage_dir):
    with pytest.raises(BadRequestError):
        storage.save_diagnosis_image(b"x", content_type=None)


def test_save_rejects_empty_image(stub_storage_dir):
    with pytest.raises(BadRequestError) as exc_info:
        storage.save_diagnosis_image(b"", content_type="image/jpeg")

    assert "vacío" in str(exc_info.value)


def test_save_rejects_image_over_10mb(stub_storage_dir):
    content = b"x" * (storage.MAX_IMAGE_BYTES + 1)
    with pytest.raises(BadRequestError) as exc_info:
        storage.save_diagnosis_image(content, content_type="image/jpeg")

    assert "10 MB" in str(exc_info.value)


def test_save_accepts_exactly_10mb(stub_storage_dir):
    content = b"x" * storage.MAX_IMAGE_BYTES
    # No debe lanzar: está en el límite permitido.
    result = storage.save_diagnosis_image(content, content_type="image/jpeg")
    assert result.endswith(".jpg")


# ---------------------------------------------------------------------------
# Sin efectos colaterales
# ---------------------------------------------------------------------------


def test_failed_validation_does_not_write_file(stub_storage_dir):
    before = set(stub_storage_dir.rglob("*"))

    with pytest.raises(BadRequestError):
        storage.save_diagnosis_image(b"", content_type="image/jpeg")

    after = set(stub_storage_dir.rglob("*"))
    assert before == after
