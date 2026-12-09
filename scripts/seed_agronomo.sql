-- Seed de demostración para el portal del agrónomo (bandeja, detalle, historial).
--
-- Requisito: migraciones aplicadas (crea `pests`, `crop_types`, etc.).
-- Lo aplica `./scripts/backend.sh` automáticamente; también se puede correr a mano:
--   docker compose -f infra/docker-compose.yml --env-file .env exec -T postgres \
--     psql -U agrodoc -d agrodoc_db -v ON_ERROR_STOP=1 < scripts/seed_agronomo.sql
--
-- Usuarios demo (contraseña de los tres: Demo1234):
--   admin@demo.com       -> admin
--   agricultor@demo.com  -> farmer
--   agronomo@demo.com    -> agronomist (disponible, con perfil)
--
-- Crea casos en TODOS los estados para ver cada pantalla:
--   - assigned  (3): en la bandeja, con prioridad alta/media/baja según confianza
--   - answered  (1): ya respondida por el agrónomo, pendiente de cerrar
--   - closed    (2): en el historial, con `verified_label`
--   - open      (1): sin agrónomo, sin asignar (no aparece en la bandeja del agrónomo)
--
-- Ids: deben ser UUID válidos (versión 4, variante 8/9/a/b) porque el frontend
-- valida `user.id` y demás con `z.uuid()`. Por eso el tercer grupo es `4xxx` y
-- el cuarto es `8xxx` (no `0000`, que no es una versión UUID válida).
--
-- Idempotente: usa ids fijos y ON CONFLICT, se puede reejecutar sin duplicar.

BEGIN;

-- Repara ids demo creados por versiones anteriores del seed, que no cumplían
-- RFC 9562 (versión/variante 0) y el frontend rechaza con `z.uuid()`.
-- Los ids viejos cambian a los actuales; las filas hijas con FK real se
-- eliminan primero porque las constraints no son diferibles.
CREATE TEMP TABLE _demo_user_id_fix (old_id uuid PRIMARY KEY, new_id uuid NOT NULL)
ON COMMIT DROP;

INSERT INTO _demo_user_id_fix (old_id, new_id) VALUES
    ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001'),
    ('bbbbbbbb-0000-0000-0000-000000000002', 'bbbbbbbb-0000-4000-8000-000000000002'),
    ('cccccccc-0000-0000-0000-000000000003', 'cccccccc-0000-4000-8000-000000000003');

DELETE FROM agronomist_profiles p USING _demo_user_id_fix f WHERE p.user_id = f.old_id;
DELETE FROM refresh_tokens r USING _demo_user_id_fix f WHERE r.user_id = f.old_id;
DELETE FROM password_reset_codes c USING _demo_user_id_fix f WHERE c.user_id = f.old_id;
DELETE FROM device_tokens d USING _demo_user_id_fix f WHERE d.user_id = f.old_id;

-- Refs lógicas a users.id (no tienen FK).
UPDATE consultations c SET requester_id = f.new_id
FROM _demo_user_id_fix f WHERE c.requester_id = f.old_id;
UPDATE consultations c SET agronomist_id = f.new_id
FROM _demo_user_id_fix f WHERE c.agronomist_id = f.old_id;
UPDATE consultation_messages m SET author_id = f.new_id
FROM _demo_user_id_fix f WHERE m.author_id = f.old_id;
UPDATE farms fa SET owner_id = f.new_id
FROM _demo_user_id_fix f WHERE fa.owner_id = f.old_id;
UPDATE crops cr SET owner_id = f.new_id
FROM _demo_user_id_fix f WHERE cr.owner_id = f.old_id;
UPDATE diagnoses d SET user_id = f.new_id
FROM _demo_user_id_fix f WHERE d.user_id = f.old_id;

UPDATE users u SET id = f.new_id
FROM _demo_user_id_fix f
WHERE u.id = f.old_id
  AND NOT EXISTS (SELECT 1 FROM users existing WHERE existing.id = f.new_id);

-- Catálogo de cultivos (la migración crea la tabla pero no la siembra).
INSERT INTO crop_types (code, name_es, scientific_name) VALUES
    ('coffee', 'Café', 'Coffea arabica'),
    ('bean', 'Frijol', 'Phaseolus vulgaris'),
    ('maize', 'Maíz', 'Zea mays')
