/**
 * Documento: esquemas de las métricas del panel de administración.
 * Reflejan el contrato de `GET /admin/metrics`, que por ahora solo existe en
 * los mocks de `@agrodoc/api`.
 */
import { z } from 'zod';

/** Diagnósticos agrupados por día. */
export const diagnosisDaySchema = z.object({
    date: z.string().min(1),
    count: z.number().int().nonnegative(),
});

/** Consultas agrupadas por estado. */
export const consultationStatusCountSchema = z.object({
    status: z.string().min(1),
    count: z.number().int().nonnegative(),
});

/** Usuarios agrupados por plan de suscripción. */
export const planCountSchema = z.object({
    plan: z.enum(['basic', 'premium']),
    count: z.number().int().nonnegative(),
});

/** Respuesta completa de `GET /admin/metrics`. */
export const adminMetricsSchema = z.object({
    diagnoses_by_day: z.array(diagnosisDaySchema),
    // Proporción (0–1) de diagnósticos con confianza baja.
    low_confidence_pct: z.number().min(0).max(1),
    consultations_by_status: z.array(consultationStatusCountSchema),
    // `null` cuando todavía no hay datos etiquetados suficientes.
    model_precision: z.number().min(0).max(1).nullable(),
    users_by_plan: z.array(planCountSchema),
});
