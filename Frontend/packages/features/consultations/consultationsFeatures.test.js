/**
 * Documento: pruebas del feature de consultas (agrónomo).
 * Validan los esquemas del contrato y el orden de la bandeja, que son la base
 * de las reglas de negocio del panel (urgencia, antigüedad y estado abierto).
 */
import { describe, expect, it } from 'vitest';
import {
    consultationSchema,
    updateConsultationSchema,
} from './schemas/consultationSchemas.js';
import {
    byOldest,
    byUrgency,
    humanizeLabel,
    pendingConsultations,
} from './utils/consultationUtils.js';

const base = {
    id: '66666666-6666-4666-8666-666666666666',
    diagnosis_id: 'd1111111-1111-4111-8111-111111111111',
    requester_id: '22222222-2222-4222-8222-222222222222',
    agronomist_id: null,
    status: 'open',
    image_path: '/storage/diagnoses/hoja.jpg',
    model_label: 'Spodoptera_frugiperda',
    model_confidence: 0.416,
    verified_label: null,
    model_was_correct: null,
    created_at: '2026-01-12T09:15:00.000Z',
};

describe('consultationSchema', () => {
    it('acepta una consulta abierta sin respuesta', () => {
        expect(consultationSchema.parse(base).status).toBe('open');
    });

    it('rechaza estados fuera del contrato', () => {
        expect(() => consultationSchema.parse({ ...base, status: 'pending' })).toThrow();
    });

    it('solo envía campos del contrato al responder o resolver', () => {
        expect(
            updateConsultationSchema.parse({
                status: 'closed',
                verified_label: 'cafe_roya',
                model_was_correct: false,
            })
        ).toEqual({
            status: 'closed',
            verified_label: 'cafe_roya',
            model_was_correct: false,
        });
        expect(() => updateConsultationSchema.parse({ status: 'pending' })).toThrow();
    });
});

describe('orden de la bandeja', () => {
    const older = { ...base, id: 'a', model_confidence: 0.9, created_at: '2026-01-01T00:00:00Z' };
    const newerLow = {
        ...base,
        id: 'b',
        model_confidence: 0.3,
        created_at: '2026-01-05T00:00:00Z',
    };
    const list = [newerLow, older];

    it('por más antigua', () => {
        expect(byOldest(list).map((c) => c.id)).toEqual(['a', 'b']);
    });

    it('por urgencia: menor confianza primero, empate por antigüedad', () => {
        const tie = { ...older, id: 'c', model_confidence: 0.3, created_at: '2025-12-31T00:00:00Z' };
        expect(byUrgency([...list, tie]).map((c) => c.id)).toEqual(['c', 'b', 'a']);
    });

    it('no muta la lista original', () => {
        const copy = [...list];
        byUrgency(list);
        expect(list).toEqual(copy);
    });
});

describe('utilidades de presentación', () => {
    it('oculta consultas cerradas o canceladas', () => {
        const list = [
            base,
            { ...base, id: 'x', status: 'closed' },
            { ...base, id: 'y', status: 'cancelled' },
            { ...base, id: 'z', status: 'assigned' },
        ];

        expect(pendingConsultations(list).map((c) => c.id)).toEqual([base.id, 'z']);
    });

    it('humaniza la etiqueta del modelo', () => {
        expect(humanizeLabel('Spodoptera_frugiperda')).toBe('Spodoptera Frugiperda');
    });
});
