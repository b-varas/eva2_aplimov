import { expect, test } from '@playwright/test';

test.describe('Autenticación y gestión de tareas', () => {
  test('redirige al login cuando no hay sesión', async ({ page }) => {
    await page.goto('/');

    await page.waitForURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Mis Tareas' })).toBeVisible();
  });

  test('valida que la contraseña tenga al menos 6 caracteres', async ({ page }) => {
    await page.goto('/login');

    await page.getByTestId('email').locator('input').fill('alumno@correo.cl');
    await page.getByTestId('password').locator('input').fill('123');
    await page.getByTestId('submit').click();

    await expect(page.getByTestId('login-error')).toContainText('al menos 6 caracteres');
  });

  test('registra usuario, crea una tarea y cierra sesión', async ({ page }) => {
    const email = `e2e-${Date.now()}@correo.cl`;

    await page.goto('/login');
    await page.getByTestId('email').locator('input').fill(email);
    await page.getByTestId('password').locator('input').fill('secreta123');
    await page.getByTestId('toggle-mode').click();
    await page.getByTestId('confirmar').locator('input').fill('secreta123');
    await page.getByTestId('submit').click();

    await page.waitForURL(/\/home/);
    await expect(page.getByTestId('session')).toContainText(email);

    await page.getByTestId('task-title').locator('input').fill('Tarea E2E');
    await page.getByTestId('task-description').locator('textarea').fill('Creada por Playwright');
    await page.getByTestId('save-task').click();

    await expect(page.getByText('Tarea E2E')).toBeVisible();

    await page.getByTestId('logout').click();
    await page.waitForURL(/\/login/);
  });
});
