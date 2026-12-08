/**
 * Documento: servicios de administración de usuarios.
 * Listan cuentas y permiten activarlas, desactivarlas o cambiar su rol desde
 * el panel web.
 */
import { request } from '@agrodoc/api';
import { z } from 'zod';
import { userSchema } from '../../auth/schemas/authSchemas.js';

export const adminUserListSchema = z.array(userSchema);

/** Usuario agrónomo con su perfil, respuesta de `PATCH /admin/agronomists/{id}`. */
const adminAgronomistSchema = userSchema.extend({
    profile: z
        .object({
            user_id: z.uuid(),
            specialty: z.string().nullable().optional(),
            license_number: z.string().nullable().optional(),
            is_available: z.boolean(),
        })
        .nullable()
        .optional(),
});

/**
 * Lista todos los usuarios de la plataforma.
 *
 * @param {{ accessToken: string, signal?: AbortSignal }} options Sesión.
 * @returns {Promise<object[]>} Usuarios validados.
 */
export async function listUsers({ accessToken, signal } = {}) {
    const response = await request('/admin/users', {
        token: accessToken,
        signal,
    });

    return adminUserListSchema.parse(response);
}

/**
 * Activa o desactiva una cuenta.
 *
 * @param {{ userId: string, isActive: boolean }} input Cambio solicitado.
 * @param {{ accessToken: string }} [options] Sesión del administrador.
 * @returns {Promise<object>} Usuario actualizado.
 */
export async function setUserActive(
    { userId, isActive },
    { accessToken } = {}
) {
    const response = await request(`/admin/users/${userId}`, {
        method: 'PATCH',
        body: { is_active: isActive },
        token: accessToken,
    });

    return userSchema.parse(response);
}

/**
 * Cambia el rol de una cuenta.
 *
 * @param {{ userId: string, role: string }} input Rol solicitado.
 * @param {{ accessToken: string }} [options] Sesión del administrador.
 * @returns {Promise<object>} Usuario actualizado.
 */
export async function setUserRole({ userId, role }, { accessToken } = {}) {
    const response = await request(`/users/${userId}/role`, {
        method: 'PATCH',
        body: { role },
        token: accessToken,
    });

    return userSchema.parse(response);
}

/**
 * Actualiza el perfil profesional de un agrónomo como administrador.
 *
 * @param {{ userId: string, specialty?: string|null, license_number?: string|null }} input Campos a cambiar.
 * @param {{ accessToken: string }} [options] Sesión del administrador.
 * @returns {Promise<object>} Agrónomo con su perfil actualizado.
 */
export async function updateAgronomistProfile(
    { userId, ...changes },
    { accessToken } = {}
) {
    const response = await request(`/admin/agronomists/${userId}`, {
        method: 'PATCH',
        body: changes,
        token: accessToken,
    });

    return adminAgronomistSchema.parse(response);
}
