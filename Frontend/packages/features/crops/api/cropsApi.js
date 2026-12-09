/**
 * Documento: servicios del feature de cultivos.
 * Consultan los cultivos del agricultor autenticado, el catálogo de tipos y
 * registran, editan y eliminan cultivos.
 */
import { request } from '@agrodoc/api';
import {
    cropListSchema,
    cropSchema,
    cropTypeListSchema,
} from '../schemas/cropSchemas.js';

/**
 * Lista los cultivos del usuario autenticado (`GET /crops`).
 *
 * @param {{ accessToken: string, signal?: AbortSignal }} options Sesión.
 * @returns {Promise<object[]>} Cultivos validados.
 */
export async function listCrops({ accessToken, signal } = {}) {
    const response = await request('/crops', {
        token: accessToken,
        signal,
    });

    return cropListSchema.parse(response);
}

/**
 * Catálogo de tipos de cultivo (`GET /crop-types`), protegido por sesión.
 *
 * @param {{ accessToken: string, signal?: AbortSignal }} options Sesión.
 * @returns {Promise<object[]>} Tipos validados.
 */
export async function listCropTypes({ accessToken, signal } = {}) {
    const response = await request('/crop-types', {
        token: accessToken,
        signal,
    });

    return cropTypeListSchema.parse(response);
}

/**
 * Registra un cultivo (`POST /crops`).
 *
 * @param {{ payload: object, accessToken: string }} options Cuerpo y sesión.
 * @returns {Promise<object>} Cultivo creado.
 */
export async function createCrop({ payload, accessToken } = {}) {
    const response = await request('/crops', {
        method: 'POST',
        body: payload,
        token: accessToken,
    });

    return cropSchema.parse(response);
}

/**
 * Actualiza los campos editables de un cultivo (`PATCH /crops/{id}`).
 *
 * @param {{ id: string, payload: object, accessToken: string }} options Cultivo, cambios y sesión.
 * @returns {Promise<object>} Cultivo actualizado.
 */
export async function updateCrop({ id, payload, accessToken } = {}) {
    const response = await request(`/crops/${id}`, {
        method: 'PATCH',
        body: payload,
        token: accessToken,
    });

    return cropSchema.parse(response);
}

/**
 * Elimina lógicamente un cultivo (`DELETE /crops/{id}`).
 * El backend responde 204 y marca el cultivo como `discarded`.
 *
 * @param {{ id: string, accessToken: string }} options Cultivo y sesión.
 * @returns {Promise<void>}
 */
export async function deleteCrop({ id, accessToken } = {}) {
    await request(`/crops/${id}`, {
        method: 'DELETE',
        token: accessToken,
    });
}
