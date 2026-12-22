// Vérifie la démo de 20 s : 8 instants, en avançant l'horloge à pas fixe (indépendant du GPU).
import { open } from './shot.mjs';
const { browser, page, errors } = await open('/', { viewport: { width: 1280, height: 720 } });
await page.evaluate(() => { document.body.classList.add('clean'); holobody.renderer.setAnimationLoop(null); holobody.quality.min = 1; holobody.tour.start(); window.T = 0; });
for (const s of [1.6, 3.6, 5.6, 8.2, 10.6, 13, 15.6, 18.2]) {
  await page.evaluate(async (s) => { const { step, renderer } = holobody; while (T < s) { step(1 / 30, T + 1 / 30 >= s); T += 1 / 30; } }, s);
  await page.waitForTimeout(500); await page.evaluate(() => holobody.step(0.001, true)); await page.screenshot({ path: `tests/out/t-${String(s).padStart(4, '0')}.png` });
}
console.log('erreurs', errors); await browser.close();
