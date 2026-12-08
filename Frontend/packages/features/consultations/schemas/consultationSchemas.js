/**
 * Documento: esquemas del feature de consultas (el lado del agrónomo).
 * Reflejan exactamente `components.schemas` del contrato: `Consultation`,
 * `ConsultationMessage`, `PestDetail` y `UpdateConsultationRequest`. El backend
 * repite la imagen y la etiqueta del modelo dentro de cada consulta, así que el
 * agrónomo no necesita pedir el diagnóstico por separado.
 */
import { z } from 'zod';

/** Fechas serializadas como `datetime` ISO (p. ej. `2026-01-15T10:00:00Z`). */
const dateTimeSchema = z.string().min(1);

/** Imagen del diagnóstico: URL absoluta, `data:`, o ruta del API/local. */
export function imageSource(path) {
    if (/^(https?:|data:|blob:)/.test(path)) {
        return path;
    }

    // `/storage/...` lo sirve el API; `/fotos/...` son assets locales del dev server.
    if (path.startsWith('/storage/')) {
        const base = import.meta.env && import.meta.env.VITE_API_URL;
        return `${base || 'http://localhost:8000'}${path}`;
    }

    return path;
}

/** Consulta (caso escalado a un agrónomo). */
export const consultationSchema = z.object({
    id: z.uuid(),
    diagnosis_id: z.uuid(),
    requester_id: z.uuid(),
    agronomist_id: z.uuid().nullable(),
    status: z.enum(['open', 'assigned', 'answered', 'closed', 'cancelled']),
    image_path: z.string().min(1),
    model_label: z.string().min(1),
    model_confidence: z.number().min(0).max(1),
    verified_label: z.string().nullable(),
    model_was_correct: z.boolean().nullable(),
    created_at: dateTimeSchema,
});

export const consultationListSchema = z.array(consultationSchema);

/** Mensaje de la conversación agricultor ↔ agrónomo. */
export const consultationMessageSchema = z.object({
    id: z.uuid(),
    consultation_id: z.uuid(),
    author_id: z.uuid(),
    author_role: z.enum(['farmer', 'agronomist']),
    body: z.string(),
    created_at: dateTimeSchema,
});

export const consultationMessageListSchema = z.array(consultationMessageSchema);

/** Cuerpo de `PATCH /consultations/{id}`: asignar, responder y/o resolver. */
export const updateConsultationSchema = z.object({
    agronomist_id: z.uuid().optional(),
    status: z.enum(['open', 'assigned', 'answered', 'closed', 'cancelled']).optional(),
    verified_label: z.string().min(1).optional(),
    model_was_correct: z.boolean().optional(),
});

/** Cuerpo de `POST /consultations/{id}/messages`. */
export const sendMessageSchema = z.object({
    body: z.string().trim().min(1),
});

/** Plaga del catálogo `/pests` (sin tratamientos). */
export const pestSchema = z.object({
    id: z.number(),
    code: z.string(),
    model_label: z.string(),
    common_name: z.string(),
    category: z.string(),
    symptoms: z.string(),
});

export const pestListSchema = z.array(pestSchema);

/** Tratamiento sugerido de una plaga. */
export const treatmentSchema = z.object({
    id: z.uuid(),
    treatment_type: z.string(),
    title: z.string(),
    description: z.string().nullable().optional(),
    recommendation: z.string(),
    dose: z.string().nullable(),
    priority: z.enum(['alta', 'media', 'baja']),
});

/** Plaga con sus tratamientos (`GET /pests/{id}`). */
export const pestDetailSchema = pestSchema.extend({
    treatments: z.array(treatmentSchema),
});

/** Cultivo del agricultor (`GET /crops/{id}`), usado para los datos del caso. */
export const cropDetailSchema = z.object({
    id: z.uuid(),
    owner_id: z.uuid(),
    farm_id: z.uuid().nullable(),
    crop_type_id: z.number(),
    name: z.string(),
    planted_on: z.string().nullable(),
    growth_stage: z.string().nullable(),
    status: z.enum(['active', 'harvested', 'discarded']),
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
});
