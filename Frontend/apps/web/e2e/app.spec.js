/**
 * Documento: pruebas E2E web de login por rol, guard de rutas y panel admin.
 * El backend se intercepta con Playwright: no se llama a servicios reales.
 */
import { expect, test } from '@playwright/test';
import { mockApi, seedSession, users } from './fixtures.js';

test.beforeEach(async ({ page }) => {
    await mockApi(page);
});

async function login(page, email, password = 'AgroDoc123') {
    await page.goto('/login');
    await page.getByLabel('Correo Electrónico').fill(email);
    await page.getByRole('textbox', { name: 'Contraseña' }).fill(password);
    await page.getByRole('button', { name: 'Iniciar Sesión' }).click();
}

test('el admin inicia sesión y aterriza en el dashboard', async ({ page }) => {
    await login(page, 'admin@agrodoc.com');

    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(page.getByText('Panel de control', { exact: true })).toBeVisible();
    await expect(page.getByText('DIAGNÓSTICOS', { exact: true })).toBeVisible();
    await expect(
        page.getByText('PRECISIÓN DEL MODELO', { exact: true })
    ).toBeVisible();

    await page.getByRole('tab', { name: 'Usuarios' }).click();

    await expect(page).toHaveURL(/\/admin\/users$/);
    await expect(page.getByTestId('users-list')).toBeVisible();
});

test('un agricultor en /admin es redirigido a su ruta', async ({ page }) => {
    await seedSession(page, users.farmer);
    await page.goto('/admin');

    await expect(page).toHaveURL(/\/agricultor$/);
    await expect(page.getByText('Buenos Días')).toBeVisible();
    await expect(page.getByText('Resumen Reciente')).toBeVisible();
    await expect(page.getByText('Consejo del Día')).toBeVisible();
    await expect(page.getByText('Panel de control')).toHaveCount(0);
});

test('el agricultor ve sus cultivos y navega desde la barra lateral', async ({
    page,
}) => {
    await seedSession(page, users.farmer);
    await page.goto('/agricultor');

    await page.getByRole('tab', { name: 'Cultivos' }).click();

    await expect(page).toHaveURL(/\/agricultor\/cultivos$/);
    await expect(page.getByText('Mis Cultivos')).toBeVisible();
    await expect(page.getByText('Maíz Amarillo')).toBeVisible();
    await expect(page.getByText('Tomates')).toBeVisible();
    await expect(
        page.getByRole('button', { name: 'Nuevo Lote' })
    ).toBeEnabled();
});

test('el agricultor registra un cultivo y abre su detalle', async ({
    page,
}) => {
    await seedSession(page, users.farmer);
    await page.context().grantPermissions(['geolocation']);
    await page.context().setGeolocation({
        latitude: 14.0833,
        longitude: -86.5833,
    });
    await page.goto('/agricultor/cultivos');

    await page.getByRole('button', { name: 'Nuevo Lote' }).click();
    await expect(page).toHaveURL(/\/agricultor\/cultivos\/nuevo$/);

    await page.getByPlaceholder('Ej. Lote Norte 05').fill('Lote Sur 12');
    await page.getByRole('button', { name: 'Tipo De Cultivo' }).click();
    await page.getByRole('button', { name: 'Café' }).click();
    await page.getByRole('button', { name: 'Obtener Ubicación Actual' }).click();
    await expect(page.getByText('14.0833° N, 86.5833° W')).toBeVisible();

    // La fecha futura bloquea el guardado y muestra el motivo.
    await page.getByPlaceholder('MM/DD/YYYY').fill('12312999');
    await expect(page.getByText('La fecha no puede ser futura.')).toBeVisible();
    await expect(
        page.getByRole('button', { name: 'Guardar Cultivo' })
    ).toBeDisabled();
    await page.getByPlaceholder('MM/DD/YYYY').fill('');

    await page.getByPlaceholder('Ej. Floración').fill('Floración');
    await page.getByRole('button', { name: 'Guardar Cultivo' }).click();

    await expect(page.getByTestId('crop-saved-dialog')).toBeVisible();
    await expect(page.getByText('Cultivo Guardado')).toBeVisible();

    await page.getByRole('button', { name: 'Ver Detalles Del Cultivo' }).click();

    await expect(page).toHaveURL(/\/agricultor\/cultivos\/7777/);
    await expect(page.getByText('Detalles de Cultivo')).toBeVisible();
    await expect(page.getByText('Lote Sur 12')).toBeVisible();
    await expect(page.getByText('Café')).toBeVisible();
    await expect(page.getByText('Etapa: Floración')).toBeVisible();
});

