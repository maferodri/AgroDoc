-- Datos de prueba para consultations (HU1 bandeja / HU3 consulta manual).
--
-- Requisito: migraciones aplicadas.
--   ./scripts/migrate.sh
--
-- Ejecutar este archivo:
--   docker compose -f infra/docker-compose.yml --env-file .env exec -T postgres \
--     psql -U agrodoc -d agrodoc_db < scripts/test_consultations.sql
--
-- Usuarios creados (contraseña para los tres: Demo1234):
--   admin@demo.com       -> admin
--   agricultor@demo.com  -> farmer
--   agronomo@demo.com    -> agronomist (disponible)
--
-- La consulta queda asignada al agrónomo con un mensaje inicial del agricultor.
-- Es idempotente: se puede volver a ejecutar sin duplicar datos.

BEGIN;

-- Catálogo de cultivos (la migración crea la tabla pero no la siembra).
INSERT INTO crop_types (code, name_es, scientific_name) VALUES
    ('coffee', 'Café', 'Coffea arabica'),
    ('bean', 'Frijol', 'Phaseolus vulgaris'),
    ('maize', 'Maíz', 'Zea mays')
ON CONFLICT (code) DO NOTHING;

-- Usuarios demo.
INSERT INTO users (id, email, password_hash, full_name, role, is_active) VALUES
    (
        'aaaaaaaa-0000-0000-0000-000000000001',
        'admin@demo.com',
        '$argon2id$v=19$m=65536,t=3,p=4$hXFBzlOjrdceBOH0FImcqQ$HmdO/3HvcgNhpb1HETU6BWxkMXIXIaJnbFw6GCHGKDk',
        'Admin Demo',
        'admin',
        true
    ),
    (
        'bbbbbbbb-0000-0000-0000-000000000002',
        'agricultor@demo.com',
        '$argon2id$v=19$m=65536,t=3,p=4$hXFBzlOjrdceBOH0FImcqQ$HmdO/3HvcgNhpb1HETU6BWxkMXIXIaJnbFw6GCHGKDk',
        'Agricultor Demo',
        'farmer',
        true
    ),
    (
        'cccccccc-0000-0000-0000-000000000003',
        'agronomo@demo.com',
        '$argon2id$v=19$m=65536,t=3,p=4$hXFBzlOjrdceBOH0FImcqQ$HmdO/3HvcgNhpb1HETU6BWxkMXIXIaJnbFw6GCHGKDk',
        'Agrónomo Demo',
        'agronomist',
        true
    )
ON CONFLICT DO NOTHING;

-- Perfil del agrónomo: disponible para que la autoasignación lo elija.
INSERT INTO agronomist_profiles (user_id, specialty, license_number, is_available) VALUES
    (
        'cccccccc-0000-0000-0000-000000000003',
        'Fitopatología',
        'AGR-001',
        true
    )
ON CONFLICT DO NOTHING;

-- Finca y cultivo del agricultor.
INSERT INTO farms (id, owner_id, name, department, municipality, area_hectares) VALUES
    (
        'dddddddd-0000-0000-0000-000000000004',
        'bbbbbbbb-0000-0000-0000-000000000002',
        'Finca Demo',
        'Cortés',
        'San Pedro Sula',
        2.50
    )
ON CONFLICT DO NOTHING;

INSERT INTO crops (
    id, owner_id, farm_id, crop_type_id, name, planted_on, growth_stage,
    status, latitude, longitude
)
SELECT
    'eeeeeeee-0000-0000-0000-000000000005',
    'bbbbbbbb-0000-0000-0000-000000000002',
    'dddddddd-0000-0000-0000-000000000004',
    ct.id,
    'Lote Norte',
    DATE '2026-06-01',
    'floración',
    'active',
    15.504000,
    -88.025000
FROM crop_types ct
WHERE ct.code = 'coffee'
ON CONFLICT DO NOTHING;

-- Diagnóstico con roya del café y baja confianza (para que se vea urgente).
INSERT INTO diagnoses (
    id, user_id, crop_id, image_path, model_version, predicted_label,
    pest_id, confidence, threshold_used, top_k
)
SELECT
    'ffffffff-0000-0000-0000-000000000006',
    'bbbbbbbb-0000-0000-0000-000000000002',
    'eeeeeeee-0000-0000-0000-000000000005',
    'diagnoses/demo.jpg',
    'demo-v1',
    p.model_label,
    p.id,
    0.4200,
    0.7000,
    '[{"label": "cafe_roya", "confidence": 0.42}]'::jsonb
