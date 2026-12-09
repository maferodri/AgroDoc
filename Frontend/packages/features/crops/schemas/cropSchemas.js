/**
 * Documento: esquemas del feature de cultivos.
 * Describen el cultivo tal como lo devuelve `GET /crops`, el catálogo de
 * `GET /crop-types` y el cuerpo de `POST /crops`. Los campos que el backend no
 * entrega (área, ubicación legible) no se inventan.
 */
import { z } from 'zod';

import { isFuturePlantingDate } from '../utils/cropUtils.js';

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

/** Tipo del catálogo devuelto por `GET /crop-types`. */
export const cropTypeSchema = z.object({
    id: z.number().int(),
    code: z.string().min(1),
    name_es: z.string().min(1),
    scientific_name: z.string().nullable().optional(),
});

/** Catálogo de tipos de cultivo. */
export const cropTypeListSchema = z.array(cropTypeSchema);

/**
 * Cuerpo de `POST /crops` ya validado por el formulario.
 * `planted_on` es opcional: el contrato permite registrarlo sin fecha, y no
 * puede ser futura. `growth_stage` también es opcional.
 */
export const createCropSchema = z
    .object({
        name: z.string().trim().min(1, 'Escribe el nombre del lote.'),
        crop_type_id: z
            .number()
            .int()
            .positive('Selecciona el tipo de cultivo.'),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        planted_on: z
            .string()
            .regex(
                /^\d{4}-\d{2}-\d{2}$/,
                'La fecha debe tener el formato AAAA-MM-DD.'
            )
            .optional(),
        growth_stage: z.string().trim().max(50).nullable().optional(),
    })
    .refine(
        (value) => !value.planted_on || !isFuturePlantingDate(value.planted_on),
        {
            path: ['planted_on'],
            message: 'La fecha de siembra no puede ser futura.',
        }
    );

/**
 * Cuerpo de `PATCH /crops/{id}`.
 * El contrato solo permite editar tipo, estado y etapa; el lote, la fecha de
 * siembra y la ubicación son inmutables. `strict` rechaza cualquier otro campo.
 */
export const updateCropSchema = z
    .object({
        crop_type_id: z
            .number()
            .int()
            .positive('Selecciona el tipo de cultivo.')
            .optional(),
        status: cropStatusSchema.optional(),
        growth_stage: z.string().trim().max(50).nullable().optional(),
    })
    .strict()
    .refine((value) => Object.keys(value).length > 0, {
        message: 'Envía al menos un campo editable.',
    });
