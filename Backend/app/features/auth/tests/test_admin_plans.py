"""Tests del bloque 6: administración de usuarios y planes.

Cubren filtros/paginación de `GET /admin/users`, el cambio de plan
(`PATCH /admin/users/{id}/plan`) y los permisos de administrador. No requieren
Postgres: usan las fixtures de `auth` y dobles de `repository`.
"""

import uuid
from types import SimpleNamespace
from typing import Any, cast

import pytest
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError, NotFoundError
from app.core.security import create_access_token
from app.features.auth import repository, service
from app.features.auth.schemas import User as UserSchema

API = "/api/v1"
ADMIN_USERS_URL = f"{API}/admin/users"


class CapturingSession:
    """Sesión que guarda la consulta que recibe `repository.list_users`."""

    def __init__(self, rows):
        self.rows = rows
        self.query: Any = None

    def scalars(self, query):
        self.query = query
        return self.rows


def _bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _admin_token(user) -> str:
    return create_access_token(str(user.id), role=user.role)


def _plan_url(user_id: uuid.UUID) -> str:
    return f"{ADMIN_USERS_URL}/{user_id}/plan"


# ---------------------------------------------------------------------------
# repository.list_users: construcción de filtros
# ---------------------------------------------------------------------------


def test_list_users_builds_filters_and_pagination():
    session = CapturingSession([])

    repository.list_users(
        cast(Session, session),
        role="farmer",
        is_active=True,
        plan="premium",
        search="pepe",
        limit=10,
        offset=5,
    )

    sql = str(
        session.query.compile(
            dialect=postgresql.dialect(),
            compile_kwargs={"literal_binds": True},
        )
    )
    assert "users.role = 'farmer'" in sql
    assert "users.plan = 'premium'" in sql
    assert "users.is_active" in sql
    assert "pepe" in sql
    assert "LIMIT 10" in sql
    assert "OFFSET 5" in sql


def test_list_users_without_filters_returns_all():
    rows = [SimpleNamespace(id=uuid.uuid4())]
    session = CapturingSession(rows)

    result = repository.list_users(cast(Session, session))

    assert result == rows
    sql = str(
        session.query.compile(
            dialect=postgresql.dialect(),
            compile_kwargs={"literal_binds": True},
        )
    )
    assert "WHERE" not in sql


# ---------------------------------------------------------------------------
# service.list_users
# ---------------------------------------------------------------------------


def test_list_users_forwards_filters(monkeypatch, fake_db, make_user):
    admin = make_user(role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")
    captured = {}

    def _list_users(db, **kwargs):
        captured.update(kwargs)
        return [farmer]

    monkeypatch.setattr(repository, "list_users", _list_users)

    result = service.list_users(
        fake_db,
        actor=admin,
        role="farmer",
        is_active=True,
        plan="premium",
        search="pepe",
        limit=10,
        offset=5,
    )

    assert result == [farmer]
    assert captured == {
        "role": "farmer",
        "is_active": True,
        "plan": "premium",
        "search": "pepe",
        "limit": 10,
        "offset": 5,
    }


def test_list_users_without_filters_keeps_compatible_call(monkeypatch, fake_db, make_user):
    admin = make_user(role="admin")
    monkeypatch.setattr(repository, "list_users", lambda db: [admin])

    assert service.list_users(fake_db, actor=admin) == [admin]


def test_list_users_rejects_non_admin(fake_db, make_user):
    farmer = make_user(role="farmer")

    with pytest.raises(ForbiddenError):
        service.list_users(fake_db, actor=farmer)


# ---------------------------------------------------------------------------
# service.set_user_plan
# ---------------------------------------------------------------------------


def test_set_user_plan_updates_plan_and_commits(monkeypatch, fake_db, make_user):
    admin = make_user(role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)

    def _set_plan(db, *, user, plan):
        user.plan = plan
        return user

    monkeypatch.setattr(repository, "set_user_plan", _set_plan)

    updated = service.set_user_plan(fake_db, actor=admin, target_id=farmer.id, plan="premium")

    assert updated is farmer
    assert farmer.plan == "premium"
    assert fake_db.commits == 1


def test_set_user_plan_rejects_non_admin(monkeypatch, fake_db, make_user):
    farmer = make_user(role="farmer")
    target = make_user(email="otro@example.com", role="farmer")
    called: list = []

    monkeypatch.setattr(repository, "set_user_plan", lambda *args, **kwargs: called.append(True))

    with pytest.raises(ForbiddenError):
        service.set_user_plan(fake_db, actor=farmer, target_id=target.id, plan="premium")

    assert called == []
    assert fake_db.commits == 0


def test_set_user_plan_missing_target(monkeypatch, fake_db, make_user):
    admin = make_user(role="admin")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: None)

    with pytest.raises(NotFoundError):
        service.set_user_plan(fake_db, actor=admin, target_id=uuid.uuid4(), plan="premium")

    assert fake_db.commits == 0


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


