/**
 * Documento: pruebas del feature de cultivos.
 * Validan el contrato de `GET /crops`, el catálogo autenticado de tipos y el
 * texto que consumen la tarjeta y el detalle.
 */
import { describe, expect, it } from 'vitest';
import { waitFor } from '@testing-library/react';
import { DEMO_USERS } from '@agrodoc/api/mocks';
import { useAuthStore } from '../auth/store/authStore.js';
import { renderHookWithQuery } from '../test/renderWithQuery.jsx';
import { useCropTypes } from './hooks/useCrops.js';
import {
    createCropSchema,
    cropListSchema,
    cropSchema,
    cropTypeListSchema,
    updateCropSchema,
} from './schemas/cropSchemas.js';
import {
    formatCoordinates,
    formatCropDate,
    formatPlantingDateInput,
    getCropSubtitle,
    getCropTypeName,
    isFuturePlantingDate,
    parsePlantingDate,
    updatePlantingDateInput,
} from './utils/cropUtils.js';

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

describe('catálogo y alta de cultivos', () => {
    it('valida el catálogo de GET /crop-types', () => {
        const types = cropTypeListSchema.parse([
            { id: 3, code: 'maize', name_es: 'Maíz', scientific_name: 'Zea mays' },
        ]);

        expect(types[0].name_es).toBe('Maíz');
    });

    it('pide el catálogo con el token de la sesión', async () => {
        // Se llama `GET /crop-types`, protegido: sin sesión el MSW responde 401.
        useAuthStore.getState().setSession({
            access_token: `access.${DEMO_USERS.farmer.id}`,
            refresh_token: 'refresh.demo',
            user: DEMO_USERS.farmer,
        });

        const { result } = renderHookWithQuery(() => useCropTypes());

        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        expect(result.current.data?.[0]).toMatchObject({
            id: 1,
            name_es: 'Café',
        });
    });

    it('acepta el cuerpo de POST /crops sin fecha de siembra', () => {
        expect(
            createCropSchema.parse({
                name: '  Lote Norte 05 ',
                crop_type_id: 3,
                latitude: 14.0833,
                longitude: -86.5833,
            }).name
        ).toBe('Lote Norte 05');
    });

    it('acepta el cuerpo de POST /crops con etapa y sin fecha futura', () => {
        const parsed = createCropSchema.parse({
            name: 'Lote Norte 05',
            crop_type_id: 3,
            latitude: 14.0833,
            longitude: -86.5833,
            growth_stage: '  Floración ',
        });

        expect(parsed.growth_stage).toBe('Floración');

        expect(() =>
            createCropSchema.parse({
                name: 'Lote Norte 05',
                crop_type_id: 3,
                latitude: 14.0833,
                longitude: -86.5833,
                planted_on: '2999-01-01',
            })
        ).toThrow();
    });

    it('rechaza lotes vacíos y coordenadas fuera de rango', () => {
        expect(() =>
            createCropSchema.parse({
                name: '   ',
                crop_type_id: 3,
                latitude: 14.0833,
                longitude: -86.5833,
            })
        ).toThrow();

        expect(() =>
            createCropSchema.parse({
                name: 'Lote',
                crop_type_id: 3,
                latitude: 120,
                longitude: -86.5833,
            })
        ).toThrow();
    });

    it('acepta solo los campos editables de PATCH /crops', () => {
        expect(
            updateCropSchema.parse({
                crop_type_id: 3,
                status: 'harvested',
                growth_stage: '  Maduración ',
            })
        ).toEqual({
            crop_type_id: 3,
            status: 'harvested',
            growth_stage: 'Maduración',
        });

        expect(() => updateCropSchema.parse({})).toThrow();

        // Lote, fecha y ubicación no son editables en el contrato.
        expect(() => updateCropSchema.parse({ name: 'Lote' })).toThrow();
        expect(() => updateCropSchema.parse({ planted_on: null })).toThrow();
        expect(() => updateCropSchema.parse({ latitude: 14.0833 })).toThrow();
    });
});

describe('formato de la ficha del cultivo', () => {
    it('nombra la variedad con el catálogo', () => {
        expect(
            getCropTypeName(crop, [
                { id: 1, name_es: 'Café' },
                { id: 3, name_es: 'Maíz' },
            ])
        ).toBe('Café');

        expect(getCropTypeName(crop, [])).toBeNull();
    });

    it('muestra coordenadas con hemisferio', () => {
        expect(
            formatCoordinates({ latitude: -34.6037, longitude: -58.3816 })
        ).toBe('34.6037° S, 58.3816° W');
    });

    it('muestra la fecha de siembra en formato corto', () => {
        expect(formatCropDate('2023-10-12')).toBe('12 Oct 2023');
    });

    it('convierte MM/DD/YYYY al formato del contrato y rechaza fechas falsas', () => {
        expect(parsePlantingDate('10/12/2023')).toBe('2023-10-12');
        expect(parsePlantingDate('02/31/2024')).toBeNull();
        expect(parsePlantingDate('12/10/23')).toBeNull();
    });

    it('autoformatea la fecha mientras se escriben solo números', () => {
        expect(formatPlantingDateInput('10122023')).toBe('10/12/2023');
        expect(formatPlantingDateInput('10/12/2023')).toBe('10/12/2023');
        expect(formatPlantingDateInput('10120')).toBe('10/12/0');
        expect(formatPlantingDateInput('1012')).toBe('10/12/');
        expect(formatPlantingDateInput('10')).toBe('10/');
        expect(formatPlantingDateInput('1')).toBe('1');
        expect(formatPlantingDateInput('1a0b1c2')).toBe('10/12/');
        expect(formatPlantingDateInput('123456789')).toBe('12/34/5678');
    });

    it('respeta el borrado de una barra para no dejarla pegada', () => {
        expect(updatePlantingDateInput('10/', '10')).toBe('10');
        expect(updatePlantingDateInput('10/', '101')).toBe('10/1');
        expect(updatePlantingDateInput('10/12', '10/1')).toBe('10/1');
    });

    it('detecta fechas de siembra futuras', () => {
        expect(isFuturePlantingDate('2999-01-01')).toBe(true);
        expect(isFuturePlantingDate('2000-01-01')).toBe(false);
        expect(isFuturePlantingDate(null)).toBe(false);
    });
});
