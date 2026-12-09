/**
 * Documento: hooks del feature de cultivos.
 * Encapsulan React Query para que las pantallas solo manejen estado visual.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../auth/store/authStore.js';
import {
    createCrop,
    deleteCrop,
    listCrops,
    listCropTypes,
    updateCrop,
} from '../api/cropsApi.js';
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

/** Catálogo de tipos de cultivo para el formulario de alta. */
export function useCropTypes({ enabled = true } = {}) {
    const accessToken = useAuthStore((state) => state.accessToken);

    return useQuery({
        queryKey: cropKeys.types,
        // Catálogo estable: no se refresca al volver a abrir el formulario.
        staleTime: Infinity,
        queryFn: ({ signal }) => listCropTypes({ accessToken, signal }),
        enabled: enabled && Boolean(accessToken),
    });
}

/** Registra un cultivo y refresca la lista. */
export function useCreateCrop() {
    const accessToken = useAuthStore((state) => state.accessToken);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload) => createCrop({ payload, accessToken }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: cropKeys.list });
        },
    });
}

/** Edita un cultivo y refresca la lista. */
export function useUpdateCrop() {
    const accessToken = useAuthStore((state) => state.accessToken);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, payload }) =>
            updateCrop({ id, payload, accessToken }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: cropKeys.list });
        },
    });
}

/** Elimina un cultivo (borrado lógico) y refresca la lista. */
export function useDeleteCrop() {
    const accessToken = useAuthStore((state) => state.accessToken);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id) => deleteCrop({ id, accessToken }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: cropKeys.list });
        },
    });
}
