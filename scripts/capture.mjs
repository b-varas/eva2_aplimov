import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const outputDir = 'docs/informe-u3/img';
mkdirSync(outputDir, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  locale: 'es-CL',
});
const page = await context.newPage();

async function openLogin() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      await page.goto('http://localhost:4200/login', { waitUntil: 'networkidle' });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw new Error('No se pudo conectar con el servidor de desarrollo.');
}

await openLogin();
await page.waitForSelector('h1');
await page.screenshot({ path: `${outputDir}/login.png` });

const email = `informe-${Date.now()}@correo.cl`;
await page.getByTestId('email').locator('input').fill(email);
await page.getByTestId('password').locator('input').fill('secreta123');
await page.getByTestId('toggle-mode').click();
await page.getByTestId('confirmar').locator('input').fill('secreta123');
await page.getByTestId('submit').click();
await page.waitForURL(/\/home/);

await page.getByTestId('task-title').locator('input').fill('Preparar informe U3');
await page
  .getByTestId('task-description')
  .locator('textarea')
  .fill('Documentar emuladores, depuración y pruebas automatizadas.');
await page.getByTestId('save-task').click();
await page.waitForTimeout(400);

await page.getByTestId('task-title').locator('input').fill('Revisar seguridad');
await page
  .getByTestId('task-description')
  .locator('textarea')
  .fill('Verificar cifrado AES-GCM y autenticación Firebase.');
await page.getByTestId('save-task').click();
await page.waitForTimeout(400);

await page.screenshot({ path: `${outputDir}/home.png` });

await browser.close();
console.log('Capturas generadas en', outputDir);