ON CONFLICT (code) DO NOTHING;

-- Usuarios demo.
INSERT INTO users (id, email, password_hash, full_name, role, is_active) VALUES
    (
        'aaaaaaaa-0000-4000-8000-000000000001',
        'admin@demo.com',
        '$argon2id$v=19$m=65536,t=3,p=4$hXFBzlOjrdceBOH0FImcqQ$HmdO/3HvcgNhpb1HETU6BWxkMXIXIaJnbFw6GCHGKDk',
        'Admin Demo',
        'admin',
        true
    ),
    (
        'bbbbbbbb-0000-4000-8000-000000000002',
        'agricultor@demo.com',
        '$argon2id$v=19$m=65536,t=3,p=4$hXFBzlOjrdceBOH0FImcqQ$HmdO/3HvcgNhpb1HETU6BWxkMXIXIaJnbFw6GCHGKDk',
        'María Agricultora',
        'farmer',
        true
    ),
    (
        'cccccccc-0000-4000-8000-000000000003',
        'agronomo@demo.com',
        '$argon2id$v=19$m=65536,t=3,p=4$hXFBzlOjrdceBOH0FImcqQ$HmdO/3HvcgNhpb1HETU6BWxkMXIXIaJnbFw6GCHGKDk',
        'Carlos Agrónomo',
        'agronomist',
        true
    )
ON CONFLICT (id) DO NOTHING;
-- Por si el usuario ya existía con otro id: asegura el rol/contraseña demo.
UPDATE users SET role = 'agronomist', is_active = true WHERE email = 'agronomo@demo.com';
UPDATE users SET role = 'farmer', is_active = true WHERE email = 'agricultor@demo.com';

-- Perfil del agrónomo: disponible y con especialidad/licencia visibles en "Mi perfil".
INSERT INTO agronomist_profiles (user_id, specialty, license_number, is_available)
SELECT id, 'Fitopatología del café', 'AGR-DEMO-001', true
FROM users WHERE email = 'agronomo@demo.com'
ON CONFLICT (user_id) DO UPDATE
    SET specialty = EXCLUDED.specialty,
        license_number = EXCLUDED.license_number,
        is_available = true;

-- Finca y dos lotes del agricultor (Café y Maíz).
INSERT INTO farms (id, owner_id, name, department, municipality, area_hectares)
SELECT
    'dddddddd-0000-4000-8000-000000000004',
    u.id,
    'Finca La Esperanza',
    'Cortés',
    'San Pedro Sula',
    5.00
FROM users u WHERE u.email = 'agricultor@demo.com'
ON CONFLICT (id) DO NOTHING;

INSERT INTO crops (id, owner_id, farm_id, crop_type_id, name, planted_on, growth_stage, status, latitude, longitude)
SELECT 'eeeeeeee-0000-4000-8000-000000000005', u.id, 'dddddddd-0000-4000-8000-000000000004',
       ct.id, 'Lote Norte', DATE '2026-06-01', 'floración', 'active', 15.504000, -88.025000
FROM users u, crop_types ct
WHERE u.email = 'agricultor@demo.com' AND ct.code = 'coffee'
ON CONFLICT (id) DO NOTHING;

INSERT INTO crops (id, owner_id, farm_id, crop_type_id, name, planted_on, growth_stage, status, latitude, longitude)
SELECT 'eeeeeeee-0000-4000-8000-000000000006', u.id, 'dddddddd-0000-4000-8000-000000000004',
       ct.id, 'Lote Sur', DATE '2026-05-15', 'vegetativo', 'active', 15.501000, -88.020000
FROM users u, crop_types ct
WHERE u.email = 'agricultor@demo.com' AND ct.code = 'maize'
ON CONFLICT (id) DO NOTHING;

