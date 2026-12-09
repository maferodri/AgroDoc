/**
 * Documento: hooks del feature de diagnóstico.
 * Encapsulan React Query para que las pantallas solo manejen estado visual.
 */
import {
    useMutation,
    useQuery,
    useQueryClient,
} from '@tanstack/react-query';
import { useAuthStore } from '../../auth/store/authStore.js';
import {
    analyzeDiagnosis,
    createConsultation,
    createDiagnosis,
    getDiagnosis,
    listDiagnoses,
    predictImage,
} from '../api/diagnosisApi.js';
import { diagnosisKeys } from './queryKeys.js';

/** Ejecuta el análisis de una foto y expone el resultado de la mutación. */
export function useAnalyzeDiagnosis() {
    return useMutation({
        mutationFn: analyzeDiagnosis,
    });
}

/** Envía la foto al modelo ONNX y espera la predicción. */
export function usePredictImage() {
    return useMutation({
        mutationFn: predictImage,
    });
}

/** Crea una consulta y refresca la bandeja del agrónomo (si está en caché). */
export function useCreateConsultation() {
    const accessToken = useAuthStore((state) => state.accessToken);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input) => createConsultation(input, { accessToken }),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['consultations', 'list'],
            });
        },
    });
}

/** Guarda la foto en `POST /diagnoses` y refresca el historial del agricultor. */
export function useCreateDiagnosis() {
    const accessToken = useAuthStore((state) => state.accessToken);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input) => createDiagnosis(input, { accessToken }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: diagnosisKeys.list });
        },
    });
}

/** Historial del agricultor, opcionalmente filtrado por cultivo. */
export function useDiagnoses({ cropId, enabled = true } = {}) {
    const accessToken = useAuthStore((state) => state.accessToken);

    return useQuery({
        queryKey: [...diagnosisKeys.list, cropId ?? 'all'],
        queryFn: ({ signal }) =>
            listDiagnoses({ cropId, accessToken, signal }),
        enabled: enabled && Boolean(accessToken),
    });
}

/** Detalle de un diagnóstico con sus tratamientos. */
export function useDiagnosis(id, { enabled = true } = {}) {
    const accessToken = useAuthStore((state) => state.accessToken);

    return useQuery({
        queryKey: diagnosisKeys.detail(id),
        queryFn: ({ signal }) => getDiagnosis({ id, accessToken, signal }),
        enabled: enabled && Boolean(accessToken) && Boolean(id),
    });
}