FROM pests p
WHERE p.code = 'cafe_roya'
ON CONFLICT DO NOTHING;

-- Consulta asignada al agrónomo.
INSERT INTO consultations (
    id, diagnosis_id, requester_id, agronomist_id, status,
    image_path, model_label, model_confidence
)
SELECT
    '99999999-0000-0000-0000-000000000007',
    d.id,
    d.user_id,
    'cccccccc-0000-0000-0000-000000000003',
    'assigned',
    d.image_path,
    d.predicted_label,
    d.confidence
FROM diagnoses d
WHERE d.id = 'ffffffff-0000-0000-0000-000000000006'
ON CONFLICT DO NOTHING;

-- Vínculo inverso diagnóstico -> consulta (usa el id real de la consulta).
UPDATE diagnoses d
SET consultation_id = c.id
FROM consultations c
WHERE c.diagnosis_id = d.id
  AND d.id = 'ffffffff-0000-0000-0000-000000000006';

-- Mensaje inicial del agricultor.
INSERT INTO consultation_messages (
    id, consultation_id, author_id, author_role, body
) VALUES (
    '88888888-0000-0000-0000-000000000008',
    '99999999-0000-0000-0000-000000000007',
    'bbbbbbbb-0000-0000-0000-000000000002',
    'farmer',
    'Vi manchas amarillas en las hojas del lote. ¿Qué puedo aplicar?'
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Datos extra para ver la bandeja con variedad (idempotente).
-- ---------------------------------------------------------------------------

-- Más cultivos para que las consultas muestren distinto tipo y lote.
INSERT INTO crops (
    id, owner_id, farm_id, crop_type_id, name, planted_on, growth_stage,
    status, latitude, longitude
)
SELECT
    'eeeeeeee-0000-0000-0000-000000000020',
    'bbbbbbbb-0000-0000-0000-000000000002',
    'dddddddd-0000-0000-0000-000000000004',
    ct.id,
    'Lote Sur',
    DATE '2026-05-10',
    'vegetativo',
    'active',
    15.510000,
    -88.010000
FROM crop_types ct
WHERE ct.code = 'maize'
ON CONFLICT DO NOTHING;

INSERT INTO crops (
    id, owner_id, farm_id, crop_type_id, name, planted_on, growth_stage,
    status, latitude, longitude
)
SELECT
    'eeeeeeee-0000-0000-0000-000000000021',
    'bbbbbbbb-0000-0000-0000-000000000002',
    'dddddddd-0000-0000-0000-000000000004',
    ct.id,
    'Lote Este',
    DATE '2026-06-20',
    'floración',
    'active',
    15.498000,
    -88.040000
FROM crop_types ct
WHERE ct.code = 'bean'
ON CONFLICT DO NOTHING;

-- Diagnósticos: baja, media y alta confianza, en cultivos distintos.
INSERT INTO diagnoses (
    id, user_id, crop_id, image_path, model_version, predicted_label,
    pest_id, confidence, threshold_used, top_k
)
SELECT
    'ffffffff-0000-0000-0000-000000000010',
    'bbbbbbbb-0000-0000-0000-000000000002',
    'eeeeeeee-0000-0000-0000-000000000020',
    'diagnoses/demo-maiz.jpg',
    'demo-v1',
    p.model_label,
    p.id,
    0.3100,
    0.7000,
    '[{"label": "maiz_cogollero", "confidence": 0.31}]'::jsonb
FROM pests p
WHERE p.code = 'maiz_cogollero'
ON CONFLICT DO NOTHING;

INSERT INTO diagnoses (
    id, user_id, crop_id, image_path, model_version, predicted_label,
    pest_id, confidence, threshold_used, top_k
)
SELECT
    'ffffffff-0000-0000-0000-000000000011',
    'bbbbbbbb-0000-0000-0000-000000000002',
    'eeeeeeee-0000-0000-0000-000000000021',
    'diagnoses/demo-frijol.jpg',
    'demo-v1',
    p.model_label,
    p.id,
    0.6300,
    0.7000,
    '[{"label": "frijol_roya", "confidence": 0.63}]'::jsonb
FROM pests p
WHERE p.code = 'frijol_roya'
ON CONFLICT DO NOTHING;

INSERT INTO diagnoses (
    id, user_id, crop_id, image_path, model_version, predicted_label,
    pest_id, confidence, threshold_used, top_k
)
SELECT
    'ffffffff-0000-0000-0000-000000000012',
    'bbbbbbbb-0000-0000-0000-000000000002',
    'eeeeeeee-0000-0000-0000-000000000005',
    'diagnoses/demo-cafe.jpg',
    'demo-v1',
    p.model_label,
    p.id,
    0.8800,
    0.7000,
    '[{"label": "cafe_roya", "confidence": 0.88}]'::jsonb
FROM pests p
WHERE p.code = 'cafe_roya'
ON CONFLICT DO NOTHING;

-- Consultas asignadas al agrónomo (aparecen en la bandeja).
INSERT INTO consultations (
    id, diagnosis_id, requester_id, agronomist_id, status,
    image_path, model_label, model_confidence
)
SELECT
    '99999999-0000-0000-0000-000000000010',
    d.id,
    d.user_id,
    'cccccccc-0000-0000-0000-000000000003',
    'assigned',
    d.image_path,
    d.predicted_label,
    d.confidence
FROM diagnoses d
WHERE d.id = 'ffffffff-0000-0000-0000-000000000010'
ON CONFLICT DO NOTHING;

INSERT INTO consultations (
    id, diagnosis_id, requester_id, agronomist_id, status,
    image_path, model_label, model_confidence
)
SELECT
    '99999999-0000-0000-0000-000000000011',
    d.id,
    d.user_id,
    'cccccccc-0000-0000-0000-000000000003',
    'assigned',
    d.image_path,
    d.predicted_label,
    d.confidence
FROM diagnoses d
WHERE d.id = 'ffffffff-0000-0000-0000-000000000011'
ON CONFLICT DO NOTHING;

-- Consulta ya resuelta: aparece en el historial del agrónomo.
INSERT INTO consultations (
    id, diagnosis_id, requester_id, agronomist_id, status,
    image_path, model_label, model_confidence, verified_label, model_was_correct
)
SELECT
    '99999999-0000-0000-0000-000000000012',
    d.id,
    d.user_id,
    'cccccccc-0000-0000-0000-000000000003',
    'closed',
    d.image_path,
    d.predicted_label,
    d.confidence,
    'cafe_roya',
    true
FROM diagnoses d
WHERE d.id = 'ffffffff-0000-0000-0000-000000000012'
ON CONFLICT DO NOTHING;

-- Vínculo inverso diagnóstico -> consulta de los casos nuevos.
UPDATE diagnoses d
SET consultation_id = c.id
FROM consultations c
WHERE c.diagnosis_id = d.id
  AND d.id IN (
      'ffffffff-0000-0000-0000-000000000010',
      'ffffffff-0000-0000-0000-000000000011',
      'ffffffff-0000-0000-0000-000000000012'
  );

-- Mensajes: cada caso con su conversación inicial.
INSERT INTO consultation_messages (
    id, consultation_id, author_id, author_role, body
) VALUES
    (
        '88888888-0000-0000-0000-000000000010',
        '99999999-0000-0000-0000-000000000010',
        'bbbbbbbb-0000-0000-0000-000000000002',
        'farmer',
        'El maíz del lote sur tiene larvas en el cogollo. ¿Qué recomienda?'
    ),
    (
        '88888888-0000-0000-0000-000000000011',
        '99999999-0000-0000-0000-000000000011',
        'bbbbbbbb-0000-0000-0000-000000000002',
        'farmer',
        'Aparecieron manchas rojizas en las hojas del frijol.'
    ),
    (
        '88888888-0000-0000-0000-000000000012',
        '99999999-0000-0000-0000-000000000012',
        'bbbbbbbb-0000-0000-0000-000000000002',
        'farmer',
        'La roya ya está en varias matas del lote norte.'
    ),
    (
        '88888888-0000-0000-0000-000000000013',
        '99999999-0000-0000-0000-000000000012',
        'cccccccc-0000-0000-0000-000000000003',
        'agronomist',
        'Aplica fungicida a base de cobre y retira las hojas afectadas.'
    )
ON CONFLICT (id) DO NOTHING;

COMMIT;

-- Resumen de lo creado.
SELECT id, email, role FROM users WHERE email LIKE '%@demo.com' ORDER BY role;
SELECT id, status, model_confidence, verified_label
FROM consultations
WHERE agronomist_id = 'cccccccc-0000-0000-0000-000000000003'
ORDER BY created_at;
