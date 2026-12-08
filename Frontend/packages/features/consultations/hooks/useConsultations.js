/**
 * Documento: hooks del feature de consultas (agrónomo).
 * Encapsulan React Query para que la bandeja, el detalle y el historial solo
 * manejen estado visual. Responder, resolver o crear invalida la familia de
 * consultas para refrescar lista, detalle y conversación.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../auth/store/authStore.js';
import {
    getConsultation,
    getCrop,
    getPest,
    listConsultationMessages,
    listConsultations,
    listPests,
    sendConsultationMessage,
    updateConsultation,
} from '../api/consultationsApi.js';
import { consultationKeys } from './queryKeys.js';

/** Consultas del agrónomo, filtrables por estado, asignación y orden (con paginación). */
export function useConsultations(
    { status, assignedToMe, sort, limit, offset, enabled = true } = {}
) {
    const accessToken = useAuthStore((state) => state.accessToken);

    return useQuery({
        queryKey: [
            ...consultationKeys.list,
            { status, assignedToMe, sort, limit, offset },
        ],
        queryFn: ({ signal }) =>
            listConsultations(
                { status, assignedToMe, sort, limit, offset },
                { accessToken, signal }
            ),
        enabled: enabled && Boolean(accessToken),
    });
}

/** Detalle fresco de una consulta (incluye diagnóstico completo y respuesta guardada). */
export function useConsultationDetail({ id, initialData, enabled = true } = {}) {
    const accessToken = useAuthStore((state) => state.accessToken);

    return useQuery({
        queryKey: consultationKeys.detail(id),
        queryFn: ({ signal }) =>
            getConsultation({ id }, { accessToken, signal }),
        initialData,
        enabled: enabled && Boolean(id) && Boolean(accessToken),
    });
}

/** Conversación de una consulta. */
export function useConsultationMessages({ id, enabled = true } = {}) {
    const accessToken = useAuthStore((state) => state.accessToken);

    return useQuery({
        queryKey: consultationKeys.messages(id),
        queryFn: ({ signal }) =>
            listConsultationMessages({ id }, { accessToken, signal }),
        enabled: enabled && Boolean(id) && Boolean(accessToken),
    });
}

/** Catálogo de plagas para elegir `verified_label`. */
export function usePests({ cropTypeCode } = {}) {
    return useQuery({
        queryKey: consultationKeys.pests(cropTypeCode),
        queryFn: ({ signal }) => listPests({ cropTypeCode }, { signal }),
    });
}

/** Tratamientos sugeridos de una plaga. */
export function usePest({ id, enabled = true } = {}) {
    return useQuery({
        queryKey: [...consultationKeys.pests(), 'detail', id],
        queryFn: ({ signal }) => getPest({ id }, { signal }),
        enabled: enabled && Boolean(id),
    });
}

/** Detalle del cultivo asociado a la consulta (lote, etapa, estado). */
export function useCrop({ id, enabled = true } = {}) {
    const accessToken = useAuthStore((state) => state.accessToken);

    return useQuery({
        queryKey: ['crop', id],
        queryFn: ({ signal }) => getCrop({ id }, { accessToken, signal }),
        enabled: enabled && Boolean(id) && Boolean(accessToken),
    });
}

/** Invalida lista, detalle y conversación de una consulta. */
function useInvalidateConsultation() {
    const queryClient = useQueryClient();

    return (id) => {
        queryClient.invalidateQueries({ queryKey: consultationKeys.list });
        queryClient.invalidateQueries({ queryKey: consultationKeys.detail(id) });
        queryClient.invalidateQueries({ queryKey: consultationKeys.messages(id) });
    };
}

/** Envía un mensaje en la conversación de la consulta. */
export function useSendMessage() {
    const accessToken = useAuthStore((state) => state.accessToken);
    const invalidate = useInvalidateConsultation();

    return useMutation({
        mutationFn: ({ id, body }) =>
            sendConsultationMessage({ id, body }, { accessToken }),
        onSuccess: (_message, { id }) => invalidate(id),
    });
}

/**
 * Resuelve la consulta (`PATCH /consultations/{id}`).
 * Envía `verified_label` y `model_was_correct`; el estado queda en `closed`.
 */
export function useUpdateConsultation() {
    const accessToken = useAuthStore((state) => state.accessToken);
    const invalidate = useInvalidateConsultation();

    return useMutation({
        mutationFn: (input) =>
            updateConsultation(input, { accessToken }),
        onSuccess: (_consultation, { id }) => invalidate(id),
    });
}
