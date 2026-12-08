/**
 * Documento: utilidades de presentación del feature de cultivos.
 * Traducen solo los campos que devuelve `GET /crops` a texto legible.
 */

/** Etiqueta del estado del cultivo. */
export const CROP_STATUS_LABELS = {
    active: 'Activo',
    harvested: 'Cosechado',
    discarded: 'Descartado',
};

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