test('el agricultor consulta su historial de diagnósticos sin cámara', async ({
    page,
}) => {
    await seedSession(page, users.farmer);
    await page.goto('/agricultor');

    await page.getByRole('tab', { name: 'Historial' }).click();

    await expect(page).toHaveURL(/\/agricultor\/historial$/);
    await expect(page.getByTestId('diagnoses-list')).toBeVisible();
    await expect(page.getByText('Mancha Foliar Del Maíz')).toBeVisible();
    await expect(page.getByText('Roya Del Café')).toBeVisible();
    await expect(page.getByText('Confianza')).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Diagnosticar' })).toHaveCount(0);

    await page.getByText('Mancha Foliar Del Maíz').click();

    await expect(page).toHaveURL(/\/agricultor\/historial\/dddddddd/);
    await expect(
        page.getByAltText('Foto del cultivo diagnosticado')
    ).toBeVisible();
    await expect(page.getByText('Aplicación de fungicida')).toBeVisible();

    // El detalle solo tiene el regreso de la barra superior.
    await expect(
        page.getByRole('button', { name: 'Volver al historial' })
    ).toHaveCount(0);

    await page.getByRole('button', { name: 'Regresar' }).click();
    await expect(page).toHaveURL(/\/agricultor\/historial$/);

    // Desde el historial general el regreso lleva al inicio del portal.
    await page.getByRole('button', { name: 'Regresar' }).click();
    await expect(page).toHaveURL(/\/agricultor$/);
});

test('el agricultor abre su perfil desde el avatar de la topbar', async ({
    page,
}) => {
    await seedSession(page, users.farmer);
    await page.goto('/agricultor');

    await page.getByRole('button', { name: 'Mi perfil' }).click();

    await expect(page).toHaveURL(/\/agricultor\/perfil$/);
    await expect(page.getByTestId('farmer-profile')).toBeVisible();

    // El contenido de la página entra con la animación de subida del layout.
    const animationName = await page
        .getByTestId('page-transition')
        .evaluate((node) => getComputedStyle(node).animationName);
    expect(animationName).not.toBe('none');
    await expect(page.getByText('María Agricultora')).toBeVisible();
    await expect(page.getByText('agricultor@agrodoc.com')).toBeVisible();

    // El regreso de la topbar vuelve al inicio del portal.
    await page.getByRole('button', { name: 'Regresar' }).click();
    await expect(page).toHaveURL(/\/agricultor$/);

    // El perfil permite cerrar la sesión con confirmación.
    await page.getByRole('button', { name: 'Mi perfil' }).click();
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await page
        .getByTestId('confirm-dialog')
        .getByRole('button', { name: 'Cerrar sesión' })
        .click();
    await expect(page).toHaveURL(/\/login$/);
});

test('el navbar del agricultor responde al clic con una animación', async ({
    page,
}) => {
    await seedSession(page, users.farmer);
    await page.goto('/agricultor');

    const tab = page.getByRole('tab', { name: 'Cultivos' });
    const transition = await tab.evaluate((node) => {
        const styles = getComputedStyle(node);
        return {
            property: styles.transitionProperty,
            duration: styles.transitionDuration,
        };
    });

    // La transición CSS existe y al pulsar el elemento se encoge.
    expect(transition.property).toContain('transform');
    expect(transition.duration).not.toBe('0s');

    const box = await tab.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect
        .poll(() => tab.evaluate((node) => getComputedStyle(node).transform))
        .not.toBe('none');
    await page.mouse.up();
});

