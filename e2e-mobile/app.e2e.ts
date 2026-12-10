/**
 * Pruebas E2E móviles ejecutadas con Appium sobre un emulador Android.
 * Con `appium:autoWebview: true` los selectores CSS apuntan al WebView de
 * Ionic, reutilizando los mismos `data-testid` que usa Playwright.
 *
 * Las variables globales `describe`, `it`, `$` y `expect` son provistas por
 * el runner de WebdriverIO/Mocha.
 */
describe('EVA - pruebas en emulador Android', () => {
  const email = `appium-${Date.now()}@correo.cl`;

  it('registra un usuario y crea una tarea usando la cámara/GPS disponible', async () => {
    const emailInput = await $('[data-testid="email"] input');
    await emailInput.waitForDisplayed({ timeout: 30000 });
    await emailInput.setValue(email);

    await $('[data-testid="password"] input').setValue('secreta123');
    await $('[data-testid="toggle-mode"]').click();
    await $('[data-testid="confirmar"] input').setValue('secreta123');
    await $('[data-testid="submit"]').click();

    const session = await $('[data-testid="session"]');
    await session.waitForDisplayed({ timeout: 30000 });
    await expect(session).toHaveText(expect.stringContaining(email));

    await $('[data-testid="task-title"] input').setValue('Tarea desde emulador');
    await $('[data-testid="task-description"] textarea').setValue('Prueba Appium U3');
    await $('[data-testid="save-task"]').click();

    const tarea = await $('ion-label*=Tarea desde emulador');
    await tarea.waitForDisplayed({ timeout: 15000 });
  });

  it('cierra la sesión y vuelve al login', async () => {
    await $('[data-testid="logout"]').click();

    const emailInput = await $('[data-testid="email"] input');
    await emailInput.waitForDisplayed({ timeout: 30000 });
  });
});
