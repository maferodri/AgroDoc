/**
 * Documento: prueba de humo de la API pública de @agrodoc/features.
 * Garantiza que el panel del agrónomo encuentre todos los exports que usa y
 * que no existan colisiones entre features (diagnosis vs consultations).
 */
import { describe, expect, it } from 'vitest';
import {
    consultationDiagnosisSchema,
    consultationListItemSchema,
    diagnosisResultSchema,
    imageSource,
    pendingConsultations,
    useAgronomistProfile,
    useConsultationDetail,
    useConsultations,
    useCrop,
    usePests,
    useSendMessage,
    useUpdateConsultation,
} from '../index.js';

describe('API pública de @agrodoc/features', () => {
    it('expone los hooks del panel del agrónomo', () => {
        for (const hook of [
            useAgronomistProfile,
            useConsultationDetail,
            useConsultations,
            useCrop,
            usePests,
            useSendMessage,
            useUpdateConsultation,
        ]) {
            expect(typeof hook).toBe('function');
        }
    });

    it('distingue el diagnóstico de resultado del diagnóstico de consulta', () => {
        expect(typeof diagnosisResultSchema?.parse).toBe('function');
        expect(typeof consultationDiagnosisSchema?.parse).toBe('function');
    });

    it('valida un ConsultationListItem del contrato', () => {
        const item = consultationListItemSchema.parse({
            id: 'c1111111-1111-4111-8111-111111111111',
            requester_id: '22222222-2222-4222-8222-222222222222',
            agronomist_id: null,
            status: 'open',
            image_url: 'diagnoses/demo.jpg',
            model_label: 'coffee_leaf_rust',
            model_confidence: 0.42,
            confidence_percent: 42,
            created_at: '2026-01-12T09:15:00Z',
            verified_label: null,
            crop: { crop_type: 'Café', lot: 'Lote Norte' },
        });

        expect(pendingConsultations([item])).toHaveLength(1);
        expect(imageSource('https://x/y.png')).toBe('https://x/y.png');
    });
});
