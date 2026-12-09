/**
 * Documento: servicios del feature de cultivos.
 * Consultan los cultivos del agricultor autenticado, el catálogo de tipos y
 * registran nuevos cultivos.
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
