/**
 * Pravi public/og.png i ikone iz scripts/og/og.ts.
 * Potrebno: npm i -D playwright-core i Chromium (CHROME_PATH ili instaliran Chrome).
 *   npm run assets
 */
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const server = await createServer({ server: { port: 5199 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1400, height: 3000 }, deviceScaleFactor: 1 });
await page.goto('http://localhost:5199/scripts/og/index.html');
await page.waitForSelector('body[data-ready]');
await page.waitForTimeout(400);
const shots = [
  ['#og', 'public/og.png', false],
  ['#favicon-32', 'public/icons/favicon-32.png', true],
  ['#apple-touch-icon', 'public/icons/apple-touch-icon.png', false],
  ['#icon-192', 'public/icons/icon-192.png', false],
  ['#icon-512', 'public/icons/icon-512.png', false],
  ['#icon-maskable-512', 'public/icons/icon-maskable-512.png', false],
];
for (const [sel, path, transparent] of shots) {
  await page.locator(sel).screenshot({ path, omitBackground: transparent });
  console.log('✓', path);
}
await browser.close();
await server.close();
