// Outil commun : ouvre l'app dans Chromium (WebGL logiciel) et prend des captures.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/')('playwright');
export async function open(path = '/', { args = [], viewport = { width: 1440, height: 810 }, ...ctx } = {}) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...args] });
  const context = await browser.newContext({ viewport, ...ctx });
  const page = await context.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto((process.env.BASE ?? 'http://localhost:5173') + path);
  await page.waitForFunction(() => window.holobody, null, { timeout: 30000 });
  await page.evaluate(() => holobody.ready);
  return { browser, page, errors };
}
