"""Tests de contrato del `docs/openapi.yaml`.

No ejecutan la aplicación: solo validan que el documento parsee y que recoja los
cambios del bloque 1 (admin, plan de usuario, edición de cultivo inmutable,
métricas y separación treatments/preventions).
"""

from pathlib import Path

import pytest
import yaml

OPENAPI_PATH = Path(__file__).resolve().parents[2] / "docs" / "openapi.yaml"


@pytest.fixture(scope="module")
def spec() -> dict:
    with OPENAPI_PATH.open(encoding="utf-8") as file:
        return yaml.safe_load(file)


def _paths(spec: dict) -> dict:
    return spec["paths"]


def _schemas(spec: dict) -> dict:
    return spec["components"]["schemas"]


# ---------------------------------------------------------------------------
# Paths de administrador
# ---------------------------------------------------------------------------


def test_admin_users_get_documented(spec):
    assert "/admin/users" in _paths(spec)
    params = {p["name"] for p in _paths(spec)["/admin/users"]["get"]["parameters"]}
    assert {"role", "is_active", "plan", "search", "limit", "offset"} <= params


def test_admin_users_patch_documented(spec):
    operation = _paths(spec)["/admin/users/{user_id}"]["patch"]
    schema_ref = operation["requestBody"]["content"]["application/json"]["schema"]["$ref"]
    assert schema_ref.endswith("UpdateUserStatusRequest")


def test_admin_users_plan_patch_documented(spec):
    operation = _paths(spec)["/admin/users/{user_id}/plan"]["patch"]
    schema_ref = operation["requestBody"]["content"]["application/json"]["schema"]["$ref"]
    assert schema_ref.endswith("UpdateUserPlanRequest")


def test_admin_metrics_documented(spec):
    operation = _paths(spec)["/admin/metrics"]["get"]
    assert operation["security"] == [{"BearerAuth": []}]
    schema_ref = operation["responses"]["200"]["content"]["application/json"]["schema"]["$ref"]
    assert schema_ref.endswith("AdminMetricsResponse")


# ---------------------------------------------------------------------------
# Schemas nuevos / modificados
# ---------------------------------------------------------------------------


def test_user_schema_has_plan(spec):
    plan = _schemas(spec)["User"]["properties"]["plan"]
    assert plan["enum"] == ["basic", "premium"]


def test_update_user_status_request_shape(spec):
    schema = _schemas(spec)["UpdateUserStatusRequest"]
    assert schema["required"] == ["is_active"]
    assert schema["additionalProperties"] is False


def test_update_user_plan_request_shape(spec):
    schema = _schemas(spec)["UpdateUserPlanRequest"]
    assert schema["required"] == ["plan"]
    assert schema["properties"]["plan"]["enum"] == ["basic", "premium"]


def test_metrics_schema_present(spec):
    props = _schemas(spec)["AdminMetrics"]["properties"]
    assert {
        "users_by_role",
        "users_by_plan",
        "diagnoses_per_day",
        "low_confidence_percent",
        "consultations_by_status",
        "model_accuracy",
    } <= set(props)


# ---------------------------------------------------------------------------
# Cultivos: edición inmutable y borrado lógico
# ---------------------------------------------------------------------------


def test_update_crop_request_is_restricted(spec):
    schema = _schemas(spec)["UpdateCropRequest"]
    assert set(schema["properties"]) == {"crop_type_id", "status", "growth_stage"}
    assert schema["additionalProperties"] is False
    assert "latitude" not in schema["properties"]
    assert "longitude" not in schema["properties"]


def test_crops_id_patch_and_delete_documented(spec):
    operations = _paths(spec)["/crops/{id}"]
    assert "patch" in operations
    assert "delete" in operations
    assert operations["delete"]["responses"]["204"]["description"]


# ---------------------------------------------------------------------------
# Diagnóstico: autenticación restaurada
# ---------------------------------------------------------------------------


def test_diagnoses_by_id_has_security(spec):
    operation = _paths(spec)["/diagnoses/{id}"]["get"]
    assert operation["security"] == [{"BearerAuth": []}]
    assert "401" in operation["responses"]


# ---------------------------------------------------------------------------
# Plagas/tratamientos: prevention y separación
# ---------------------------------------------------------------------------


def test_treatment_type_enum_includes_prevencion(spec):
    enum = _schemas(spec)["Treatment"]["properties"]["treatment_type"]["enum"]
    assert enum == ["biologico", "quimico", "cultural", "prevencion"]


def test_diagnosis_separates_treatments_and_preventions(spec):
    props = _schemas(spec)["Diagnosis"]["properties"]
    assert "treatments" in props
    assert "preventions" in props


def test_pest_detail_separates_treatments_and_preventions(spec):
    all_of = _schemas(spec)["PestDetail"]["allOf"]
    merged = {}
    for part in all_of:
        if "properties" in part:
            merged.update(part["properties"])
    assert {"treatments", "preventions"} <= set(merged)
