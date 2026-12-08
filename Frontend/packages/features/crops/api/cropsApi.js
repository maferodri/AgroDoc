/**
 * Documento: servicios del feature de cultivos.
 * Consultan los cultivos del agricultor autenticado.
 */
import { request } from '@agrodoc/api';
import { cropListSchema } from '../schemas/cropSchemas.js';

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
