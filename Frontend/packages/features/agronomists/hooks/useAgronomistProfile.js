/**
 * Documento: hooks del perfil del agrónomo.
 * Encapsulan React Query para que la pantalla solo maneje estado visual.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../auth/store/authStore.js';
import {
    getMyAgronomistProfile,
    updateMyAgronomistProfile,
} from '../api/agronomistApi.js';
import { agronomistKeys } from './queryKeys.js';

/**
 * Perfil del agrónomo autenticado (`GET /agronomists/me`).
 * Se desactiva si la sesión no es de un agrónomo.
 */
export function useAgronomistProfile({ enabled = true } = {}) {
    const accessToken = useAuthStore((state) => state.accessToken);
    const isAgronomist = useAuthStore((state) => state.user?.role === 'agronomist');

    return useQuery({
        queryKey: agronomistKeys.me,
        queryFn: ({ signal }) => getMyAgronomistProfile({ accessToken, signal }),
        enabled: enabled && isAgronomist && Boolean(accessToken),
    });
}

/**
 * Edita el propio perfil (`PATCH /agronomists/me`).
 * Al ponerse disponible, el backend reparte las consultas en espera; aquí solo
 * se refresca el perfil y la bandeja.
 */
export function useUpdateAgronomistProfile() {
    const accessToken = useAuthStore((state) => state.accessToken);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (changes) =>
            updateMyAgronomistProfile(changes, { accessToken }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: agronomistKeys.me });
            queryClient.invalidateQueries({ queryKey: ['consultations', 'list'] });
        },
    });
}
