/**
 * Documento: esquemas del perfil del agrónomo (lado del propio agrónomo).
 * Reflejan `AgronomistUser` del contrato (`docs/openapi.yaml`): usuario + su
 * `AgronomistProfile`. El backend devuelve los campos opcionales como `null`
 * cuando no existen, así que se aceptan nulos.
 */
import { z } from 'zod';

/** Perfil profesional del agrónomo (`agronomist_profiles`). */
export const agronomistProfileSchema = z.object({
    user_id: z.uuid(),
    specialty: z.string().nullable().optional(),
    license_number: z.string().nullable().optional(),
    is_available: z.boolean(),
});

/** Usuario con rol agrónomo y su perfil (`GET /agronomists`). */
export const agronomistSchema = z.object({
    id: z.uuid(),
    email: z.email(),
    full_name: z.string().min(1),
    role: z.literal('agronomist'),
    plan: z.enum(['basic', 'premium']).default('basic'),
    is_active: z.boolean(),
    created_at: z.string().min(1),
    profile: agronomistProfileSchema.nullable().optional(),
});

export const agronomistListSchema = z.array(agronomistSchema);
