/**
 * Documento: esquemas del feature de consultas (el lado del agrónomo).
 * Reflejan exactamente `components.schemas` del contrato: `Consultation`,
 * `ConsultationListItem`, `ConsultationDetail`, `ConsultationMessage`,
 * `CropRef`, `Diagnosis` y `ResolveConsultationRequest`. La bandeja usa el
 * list item; el detalle include el diagnóstico completo (`top_k` + tratamientos).
 */
import { z } from 'zod';

/** Fechas serializadas como `datetime` ISO (p. ej. `2026-01-15T10:00:00Z`). */
const dateTimeSchema = z.string().min(1);

/** Estados del contrato (`Consultation.status`). */
export const consultationStatusSchema = z.enum([
    'open',
    'assigned',
    'answered',
    'closed',
    'cancelled',
]);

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

/** Tipo de cultivo y lote que la bandeja muestra al agrónomo (`CropRef`). */
export const cropRefSchema = z.object({
    crop_type: z.string(),
    lot: z.string(),
});

/** Consulta base del contrato (`Consultation`). */
export const consultationSchema = z.object({
    id: z.uuid(),
    diagnosis_id: z.uuid(),
    requester_id: z.uuid(),
    agronomist_id: z.uuid().nullable(),
    status: consultationStatusSchema,
    image_path: z.string().min(1),
    model_label: z.string().min(1),
    model_confidence: z.number().min(0).max(1),
    verified_label: z.string().nullable(),
    model_was_correct: z.boolean().nullable(),
    created_at: dateTimeSchema,
});

export const consultationListSchema = z.array(consultationSchema);

/** Fila de la bandeja (`ConsultationListItem`). La API la llama `image_url`. */
export const consultationListItemSchema = z.object({
    id: z.uuid(),
    requester_id: z.uuid(),
    requester_name: z.string().nullable().optional(),
    agronomist_id: z.uuid().nullable(),
    status: consultationStatusSchema,
    image_url: z.string().min(1),
    model_label: z.string().min(1),
    model_confidence: z.number().min(0).max(1),
    confidence_percent: z.number().int().min(0).max(100),
    created_at: dateTimeSchema,
    verified_label: z.string().nullable().optional(),
    crop: cropRefSchema.nullable().optional(),
});

export const consultationListItemsSchema = z.array(consultationListItemSchema);

/** Tratamiento del diagnóstico (`Treatment`), ya ordenado por prioridad. */
export const treatmentSchema = z.object({
    id: z.uuid().optional(),
    treatment_type: z.string(),
    title: z.string(),
    description: z.string().nullable().optional(),
    recommendation: z.string(),
    dose: z.string().nullable().optional(),
    priority: z.enum(['alta', 'media', 'baja']),
});

/** Diagnóstico completo anidado en el detalle (`Diagnosis`). */
export const diagnosisSchema = z.object({
    id: z.uuid(),
    user_id: z.uuid(),
    crop_id: z.uuid().nullable().optional(),
    image_path: z.string(),
    model_version: z.string(),
    predicted_label: z.string(),
    pest_id: z.number().nullable().optional(),
    confidence: z.number(),
    threshold_used: z.number().optional(),
    low_confidence: z.boolean().optional(),
    top_k: z.array(z.object({ label: z.string(), confidence: z.number() })).nullable().optional(),
    consultation_id: z.uuid().nullable().optional(),
    created_at: dateTimeSchema,
    treatments: z.array(treatmentSchema).optional(),
});

/** Detalle de la consulta (`ConsultationDetail`). */
export const consultationDetailSchema = consultationSchema.extend({
    requester_name: z.string().nullable().optional(),
    confidence_percent: z.number().int().min(0).max(100),
    updated_at: dateTimeSchema,
    crop: cropRefSchema.nullable().optional(),
    diagnosis: diagnosisSchema.nullable().optional(),
});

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

/** Cuerpo de `PATCH /consultations/{id}`: resolver la consulta (`ResolveConsultationRequest`). */
export const updateConsultationSchema = z.object({
    status: z.literal('closed'),
    verified_label: z.string().trim().min(1, 'Elige la etiqueta verificada.'),
    model_was_correct: z.boolean(),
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
