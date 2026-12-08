/**
 * Documento: servicios del perfil del agrónomo.
 * Usa `GET /agronomists/me` para que el agrónomo autenticado lea su propio
 * perfil (especialidad, colegiación y disponibilidad) sin depender del listado.
 */
import { request } from '@agrodoc/api';
import { agronomistSchema } from '../schemas/agronomistSchemas.js';

/**
 * Perfil del agrónomo autenticado.
 *
 * @param {{ accessToken: string, signal?: AbortSignal }} [options] Sesión.
 * @returns {Promise<object>} Agrónomo con su perfil, validado.
 */
export async function getMyAgronomistProfile({ accessToken, signal } = {}) {
    const response = await request('/agronomists/me', {
        token: accessToken,
        signal,
    });

    return agronomistSchema.parse(response);
}

/**
 * Actualiza el propio perfil del agrónomo (`PATCH /agronomists/me`).
 * Solo envía los campos presentes (`specialty`, `license_number`, `is_available`).
 *
 * @param {object} changes Campos a cambiar.
 * @param {{ accessToken: string }} [options] Sesión.
 * @returns {Promise<object>} Agrónomo actualizado, validado.
 */
export async function updateMyAgronomistProfile(changes, { accessToken } = {}) {
    const response = await request('/agronomists/me', {
        method: 'PATCH',
        body: changes,
        token: accessToken,
    });

    return agronomistSchema.parse(response);
}
