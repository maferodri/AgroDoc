/**
 * Documento: mock de desarrollo del panel admin y del agrónomo.
 * Reutiliza los handlers MSW compartidos de `@agrodoc/api/mocks/browser` (login,
 * usuario actual, métricas) para recorrer ambos portales sin backend. Sustituye
 * `GET /consultations` por datos con el contrato que consume la bandeja web y
 * añade el detalle y la atención (`GET`/`PATCH /consultations/:id`) con estado
 * mutable en memoria. Se activa con `VITE_USE_ADMIN_MOCKS=true`.
 */
import { handlers, resetMockDatabase } from '@agrodoc/api/mocks/browser';
import { HttpResponse, http } from 'msw';
import { setupWorker } from 'msw/browser';

let worker;

const FARMER_ID = '22222222-2222-4222-8222-222222222222';
const AGRONOMIST_ID = '33333333-3333-4333-8333-333333333333';

/**
 * Consultas de demo como `ConsultationListItem` (la forma real de
 * `GET /consultations`): planas, con `confidence_percent` y `crop`.
 */
const WEB_CONSULTATIONS = [
    {
        id: '88888888-8888-4888-8888-888888888888',
        requester_id: FARMER_ID,
        requester_name: 'María Agricultora',
        agronomist_id: AGRONOMIST_ID,
        status: 'assigned',
        image_url: 'https://images.agrodoc.test/diagnostico-baja.jpg',
        model_label: 'spodoptera_frugiperda',
        model_confidence: 0.341,
        confidence_percent: 34,
        created_at: '2026-12-08T08:00:00.000Z',
        verified_label: null,
        crop: { crop_type: 'Maíz', lot: 'Lote Norte' },
    },
    {
        id: '99999999-9999-4999-8999-999999999999',
        requester_id: FARMER_ID,
        requester_name: 'María Agricultora',
        agronomist_id: AGRONOMIST_ID,
        status: 'assigned',
        image_url: 'https://images.agrodoc.test/diagnostico-media.jpg',
        model_label: 'coffee_leaf_rust',
        model_confidence: 0.625,
        confidence_percent: 63,
        created_at: '2026-12-07T15:30:00.000Z',
        verified_label: null,
        crop: { crop_type: 'Café', lot: 'Lote Sur' },
    },
    {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        requester_id: FARMER_ID,
        requester_name: 'Pedro Inactivo',
        agronomist_id: AGRONOMIST_ID,
        status: 'answered',
        image_url: 'https://images.agrodoc.test/diagnostico-alta.jpg',
        model_label: 'lettuce_powdery_mildew',
        model_confidence: 0.912,
        confidence_percent: 91,
        created_at: '2026-12-06T10:00:00.000Z',
        verified_label: null,
        crop: { crop_type: 'Lechuga', lot: 'Invernadero 1' },
    },
];

/** Estado de atención por consulta (se reinicia al recargar la página). */
const handled = new Map();

/** Respuesta del detalle (`ConsultationDetail` del contrato del agrónomo). */
function consultationDetail(item) {
    const state = handled.get(item.id) ?? {};

    return {
        ...item,
        image_path: item.image_url,
        diagnosis_id: item.id,
        status: state.status ?? item.status,
        verified_label: state.verified_label ?? item.verified_label ?? null,
        model_was_correct: state.model_was_correct ?? null,
        updated_at: item.created_at,
        diagnosis: {
            id: item.id,
            user_id: item.requester_id,
            crop_id: null,
            image_path: item.image_url,
            model_version: 'v1.0.0',
            predicted_label: item.model_label,
            pest_id: null,
            confidence: item.model_confidence,
            threshold_used: 0.5,
            low_confidence: item.model_confidence < 0.5,
            top_k: [
                { label: item.model_label, confidence: item.model_confidence },
            ],
            consultation_id: item.id,
            created_at: item.created_at,
            treatments: [],
        },
    };
}

/** Registra el service worker de MSW con los handlers compartidos. */
export async function enableAdminMetricsMock() {
    if (worker) {
        return;
    }

    resetMockDatabase();
    worker = setupWorker(
        // Solo dev: la bandeja web usa este contrato; tiene prioridad sobre el
        // handler compartido de `/consultations`.
        http.get('*/api/v1/consultations', () =>
            HttpResponse.json(WEB_CONSULTATIONS)
        ),
        http.get('*/api/v1/consultations/:id', ({ params }) => {
            const item = WEB_CONSULTATIONS.find(
                (candidate) => candidate.id === params.id
            );

            return item
                ? HttpResponse.json(consultationDetail(item))
                : HttpResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
        }),
        http.patch('*/api/v1/consultations/:id', async ({ params, request }) => {
            const item = WEB_CONSULTATIONS.find(
                (candidate) => candidate.id === params.id
            );

            if (!item) {
                return HttpResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
            }

            handled.set(params.id, {
                ...handled.get(params.id),
                ...(await request.json()),
            });

            return HttpResponse.json(consultationDetail(item));
        }),
        ...handlers
    );
    await worker.start({ onUnhandledRequest: 'bypass' });
}
