/**
 * Documento: hooks del panel de administración.
 * Cachean la lista de usuarios y actualizan la fila afectada tras el cambio.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../auth/store/authStore.js';
import {
    listUsers,
    setUserActive,
    setUserRole,
    updateAgronomistProfile,
} from '../api/adminApi.js';
import { getAdminMetrics } from '../api/adminMetricsApi.js';

export const adminKeys = {
    all: ['admin'],
    users: ['admin', 'users'],
    metrics: ['admin', 'metrics'],
};

/** Lista las cuentas registradas (solo administradores). */
export function useAdminUsers({ enabled = true } = {}) {
    const accessToken = useAuthStore((state) => state.accessToken);

    return useQuery({
        queryKey: adminKeys.users,
        queryFn: ({ signal }) => listUsers({ accessToken, signal }),
        enabled: enabled && Boolean(accessToken),
    });
}

/** Activa o desactiva un usuario y refresca la lista. */
export function useSetUserActive() {
    const accessToken = useAuthStore((state) => state.accessToken);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input) => setUserActive(input, { accessToken }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.users });
        },
    });
}

/** Cambia el rol de un usuario y refresca la lista. */
export function useSetUserRole() {
    const accessToken = useAuthStore((state) => state.accessToken);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input) => setUserRole(input, { accessToken }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.users });
        },
    });
}

/** Actualiza el perfil de un agrónomo desde el panel de administración. */
export function useUpdateAgronomistProfile() {
    const accessToken = useAuthStore((state) => state.accessToken);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input) =>
            updateAgronomistProfile(input, { accessToken }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: adminKeys.users });
        },
    });
}

/** Métricas agregadas del sistema para el dashboard y suscripciones. */
export function useAdminMetrics({ enabled = true } = {}) {
    const accessToken = useAuthStore((state) => state.accessToken);

    return useQuery({
        queryKey: adminKeys.metrics,
        queryFn: ({ signal }) => getAdminMetrics({ accessToken, signal }),
        enabled: enabled && Boolean(accessToken),
    });
}
