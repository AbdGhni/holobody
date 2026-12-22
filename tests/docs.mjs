// Captures du README (2x).
import { open } from './shot.mjs'; import { mkdirSync } from 'node:fs'; mkdirSync('docs', { recursive: true });
const { browser, page, errors } = await open('/', { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
await page.evaluate(() => { document.body.classList.add('clean'); holobody.quality.min = 1; holobody.quality.scale = 1; holobody.renderer.setAnimationLoop(null); holobody.rig.autoSpin = false; });
const go = async (f, n) => { await page.evaluate(async (f) => { const h = holobody; (0, eval)(f)(h.rig, h.body); await new Promise((r) => setTimeout(r, 600)); for (let i = 0; i < 200; i++) { h.clock.boot = 9.4; h.step(1 / 30, i === 199); } }, f); await page.screenshot({ path: `tests/out/doc-${n}.png` }); };
await go('(r) => { r.goal.yaw = .35; r.goal.dist = 2.3; r.goal.y = 1.2 }', 'corps');
await go('(r, b) => { r.home(); r.goal.yaw = .3; b.setExplode(1) }', 'eclate');
await go('(r, b) => { b.setExplode(0); r.home(); b.select(b.groups.get("heart")) }', 'coeur');
await go('(r, b) => { b.select(b.groups.get("arm_left")) }', 'bras');
console.log(errors); await browser.close();
