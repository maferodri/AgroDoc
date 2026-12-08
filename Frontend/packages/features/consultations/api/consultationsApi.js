/**
 * Documento: servicios del feature de consultas (agrónomo).
 * Solo llama endpoints del contrato `docs/openapi.yaml`: `/consultations`,
 * `/consultations/{id}`, `/consultations/{id}/messages`, `/pests` y `/crops/{id}`.
 * La bandeja usa `ConsultationListItem` (con `crop` y `confidence_percent`); el
 * detalle usa `ConsultationDetail` (con el diagnóstico completo ya anidado).
 */
import { request } from '@agrodoc/api';
import {
    consultationDetailSchema,
    consultationListItemsSchema,
    consultationMessageListSchema,
    consultationMessageSchema,
    consultationSchema,
    cropDetailSchema,
    pestDetailSchema,
    pestListSchema,
    sendMessageSchema,
    updateConsultationSchema,
} from '../schemas/consultationSchemas.js';

/**
 * Bandeja e historial del agrónomo (`GET /consultations`).
 * Devuelve `ConsultationListItem[]`; `sort` es `oldest` o `urgency` y
 * `limit`/`offset` paginan el historial (el backend ya lo soporta).
 */
export async function listConsultations(
    { status, assignedToMe, sort, limit, offset } = {},
    { accessToken, signal } = {}
) {
    const query = new URLSearchParams();
    if (status) query.set('status', status);
    if (assignedToMe) query.set('assigned_to_me', 'true');
    if (sort) query.set('sort', sort);
    if (limit != null) query.set('limit', String(limit));
    if (offset != null) query.set('offset', String(offset));

    const suffix = query.toString() ? `?${query}` : '';
    const response = await request(`/consultations${suffix}`, {
        token: accessToken,
        signal,
    });

    return consultationListItemsSchema.parse(response);
}

/** Detalle de una consulta (`GET /consultations/{id}`): fuente fresca del panel. */
export async function getConsultation({ id }, { accessToken, signal } = {}) {
    const response = await request(`/consultations/${id}`, {
        token: accessToken,
        signal,
    });

    return consultationDetailSchema.parse(response);
}

/**
 * Resuelve la consulta (`PATCH /consultations/{id}` → `ResolveConsultationRequest`).
 * Exige `verified_label` y `model_was_correct`; el estado siempre pasa a `closed`.
 */
export async function updateConsultation(
    { id, verifiedLabel, modelWasCorrect, verified_label, model_was_correct },
    { accessToken } = {}
) {
    // La UI puede usar camelCase o el snake_case del contrato.
    const body = updateConsultationSchema.parse({
        status: 'closed',
        verified_label: verifiedLabel ?? verified_label,
        model_was_correct: modelWasCorrect ?? model_was_correct,
    });
    const response = await request(`/consultations/${id}`, {
        method: 'PATCH',
        body,
        token: accessToken,
    });

    return consultationSchema.parse(response);
}

/** Conversación de la consulta, en orden cronológico. */
export async function listConsultationMessages({ id }, { accessToken, signal } = {}) {
    const response = await request(`/consultations/${id}/messages`, {
        token: accessToken,
        signal,
    });

    return consultationMessageListSchema.parse(response);
}

/** Envía un mensaje en la consulta. */
export async function sendConsultationMessage({ id, body }, { accessToken } = {}) {
    const payload = sendMessageSchema.parse({ body });
    const response = await request(`/consultations/${id}/messages`, {
        method: 'POST',
        body: payload,
        token: accessToken,
    });

    return consultationMessageSchema.parse(response);
}

/** Catálogo de plagas del tipo de cultivo; alimenta el selector de `verified_label`. */
export async function listPests({ cropTypeCode }, { signal } = {}) {
    const suffix = cropTypeCode
        ? `?crop_type_code=${encodeURIComponent(cropTypeCode)}`
        : '';
    const response = await request(`/pests${suffix}`, { signal });

    return pestListSchema.parse(response);
}

/** Detalle de plaga con sus tratamientos sugeridos. */
export async function getPest({ id }, { signal } = {}) {
    const response = await request(`/pests/${id}`, { signal });

    return pestDetailSchema.parse(response);
}

/** Detalle del cultivo (lote, etapa, estado) para los datos del caso. */
export async function getCrop({ id }, { accessToken, signal } = {}) {
    const response = await request(`/crops/${id}`, {
        token: accessToken,
        signal,
    });

    return cropDetailSchema.parse(response);
}
