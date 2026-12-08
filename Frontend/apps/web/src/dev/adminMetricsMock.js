/**
 * Documento: mock temporal de las métricas del panel admin en desarrollo.
 * Solo intercepta `GET /admin/metrics`; el resto de peticiones sigue yendo al
 * backend real (`onUnhandledRequest: 'bypass'`). Se activa con
 * `VITE_USE_ADMIN_MOCKS=true` hasta que el backend exponga el endpoint.
 */
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';

const ADMIN_METRICS = {
    diagnoses_by_day: [
        { date: '2026-12-02', count: 4 },
        { date: '2026-12-03', count: 6 },
        { date: '2026-12-04', count: 3 },
        { date: '2026-12-05', count: 8 },
        { date: '2026-12-06', count: 7 },
        { date: '2026-12-07', count: 11 },
        { date: '2026-12-08', count: 9 },
        { date: '2026-12-09', count: 12 },
        { date: '2026-12-10', count: 10 },
        { date: '2026-12-11', count: 14 },
        { date: '2026-12-12', count: 8 },
        { date: '2026-12-13', count: 13 },
        { date: '2026-12-14', count: 15 },
        { date: '2026-12-15', count: 11 },
    ],
    low_confidence_pct: 0.18,
    consultations_by_status: [
        { status: 'open', count: 4 },
        { status: 'assigned', count: 7 },
        { status: 'answered', count: 5 },
        { status: 'closed', count: 12 },
        { status: 'cancelled', count: 1 },
    ],
    model_precision: 0.87,
    users_by_plan: [
        { plan: 'basic', count: 120 },
        { plan: 'premium', count: 30 },
    ],
};

let worker;

/** Registra el service worker de MSW con el único endpoint mockeado. */
export async function enableAdminMetricsMock() {
    if (worker) {
        return;
    }

    worker = setupWorker(
        http.get('*/api/v1/admin/metrics', () =>
            HttpResponse.json(ADMIN_METRICS)
        )
    );

    await worker.start({ onUnhandledRequest: 'bypass' });
}
