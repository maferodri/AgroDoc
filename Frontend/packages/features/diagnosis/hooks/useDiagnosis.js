/**
 * Documento: hooks del feature de diagnóstico.
 * Encapsulan React Query para que las pantallas solo manejen estado visual.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../auth/store/authStore.js';
import {
    analyzeDiagnosis,
    createConsultation,
    predictImage,
} from '../api/diagnosisApi.js';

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