def test_list_users_endpoint_returns_array_with_plan(client, monkeypatch, make_user):
    admin = make_user(role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: admin)
    monkeypatch.setattr(repository, "list_users", lambda db: [admin, farmer])

    response = client.get(ADMIN_USERS_URL, headers=_bearer(_admin_token(admin)))

    assert response.status_code == 200
    body = response.json()
    assert isinstance(body, list)
    assert [user["id"] for user in body] == [str(admin.id), str(farmer.id)]
    assert all(user["plan"] in {"basic", "premium"} for user in body)


def test_list_users_endpoint_forwards_filters(client, monkeypatch, make_user):
    admin = make_user(role="admin")
    captured = {}

    def _list_users(db, **kwargs):
        captured.update(kwargs)
        return []

    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: admin)
    monkeypatch.setattr(repository, "list_users", _list_users)

    response = client.get(
        f"{ADMIN_USERS_URL}?role=farmer&is_active=false&plan=premium&search=pepe&limit=5&offset=2",
        headers=_bearer(_admin_token(admin)),
    )

    assert response.status_code == 200
    assert captured == {
        "role": "farmer",
        "is_active": False,
        "plan": "premium",
        "search": "pepe",
        "limit": 5,
        "offset": 2,
    }


def test_list_users_endpoint_requires_admin(client, monkeypatch, make_user):
    farmer = make_user(role="farmer")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)

    response = client.get(
        ADMIN_USERS_URL,
        headers=_bearer(create_access_token(str(farmer.id), role="farmer")),
    )

    assert response.status_code == 403


def test_list_users_endpoint_requires_auth(client):
    assert client.get(ADMIN_USERS_URL).status_code == 401


def test_set_user_plan_endpoint_returns_updated_user(client, monkeypatch, make_user):
    admin = make_user(role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    users = {admin.id: admin, farmer.id: farmer}
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: users.get(user_id))

    def _set_plan(db, *, user, plan):
        user.plan = plan
        return user

    monkeypatch.setattr(repository, "set_user_plan", _set_plan)

    response = client.patch(
        _plan_url(farmer.id),
        json={"plan": "premium"},
        headers=_bearer(_admin_token(admin)),
    )

    assert response.status_code == 200
    assert response.json()["plan"] == "premium"


def test_set_user_plan_endpoint_requires_admin(client, monkeypatch, make_user):
    farmer = make_user(role="farmer")
    target = make_user(email="otro@example.com", role="farmer")
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: farmer)

    response = client.patch(
        _plan_url(target.id),
        json={"plan": "premium"},
        headers=_bearer(create_access_token(str(farmer.id), role="farmer")),
    )

    assert response.status_code == 403


def test_set_user_plan_endpoint_requires_auth(client):
    response = client.patch(
        _plan_url(uuid.uuid4()),
        json={"plan": "premium"},
    )

    assert response.status_code == 401


def test_set_user_plan_endpoint_missing_user(client, monkeypatch, make_user):
    admin = make_user(role="admin")

    def _get_user_by_id(db, user_id):
        return admin if user_id == admin.id else None

    monkeypatch.setattr(repository, "get_user_by_id", _get_user_by_id)

    response = client.patch(
        _plan_url(uuid.uuid4()),
        json={"plan": "premium"},
        headers=_bearer(_admin_token(admin)),
    )

    assert response.status_code == 404


def test_set_user_plan_endpoint_rejects_invalid_plan(client, monkeypatch, make_user):
    admin = make_user(role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    users = {admin.id: admin, farmer.id: farmer}
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: users.get(user_id))

    response = client.patch(
        _plan_url(farmer.id),
        json={"plan": "gold"},
        headers=_bearer(_admin_token(admin)),
    )

    assert response.status_code == 400
    assert response.json()["error"] == "validation_error"


def test_set_user_plan_endpoint_rejects_extra_fields(client, monkeypatch, make_user):
    admin = make_user(role="admin")
    farmer = make_user(email="pepe@example.com", role="farmer")

    users = {admin.id: admin, farmer.id: farmer}
    monkeypatch.setattr(repository, "get_user_by_id", lambda db, user_id: users.get(user_id))

    response = client.patch(
        _plan_url(farmer.id),
        json={"plan": "premium", "is_active": True},
        headers=_bearer(_admin_token(admin)),
    )

    assert response.status_code == 400
    assert response.json()["error"] == "validation_error"


def test_user_response_defaults_missing_plan_to_basic(make_user):
    user = make_user(role="farmer")

    assert UserSchema.model_validate(user).plan == "basic"
