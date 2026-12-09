/**
 * Documento: datos y rutas simuladas para Playwright.
 * Reproduce el contrato de MSW en el navegador sin levantar el backend real.
 */

export const users = {
    farmer: {
        id: '22222222-2222-4222-8222-222222222222',
        email: 'agricultor@agrodoc.com',
        full_name: 'María Agricultora',
        role: 'farmer',
        is_active: true,
        created_at: '2026-01-15T10:00:00.000Z',
    },
    agronomist: {
        id: '33333333-3333-4333-8333-333333333333',
        email: 'agronomo@agrodoc.com',
        full_name: 'Carlos Agrónomo',
        role: 'agronomist',
        is_active: true,
        created_at: '2026-01-15T10:00:00.000Z',
    },
    admin: {
        id: '44444444-4444-4444-8444-444444444444',
        email: 'admin@agrodoc.com',
        full_name: 'Ana Administradora',
        role: 'admin',
        is_active: true,
        created_at: '2026-01-15T10:00:00.000Z',
    },
    inactive: {
        id: '55555555-5555-4555-8555-555555555555',
        email: 'inactivo@agrodoc.com',
        full_name: 'Pedro Inactivo',
        role: 'farmer',
        is_active: false,
        created_at: '2026-01-15T10:00:00.000Z',
    },
};

const pixel =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const consultations = [
    {
        id: '66666666-6666-4666-8666-666666666666',
        requester_id: '22222222-2222-4222-8222-222222222222',
        requester_name: 'María Agricultora',
        agronomist_id: '33333333-3333-4333-8333-333333333333',
        status: 'assigned',
        image_url: pixel,
        model_label: 'maize_leaf_spot',
        model_confidence: 0.928,
        confidence_percent: 93,
        verified_label: null,
        crop: { crop_type: 'Maíz', lot: 'Lote Norte' },
        created_at: '2026-01-15T10:00:00.000Z',
    },
];

const cropTypes = [
    { id: 1, code: 'coffee', name_es: 'Café', scientific_name: 'Coffea arabica' },
    { id: 2, code: 'bean', name_es: 'Frijol', scientific_name: 'Phaseolus vulgaris' },
    { id: 3, code: 'maize', name_es: 'Maíz', scientific_name: 'Zea mays' },
];

const crops = [
    {
        id: '88888888-8888-4888-8888-888888888888',
        owner_id: users.farmer.id,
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
    },
    {
        id: '99999999-9999-4999-8999-999999999999',
        owner_id: users.farmer.id,
        farm_id: null,
        crop_type_id: 2,
        name: 'Tomates',
        planted_on: '2025-12-20',
        growth_stage: null,
        status: 'active',
        latitude: 14.1,
        longitude: -86.6,
        created_at: '2026-01-15T10:00:00.000Z',
        updated_at: '2026-01-15T10:00:00.000Z',
    },
];

const diagnoses = [
    {
        id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        user_id: users.farmer.id,
        crop_id: crops[0].id,
        image_path: pixel,
        model_version: 'v1.0.0',
        predicted_label: 'maize_leaf_spot',
        pest_id: 1,
        pest_common_name: 'Mancha Foliar Del Maíz',
        confidence: 0.928,
        confidence_percent: 93,
        threshold_used: 0.7,
        low_confidence: false,
        top_k: [{ label: 'maize_leaf_spot', confidence: 0.928 }],
        consultation_id: null,
        created_at: '2026-01-15T10:00:00.000Z',
        treatments: [
            {
                id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
                treatment_type: 'quimico',
                title: 'Aplicación de fungicida',
                description: null,
                recommendation: 'Aplicar en las primeras horas de la mañana.',
                dose: '2 g por litro de agua',
                priority: 'alta',
            },
        ],
        preventions: [],
    },
    {
        id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
        user_id: users.farmer.id,
        crop_id: crops[1].id,
        image_path: pixel,
        model_version: 'v1.0.0',
        predicted_label: 'coffee_leaf_rust',
        pest_id: 2,
        pest_common_name: 'Roya Del Café',
        confidence: 0.424,
        confidence_percent: 42,
        threshold_used: 0.7,
        low_confidence: true,
        top_k: [{ label: 'coffee_leaf_rust', confidence: 0.424 }],
        consultation_id: null,
        created_at: '2026-01-14T10:00:00.000Z',
        treatments: [],
        preventions: [],
    },
];

