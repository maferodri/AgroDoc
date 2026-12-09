/**
 * Documento: utilidades del diagnóstico persistido.
 * Resuelven la URL pública de la foto guardada y la confianza como porcentaje
 * para las pantallas de móvil y web.
 */
import { getApiBaseUrl } from '@agrodoc/api';

/**
 * Convierte `image_path` en una URL cargable.
 * Los diagnósticos guardan rutas servidas bajo `/media` (p. ej.
 * `/media/diagnoses/2026/12/foto.jpg`); se resuelven contra el origen del API,
 * quitando el prefijo `/api/v1`.
 *
 * @param {string} path Ruta o URL devuelta por el backend.
 * @returns {string} URL absoluta (o la misma si ya era absoluta/data).
 */
export function diagnosisImageUrl(path) {
    if (!path) {
        return '';
    }

    if (/^(https?:|data:|blob:)/.test(path)) {
        return path;
    }

    const origin = getApiBaseUrl().replace(/\/api\/v\d+\/?$/, '');

    return `${origin}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Confianza (0–1) como porcentaje entero para `ConfidenceBar`.
 *
 * @param {number} confidence Valor devuelto por el backend.
 * @returns {number} Porcentaje redondeado (0–100).
 */
export function diagnosisPercent(confidence) {
    const numeric = Number(confidence);

    return Number.isFinite(numeric)
        ? Math.round(Math.min(1, Math.max(0, numeric)) * 100)
        : 0;
}

/** Meses abreviados en español para las fechas del historial. */
const MONTHS_ES = [
    'Ene',
    'Feb',
    'Mar',
    'Abr',
    'May',
    'Jun',
    'Jul',
    'Ago',
    'Sep',
    'Oct',
    'Nov',
    'Dic',
];

/**
 * Fecha ISO a texto corto, p. ej. `15 Ene 2026`.
 *
 * @param {string} value `created_at` del diagnóstico.
 * @returns {string} Fecha legible o cadena vacía si no es válida.
 */
export function formatDiagnosisDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    return `${date.getDate()} ${MONTHS_ES[date.getMonth()]} ${date.getFullYear()}`;
}
