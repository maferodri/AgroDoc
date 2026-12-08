/**
 * Documento: pruebas del CSV de métricas del panel admin.
 * Verifican la estructura por secciones y el escapado seguro de celdas.
 */
import { describe, expect, it } from 'vitest';
import { buildMetricsCsv } from './metricsCsv';

const METRICS = {
    diagnoses_by_day: [
        { date: '2026-01-13', count: 13 },
        { date: '2026-01-14', count: 15 },
    ],
    low_confidence_pct: 0.18,
    consultations_by_status: [
        { status: 'open', count: 4 },
        { status: 'closed', count: 12 },
    ],
    model_precision: null,
    users_by_plan: [{ plan: 'premium', count: 30 }],
};

describe('buildMetricsCsv', () => {
    it('resume las métricas y traduce estados y planes', () => {
        const csv = buildMetricsCsv(METRICS);

        expect(csv.startsWith('\uFEFF')).toBe(true);
        expect(csv).toContain('Resumen,Diagnósticos,28');
        expect(csv).toContain('Resumen,Baja confianza,18%');
        expect(csv).toContain('Resumen,Precisión del modelo,—');
        expect(csv).toContain('Resumen,Consultas activas,4');
        expect(csv).toContain('Consultas por estado,Abiertas,4');
        expect(csv).toContain('Usuarios por plan,Premium,30');
    });

    it('neutraliza fórmulas inyectadas en el texto', () => {
        const csv = buildMetricsCsv({
            ...METRICS,
            consultations_by_status: [{ status: '=cmd()', count: 1 }],
        });

        expect(csv).toContain(`"'=cmd()",1`);
    });
});