/** Guarda una sesión en sessionStorage (una por pestaña) antes de cargar la app. */
export async function seedSession(page, user) {
    await page.addInitScript(
        ({ sessionUser, storageKey }) => {
            sessionStorage.setItem(
                storageKey,
                JSON.stringify({
                    access_token: `access.${sessionUser.id}`,
                    refresh_token: `refresh.${sessionUser.id}`,
                    user: sessionUser,
                })
            );
        },
        { sessionUser: user, storageKey: 'agrodoc.auth.session' }
    );
}

/**
 * Intercepta todas las llamadas al backend simulado.
 *
 * @param {import('@playwright/test').Page} page Página de Playwright.
 * @returns {Promise<void>}
 */
export async function mockApi(page) {
    let currentUsers = Object.values(users).map((user) => ({ ...user }));

    await page.route('**/api/v1/**', async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        const path = url.pathname.replace('/api/v1', '');
        const method = request.method();
        const json = (body, status = 200) =>
            route.fulfill({
                status,
                contentType: 'application/json',
                body: JSON.stringify(body),
            });

        if (path === '/auth/login' && method === 'POST') {
            const body = request.postDataJSON();
            const user = currentUsers.find(
                (candidate) => candidate.email === body.email
            );

            if (!user) {
                return json(
                    { error: 'INVALID_CREDENTIALS', message: 'Credenciales inválidas.' },
                    401
                );
            }

            return json({
                access_token: `access.${user.id}`,
                refresh_token: `refresh.${user.id}`,
                token_type: 'Bearer',
                user,
            });
        }

        if (path === '/auth/logout') {
            return route.fulfill({ status: 204 });
        }

        if (path === '/users/me') {
            const token = (request.headers().authorization || '').replace(
                /^Bearer\s+access\./,
                ''
            );
            const user = currentUsers.find((candidate) => candidate.id === token);

            return user
                ? json(user)
                : json({ error: 'UNAUTHORIZED', message: 'Sesión' }, 401);
        }

        if (path === '/admin/metrics' && method === 'GET') {
            return json({
                diagnoses_by_day: [
                    { date: '2026-01-13', count: 13 },
                    { date: '2026-01-14', count: 15 },
                    { date: '2026-01-15', count: 11 },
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
            });
        }

        if (path.startsWith('/admin/agronomists/') && method === 'PATCH') {
            const id = path.split('/').pop();
            const changes = request.postDataJSON();
            const user = currentUsers.find((candidate) => candidate.id === id);

            return json({
                ...user,
                role: 'agronomist',
                profile: {
                    user_id: id,
                    is_available: true,
                    ...changes,
                },
            });
        }

        if (path === '/admin/users' && method === 'GET') {
            return json(currentUsers);
        }

        if (path.startsWith('/admin/users/') && method === 'PATCH') {
            const id = path.split('/').pop();
            const body = request.postDataJSON();
            currentUsers = currentUsers.map((user) =>
                user.id === id
                    ? { ...user, is_active: Boolean(body.is_active) }
                    : user
            );
            const updated = currentUsers.find((user) => user.id === id);

            return json(updated);
        }

        if (path.startsWith('/users/') && path.endsWith('/role') && method === 'PATCH') {
            const id = path.split('/')[2];
            const body = request.postDataJSON();
            currentUsers = currentUsers.map((user) =>
                user.id === id ? { ...user, role: body.role } : user
            );
            const updated = currentUsers.find((user) => user.id === id);

            return json(updated);
        }

        if (path === '/crops' && method === 'GET') {
            return json(crops);
        }

        if (path === '/crop-types' && method === 'GET') {
            return json(cropTypes);
        }

        if (path === '/crops' && method === 'POST') {
            const body = request.postDataJSON();
            const type = cropTypes.find((item) => item.id === body.crop_type_id);

            if (!type) {
                return json(
                    { error: 'VALIDATION_ERROR', message: 'Tipo inválido.' },
                    422
                );
            }

            const crop = {
                id: '77777777-7777-4777-8777-777777777777',
                owner_id: users.farmer.id,
                farm_id: null,
                crop_type_id: type.id,
                name: body.name,
                planted_on: body.planted_on ?? null,
                growth_stage: body.growth_stage ?? null,
                status: 'active',
                latitude: body.latitude,
                longitude: body.longitude,
                created_at: '2026-01-15T10:00:00.000Z',
                updated_at: '2026-01-15T10:00:00.000Z',
            };

            crops.push(crop);

            return json(crop, 201);
        }

        if (path === '/diagnoses' && method === 'GET') {
            // `GET /diagnoses` devuelve `DiagnosisListItem`, no el detalle.
            const cropId = url.searchParams.get('crop_id');
            const rows = cropId
                ? diagnoses.filter((diagnosis) => diagnosis.crop_id === cropId)
                : diagnoses;

            return json(
                rows.map((diagnosis) => ({
                    id: diagnosis.id,
                    crop_id: diagnosis.crop_id,
                    pest_common_name: diagnosis.pest_common_name,
                    confidence_percent: diagnosis.confidence_percent,
                    image_url: diagnosis.image_path,
                    created_at: diagnosis.created_at,
                }))
            );
        }

        if (path.startsWith('/diagnoses/') && method === 'GET') {
            const id = path.split('/').pop();
            const diagnosis = diagnoses.find((row) => row.id === id);

            return diagnosis
                ? json(diagnosis)
                : json({ error: 'NOT_FOUND', message: 'Diagnóstico' }, 404);
        }

        if (/^\/crops\/[^/]+$/.test(path) && method === 'PATCH') {
            const id = path.split('/')[2];
            const body = request.postDataJSON();
            const index = crops.findIndex((crop) => crop.id === id);

            if (index === -1) {
                return json(
                    { error: 'NOT_FOUND', message: 'Cultivo no encontrado.' },
                    404
                );
            }

            const editable = ['crop_type_id', 'status', 'growth_stage'];

            if (
                !body ||
                Object.keys(body).length === 0 ||
                Object.keys(body).some((key) => !editable.includes(key))
            ) {
                return json(
                    {
                        error: 'VALIDATION_ERROR',
                        message: 'Solo se pueden editar tipo, estado y etapa.',
                    },
                    422
                );
            }

            crops[index] = { ...crops[index], ...body };

            return json(crops[index]);
        }

        if (/^\/crops\/[^/]+$/.test(path) && method === 'DELETE') {
            const id = path.split('/')[2];
            const index = crops.findIndex((crop) => crop.id === id);

            if (index === -1) {
                return json(
                    { error: 'NOT_FOUND', message: 'Cultivo no encontrado.' },
                    404
                );
            }

            crops[index] = { ...crops[index], status: 'discarded' };

            return route.fulfill({ status: 204 });
        }

        if (path === '/consultations' && method === 'GET') {
            return json(consultations);
        }

        if (/^\/consultations\/[^/]+$/.test(path) && method === 'GET') {
            const id = path.split('/')[2];
            const consultation = consultations.find((row) => row.id === id);

            if (!consultation) {
                return json(
                    { error: 'NOT_FOUND', message: 'Consulta no encontrada.' },
                    404
                );
            }

            // `ConsultationDetail`: consulta base + diagnóstico anidado.
            return json({
                ...consultation,
                diagnosis_id: '44444444-4444-4444-8444-444444444444',
                image_path: consultation.image_url,
                model_was_correct: null,
                updated_at: consultation.created_at,
                diagnosis: {
                    id: '44444444-4444-4444-8444-444444444444',
                    user_id: consultation.requester_id,
                    crop_id: null,
                    image_path: consultation.image_url,
                    model_version: 'v1.0.0',
                    predicted_label: consultation.model_label,
                    pest_id: null,
                    confidence: consultation.model_confidence,
                    threshold_used: 0.5,
                    low_confidence: false,
                    top_k: [],
                    consultation_id: consultation.id,
                    created_at: consultation.created_at,
                    treatments: [],
                },
            });
        }

        if (path === '/agronomists/me' && method === 'GET') {
            return json({
                ...users.agronomist,
                profile: {
                    user_id: users.agronomist.id,
                    specialty: 'Fitopatología',
                    license_number: 'AGR-1234',
                    is_available: true,
                },
            });
        }

        if (path === '/agronomists/me' && method === 'PATCH') {
            const changes = request.postDataJSON();

            return json({
                ...users.agronomist,
                profile: {
                    user_id: users.agronomist.id,
                    specialty: 'Fitopatología',
                    license_number: 'AGR-1234',
                    is_available: true,
                    ...changes,
                },
            });
        }

        if (path === '/subscriptions/me') {
            return json({
                plan: 'basic',
                status: 'active',
                features: { basic_diagnosis: true, consultations: false },
            });
        }

        if (path === '/diagnosis' && method === 'POST') {
            return json({
                id: '11111111-1111-4111-8111-111111111111',
                disease_name: 'Mancha foliar del maíz',
                description: 'Lesiones compatibles con mancha foliar.',
                confidence: 92.8,
                requires_agronomist: false,
                recommendations: ['Retirar hojas afectadas.'],
                created_at: '2026-01-15T10:00:00.000Z',
            });
        }

        return json({ error: 'NOT_FOUND', message: path }, 404);
    });
}
