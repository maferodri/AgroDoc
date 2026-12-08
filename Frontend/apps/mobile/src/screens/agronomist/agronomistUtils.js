/**
 * Documento: utilidades visuales de las pantallas del agrónomo (móvil).
 * Resuelven la URL absoluta de las fotos y formatean fechas del contrato.
 */
import { getApiBaseUrl } from '@agrodoc/api';

/**
 * Convierte `image_path`/`image_url` del backend (`/media/...`) en una URL
 * absoluta que React Native pueda cargar. Las URLs completas pasan intactas.
 *
 * @param {string} [path] Ruta servida por el backend.
 * @returns {string|undefined} URL lista para `Image`.
 */
export function consultationImageUri(path) {
    if (!path) {
        return undefined;
    }

    if (/^(https?:|data:|file:|blob:)/.test(path)) {
        return path;
    }

    // El API vive en `/api/v1`; las imágenes se sirven desde la raíz del host.
    const origin = getApiBaseUrl().replace(/\/api\/v1\/?$/, '');
    return `${origin}/${String(path).replace(/^\/+/, '')}`;
}

/**
 * Fecha legible en español; con `withTime` incluye hora y minutos.
 *
 * @param {string} value Fecha ISO del contrato.
 * @param {boolean} [withTime] Incluye la hora (para la conversación).
 * @returns {string} Fecha formateada o cadena vacía si es inválida.
 */
export function formatDate(value, withTime = false) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    return date.toLocaleString('es-HN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    });
}