-- Imagen de ejemplo en formato data URI para que las tarjetas muestren una foto
-- real (el backend no sirve estáticos; `imageSource` del front acepta data:).
CREATE TEMP TABLE _img AS
SELECT 'data:image/svg+xml;base64,' || encode(
    convert_to(
        '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240">'
        || '<rect width="320" height="240" fill="#2f6b3a"/>'
        || '<ellipse cx="130" cy="105" rx="70" ry="38" fill="#4c9a52"/>'
        || '<ellipse cx="200" cy="140" rx="60" ry="32" fill="#3f8345"/>'
        || '<circle cx="120" cy="95" r="9" fill="#b58123"/>'
        || '<circle cx="160" cy="120" r="7" fill="#b58123"/>'
        || '<circle cx="205" cy="135" r="8" fill="#8f6418"/>'
        || '</svg>', 'UTF8'), 'base64') AS uri;

-- Diagnósticos. Uno por consulta; el label/confianza define la urgencia.
INSERT INTO diagnoses (id, user_id, crop_id, image_path, model_version, predicted_label, pest_id, confidence, threshold_used, top_k)
SELECT d.id, u.id, d.crop_id, img.uri, 'demo-v1', p.model_label, p.id,
       d.confidence, 0.7000,
       jsonb_build_array(jsonb_build_object('label', p.model_label, 'confidence', d.confidence))
FROM (VALUES
    ('f0000001-0000-4000-8000-000000000001'::uuid, 'eeeeeeee-0000-4000-8000-000000000005'::uuid, 'cafe_roya',       0.4200::numeric),
    ('f0000002-0000-4000-8000-000000000002'::uuid, 'eeeeeeee-0000-4000-8000-000000000005'::uuid, 'cafe_cercospora', 0.6300::numeric),
    ('f0000003-0000-4000-8000-000000000003'::uuid, 'eeeeeeee-0000-4000-8000-000000000006'::uuid, 'maiz_cogollero',  0.8800::numeric),
    ('f0000004-0000-4000-8000-000000000004'::uuid, 'eeeeeeee-0000-4000-8000-000000000005'::uuid, 'cafe_minador',    0.5100::numeric),
    ('f0000005-0000-4000-8000-000000000005'::uuid, 'eeeeeeee-0000-4000-8000-000000000006'::uuid, 'maiz_cogollero',  0.3900::numeric),
    ('f0000006-0000-4000-8000-000000000006'::uuid, 'eeeeeeee-0000-4000-8000-000000000005'::uuid, 'cafe_phoma',      0.9200::numeric),
    ('f0000007-0000-4000-8000-000000000007'::uuid, 'eeeeeeee-0000-4000-8000-000000000005'::uuid, 'cafe_roya',       0.4700::numeric)
) AS d(id, crop_id, label, confidence)
JOIN users u ON u.email = 'agricultor@demo.com'
JOIN pests p ON p.model_label = d.label
CROSS JOIN _img img
ON CONFLICT (id) DO NOTHING;

-- Consultas: 3 assigned, 1 answered, 2 closed, 1 open (sin agronomo).
INSERT INTO consultations (id, diagnosis_id, requester_id, agronomist_id, status, image_path, model_label, model_confidence, verified_label, model_was_correct, created_at)
SELECT c.id, c.diagnosis_id, u.id,
       CASE WHEN c.status = 'open' THEN NULL ELSE ag.id END,
       c.status, d.image_path, d.predicted_label, d.confidence,
       c.verified_label, c.model_was_correct, c.created_at
FROM (VALUES
    ('c0000001-0000-4000-8000-000000000001'::uuid, 'f0000001-0000-4000-8000-000000000001'::uuid, 'assigned'::text, NULL,             NULL, now() - interval '2 hours'),
    ('c0000002-0000-4000-8000-000000000002'::uuid, 'f0000002-0000-4000-8000-000000000002'::uuid, 'assigned',       NULL,             NULL, now() - interval '5 hours'),
    ('c0000003-0000-4000-8000-000000000003'::uuid, 'f0000003-0000-4000-8000-000000000003'::uuid, 'assigned',       NULL,             NULL, now() - interval '1 day'),
    ('c0000004-0000-4000-8000-000000000004'::uuid, 'f0000004-0000-4000-8000-000000000004'::uuid, 'answered',       'cafe_minador',   true, now() - interval '2 days'),
    ('c0000005-0000-4000-8000-000000000005'::uuid, 'f0000005-0000-4000-8000-000000000005'::uuid, 'closed',         'maiz_cogollero', true, now() - interval '5 days'),
    ('c0000006-0000-4000-8000-000000000006'::uuid, 'f0000006-0000-4000-8000-000000000006'::uuid, 'closed',         'cafe_phoma',     false, now() - interval '8 days'),
    ('c0000007-0000-4000-8000-000000000007'::uuid, 'f0000007-0000-4000-8000-000000000007'::uuid, 'open',           NULL,             NULL, now() - interval '30 minutes')
) AS c(id, diagnosis_id, status, verified_label, model_was_correct, created_at)
JOIN users u ON u.email = 'agricultor@demo.com'
JOIN users ag ON ag.email = 'agronomo@demo.com'
JOIN diagnoses d ON d.id = c.diagnosis_id
ON CONFLICT (id) DO NOTHING;

