// Coût CPU par image, appels de dessin, visée. Le GPU est logiciel ici : la cadence n'est PAS représentative.
import { open } from './shot.mjs';
const { browser, page, errors } = await open('/?stats', { viewport: { width: 640, height: 360 } }); await page.waitForTimeout(6000);
console.log(await page.evaluate(() => {
  const { body, rig } = holobody, cam = rig.camera, N = 300; const time = (f) => { const t = performance.now(); for (let i = 0; i < N; i++) f(i); return +((performance.now() - t) / N).toFixed(3); };
  return { ecran: document.querySelector('#stats').textContent, 'logique ms/image': time(() => { rig.update(0.0001); body.update(0.0001); }), 'visée ms': time((i) => body.pick({ x: Math.sin(i) * .2, y: Math.cos(i * 1.7) * .7 }, cam)), echelle: holobody.quality.scale };
}), errors); await browser.close();
