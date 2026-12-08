/**
 * Documento: esquemas del feature de cultivos.
 * Describen el cultivo tal como lo devuelve `GET /crops`; los campos que el
 * backend no entrega (nombre de variedad, ubicación legible) no se inventan.
 */
import { z } from 'zod';

/** Estados válidos de un cultivo en el contrato. */
export const cropStatusSchema = z.enum(['active', 'harvested', 'discarded']);

/** Cultivo devuelto por el backend. */
export const cropSchema = z.object({
    id: z.uuid(),
    owner_id: z.uuid(),
    farm_id: z.uuid().nullable().optional(),
    crop_type_id: z.number().int(),
    name: z.string().min(1),
    planted_on: z.string().nullable().optional(),
    growth_stage: z.string().nullable().optional(),
    status: cropStatusSchema,
    latitude: z.number(),
    longitude: z.number(),
    created_at: z.string().min(1),
    updated_at: z.string().min(1),
});

/** Lista devuelta por `GET /crops`. */
export const cropListSchema = z.array(cropSchema);
