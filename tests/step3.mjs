// Vraie chaîne getUserMedia -> MediaPipe -> gestes, avec une webcam SIMULÉE (photos animées).
import { open } from './shot.mjs'; import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('./out/hands/', import.meta.url));
async function run(name, ms) {
  const { browser, page, errors } = await open('/?delegate=CPU', { viewport: { width: 1100, height: 620 }, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${dir}${name}.mjpeg`] });
  await page.evaluate(() => { holobody.clock.boot = 9.6; const f = holobody.onHands; window.log = []; });
  await page.click('#btn-camera'); await page.waitForFunction(() => holobody.cam.active || document.querySelector('#camera-note.error'), null, { timeout: 60000 });
  const modes = {}; let maxE = 0, sel = null; const end = Date.now() + ms;
  while (Date.now() < end) { const s = await page.evaluate(() => ({ m: holobody.hand.ev?.mode, n: holobody.hand.ev?.hands.length, e: holobody.body.explodeGoal, s: holobody.body.selected?.id })); modes[`${s.m}/${s.n}`] = (modes[`${s.m}/${s.n}`] ?? 0) + 1; if (s.e > maxE) { maxE = s.e; if (s.e > .6) await page.screenshot({ path: `tests/out/3-${name}.png` }); } if (s.s && !sel) { sel = s.s; await page.screenshot({ path: `tests/out/3-${name}.png` }); } await page.waitForTimeout(120); }
  if (!sel && maxE <= .6) await page.screenshot({ path: `tests/out/3-${name}.png` });
  console.log(name, modes, 'éclatement max', maxE.toFixed(2), 'sélection', sel, await page.evaluate(() => ({ ms: Math.round(holobody.cam.stats.ms), n: holobody.cam.stats.n, note: document.querySelector('#camera-note').textContent })), errors.filter((e) => !e.startsWith('INFO')));
  await browser.close();
}
await Promise.all([run('spread', 13000), run('point', 9000)]);
