/**
 * Documento: handlers MSW compartidos de AgroDoc.
 * Simulan el contrato del backend para las pruebas de features, web y móvil.
 * Nunca se llama a un servicio real: todas las respuestas viven aquí.
 */
import { HttpResponse, http } from 'msw';

export const API_BASE_URL = 'http://localhost:8000/api/v1';

const now = '2026-01-15T10:00:00.000Z';

const AUTH_USER_ID = '11111111-1111-4111-8111-111111111111';

/** Usuarios de demostración por rol. */
export const DEMO_USERS = {
    farmer: {
        id: '22222222-2222-4222-8222-222222222222',
        email: 'agricultor@agrodoc.com',
        full_name: 'María Agricultora',
        role: 'farmer',
        is_active: true,
        created_at: now,
    },
    agronomist: {
        id: '33333333-3333-4333-8333-333333333333',
        email: 'agronomo@agrodoc.com',
        full_name: 'Carlos Agrónomo',
        role: 'agronomist',
        is_active: true,
        created_at: now,
    },
    admin: {
        id: '44444444-4444-4444-8444-444444444444',
        email: 'admin@agrodoc.com',
        full_name: 'Ana Administradora',
        role: 'admin',
        is_active: true,
        created_at: now,
    },
    inactive: {
        id: '55555555-5555-4555-8555-555555555555',
        email: 'inactivo@agrodoc.com',
        full_name: 'Pedro Inactivo',
        role: 'farmer',
        is_active: false,
        created_at: now,
    },
};

/** Estado mutable de las pruebas; se reinicia con `resetMockDatabase`. */
let users = [];
let consultations = [];
let crops = [];
let consultationMessages = [];
let pests = [];
let diagnoses = [];

/** Vuelve los datos simulados a su estado inicial. */
export function resetMockDatabase() {
    users = Object.values(DEMO_USERS).map((user) => ({ ...user }));
    consultations = defaultConsultations();
    crops = defaultCrops();
    consultationMessages = [];
    pests = defaultPests();
    diagnoses = defaultDiagnoses();
}

/** Sesión simulada con tokens que codifican el id del usuario. */
function sessionFor(user) {
    return {
        access_token: `access.${user.id}`,
        refresh_token: `refresh.${user.id}`,
        token_type: 'Bearer',
        user,
    };
}

/** Extrae el usuario autenticado a partir del Bearer token. */
function userFromRequest(request) {
    const header = request.headers.get('authorization') || '';
    const token = header.replace(/^Bearer\s+/i, '');
    const id = token.replace(/^access\./, '');

    return users.find((user) => user.id === id) ?? null;
}

function errorResponse(status, code, message) {
    return HttpResponse.json({ error: code, message }, { status });
}

function defaultConsultations() {
    // Fila de `ConsultationListItem`: la forma real de `GET /consultations`.
    return [
        {
            id: '66666666-6666-4666-8666-666666666666',
            requester_id: DEMO_USERS.farmer.id,
            requester_name: DEMO_USERS.farmer.full_name,
            agronomist_id: DEMO_USERS.agronomist.id,
            status: 'assigned',
            image_url: 'https://images.agrodoc.test/maiz-mancha.jpg',
            model_label: 'maize_leaf_spot',
            model_confidence: 0.928,
            confidence_percent: 93,
            created_at: now,
            verified_label: null,
            crop: { crop_type: 'Maíz', lot: 'Lote Norte' },
        },
        {
            id: '77777777-7777-4777-8777-777777777777',
            requester_id: DEMO_USERS.farmer.id,
            requester_name: DEMO_USERS.farmer.full_name,
            agronomist_id: DEMO_USERS.agronomist.id,
            status: 'answered',
            image_url: 'https://images.agrodoc.test/tomate-herrumbre.jpg',
            model_label: 'tomato_rust',
            model_confidence: 0.422,
            confidence_percent: 42,
            created_at: now,
            verified_label: null,
            crop: { crop_type: 'Tomate', lot: 'Lote Sur' },
        },
    ];
}

