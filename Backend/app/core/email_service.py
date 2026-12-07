"""Envío de correos transaccionales.

El hosting de producción bloquea los puertos SMTP salientes (25, 465 y 587),
así que el único transporte real es la API HTTPS de Brevo (puerto 443).
`EMAIL_PROVIDER=brevo` selecciona Brevo; cualquier otro valor (o vacío) usa
`ConsoleEmailSender`, pensado para desarrollo local y pruebas.
"""

import logging
from abc import ABC, abstractmethod
from datetime import datetime
from functools import lru_cache
from html import escape

import httpx

from app.core.config import Settings, settings

logger = logging.getLogger(__name__)

BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"
BREVO_TIMEOUT_SECONDS = 10.0

PASSWORD_RESET_SUBJECT = "Tu código de recuperación de AgroDoc"

EMAIL_LOGO_URL = (
    "https://raw.githubusercontent.com/maferodri/AgroDoc/main/"
    "Frontend/packages/ui/src/assets/agrodoc-logo.png"
)


class EmailSendError(Exception):
    """No se pudo enviar el correo. El mensaje es seguro para logs."""


def render_password_reset_email(
    code: str,
    *,
    ttl_minutes: int = 10,
) -> tuple[str, str, str]:
    """Devuelve (asunto, html, texto plano) del correo de recuperación.

    El HTML replica la tarjeta de recuperación del frontend: mismos colores,
    radios y tipografía de los tokens de diseño de AgroDoc.
    """
    text_content = (
        "Recibimos una solicitud para restablecer tu contraseña de AgroDoc.\n\n"
        f"Tu código de recuperación es: {code}\n\n"
        f"El código expira en {ttl_minutes} minutos y solo puede usarse una vez.\n"
        "Si no solicitaste este cambio, puedes ignorar este mensaje.\n"
    )

    safe_code = escape(code)
    safe_ttl = escape(str(ttl_minutes))
    year = datetime.now().year

    html_content = f"""<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="x-apple-disable-message-reformatting" />
    <title>Recupera tu contraseña · AgroDoc</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F2F2F2;">
    <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#F2F2F2;opacity:0;">
      Tu código de recuperación de AgroDoc está listo y expira en {safe_ttl} minutos.
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
           style="background-color:#F2F2F2;">
      <tr>
        <td align="center" style="padding:40px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                 style="max-width:480px;width:100%;">
            <tr>
              <td style="background-color:#FFFFFF;border:1px solid #C5C6CC;border-radius:25px;
                         padding:32px 24px;box-shadow:0 1px 2px rgba(0,0,0,0.07);
                         font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#073B3A;">

                <!-- Marca y título, igual que la tarjeta web. -->
                <div style="text-align:center;margin-bottom:32px;">
                  <img src="{EMAIL_LOGO_URL}" width="80" height="80" alt="AgroDoc"
                       style="display:block;width:80px;height:80px;margin:0 auto 12px;border:0;outline:none;text-decoration:none;" />
                  <div style="font-size:36px;font-weight:700;line-height:1.2;color:#073B3A;">AgroDoc</div>
                  <div style="margin-top:8px;font-size:20px;font-weight:500;line-height:1.2;color:#75777C;">
                    Restablecimiento de Contraseña
                  </div>
                </div>

                <p style="margin:0 0 24px;font-size:16px;line-height:1.5;color:#75777C;">
                  Recibimos una solicitud para restablecer la contraseña de tu cuenta de AgroDoc.
                  Usa el siguiente código para continuar:
                </p>

                <!-- Código destacado con el verde primario. -->
                <div style="margin:0 0 24px;padding:20px;background-color:#0B6E4F;border-radius:16px;text-align:center;">
                  <div style="font-family:'Roboto Mono',Menlo,Consolas,monospace;font-size:34px;
                              font-weight:700;letter-spacing:10px;line-height:1.2;color:#FFFFFF;">
                    {safe_code}
                  </div>
                </div>

                <p style="margin:0 0 24px;font-size:16px;line-height:1.5;color:#073B3A;">
                  El código expira en {safe_ttl} minutos y solo puede usarse una vez.
                </p>

                <!-- Aviso gris, equivalente al Callout del formulario. -->
                <div style="background-color:#F2F2F2;border-radius:25px;padding:20px;">
                  <p style="margin:0;font-size:14px;line-height:1.5;color:#75777C;">
                    Si no solicitaste este cambio, puedes ignorar este mensaje. Tu contraseña no cambiará.
                  </p>
                </div>

                <div style="height:1px;background-color:#EEF1EF;margin:24px 0 20px;font-size:0;line-height:0;">&nbsp;</div>

                <p style="margin:0;font-size:12px;line-height:1.5;color:#75777C;text-align:center;">
                  Este es un correo automático, por favor no lo respondas.
                </p>
                <p style="margin:8px 0 0;font-size:12px;line-height:1.5;color:#75777C;text-align:center;">
                  © {year} AGRODOC TECHNICAL SYSTEMS
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
"""
    return PASSWORD_RESET_SUBJECT, html_content, text_content