test('el agricultor abre el historial de un cultivo y su diagnóstico', async ({
    page,
}) => {
    await seedSession(page, users.farmer);
    await page.goto('/agricultor/cultivos');

    await page.getByRole('button', { name: 'Ver Maíz Amarillo' }).click();
    await expect(page.getByText('Detalles de Cultivo')).toBeVisible();

    await page.getByRole('button', { name: 'Historial de diagnósticos' }).click();
    await expect(page).toHaveURL(
        /\/agricultor\/cultivos\/88888888-8888-4888-8888-888888888888\/historial$/
    );
    await expect(page.getByText('Diagnósticos · Maíz Amarillo')).toBeVisible();
    await expect(page.getByText('Mancha Foliar Del Maíz')).toBeVisible();
    await expect(page.getByText('Roya Del Café')).toHaveCount(0);

    await page.getByText('Mancha Foliar Del Maíz').click();
    await expect(page).toHaveURL(
        /\/agricultor\/cultivos\/88888888-8888-4888-8888-888888888888\/historial\/dddddddd/
    );
    await expect(
        page.getByAltText('Foto del cultivo diagnosticado')
    ).toBeVisible();
    await expect(page.getByText('Aplicación de fungicida')).toBeVisible();

    // El detalle vuelve al historial del cultivo, no al general.
    await page.getByRole('button', { name: 'Regresar' }).click();
    await expect(page).toHaveURL(
        /\/agricultor\/cultivos\/88888888-8888-4888-8888-888888888888\/historial$/
    );

    // La barra superior del historial filtrado vuelve al detalle del cultivo.
    await page.getByRole('button', { name: 'Regresar' }).click();
    await expect(page).toHaveURL(
        /\/agricultor\/cultivos\/88888888-8888-4888-8888-888888888888$/
    );
});