/** Plagas del catálogo `/pests`, con tratamientos para el detalle. */
function defaultPests() {
    return [
        {
            id: 1,
            code: 'maize_leaf_spot',
            model_label: 'maize_leaf_spot',
            common_name: 'Mancha foliar del maíz',
            category: 'hongo',
            symptoms: 'Lesiones alargadas con centro grisáceo.',
            treatments: [
                {
                    id: '81b9a2b4-1f5a-4a9b-9b2e-5b2e5f0c7a01',
                    treatment_type: 'cultural',
                    title: 'Rotación de cultivo',
                    description: null,
                    recommendation: 'Rotar con leguminosas la próxima temporada.',
                    dose: null,
                    priority: 'alta',
                },
            ],
        },
        {
            id: 2,
            code: 'tomato_rust',
            model_label: 'tomato_rust',
            common_name: 'Roya del tomate',
            category: 'hongo',
            symptoms: 'Pústulas anaranjadas en el envés de la hoja.',
            treatments: [],
        },
    ];
}

function defaultCrops() {
    // Solo los campos del contrato `GET /crops`; la ubicación va por coordenadas.
    return [
        {
            id: '88888888-8888-4888-8888-888888888888',
            owner_id: DEMO_USERS.farmer.id,
            farm_id: null,
            crop_type_id: 1,
            name: 'Maíz Amarillo',
            planted_on: '2026-01-10',
            growth_stage: 'Floración',
            status: 'active',
            latitude: 14.0833,
            longitude: -86.5833,
            created_at: now,
            updated_at: now,
        },
        {
            id: '99999999-9999-4999-8999-999999999999',
            owner_id: DEMO_USERS.farmer.id,
            farm_id: null,
            crop_type_id: 2,
            name: 'Tomates',
            planted_on: '2025-12-20',
            growth_stage: null,
            status: 'active',
            latitude: 14.1,
            longitude: -86.6,
            created_at: now,
            updated_at: now,
        },
        {
            id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            owner_id: DEMO_USERS.farmer.id,
            farm_id: null,
            crop_type_id: 3,
            name: 'Trigo De Invierno',
            planted_on: '2025-11-05',
            growth_stage: 'Maduración',
            status: 'active',
            latitude: 14.05,
            longitude: -86.55,
            created_at: now,
            updated_at: now,
        },
    ];
}

function defaultDiagnoses() {
    // Forma del contrato `Diagnosis` de `/diagnoses` (con tratamientos).
    const treatment = {
        id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        treatment_type: 'quimico',
        title: 'Aplicación de fungicida',
        description: null,
        recommendation: 'Aplicar en las primeras horas de la mañana.',
        dose: '2 g por litro de agua',
        priority: 'alta',
    };

    return [
        {
            id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
            user_id: DEMO_USERS.farmer.id,
            crop_id: '88888888-8888-4888-8888-888888888888',
            image_path: '/media/diagnoses/2026/01/maiz.jpg',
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
            created_at: now,
            treatments: [treatment],
            preventions: [],
        },
        {
            id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
            user_id: DEMO_USERS.farmer.id,
            crop_id: '99999999-9999-4999-8999-999999999999',
            image_path: '/media/diagnoses/2026/01/tomate.jpg',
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
            created_at: now,
            treatments: [],
            preventions: [],
        },
    ];
}

resetMockDatabase();

/**
 * Catálogo de tipos de cultivo (`GET /crop-types`).
 * Mismo catálogo que `scripts/seed_agronomo.sql` en el backend, ordenado por
 * nombre visible como lo devuelve el endpoint real.
 */
export const DEMO_CROP_TYPES = [
    { id: 1, code: 'coffee', name_es: 'Café', scientific_name: 'Coffea arabica' },
    { id: 2, code: 'bean', name_es: 'Frijol', scientific_name: 'Phaseolus vulgaris' },
    { id: 3, code: 'maize', name_es: 'Maíz', scientific_name: 'Zea mays' },
];

