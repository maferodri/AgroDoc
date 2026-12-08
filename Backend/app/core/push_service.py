"""Envío de notificaciones push con Expo Push API.

`PUSH_PROVIDER=expo` usa la API HTTPS de Expo; cualquier otro valor (o vacío)
usa `ConsolePushSender`, pensado para desarrollo local y pruebas. Así el flujo
de asignación funciona sin red y sin credenciales.

Un fallo del push nunca debe romper la creación de la consulta: el envío real
se hace desde `send_consultation_assigned_safely`, que registra y continúa.
"""

import logging
from abc import ABC, abstractmethod
from functools import lru_cache
from uuid import UUID

import httpx

from app.core.config import Settings, settings

logger = logging.getLogger(__name__)

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"
EXPO_TIMEOUT_SECONDS = 5.0
EXPO_MAX_MESSAGES_PER_REQUEST = 100


class PushSendError(Exception):
    """No se pudo enviar la notificación. El mensaje es seguro para logs."""


class PushSender(ABC):
    """Interfaz de envío de notificaciones push."""

    @abstractmethod
    def send(
        self,
        *,
        tokens: list[str],
        title: str,
        body: str,
        data: dict[str, str],
    ) -> None:
        """Envía a todos los tokens o lanza `PushSendError`."""


class ConsolePushSender(PushSender):
    """Notificación simulada: se imprime en logs (solo desarrollo/tests)."""

    def send(
        self,
        *,
        tokens: list[str],
        title: str,
        body: str,
        data: dict[str, str],
    ) -> None:
        logger.info(
            "Push simulado a %s\nTítulo: %s\n%s\ndata=%s",
            tokens,
            title,
            body,
            data,
        )


class ExpoPushSender(PushSender):
    """Envía notificaciones con la API HTTPS de Expo."""

    def __init__(self, *, access_token: str = "") -> None:
        self._access_token = access_token

    def send(
        self,
        *,
        tokens: list[str],
        title: str,
        body: str,
        data: dict[str, str],
    ) -> None:
        messages = [
            {
                "to": token,
                "title": title,
                "body": body,
                "data": data,
                "sound": "default",
            }
            for token in tokens
        ]
        headers = {
            "accept": "application/json",
            "content-type": "application/json",
        }
        if self._access_token:
            headers["authorization"] = f"Bearer {self._access_token}"

        for start in range(0, len(messages), EXPO_MAX_MESSAGES_PER_REQUEST):
            chunk = messages[start : start + EXPO_MAX_MESSAGES_PER_REQUEST]
            try:
                response = httpx.post(
                    EXPO_PUSH_URL,
                    json=chunk,
                    headers=headers,
                    timeout=EXPO_TIMEOUT_SECONDS,
                )
            except httpx.HTTPError as exc:
                logger.error(
                    "Error de red al enviar push con Expo: %s",
                    type(exc).__name__,
                )
                raise PushSendError("No se pudo enviar la notificación") from exc

            if response.status_code >= 400:
                logger.error(
                    "Expo rechazó el push: status=%s body=%s",
                    response.status_code,
                    response.text[:1000],
                )
                raise PushSendError("No se pudo enviar la notificación")

            self._check_message_errors(response)
            logger.info("Push enviado a %s dispositivo(s) con Expo", len(chunk))

    @staticmethod
    def _check_message_errors(response: httpx.Response) -> None:
        """Expo responde 200 aunque un token concreto sea inválido.

        Se registra cada token rechazado; si todos fallan, se lanza
        `PushSendError` para que el llamador lo trate como envío fallido.
        """
        try:
            payload = response.json()
        except ValueError:
            return

        data = payload.get("data") if isinstance(payload, dict) else None
        if not isinstance(data, list) or not data:
            return

        errors = [item for item in data if isinstance(item, dict) and item.get("status") == "error"]
        for item in errors:
            logger.warning(
                "Expo rechazó una notificación: %s",
                item.get("details") or item.get("message"),
            )
        if len(errors) == len(data):
            raise PushSendError("Expo rechazó todas las notificaciones")


class InMemoryPushSender(PushSender):
    """Buzón en memoria para tests; nunca se usa en producción."""

    def __init__(self) -> None:
        self.messages: list[dict[str, object]] = []

    def send(
        self,
        *,
        tokens: list[str],
        title: str,
        body: str,
        data: dict[str, str],
    ) -> None:
        self.messages.append(
            {
                "tokens": tokens,
                "title": title,
                "body": body,
                "data": data,
            }
        )


def build_push_sender(config: Settings | None = None) -> PushSender:
    """Selecciona el transporte según `PUSH_PROVIDER`."""
    current = config or settings
    if current.push_provider.strip().lower() == "expo":
        return ExpoPushSender(access_token=current.expo_access_token)
    return ConsolePushSender()


@lru_cache
def get_push_sender() -> PushSender:
    """Transporte por defecto; se puede sobrescribir en tests."""
    return build_push_sender()


def send_consultation_assigned_safely(
    sender: PushSender,
    *,
    tokens: list[str],
    consultation_id: UUID,
) -> bool:
    """Notifica la asignación sin romper la creación de la consulta.

    Devuelve `True` si el envío se completó. Cualquier fallo se registra y se
    ignora: la consulta ya está creada y asignada.
    """
    if not tokens:
        return False

    try:
        sender.send(
            tokens=tokens,
            title="Nueva consulta asignada",
            body="Tienes una consulta pendiente de revisión en AgroDoc.",
            data={"consultation_id": str(consultation_id)},
        )
        return True
    except Exception:
        logger.exception(
            "No se pudo enviar la notificación de la consulta %s",
            consultation_id,
        )
        return False
