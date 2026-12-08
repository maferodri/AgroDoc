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

    await expect(page).toHaveURL(/\/admin$/);
    await expect(
        page.getByText('Panel de administración')
    ).toBeVisible();
    await expect(page.getByTestId('users-list')).toBeVisible();
});

test('un agricultor en /admin es redirigido a su ruta', async ({ page }) => {
    await seedSession(page, users.farmer);
    await page.goto('/admin');

    await expect(page).toHaveURL(/\/agricultor$/);
    await expect(page.getByText('Buenos Días')).toBeVisible();
    await expect(page.getByText('Panel de administración')).toHaveCount(0);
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
    ).toBeDisabled();
});

test('el admin desactiva un usuario con confirmación', async ({ page }) => {
    await login(page, 'admin@agrodoc.com');
    await expect(page.getByText('Panel de administración')).toBeVisible();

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
    await expect(page.getByTestId('users-list')).toBeVisible();

    await page
        .getByRole('button', { name: 'Opciones de Carlos Agrónomo' })
        .click();
    await page.getByRole('menuitem', { name: 'Cambiar Rol' }).click();
    await expect(page.getByTestId('change-role-dialog')).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Agrónomo' })).toHaveAttribute(
        'aria-disabled',
        'true'
    );

    await page.getByRole('radio', { name: 'Administrador' }).click();
    await page.getByRole('button', { name: 'Confirmar Cambio' }).click();

    await expect(page.getByTestId('change-role-dialog')).toHaveCount(0);
    await expect(page.getByText('Administrador', { exact: true })).toHaveCount(2);
});

test('el agrónomo ve la bandeja con imagen, diagnóstico y confianza', async ({
    page,
}) => {
    await login(page, 'agronomo@agrodoc.com');

    await expect(page).toHaveURL(/\/agronomo$/);
    await expect(page.getByText('Bandeja de consultas')).toBeVisible();
    await expect(page.getByText('Mancha foliar del maíz')).toBeVisible();
    await expect(page.getByText('92%')).toBeVisible();
    await expect(
        page.getByRole('img', { name: 'Foto del cultivo de María Agricultora' })
    ).toBeVisible();
});

test('la landing pública presenta AgroDoc y lleva al login', async ({ page }) => {
    await page.goto('/');

    await expect(
        page.getByRole('heading', { name: 'Diagnóstico de plagas para tu cultivo' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Iniciar sesión' }).first().click();

    await expect(page).toHaveURL(/\/login$/);
});