function diagnosisFromImage(image = '') {
    const value = String(image).toLowerCase();

    if (value.includes('low') || value.includes('baja')) {
        return {
            id: AUTH_USER_ID,
            disease_name: 'Posible deficiencia nutricional',
            description:
                'La imagen no permite confirmar la causa con seguridad.',
            confidence: 34.7,
            requires_agronomist: true,
            recommendations: ['Fotografía hojas y tallo con buena luz.'],
            image_url: 'https://images.agrodoc.test/diagnostico-baja.jpg',
            created_at: now,
        };
    }

    if (value.includes('medium') || value.includes('media')) {
        return {
            id: AUTH_USER_ID,
            disease_name: 'Estrés hídrico moderado',
            description: 'Hay señales leves de falta de agua en las hojas.',
            confidence: 64.2,
            requires_agronomist: false,
            recommendations: ['Revisar la humedad del suelo esta semana.'],
            image_url: 'https://images.agrodoc.test/diagnostico-media.jpg',
            created_at: now,
        };
    }

    return {
        id: AUTH_USER_ID,
        disease_name: 'Mancha foliar del maíz',
        description:
            'Se detectaron lesiones compatibles con mancha foliar en las hojas analizadas.',
        confidence: 92.8,
        requires_agronomist: false,
        recommendations: [
            'Retirar las hojas más afectadas.',
            'Evitar el riego por aspersión al atardecer.',
        ],
        image_url: 'https://images.agrodoc.test/diagnostico-alta.jpg',
        created_at: now,
    };
}