-- Vínculo inverso diagnóstico -> consulta.
UPDATE diagnoses d
SET consultation_id = c.id
FROM consultations c
WHERE c.diagnosis_id = d.id AND d.consultation_id IS NULL;

-- Conversación: duda del agricultor y respuesta del agrónomo donde aplique.
INSERT INTO consultation_messages (id, consultation_id, author_id, author_role, body, created_at)
SELECT m.id, m.consultation_id, usr.id, m.role, m.body, m.created_at
FROM (VALUES
    ('a0000001-0000-4000-8000-000000000001'::uuid, 'c0000001-0000-4000-8000-000000000001'::uuid, 'agricultor@demo.com', 'farmer',
     'Vi manchas amarillas con polvo naranja en el envés de las hojas del Lote Norte. ¿Qué puedo aplicar?', now() - interval '1 hour 50 minutes'),
    ('a0000002-0000-4000-8000-000000000002'::uuid, 'c0000002-0000-4000-8000-000000000002'::uuid, 'agricultor@demo.com', 'farmer',
     'Aparecieron manchas circulares oscuras en varias plantas. ¿Es grave?', now() - interval '4 hours 40 minutes'),
    ('a0000003-0000-4000-8000-000000000003'::uuid, 'c0000003-0000-4000-8000-000000000003'::uuid, 'agricultor@demo.com', 'farmer',
     'En el Lote Sur el maíz tiene hojas con lesiones alargadas. ¿Cómo lo controlo?', now() - interval '23 hours'),
    ('a0000004-0000-4000-8000-000000000004'::uuid, 'c0000004-0000-4000-8000-000000000004'::uuid, 'agricultor@demo.com', 'farmer',
     'Las hojas del café tienen galerías plateadas. ¿Qué insecticida uso?', now() - interval '2 days 1 hour'),
    ('a0000005-0000-4000-8000-000000000005'::uuid, 'c0000004-0000-4000-8000-000000000004'::uuid, 'agronomo@demo.com', 'agronomist',
     'Es el minador de la hoja. Aplica aceite agrícola al follaje y revisa los brotes nuevos cada semana; evita exceso de sombra.', now() - interval '1 day 22 hours'),
    ('a0000006-0000-4000-8000-000000000006'::uuid, 'c0000005-0000-4000-8000-000000000005'::uuid, 'agricultor@demo.com', 'farmer',
     'Manchas en el maíz, le adjunto la foto.', now() - interval '5 days'),
    ('a0000007-0000-4000-8000-000000000007'::uuid, 'c0000005-0000-4000-8000-000000000005'::uuid, 'agronomo@demo.com', 'agronomist',
     'Confirma mancha foliar del maíz. Rotar cultivo y aplicar fungicida con cobre.', now() - interval '4 days 23 hours'),
    ('a0000008-0000-4000-8000-000000000008'::uuid, 'c0000006-0000-4000-8000-000000000006'::uuid, 'agronomo@demo.com', 'agronomist',
     'Corrijo el diagnóstico: es Phoma, no roya. Poda las ramas afectadas y mejora el drenaje.', now() - interval '7 days 23 hours')
) AS m(id, consultation_id, email, role, body, created_at)
JOIN users usr ON usr.email = m.email
ON CONFLICT (id) DO NOTHING;

COMMIT;

-- Resumen.
SELECT email, role FROM users WHERE email LIKE '%@demo.com' ORDER BY role;
SELECT status, count(*) FROM consultations
WHERE requester_id = (SELECT id FROM users WHERE email = 'agricultor@demo.com')
GROUP BY status ORDER BY status;
