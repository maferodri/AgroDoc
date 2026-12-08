"""Tests de la notificación push de una consulta asignada (Bloque 7).

Cubren `app/core/push_service.py` (payload de Expo, fallos de red y transporte)
y el enganche con `consultations.service`: el push sale después del `commit` y
un fallo nunca revierte ni rompe la creación de la consulta.

No se necesita Postgres: `fake_db` sustituye la sesión y `repository` /
`auth.service` se reemplazan con `monkeypatch`.
"""

import uuid
from datetime import UTC, datetime
from decimal import Decimal
from types import SimpleNamespace

import httpx
import pytest

from app.core import push_service
from app.core.config import Settings
from app.core.push_service import (
    ConsolePushSender,
    ExpoPushSender,
    InMemoryPushSender,
    PushSender,
    PushSendError,
    build_push_sender,
    send_consultation_assigned_safely,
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


def _consultation(agronomist_id: uuid.UUID | None = None) -> Consultation:
    return Consultation(
        id=uuid.uuid4(),
        diagnosis_id=uuid.uuid4(),
        requester_id=uuid.uuid4(),
        agronomist_id=agronomist_id,
        status="assigned" if agronomist_id else "open",
        image_path="diagnoses/leaf.jpg",
        model_label="rust",
        model_confidence=Decimal("0.4200"),
        verified_label=None,
        model_was_correct=None,
        created_at=datetime.now(UTC),
        updated_at=datetime.now(UTC),
    )


def _diagnosis() -> SimpleNamespace:
    return SimpleNamespace(
        id=uuid.uuid4(),
        image_path="diagnoses/manual.jpg",
        predicted_label="blight",
        confidence=Decimal("0.5500"),
    )


# ---------------------------------------------------------------------------
# Transporte: selección y payload de Expo Push
# ---------------------------------------------------------------------------


def test_settings_default_push_provider_is_expo() -> None:
    assert Settings.model_fields["push_provider"].default == "expo"


def test_build_push_sender_uses_console_when_configured() -> None:
    sender = build_push_sender(Settings(push_provider="console"))

    assert isinstance(sender, ConsolePushSender)


@pytest.mark.parametrize("provider", ["expo", "EXPO", " Expo "])
def test_build_push_sender_uses_expo_when_configured(provider: str) -> None:
    sender = build_push_sender(Settings(push_provider=provider))

    assert isinstance(sender, ExpoPushSender)


def test_expo_sender_posts_expected_payload(monkeypatch) -> None:
    consultation_id = uuid.uuid4()
    calls: list[dict] = []

    def _post(url, *, json, headers, timeout):
        calls.append({"url": url, "json": json, "headers": headers, "timeout": timeout})
        return httpx.Response(200, json={"data": []})

    monkeypatch.setattr(push_service.httpx, "post", _post)

    ExpoPushSender().send(
        tokens=["ExponentPushToken[uno]", "ExponentPushToken[dos]"],
        title="Nueva consulta asignada",
        body="Tienes una consulta pendiente.",
        data={"consultation_id": str(consultation_id)},
    )

    assert calls[0]["url"] == push_service.EXPO_PUSH_URL
    assert calls[0]["timeout"] == push_service.EXPO_TIMEOUT_SECONDS
    assert calls[0]["headers"]["content-type"] == "application/json"
    assert "authorization" not in calls[0]["headers"]
    assert [message["to"] for message in calls[0]["json"]] == [
        "ExponentPushToken[uno]",
        "ExponentPushToken[dos]",
    ]
    assert calls[0]["json"][0]["data"] == {"consultation_id": str(consultation_id)}
    assert calls[0]["json"][0]["title"] == "Nueva consulta asignada"


def test_expo_sender_sends_access_token_when_configured(monkeypatch) -> None:
    calls: list[dict] = []

    def _post(url, *, json, headers, timeout):
        calls.append(headers)
        return httpx.Response(200, json={"data": []})

    monkeypatch.setattr(push_service.httpx, "post", _post)

    ExpoPushSender(access_token="secreto-expo").send(
        tokens=["ExponentPushToken[uno]"],
        title="Título",
        body="Cuerpo",
        data={"consultation_id": str(uuid.uuid4())},
    )

    assert calls[0]["authorization"] == "Bearer secreto-expo"


def test_expo_sender_chunks_batches_of_more_than_100(monkeypatch) -> None:
    calls: list[dict] = []

    def _post(url, *, json, headers, timeout):
        calls.append({"json": json})
        return httpx.Response(200, json={"data": []})

    monkeypatch.setattr(push_service.httpx, "post", _post)

    ExpoPushSender().send(
        tokens=[f"ExponentPushToken[{index}]" for index in range(150)],
        title="Título",
        body="Cuerpo",
        data={"consultation_id": str(uuid.uuid4())},
    )

    assert [len(call["json"]) for call in calls] == [100, 50]


def test_expo_sender_raises_when_expo_rejects_the_push(monkeypatch) -> None:
    monkeypatch.setattr(
        push_service.httpx,
        "post",
        lambda *args, **kwargs: httpx.Response(500, text="boom"),
    )

    with pytest.raises(PushSendError):
        ExpoPushSender().send(
            tokens=["ExponentPushToken[uno]"],
            title="Título",
            body="Cuerpo",
            data={"consultation_id": str(uuid.uuid4())},
        )


def test_expo_sender_logs_rejected_tokens_and_continues(monkeypatch) -> None:
    warnings: list[str] = []
    monkeypatch.setattr(
        push_service.logger,
        "warning",
        lambda message, *args: warnings.append(message % args),
    )
    monkeypatch.setattr(
        push_service.httpx,
        "post",
        lambda *args, **kwargs: httpx.Response(
            200,
            json={
                "data": [
                    {"status": "ok", "id": "ok-1"},
                    {
                        "status": "error",
                        "message": "token inválido",
                        "details": {"error": "DeviceNotRegistered"},
                    },
                ]
            },
        ),
    )

    ExpoPushSender().send(
        tokens=["ExponentPushToken[uno]", "ExponentPushToken[dos]"],
        title="Título",
        body="Cuerpo",
        data={"consultation_id": str(uuid.uuid4())},
    )

    assert any("DeviceNotRegistered" in warning for warning in warnings)


def test_expo_sender_raises_when_all_messages_are_rejected(monkeypatch) -> None:
    monkeypatch.setattr(
        push_service.httpx,
        "post",
        lambda *args, **kwargs: httpx.Response(
            200,
            json={
                "data": [
                    {"status": "error", "message": "token inválido"},
                ]
            },
        ),
    )

    with pytest.raises(PushSendError):
        ExpoPushSender().send(
            tokens=["ExponentPushToken[uno]"],
            title="Título",
            body="Cuerpo",
            data={"consultation_id": str(uuid.uuid4())},
        )


def test_expo_sender_raises_on_network_error(monkeypatch) -> None:
    def _post(*args, **kwargs):
        raise httpx.ConnectError("sin red")

    monkeypatch.setattr(push_service.httpx, "post", _post)

    with pytest.raises(PushSendError):
        ExpoPushSender().send(
            tokens=["ExponentPushToken[uno]"],
            title="Título",
            body="Cuerpo",
            data={"consultation_id": str(uuid.uuid4())},
        )


# ---------------------------------------------------------------------------
# Envío seguro: nunca propaga el fallo
# ---------------------------------------------------------------------------


def test_send_safely_without_tokens_does_not_call_sender() -> None:
    class _Sender(PushSender):
        def __init__(self) -> None:
            self.called = False

        def send(self, *, tokens, title, body, data) -> None:
            self.called = True

    sender = _Sender()

    assert (
        send_consultation_assigned_safely(
            sender,
            tokens=[],
            consultation_id=uuid.uuid4(),
        )
        is False
    )
    assert sender.called is False


def test_send_safely_includes_consultation_id_in_data() -> None:
    consultation_id = uuid.uuid4()
    sender = InMemoryPushSender()

    assert (
        send_consultation_assigned_safely(
            sender,
            tokens=["ExponentPushToken[uno]"],
            consultation_id=consultation_id,
        )
        is True
    )
    assert sender.messages == [
        {
            "tokens": ["ExponentPushToken[uno]"],
            "title": "Nueva consulta asignada",
            "body": "Tienes una consulta pendiente de revisión en AgroDoc.",
            "data": {"consultation_id": str(consultation_id)},
        }
    ]


def test_send_safely_swallows_sender_errors() -> None:
    class _FailingSender(PushSender):
        def send(self, *, tokens, title, body, data) -> None:
            raise RuntimeError("Expo caído")

    assert (
        send_consultation_assigned_safely(
            _FailingSender(),
            tokens=["ExponentPushToken[uno]"],
            consultation_id=uuid.uuid4(),
        )
        is False
    )


# ---------------------------------------------------------------------------
# notify_consultation_assigned: lectura de tokens y tolerancia a fallos
# ---------------------------------------------------------------------------


def test_notify_without_agronomist_returns_false(monkeypatch, fake_db) -> None:
    def _fail(*args, **kwargs):
        raise AssertionError("no debe leer tokens sin agrónomo")

    monkeypatch.setattr(auth_service, "list_device_tokens", _fail)

    assert service.notify_consultation_assigned(fake_db, _consultation()) is False


def test_notify_fetches_tokens_and_sends(monkeypatch, fake_db) -> None:
    agronomist_id = uuid.uuid4()
    consultation = _consultation(agronomist_id)
    captured: dict = {}
    sender = InMemoryPushSender()

    def _tokens(db, *, user_id):
        captured["user_id"] = user_id
        return ["ExponentPushToken[uno]"]

    monkeypatch.setattr(auth_service, "list_device_tokens", _tokens)
    monkeypatch.setattr(service, "get_push_sender", lambda: sender)

    assert service.notify_consultation_assigned(fake_db, consultation) is True
    assert captured == {"user_id": agronomist_id}
    assert sender.messages[0]["data"] == {"consultation_id": str(consultation.id)}


def test_notify_token_lookup_error_returns_false(monkeypatch, fake_db) -> None:
    consultation = _consultation(uuid.uuid4())

    def _tokens(*args, **kwargs):
        raise RuntimeError("base caída")

    monkeypatch.setattr(auth_service, "list_device_tokens", _tokens)
    monkeypatch.setattr(service.logger, "exception", lambda *args, **kwargs: None)

    assert service.notify_consultation_assigned(fake_db, consultation) is False


def test_notify_push_build_error_returns_false(monkeypatch, fake_db) -> None:
    consultation = _consultation(uuid.uuid4())
    monkeypatch.setattr(auth_service, "list_device_tokens", lambda db, **kwargs: ["token"])

    def _fail():
        raise RuntimeError("transporte no disponible")

    monkeypatch.setattr(service, "get_push_sender", _fail)
    monkeypatch.setattr(service.logger, "exception", lambda *args, **kwargs: None)

    assert service.notify_consultation_assigned(fake_db, consultation) is False


# ---------------------------------------------------------------------------
# Enganche con la creación y la asignación de consultas
# ---------------------------------------------------------------------------


def _patch_manual_diagnosis(monkeypatch, diagnosis) -> None:
    monkeypatch.setattr(diagnosis_service, "get_diagnosis", lambda db, **kwargs: diagnosis)
    monkeypatch.setattr(
        diagnosis_service,
        "set_consultation_id",
        lambda db, **kwargs: None,
        raising=False,
    )


def test_create_manual_consultation_notifies_after_commit(monkeypatch, fake_db) -> None:
    requester = _user("farmer")
    diagnosis = _diagnosis()
    consultation = _consultation(uuid.uuid4())
    _patch_manual_diagnosis(monkeypatch, diagnosis)
    monkeypatch.setattr(service, "create_consultation", lambda db, **kwargs: consultation)
    monkeypatch.setattr(repository, "add_message", lambda db, **kwargs: None)
    calls: list[tuple[Consultation, int]] = []
    monkeypatch.setattr(
        service,
        "notify_consultation_assigned",
        lambda db, current: calls.append((current, db.commits)),
    )

    result = service.create_manual_consultation(
        fake_db,
        requester=requester,
        diagnosis_id=diagnosis.id,
    )

    assert result is consultation
    assert calls == [(consultation, 1)]


def test_create_manual_consultation_survives_push_failure(monkeypatch, fake_db) -> None:
    requester = _user("farmer")
    diagnosis = _diagnosis()
    consultation = _consultation(uuid.uuid4())
    _patch_manual_diagnosis(monkeypatch, diagnosis)
    monkeypatch.setattr(service, "create_consultation", lambda db, **kwargs: consultation)
    monkeypatch.setattr(repository, "add_message", lambda db, **kwargs: None)

    def _tokens(*args, **kwargs):
        raise RuntimeError("Expo caído")

    monkeypatch.setattr(auth_service, "list_device_tokens", _tokens)
    monkeypatch.setattr(service.logger, "exception", lambda *args, **kwargs: None)

    result = service.create_manual_consultation(
        fake_db,
        requester=requester,
        diagnosis_id=diagnosis.id,
    )

    assert result is consultation
    assert fake_db.commits == 1


def _patch_assignment(monkeypatch, agronomist_id: uuid.UUID) -> None:
    def _assign(db, *, consultation, agronomist_id):
        consultation.agronomist_id = agronomist_id
        consultation.status = "assigned"
        return consultation

    monkeypatch.setattr(
        auth_service,
        "list_available_agronomists",
        lambda db, **kwargs: [SimpleNamespace(id=agronomist_id)],
    )
    monkeypatch.setattr(repository, "count_active_assignments", lambda db, **kwargs: {})
    monkeypatch.setattr(repository, "assign_consultation", _assign)


def test_assign_pending_consultations_notifies_each_assigned(monkeypatch, fake_db) -> None:
    agronomist_id = uuid.uuid4()
    pending = [_consultation(), _consultation()]
    monkeypatch.setattr(repository, "list_open_consultations", lambda db: pending)
    _patch_assignment(monkeypatch, agronomist_id)
    calls: list[tuple[Consultation, int]] = []
    monkeypatch.setattr(
        service,
        "notify_consultation_assigned",
        lambda db, current: calls.append((current, db.commits)),
    )

    total = service.assign_pending_consultations(fake_db)

    assert total == 2
    assert [consultation for consultation, _ in calls] == pending
    assert all(commits == 1 for _, commits in calls)


def test_assign_pending_consultations_without_available_does_not_notify(
    monkeypatch, fake_db
) -> None:
    pending = [_consultation()]
    monkeypatch.setattr(repository, "list_open_consultations", lambda db: pending)
    monkeypatch.setattr(
        auth_service,
        "list_available_agronomists",
        lambda db, **kwargs: [],
    )
    calls: list = []
    monkeypatch.setattr(
        service,
        "notify_consultation_assigned",
        lambda db, current: calls.append(current),
    )

    assert service.assign_pending_consultations(fake_db) == 0
    assert calls == []


# ---------------------------------------------------------------------------
# Endpoint: el push no rompe la respuesta 201
# ---------------------------------------------------------------------------


def test_post_consultations_201_si_el_push_falla(client, monkeypatch) -> None:
    user = _user("farmer")
    _patch_current_user(monkeypatch, user)
    diagnosis = _diagnosis()
    consultation = _consultation(uuid.uuid4())
    consultation.requester_id = user.id
    _patch_manual_diagnosis(monkeypatch, diagnosis)
    monkeypatch.setattr(service, "create_consultation", lambda db, **kwargs: consultation)
    monkeypatch.setattr(repository, "add_message", lambda db, **kwargs: None)
    monkeypatch.setattr(
        auth_service,
        "list_device_tokens",
        lambda db, **kwargs: (_ for _ in ()).throw(RuntimeError("Expo caído")),
    )
    monkeypatch.setattr(service.logger, "exception", lambda *args, **kwargs: None)

    response = client.post(
        CONSULTATIONS_URL,
        json={"diagnosis_id": str(diagnosis.id)},
        headers=_bearer(create_access_token(str(user.id), role=user.role)),
    )

    assert response.status_code == 201
    assert response.json()["id"] == str(consultation.id)