/** Métricas agregadas que alimentan dashboard y suscripciones. */
const adminMetrics = {
    diagnoses_by_day: [
        { date: '2026-01-02', count: 4 },
        { date: '2026-01-03', count: 6 },
        { date: '2026-01-04', count: 3 },
        { date: '2026-01-05', count: 8 },
        { date: '2026-01-06', count: 7 },
        { date: '2026-01-07', count: 11 },
        { date: '2026-01-08', count: 9 },
        { date: '2026-01-09', count: 12 },
        { date: '2026-01-10', count: 10 },
        { date: '2026-01-11', count: 14 },
        { date: '2026-01-12', count: 8 },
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
};

/** Registro de cuenta; atiende tanto `/auth/register` como `/register`. */
async function handleRegister({ request }) {
    const body = await request.json();

    if (users.some((user) => user.email === body.email)) {
        return errorResponse(409, 'EMAIL_TAKEN', 'El correo ya está registrado.');
    }

    const user = {
        id: crypto.randomUUID(),
        email: body.email,
        full_name: body.full_name,
        role: body.role === 'agronomist' ? 'agronomist' : 'farmer',
        is_active: true,
        created_at: now,
    };

    users = [...users, user];

    return HttpResponse.json(sessionFor(user), { status: 201 });
}

/** Inicio de sesión; atiende tanto `/auth/login` como `/login`. */
async function handleLogin({ request }) {
    const body = await request.json();
    const user = users.find((candidate) => candidate.email === body.email);

    if (!user || !body.password) {
        return errorResponse(
            401,
            'INVALID_CREDENTIALS',
            'Usuario o contraseña incorrectos.'
        );
    }

    if (!user.is_active) {
        return errorResponse(403, 'USER_INACTIVE', 'La cuenta está desactivada.');
    }

    return HttpResponse.json(sessionFor(user));
}

/** Handlers que cubren auth, diagnóstico, consultas, pagos y administración. */
export const handlers = [
    // Alias de ruta: `openapi.yaml` define /auth/register y /auth/login, pero el
    // backend real y `authApi.js` usan /register y /login. Se cubren ambas rutas
    // con el mismo handler para que los mocks no dependan de una en particular.
    http.post(`${API_BASE_URL}/auth/register`, handleRegister),
    http.post(`${API_BASE_URL}/register`, handleRegister),

    http.post(`${API_BASE_URL}/auth/login`, handleLogin),
    http.post(`${API_BASE_URL}/login`, handleLogin),

    http.post(`${API_BASE_URL}/auth/refresh`, async ({ request }) => {
        const body = await request.json();
        const id = String(body.refresh_token || '').replace(/^refresh\./, '');
        const user = users.find((candidate) => candidate.id === id);

        if (!user) {
            return errorResponse(401, 'INVALID_TOKEN', 'El token no es válido.');
        }

        return HttpResponse.json(sessionFor(user));
    }),

    http.post(`${API_BASE_URL}/auth/logout`, () =>
        new HttpResponse(null, { status: 204 })
    ),

    http.post(`${API_BASE_URL}/auth/password-reset/request`, async ({ request }) => {
        const body = await request.json();

        return HttpResponse.json({
            message: `Si ${body.email} está registrado, recibirás un código de recuperación.`,
        });
    }),

    http.post(`${API_BASE_URL}/auth/password-reset/verify`, async ({ request }) => {
        const body = await request.json();

        if (body.code !== '123456') {
            return HttpResponse.json(
                {
                    error: {
                        code: 'invalid_reset_code',
                        message: 'Código inválido o expirado',
                    },
                },
                { status: 400 }
            );
        }

        return HttpResponse.json({
            reset_token: `reset.${body.email}`,
            expires_in: 600,
        });
    }),

    http.post(`${API_BASE_URL}/auth/password-reset/confirm`, async ({ request }) => {
        const body = await request.json();

        if (!String(body.reset_token).startsWith('reset.')) {
            return HttpResponse.json(
                {
                    error: {
                        code: 'invalid_reset_token',
                        message: 'El token de recuperación es inválido o expiró',
                    },
                },
                { status: 400 }
            );
        }

        return HttpResponse.json({ message: 'Contraseña actualizada.' });
    }),

    http.get(`${API_BASE_URL}/users/me`, ({ request }) => {
        const user = userFromRequest(request);

        if (!user) {
            return errorResponse(401, 'UNAUTHORIZED', 'Sesión expirada.');
        }

        return HttpResponse.json(user);
    }),

    http.get(`${API_BASE_URL}/crops`, ({ request }) => {
        const user = userFromRequest(request);

        if (!user) {
            return errorResponse(401, 'UNAUTHORIZED', 'Sesión expirada.');
        }

        return HttpResponse.json(
            crops.filter((crop) => crop.owner_id === user.id)
        );
    }),

    // Catálogo protegido: el formulario de alta elige la variedad por id.
    http.get(`${API_BASE_URL}/crop-types`, ({ request }) => {
        const user = userFromRequest(request);

        if (!user) {
            return errorResponse(401, 'UNAUTHORIZED', 'Sesión expirada.');
        }

        return HttpResponse.json(DEMO_CROP_TYPES);
    }),

    http.post(`${API_BASE_URL}/crops`, async ({ request }) => {
        const user = userFromRequest(request);

        if (!user) {
            return errorResponse(401, 'UNAUTHORIZED', 'Sesión expirada.');
        }

        const body = await request.json();
        const name = String(body?.name ?? '').trim();
        const type = DEMO_CROP_TYPES.find(
            (item) => item.id === body?.crop_type_id
        );

        if (!name || !type) {
            return errorResponse(
                422,
                'VALIDATION_ERROR',
                'Revisa el lote y el tipo de cultivo.'
            );
        }

        const crop = {
            id: crypto.randomUUID(),
            owner_id: user.id,
            farm_id: body.farm_id ?? null,
            crop_type_id: type.id,
            name,
            planted_on: body.planted_on ?? null,
            growth_stage: body.growth_stage ?? null,
            status: 'active',
            latitude: body.latitude,
            longitude: body.longitude,
            created_at: now,
            updated_at: now,
        };

        crops.push(crop);

        return HttpResponse.json(crop, { status: 201 });
    }),

    // Edición de solo los campos del contrato: tipo, estado y etapa.
    http.patch(`${API_BASE_URL}/crops/:id`, async ({ request, params }) => {
        const user = userFromRequest(request);

        if (!user) {
            return errorResponse(401, 'UNAUTHORIZED', 'Sesión expirada.');
        }

        const body = await request.json();
        const editable = ['crop_type_id', 'status', 'growth_stage'];

        if (
            !body ||
            Object.keys(body).length === 0 ||
            Object.keys(body).some((key) => !editable.includes(key))
        ) {
            return errorResponse(
                422,
                'VALIDATION_ERROR',
                'Solo se pueden editar tipo, estado y etapa.'
            );
        }

        const crop = crops.find(
            (item) => item.id === params.id && item.owner_id === user.id
        );

        if (!crop) {
            return errorResponse(404, 'NOT_FOUND', 'Cultivo no encontrado.');
        }

        if (body?.crop_type_id !== undefined) {
            const type = DEMO_CROP_TYPES.find(
                (item) => item.id === body.crop_type_id
            );

            if (!type) {
                return errorResponse(
                    422,
                    'VALIDATION_ERROR',
                    'Tipo de cultivo inválido.'
                );
            }
        }

        Object.assign(crop, {
            ...(body?.crop_type_id !== undefined
                ? { crop_type_id: body.crop_type_id }
                : {}),
            ...(body?.growth_stage !== undefined
                ? { growth_stage: body.growth_stage }
                : {}),
            ...(body?.status !== undefined ? { status: body.status } : {}),
            updated_at: now,
        });

        return HttpResponse.json(crop);
    }),

    // Borrado lógico: el contrato responde 204 y marca el cultivo descartado.
    http.delete(`${API_BASE_URL}/crops/:id`, ({ request, params }) => {
        const user = userFromRequest(request);

        if (!user) {
            return errorResponse(401, 'UNAUTHORIZED', 'Sesión expirada.');
        }

        const crop = crops.find(
            (item) => item.id === params.id && item.owner_id === user.id
        );

        if (!crop) {
            return errorResponse(404, 'NOT_FOUND', 'Cultivo no encontrado.');
        }

        crop.status = 'discarded';
        crop.updated_at = now;

        return new HttpResponse(null, { status: 204 });
    }),

    http.get(`${API_BASE_URL}/agronomists/me`, ({ request }) => {
        const user = userFromRequest(request);

        if (!user) {
            return errorResponse(401, 'UNAUTHORIZED', 'Sesión expirada.');
        }
        if (user.role !== 'agronomist') {
            return errorResponse(404, 'NOT_FOUND', 'Agrónomo no encontrado.');
        }

        return HttpResponse.json({
            ...DEMO_USERS.agronomist,
            profile: {
                user_id: DEMO_USERS.agronomist.id,
                specialty: 'Fitopatología',
                license_number: 'AGR-1234',
                is_available: true,
            },
        });
    }),

    http.patch(`${API_BASE_URL}/agronomists/me`, async ({ request }) => {
        const user = userFromRequest(request);

        if (!user) {
            return errorResponse(401, 'UNAUTHORIZED', 'Sesión expirada.');
        }
        if (user.role !== 'agronomist') {
            return errorResponse(404, 'NOT_FOUND', 'Agrónomo no encontrado.');
        }

        const changes = await request.json();

        return HttpResponse.json({
            ...DEMO_USERS.agronomist,
            profile: {
                user_id: DEMO_USERS.agronomist.id,
                specialty: 'Fitopatología',
                license_number: 'AGR-1234',
                is_available: true,
                ...changes,
            },
        });
    }),

    http.get(`${API_BASE_URL}/agronomists`, ({ request }) => {
        const user = userFromRequest(request);

        if (!user) {
            return errorResponse(401, 'UNAUTHORIZED', 'Sesión expirada.');
        }

        return HttpResponse.json([
            {
                ...DEMO_USERS.agronomist,
                profile: {
                    user_id: DEMO_USERS.agronomist.id,
                    specialty: 'Fitopatología',
                    license_number: 'AGR-1234',
                    is_available: true,
                },
            },
        ]);
    }),

    http.post(`${API_BASE_URL}/diagnosis`, async ({ request }) => {
        const body = await request.json();

        return HttpResponse.json(diagnosisFromImage(body.image));
    }),

    // Diagnóstico persistido: el agricultor ya eligió el cultivo.
    http.post(`${API_BASE_URL}/diagnoses`, async ({ request }) => {
        const form = await request.formData();
        const cropId = String(form.get('crop_id') || '');

        if (!form.get('image') || !cropId) {
            return errorResponse(
                400,
                'BAD_REQUEST',
                'Faltan el cultivo o la imagen.'
            );
        }

        const diagnosis = {
            id: crypto.randomUUID(),
            user_id: userFromRequest(request)?.id ?? DEMO_USERS.farmer.id,
            crop_id: cropId,
            image_path: '/media/diagnoses/2026/01/nuevo.jpg',
            model_version: 'v1.0.0',
            predicted_label: 'cafe_roya',
            pest_id: 1,
            pest_common_name: 'Roya Del Café',
            confidence: 0.8734,
            confidence_percent: 87,
            threshold_used: 0.7,
            low_confidence: false,
            top_k: [{ label: 'cafe_roya', confidence: 0.8734 }],
            consultation_id: null,
            created_at: now,
            treatments: [],
            preventions: [],
        };
        diagnoses = [diagnosis, ...diagnoses];

        return HttpResponse.json(diagnosis, { status: 201 });
    }),

    http.get(`${API_BASE_URL}/diagnoses`, ({ request }) => {
        const cropId = new URL(request.url).searchParams.get('crop_id');
        const rows = cropId
            ? diagnoses.filter((diagnosis) => diagnosis.crop_id === cropId)
            : diagnoses;

        // El historial devuelve `DiagnosisListItem`, no el detalle completo.
        return HttpResponse.json(
            rows.map((diagnosis) => ({
                id: diagnosis.id,
                crop_id: diagnosis.crop_id,
                pest_common_name: diagnosis.pest_common_name,
                confidence_percent: diagnosis.confidence_percent,
                image_url: diagnosis.image_path,
                created_at: diagnosis.created_at,
            }))
        );
    }),

    http.get(`${API_BASE_URL}/diagnoses/:id`, ({ params }) => {
        const diagnosis = diagnoses.find((row) => row.id === params.id);

        return diagnosis
            ? HttpResponse.json(diagnosis)
            : errorResponse(404, 'NOT_FOUND', 'Diagnóstico no encontrado.');
    }),

    // Endpoint directo del modelo ONNX: espera la imagen en el campo `file`.
    http.post(`${API_BASE_URL}/detection/predict`, async ({ request }) => {
        const form = await request.formData();

        if (!form.get('file')) {
            return errorResponse(400, 'BAD_REQUEST', 'Falta el archivo de imagen.');
        }

        return HttpResponse.json({
            label: 'cafe_roya',
            confidence: 0.8734,
            top_k: [
                { label: 'cafe_roya', confidence: 0.8734 },
                { label: 'cafe_sano', confidence: 0.0912 },
            ],
            model_version: 'v1.0.0',
        });
    }),

    http.get(`${API_BASE_URL}/consultations`, ({ request }) => {
        const user = userFromRequest(request);

        if (!user) {
            return errorResponse(401, 'UNAUTHORIZED', 'Sesión expirada.');
        }

        const url = new URL(request.url);
        const status = url.searchParams.get('status');
        const assignedToMe = url.searchParams.get('assigned_to_me') === 'true';
        const sort = url.searchParams.get('sort') ?? 'oldest';
        const limit = Number(url.searchParams.get('limit') ?? '0') || null;
        const offset = Number(url.searchParams.get('offset') ?? '0');

        // Mismo filtrado que el backend: el agrónomo ve lo asignado a él.
        let rows = consultations.filter((consultation) => {
            if (user.role === 'agronomist' && consultation.agronomist_id !== user.id) {
                return false;
            }
            if (user.role === 'farmer' && consultation.requester_id !== user.id) {
                return false;
            }
            if (status && consultation.status !== status) {
                return false;
            }
            if (assignedToMe && consultation.agronomist_id !== user.id) {
                return false;
            }
            return true;
        });

        rows = [...rows].sort((a, b) =>
            sort === 'urgency'
                ? a.model_confidence - b.model_confidence
                : new Date(a.created_at) - new Date(b.created_at)
        );

        const page = rows.slice(offset, limit ? offset + limit : undefined);
        return HttpResponse.json(page);
    }),

    http.post(`${API_BASE_URL}/consultations`, async ({ request }) => {
        const body = await request.json();
        const farmer = userFromRequest(request);

        if (!farmer) {
            return errorResponse(401, 'UNAUTHORIZED', 'Sesión expirada.');
        }

        // Respuesta `Consultation` del contrato (no el list item).
        return HttpResponse.json(
            {
                id: crypto.randomUUID(),
                diagnosis_id: body.diagnosis_id,
                requester_id: farmer.id,
                agronomist_id: DEMO_USERS.agronomist.id,
                status: 'assigned',
                image_path: 'diagnoses/demo.jpg',
                model_label: 'maize_leaf_spot',
                model_confidence: 0.928,
                verified_label: null,
                model_was_correct: null,
                created_at: now,
            },
            { status: 201 }
        );
    }),

    http.get(`${API_BASE_URL}/consultations/:id`, ({ params }) => {
        const consultation = consultations.find((row) => row.id === params.id);

        if (!consultation) {
            return errorResponse(404, 'NOT_FOUND', 'Consulta no encontrada.');
        }

        // `ConsultationDetail`: consulta base + cultivo + diagnóstico anidado.
        return HttpResponse.json({
            ...consultation,
            image_path: consultation.image_url,
            requester_name: DEMO_USERS.farmer.full_name,
            diagnosis: {
                id: crypto.randomUUID(),
                user_id: consultation.requester_id,
                crop_id: null,
                image_path: consultation.image_url,
                model_version: 'v1.0.0',
                predicted_label: consultation.model_label,
                pest_id: null,
                confidence: consultation.model_confidence,
                threshold_used: 0.5,
                low_confidence: consultation.model_confidence < 0.5,
                top_k: [
                    {
                        label: consultation.model_label,
                        confidence: consultation.model_confidence,
                    },
                ],
                consultation_id: consultation.id,
                created_at: consultation.created_at,
                treatments: [],
            },
        });
    }),

    http.patch(`${API_BASE_URL}/consultations/:id`, async ({ params, request }) => {
        const body = await request.json();
        const consultation = consultations.find((row) => row.id === params.id);

        if (!consultation) {
            return errorResponse(404, 'NOT_FOUND', 'Consulta no encontrada.');
        }

        consultation.status = body.status;
        consultation.verified_label = body.verified_label;
        consultation.model_was_correct = body.model_was_correct;

        return HttpResponse.json({
            ...consultation,
            image_path: consultation.image_url,
        });
    }),

    http.get(`${API_BASE_URL}/consultations/:id/messages`, ({ params }) => {
        return HttpResponse.json(
            consultationMessages.filter(
                (message) => message.consultation_id === params.id
            )
        );
    }),

    http.post(`${API_BASE_URL}/consultations/:id/messages`, async ({ params, request }) => {
        const body = await request.json();
        const user = userFromRequest(request);

        if (!user) {
            return errorResponse(401, 'UNAUTHORIZED', 'Sesión expirada.');
        }

        const message = {
            id: crypto.randomUUID(),
            consultation_id: params.id,
            author_id: user.id,
            author_role: user.role === 'farmer' ? 'farmer' : 'agronomist',
            body: body.body,
            created_at: now,
        };
        consultationMessages.push(message);

        return HttpResponse.json(message, { status: 201 });
    }),

    http.get(`${API_BASE_URL}/pests`, () => {
        // Lista sin tratamientos, como `Pest` del contrato.
        return HttpResponse.json(
            pests.map(({ treatments: _treatments, ...pest }) => pest)
        );
    }),

    http.get(`${API_BASE_URL}/pests/:id`, ({ params }) => {
        const pest = pests.find((row) => String(row.id) === params.id);

        if (!pest) {
            return errorResponse(404, 'NOT_FOUND', 'Plaga no encontrada.');
        }

        return HttpResponse.json(pest);
    }),

    http.get(`${API_BASE_URL}/crops/:id`, ({ params }) => {
        return HttpResponse.json({
            id: params.id,
            owner_id: DEMO_USERS.farmer.id,
            farm_id: null,
            crop_type_id: 1,
            name: 'Lote Norte',
            planted_on: '2026-01-01',
            growth_stage: 'vegetativo',
            status: 'active',
            latitude: 14.0723,
            longitude: -87.1921,
        });
    }),

    http.get(`${API_BASE_URL}/subscriptions/me`, ({ request }) => {
        const user = userFromRequest(request);

        if (!user) {
            return errorResponse(401, 'UNAUTHORIZED', 'Sesión expirada.');
        }

        return HttpResponse.json({
            plan: 'basic',
            status: 'active',
            features: {
                basic_diagnosis: true,
                consultations: false,
            },
        });
    }),

    http.post(`${API_BASE_URL}/payments`, async ({ request }) => {
        const body = await request.json();

        return HttpResponse.json(
            {
                ...body,
                id: crypto.randomUUID(),
                status: 'approved',
            },
            { status: 201 }
        );
    }),

    http.get(`${API_BASE_URL}/admin/metrics`, ({ request }) => {
        const user = userFromRequest(request);

        if (!user || user.role !== 'admin') {
            return errorResponse(403, 'FORBIDDEN', 'Acceso solo para administradores.');
        }

        return HttpResponse.json(adminMetrics);
    }),

    http.patch(`${API_BASE_URL}/admin/agronomists/:id`, async ({ request, params }) => {
        const user = userFromRequest(request);

        if (!user || user.role !== 'admin') {
            return errorResponse(403, 'FORBIDDEN', 'Acceso solo para administradores.');
        }

        const index = users.findIndex((candidate) => candidate.id === params.id);

        if (index < 0) {
            return errorResponse(404, 'NOT_FOUND', 'Agrónomo no encontrado.');
        }

        const changes = await request.json();

        return HttpResponse.json({
            ...users[index],
            role: 'agronomist',
            profile: {
                user_id: users[index].id,
                is_available: true,
                ...changes,
            },
        });
    }),

    http.get(`${API_BASE_URL}/admin/users`, ({ request }) => {
        const user = userFromRequest(request);

        if (!user || user.role !== 'admin') {
            return errorResponse(403, 'FORBIDDEN', 'Acceso solo para administradores.');
        }

        return HttpResponse.json(users);
    }),

    http.patch(`${API_BASE_URL}/admin/users/:id`, async ({ request, params }) => {
        const user = userFromRequest(request);

        if (!user || user.role !== 'admin') {
            return errorResponse(403, 'FORBIDDEN', 'Acceso solo para administradores.');
        }

        const body = await request.json();
        const index = users.findIndex((candidate) => candidate.id === params.id);

        if (index < 0) {
            return errorResponse(404, 'NOT_FOUND', 'Usuario no encontrado.');
        }

        users[index] = { ...users[index], is_active: Boolean(body.is_active) };

        return HttpResponse.json(users[index]);
    }),

    http.patch(`${API_BASE_URL}/users/:id/role`, async ({ request, params }) => {
        const user = userFromRequest(request);

        if (!user || user.role !== 'admin') {
            return errorResponse(403, 'FORBIDDEN', 'Acceso solo para administradores.');
        }

        const body = await request.json();
        const index = users.findIndex((candidate) => candidate.id === params.id);

        if (index < 0) {
            return errorResponse(404, 'NOT_FOUND', 'Usuario no encontrado.');
        }

        users[index] = { ...users[index], role: body.role };

        return HttpResponse.json(users[index]);
    }),
];
