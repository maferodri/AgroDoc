/**
 * Documento: utilidades para listar consultas en la bandeja.
 * La urgencia no es un campo del contrato: se deriva de la confianza del modelo
 * (a menor confianza, más urgente que lo revise el agrónomo) y, en empate, de
 * la antigüedad. Funciones puras para poder probarlas sin UI.
 */
import { formatConfidence } from '@agrodoc/utils';

/**
 * Etiqueta y variante de Badge para cada estado del contrato. Se comparte
 * entre el panel del agrónomo y el seguimiento del agricultor para que un
 * mismo estado se lea igual en toda la app.
 */
export const CONSULTATION_STATUS = {
    open: { label: 'En espera', variant: 'warning' },
    assigned: { label: 'En revisión', variant: 'warning' },
    answered: { label: 'Respondida', variant: 'active' },
    closed: { label: 'Resuelta', variant: 'healthy' },
    cancelled: { label: 'Cancelada', variant: 'inactive' },
};

/** Orden de la bandeja: la más antigua primero. */
export function byOldest(consultations) {
    return [...consultations].sort(
        (a, b) => new Date(a.created_at) - new Date(b.created_at)
    );
}

/** Orden de la bandeja: la confianza más baja (y más antigua) primero. */
export function byUrgency(consultations) {
    return [...consultations].sort(
        (a, b) =>
            a.model_confidence - b.model_confidence ||
            new Date(a.created_at) - new Date(b.created_at)
    );
}

/** Etiqueta legible de una etiqueta del modelo (`Spodoptera_frugiperda`). */
export function humanizeLabel(label = '') {
    return label.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Confianza (0–1) como porcentaje con el mismo formato del resto de la app. */
export function confidencePercent(confidence) {
    return formatConfidence(Number(confidence) * 100);
}

/** Nivel semántico de la confianza para colorear la bandeja. */
export function confidenceLevel(confidence) {
    const percent = Number(confidence) * 100;

    if (percent >= 80) return 'high';
    if (percent >= 50) return 'medium';
    return 'low';
}

/** Consultas que siguen abiertas y por tanto aparecen en la bandeja. */
export function pendingConsultations(consultations) {
    return consultations.filter(
        (consultation) =>
            consultation.status === 'open' || consultation.status === 'assigned'
    );
}
