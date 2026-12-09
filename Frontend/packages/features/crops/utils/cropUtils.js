/**
 * Documento: utilidades de presentación del feature de cultivos.
 * Traducen solo los campos que devuelve `GET /crops` a texto legible y
 * convierten la fecha que escribe el usuario al formato del contrato.
 */

/** Etiqueta del estado del cultivo. */
export const CROP_STATUS_LABELS = {
    active: 'Activo',
    harvested: 'Cosechado',
    discarded: 'Descartado',
};

/** Meses abreviados en español para la fecha de siembra. */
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
 * Línea secundaria de la tarjeta: la etapa si existe; si no, el estado.
 * La ubicación no se muestra porque el endpoint solo devuelve coordenadas.
 *
 * @param {{ growth_stage?: string|null, status: string }} crop Cultivo.
 * @returns {string} Texto legible.
 */
export function getCropSubtitle(crop) {
    const stage = crop.growth_stage?.trim();

    if (stage) {
        return `Etapa: ${stage}`;
    }

    return `Estado: ${CROP_STATUS_LABELS[crop.status] ?? crop.status}`;
}

/**
 * Tipo de cultivo del catálogo de `GET /crop-types` que corresponde al lote.
 * Expone el código (`coffee`, `maize`, `bean`) que usan las ilustraciones y el
 * nombre legible que se muestra en la tarjeta.
 *
 * @param {{ crop_type_id: number }} crop Cultivo.
 * @param {Array<{id: number, code: string, name_es: string}>} cropTypes Catálogo.
 * @returns {{id: number, code: string, name_es: string}|null} Tipo o null.
 */
export function getCropType(crop, cropTypes = []) {
    return cropTypes.find((type) => type.id === crop.crop_type_id) ?? null;
}

/**
 * Nombre del tipo de cultivo según el catálogo de `GET /crop-types`.
 *
 * @param {{ crop_type_id: number }} crop Cultivo.
 * @param {Array<{id: number, name_es: string}>} cropTypes Catálogo.
 * @returns {string|null} Nombre legible o null si el catálogo no lo incluye.
 */
export function getCropTypeName(crop, cropTypes = []) {
    return getCropType(crop, cropTypes)?.name_es ?? null;
}

/**
 * Coordenadas con hemisferio, p. ej. `14.0833° N, 86.5833° W`.
 *
 * @param {{ latitude: number, longitude: number }} crop Cultivo.
 * @returns {string} Texto de la ubicación.
 */
export function formatCoordinates({ latitude, longitude }) {
    const lat = `${Math.abs(latitude).toFixed(4)}° ${latitude < 0 ? 'S' : 'N'}`;
    const lng = `${Math.abs(longitude).toFixed(4)}° ${longitude < 0 ? 'W' : 'E'}`;

    return `${lat}, ${lng}`;
}

/**
 * Fecha `AAAA-MM-DD` a texto corto, p. ej. `12 Oct 2023`.
 *
 * @param {string} isoDate Fecha del contrato.
 * @returns {string} Fecha legible.
 */
export function formatCropDate(isoDate) {
    const [year, month, day] = isoDate.split('-').map(Number);
    const monthLabel = MONTHS_ES[month - 1] ?? '';

    return `${day} ${monthLabel} ${year}`.trim();
}

/**
 * Convierte lo que el usuario escribe en el campo de fecha a `MM/DD/YYYY`.
 * Solo acepta dígitos y agrega las barras en cuanto se completa cada grupo:
 * `1` → `1`, `10` → `10/`, `1012` → `10/12/`.
 *
 * @param {string} text Texto del campo.
 * @returns {string} Fecha parcial o completa con barras.
 */
export function formatPlantingDateInput(text) {
    const digits = String(text).replace(/\D/g, '').slice(0, 8);
    const month = digits.slice(0, 2);
    const day = digits.slice(2, 4);
    const year = digits.slice(4, 8);

    if (digits.length <= 2) {
        return digits.length === 2 ? `${month}/` : month;
    }

    if (digits.length <= 4) {
        return digits.length === 4 ? `${month}/${day}/` : `${month}/${day}`;
    }

    return `${month}/${day}/${year}`;
}

/**
 * Aplica `formatPlantingDateInput` respetando el borrado del último separador.
 * Si el usuario borra una barra, no se vuelve a añadir para que pueda seguir
 * borrando el grupo completo.
 *
 * @param {string} current Valor actual del campo ya formateado.
 * @param {string} next Texto que reporta el input.
 * @returns {string} Nuevo valor del campo.
 */
export function updatePlantingDateInput(current, next) {
    const deletedSeparator =
        current.endsWith('/') && next === current.slice(0, -1);

    return deletedSeparator ? next : formatPlantingDateInput(next);
}

/**
 * Indica si una fecha `AAAA-MM-DD` es posterior a hoy (hora local).
 *
 * @param {string} isoDate Fecha del contrato.
 * @returns {boolean} `true` si la siembra quedaría en el futuro.
 */
export function isFuturePlantingDate(isoDate) {
    if (!isoDate) {
        return false;
    }

    const now = new Date();
    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
    ].join('-');

    return isoDate > today;
}

/**
 * Convierte la fecha que escribe el usuario (`MM/DD/YYYY`) al formato del
 * contrato (`AAAA-MM-DD`). Rechaza fechas imposibles como `02/31/2024`.
 *
 * @param {string} text Texto del campo.
 * @returns {string|null} Fecha del contrato o null si no es válida.
 */
export function parsePlantingDate(text) {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());

    if (!match) {
        return null;
    }

    const [, month, day, year] = match.map(Number);
    const date = new Date(year, month - 1, day);
    const isRealDate =
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day;

    return isRealDate ? `${match[3]}-${match[1]}-${match[2]}` : null;
}
