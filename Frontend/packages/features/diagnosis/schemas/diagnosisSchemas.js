/**
 * Documento: esquemas del feature de diagnóstico.
 * Describen el resultado del modelo y la consulta que el agricultor escala
 * cuando la confianza es baja y necesita un agrónomo. La bandeja y el detalle
 * de consultas viven en el feature `consultations`.
 */
import { z } from 'zod';

/** Resultado del análisis de una foto de cultivo. */
export const diagnosisSchema = z.object({
    id: z.uuid(),
    disease_name: z.string().min(1),
    description: z.string(),
    confidence: z.number().min(0).max(100),
    requires_agronomist: z.boolean(),
    recommendations: z.array(z.string()),
    image_url: z.string().optional(),
    created_at: z.string().min(1),
});

/** Datos que se envían para analizar una foto. */
export const diagnosisRequestSchema = z.object({
    image: z.string().min(1, 'Selecciona una foto para analizar.'),
    crop_id: z.uuid().optional(),
});

/** Salida directa de `/detection/predict` (sin persistencia). */
export const predictionSchema = z.object({
    label: z.string().min(1),
    confidence: z.number().min(0).max(1),
    top_k: z.array(
        z.object({
            label: z.string().min(1),
            confidence: z.number().min(0).max(1),
        })
    ),
    model_version: z.string().min(1),
});

/** Consulta que el agricultor escala a un agrónomo (`POST /consultations`). */
export const consultationSchema = z.object({
    id: z.uuid(),
    diagnosis_id: z.uuid(),
    requester_id: z.uuid(),
    agronomist_id: z.uuid().nullable(),
    status: z.enum(['open', 'assigned', 'answered', 'closed', 'cancelled']),
    image_path: z.string(),
    model_label: z.string(),
    model_confidence: z.number(),
    verified_label: z.string().nullable(),
    model_was_correct: z.boolean().nullable(),
    created_at: z.string().min(1),
});

/** Cuerpo de `POST /consultations` (`CreateConsultationRequest`). */
export const createConsultationSchema = z.object({
    diagnosis_id: z.uuid(),
    mensaje: z.string().max(2000).optional(),
});

/* ------------------------------------------------------------------------
 * Diagnóstico persistido (`POST /diagnoses`, `GET /diagnoses`, `GET /diagnoses/{id}`).
 * Las funciones antiguas (`/diagnosis` y `/detection/predict`) se conservan para
 * los mocks heredados; las pantallas usan los esquemas de abajo.
 * ---------------------------------------------------------------------- */

/** Tratamiento del diagnóstico (`Treatment`), ordenado por prioridad. */
export const diagnosisTreatmentSchema = z.object({
    id: z.uuid().optional(),
    treatment_type: z.string(),
    title: z.string(),
    description: z.string().nullable().optional(),
    recommendation: z.string(),
    dose: z.string().nullable().optional(),
    priority: z.enum(['alta', 'media', 'baja']),
});

/** Predicción alternativa que devuelve el modelo (`top_k`). */
export const topKEntrySchema = z.object({
    label: z.string().min(1),
    confidence: z.number().min(0).max(1),
});

/**
 * Diagnóstico tal como lo devuelve el backend en `/diagnoses`.
 * `preventions` es opcional: el contrato lo documenta y el backend puede
 * omitirlo mientras se completa el module.
 */
export const diagnosisRecordSchema = z.object({
    id: z.uuid(),
    user_id: z.uuid(),
    crop_id: z.uuid().nullable().optional(),
    image_path: z.string(),
    model_version: z.string(),
    predicted_label: z.string(),
    pest_id: z.number().nullable().optional(),
    pest_common_name: z.string().nullable().optional(),
    confidence: z.number().min(0).max(1),
    threshold_used: z.number().min(0).max(1).optional(),
    low_confidence: z.boolean().optional(),
    confidence_percent: z.number().int().min(0).max(100).optional(),
    top_k: z.array(topKEntrySchema).nullable().optional(),
    consultation_id: z.uuid().nullable().optional(),
    created_at: z.string().min(1),
    treatments: z.array(diagnosisTreatmentSchema).default([]),
    preventions: z.array(diagnosisTreatmentSchema).optional(),
});

/**
 * Fila del historial (`DiagnosisListItem` de `GET /diagnoses`).
 * El backend no incluye tratamientos ni etiqueta cruda en esta vista.
 */
export const diagnosisListItemSchema = z.object({
    id: z.uuid(),
    crop_id: z.uuid().nullable().optional(),
    pest_common_name: z.string().nullable().optional(),
    confidence_percent: z.number().int().min(0).max(100),
    image_url: z.string(),
    created_at: z.string().min(1),
});

/** Historial devuelto por `GET /diagnoses`. */
export const diagnosisListSchema = z.array(diagnosisListItemSchema);
