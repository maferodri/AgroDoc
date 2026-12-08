/**
 * Documento: hooks del feature de cultivos.
 * Encapsulan React Query para que las pantallas solo manejen estado visual.
 */
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../auth/store/authStore.js';
import { listCrops } from '../api/cropsApi.js';
import { cropKeys } from './queryKeys.js';

/** Lista los cultivos del agricultor autenticado. */
export function useCrops({ enabled = true } = {}) {
    const accessToken = useAuthStore((state) => state.accessToken);

    return useQuery({
        queryKey: cropKeys.list,
        queryFn: ({ signal }) => listCrops({ accessToken, signal }),
        enabled: enabled && Boolean(accessToken),
    });
}
