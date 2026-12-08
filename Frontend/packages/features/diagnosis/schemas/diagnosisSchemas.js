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