class EmailSender(ABC):
    """Interfaz de envío de correos."""

    @abstractmethod
    async def send(
        self,
        *,
        to: str,
        subject: str,
        html_content: str,
        text_content: str,
    ) -> None:
        """Envía un correo o lanza `EmailSendError`."""

    async def send_password_reset_code(self, *, to: str, code: str) -> None:
        subject, html_content, text_content = render_password_reset_email(
            code,
            ttl_minutes=settings.password_reset_code_ttl_minutes,
        )
        await self.send(
            to=to,
            subject=subject,
            html_content=html_content,
            text_content=text_content,
        )


class ConsoleEmailSender(EmailSender):
    """Buzón simulado: imprime el correo en logs (solo desarrollo/tests)."""

    async def send(
        self,
        *,
        to: str,
        subject: str,
        html_content: str,
        text_content: str,
    ) -> None:
        logger.info(
            "Correo simulado para %s\nAsunto: %s\n%s",
            to,
            subject,
            text_content,
        )


class BrevoEmailSender(EmailSender):
    """Envía correos con la API HTTPS de Brevo."""

    def __init__(self, *, api_key: str, sender_email: str, sender_name: str) -> None:
        self._api_key = api_key
        self._sender_email = sender_email
        self._sender_name = sender_name

    async def send(
        self,
        *,
        to: str,
        subject: str,
        html_content: str,
        text_content: str,
    ) -> None:
        payload = {
            "sender": {"name": self._sender_name, "email": self._sender_email},
            "to": [{"email": to}],
            "subject": subject,
            "htmlContent": html_content,
            "textContent": text_content,
        }
        headers = {
            "api-key": self._api_key,
            "accept": "application/json",
            "content-type": "application/json",
        }

        try:
            async with httpx.AsyncClient(timeout=BREVO_TIMEOUT_SECONDS) as client:
                response = await client.post(BREVO_API_URL, headers=headers, json=payload)
        except httpx.HTTPError as exc:
            # No se registra la URL con cabeceras: la API key nunca entra al log.
            logger.error(
                "Error de red al enviar correo con Brevo: %s",
                type(exc).__name__,
            )
            raise EmailSendError("No se pudo enviar el correo") from exc

        if response.status_code >= 400:
            body = response.text[:1000]
            if self._api_key:
                body = body.replace(self._api_key, "***")
            logger.error(
                "Brevo rechazó el correo: status=%s body=%s",
                response.status_code,
                body,
            )
            raise EmailSendError("No se pudo enviar el correo")


class InMemoryEmailSender(EmailSender):
    """Buzón en memoria para tests; nunca se usa en producción."""

    def __init__(self) -> None:
        self.messages: list[dict[str, str]] = []
        self.last_code: str | None = None

    async def send(
        self,
        *,
        to: str,
        subject: str,
        html_content: str,
        text_content: str,
    ) -> None:
        self.messages.append(
            {
                "to": to,
                "subject": subject,
                "html_content": html_content,
                "text_content": text_content,
            }
        )

    async def send_password_reset_code(self, *, to: str, code: str) -> None:
        self.last_code = code
        await super().send_password_reset_code(to=to, code=code)


def build_email_sender(config: Settings | None = None) -> EmailSender:
    """Selecciona el transporte según `EMAIL_PROVIDER`."""
    current = config or settings
    if current.email_provider.strip().lower() == "brevo":
        return BrevoEmailSender(
            api_key=current.brevo_api_key,
            sender_email=current.email_from,
            sender_name=current.email_from_name,
        )
    return ConsoleEmailSender()


@lru_cache
def get_email_sender() -> EmailSender:
    """Dependencia de FastAPI; se puede sobrescribir en tests."""
    return build_email_sender()


async def send_password_reset_code_safely(
    sender: EmailSender,
    *,
    to: str,
    code: str,
) -> None:
    """Envía en background sin romper la respuesta genérica si algo falla."""
    try:
        await sender.send_password_reset_code(to=to, code=code)
    except Exception:
        # El detalle queda en el servidor. Nunca se propaga al cliente y no se
        # registran ni el código ni el token.
        logger.exception("No se pudo enviar el correo de recuperación de contraseña")