test('el agricultor edita un cultivo y confirma los cambios', async ({
    page,
}) => {
    await seedSession(page, users.farmer);
    await page.goto('/agricultor/cultivos');

    await page.getByRole('button', { name: 'Ver Maíz Amarillo' }).click();
    await expect(page.getByText('Detalles de Cultivo')).toBeVisible();

    await page.getByRole('button', { name: 'Editar Información' }).click();
    await expect(page).toHaveURL(/\/agricultor\/cultivos\/8888.*\/editar$/);
    await expect(page.getByText('Editar Cultivo')).toBeVisible();
    await expect(
        page.getByText('La Ubicación No Se Puede Editar')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Tipo De Cultivo' }).click();
    await page.getByRole('button', { name: 'Frijol' }).click();
    await page.getByPlaceholder('Ej. Floración').fill('Maduración');
    await page.getByRole('button', { name: 'Guardar Cambios' }).click();

    await expect(page.getByTestId('crop-saved-dialog')).toBeVisible();
    await expect(page.getByText('Cultivo Actualizado')).toBeVisible();
    await expect(
        page.getByTestId('crop-saved-dialog').getByText('Maíz Amarillo')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Ver Detalles Del Cultivo' }).click();

    await expect(page).toHaveURL(
        /\/agricultor\/cultivos\/88888888-8888-4888-8888-888888888888$/
    );
    await expect(page.getByTestId('crop-saved-dialog')).toHaveCount(0);
    await expect(page.getByText('Maíz Amarillo')).toBeVisible();
    await expect(page.getByText('Frijol')).toBeVisible();
    await expect(page.getByText('Etapa: Maduración')).toBeVisible();
});

test('el admin desactiva un usuario con confirmación', async ({ page }) => {
    await login(page, 'admin@agrodoc.com');
    await page.goto('/admin/users');
    await expect(page.getByTestId('users-list')).toBeVisible();

    await page
        .getByRole('button', { name: 'Opciones de María Agricultora' })
        .click();
    await page.getByRole('menuitem', { name: 'Desactivar Acceso' }).click();
    await expect(page.getByTestId('confirm-dialog')).toBeVisible();
    await expect(
        page.getByText('Desactivar a María Agricultora')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Confirmar' }).click();

    await expect(
        page.getByTestId('users-list').getByText('INACTIVO')
    ).toBeVisible();
});

test('el admin cambia el rol de un usuario', async ({ page }) => {
    await login(page, 'admin@agrodoc.com');
    await page.goto('/admin/users');
    await expect(page.getByTestId('users-list')).toBeVisible();

    await page
        .getByRole('button', { name: 'Opciones de Carlos Agrónomo' })
        .click();
    await page.getByRole('menuitem', { name: 'Cambiar Rol' }).click();
    await expect(page.getByTestId('change-role-dialog')).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Agrónomo' })).not.toHaveAttribute(
        'aria-disabled',
        'true'
    );

    await page.getByRole('radio', { name: 'Administrador' }).click();
    await page.getByRole('button', { name: 'Confirmar Cambio' }).click();

    await expect(page.getByTestId('change-role-dialog')).toHaveCount(0);
    await expect(page.getByText('Administrador', { exact: true })).toHaveCount(2);
});

test('al promover a agrónomo se abre el perfil opcional', async ({ page }) => {
    await login(page, 'admin@agrodoc.com');
    await page.goto('/admin/users');
    await expect(page.getByTestId('users-list')).toBeVisible();

    await page
        .getByRole('button', { name: 'Opciones de María Agricultora' })
        .click();
    await page.getByRole('menuitem', { name: 'Cambiar Rol' }).click();
    await page.getByRole('radio', { name: 'Agrónomo' }).click();
    await page.getByRole('button', { name: 'Confirmar Cambio' }).click();

    await expect(
        page.getByTestId('agronomist-profile-dialog')
    ).toBeVisible();

    await page.getByLabel('Especialidad').fill('Fitopatología');
    await page.getByLabel('Número de colegiación').fill('AGR-1234');
    await page.getByRole('button', { name: 'Guardar perfil' }).click();

    await expect(
        page.getByTestId('agronomist-profile-dialog')
    ).toHaveCount(0);
});

test('el agrónomo navega bandeja, historial y perfil', async ({ page }) => {
    await login(page, 'agronomo@agrodoc.com');

    await expect(page).toHaveURL(/\/agronomo\/bandeja$/);
    await expect(page.getByText('Bandeja de consultas')).toBeVisible();
    await expect(page.getByText('Maize Leaf Spot')).toBeVisible();
    await expect(page.getByText('Confianza 93%')).toBeVisible();
    await expect(
        page.getByRole('img', { name: 'Foto del cultivo' })
    ).toBeVisible();

    // La barra lateral cambia entre consultas e historial.
    await page.getByRole('tab', { name: 'Historial' }).click();
    await expect(page).toHaveURL(/\/agronomo\/historial$/);
    await expect(page.getByText('Historial de consultas')).toBeVisible();

    await page.getByRole('tab', { name: 'Consultas' }).click();
    await expect(page).toHaveURL(/\/agronomo\/bandeja$/);

    // El detalle se abre por URL y la topbar regresa a la bandeja.
    await page
        .getByRole('button', { name: 'Consulta Maize Leaf Spot' })
        .click();
    await expect(page).toHaveURL(/\/agronomo\/bandeja\/66666666/);
    await expect(page.getByTestId('consultation-detail')).toBeVisible();
    await page.getByRole('button', { name: 'Regresar' }).click();
    await expect(page).toHaveURL(/\/agronomo\/bandeja$/);

    // El avatar de la topbar abre el perfil del agrónomo.
    await page.getByRole('button', { name: 'Mi perfil' }).click();
    await expect(page).toHaveURL(/\/agronomo\/perfil$/);
    await expect(page.getByText('Mi perfil')).toBeVisible();
    await expect(page.getByLabel('Especialidad')).toHaveValue('Fitopatología');
});

test('la landing pública presenta AgroDoc y lleva al login', async ({ page }) => {
    await page.goto('/');

    await expect(
        page.getByRole('heading', { name: 'Diagnóstico de plagas para tu cultivo' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Iniciar sesión' }).first().click();

    await expect(page).toHaveURL(/\/login$/);
});

test.describe('pantallas pequeñas', () => {
    // Altura reducida: el formulario no cabe y debe desplazarse por dentro.
    test.use({ viewport: { width: 1024, height: 560 } });

    const forms = [
        {
            path: '/agricultor/cultivos/nuevo',
            save: 'Guardar Cultivo',
            field: 'Ej. Lote Norte 05',
        },
        {
            path: '/agricultor/cultivos/88888888-8888-4888-8888-888888888888/editar',
            save: 'Guardar Cambios',
            field: 'Ej. Floración',
        },
    ];

    for (const form of forms) {
        test(`mantiene visible «${form.save}» mientras se desplaza`, async ({
            page,
        }) => {
            await seedSession(page, users.farmer);
            await page.goto(form.path);

            const save = page.getByRole('button', { name: form.save });
            await expect(save).toBeVisible();

            const before = await save.boundingBox();
            expect(before).not.toBeNull();
            expect(before.y).toBeGreaterThanOrEqual(0);
            expect(before.y + before.height).toBeLessThanOrEqual(560);

            const field = page.getByPlaceholder(form.field);
            const fieldBefore = await field.boundingBox();

            // Desplaza el cuerpo central; el pie de acciones no debe moverse.
            await page.mouse.move(520, 300);
            await page.mouse.wheel(0, 900);

            await expect(save).toBeVisible();
            const after = await save.boundingBox();
            expect(after.y).toBeGreaterThanOrEqual(0);
            expect(after.y + after.height).toBeLessThanOrEqual(560);
            expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1);

            const fieldAfter = await field.boundingBox();
            expect(fieldAfter.y).toBeLessThan(fieldBefore.y);
        });
    }
});
