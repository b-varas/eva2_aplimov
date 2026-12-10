import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const htmlPath = resolve('docs/informe-u3/informe.html');
const pdfPath = resolve('docs/EVU3_VARAS_BRAYAN.pdf');

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
await page.emulateMedia({ media: 'print' });

await page.pdf({
  path: pdfPath,
  format: 'A4',
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: '<div></div>',
  footerTemplate:
    '<div style="width:100%;font-family:Arial,sans-serif;font-size:8pt;color:#666;padding:0 20mm;text-align:right;">Página <span class="pageNumber"></span> de <span class="totalPages"></span></div>',
  margin: { top: '16mm', right: '18mm', bottom: '16mm', left: '18mm' },
});

await browser.close();
console.log('PDF generado en', pdfPath);
