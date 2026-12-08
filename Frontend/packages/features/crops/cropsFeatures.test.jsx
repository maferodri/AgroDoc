/**
 * Documento: pruebas del feature de cultivos.
 * Validan el contrato de `GET /crops` y el texto que consume la tarjeta.
 */
import { describe, expect, it } from 'vitest';
import { cropListSchema, cropSchema } from './schemas/cropSchemas.js';
import { getCropSubtitle } from './utils/cropUtils.js';

const crop = {
    id: '88888888-8888-4888-8888-888888888888',
    owner_id: '22222222-2222-4222-8222-222222222222',
    farm_id: null,
    crop_type_id: 1,
    name: 'Maíz Amarillo',
    planted_on: '2026-01-10',
    growth_stage: 'Floración',
    status: 'active',
    latitude: 14.0833,
    longitude: -86.5833,
    created_at: '2026-01-15T10:00:00.000Z',
    updated_at: '2026-01-15T10:00:00.000Z',
};

describe('cropSchema', () => {
    it('acepta un cultivo del contrato GET /crops', () => {
        expect(cropSchema.parse(crop).name).toBe('Maíz Amarillo');
    });

    it('acepta campos opcionales nulos y listas', () => {
        expect(
            cropListSchema.parse([
                {
                    ...crop,
                    planted_on: null,
                    growth_stage: null,
                },
            ])
        ).toHaveLength(1);
    });

    it('rechaza estados fuera del contrato', () => {
        expect(() => cropSchema.parse({ ...crop, status: 'pending' })).toThrow();
    });
});

describe('getCropSubtitle', () => {
    it('muestra la etapa cuando el cultivo la tiene', () => {
        expect(getCropSubtitle(crop)).toBe('Etapa: Floración');
    });

    it('cae al estado cuando no hay etapa', () => {
        expect(
            getCropSubtitle({ ...crop, growth_stage: null, status: 'harvested' })
        ).toBe('Estado: Cosechado');
    });
});
