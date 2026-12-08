/**
 * Documento: servicio de métricas del panel de administración.
 * Consume `GET /admin/metrics` (mockeado hasta que el backend lo implemente).
 */
import { request } from '@agrodoc/api';
import { adminMetricsSchema } from '../schemas/adminMetricsSchemas.js';

/**
 * Obtiene las métricas agregadas del sistema.
 *
 * @param {{ accessToken: string, signal?: AbortSignal }} [options] Sesión.
 * @returns {Promise<object>} Métricas validadas.
 */
export async function getAdminMetrics({ accessToken, signal } = {}) {
    const response = await request('/admin/metrics', {
        token: accessToken,
        signal,
    });

    return adminMetricsSchema.parse(response);
}
