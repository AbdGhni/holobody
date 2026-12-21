// Moments clés du rendu, figés par l'horloge interne (indépendant de la vitesse du GPU logiciel).
import { open } from './shot.mjs';
const { browser, page, errors } = await open();
const at = (boot, f = '() => {}') => page.evaluate(`(() => { holobody.clock.boot = ${boot}; holobody.rig.idle = 0; (${f})(); holobody.rig.settle(); })()`);
await at(1.6); await page.waitForTimeout(250); await page.screenshot({ path: 'tests/out/2-assemblage.png' });
await at(6.9); await page.waitForTimeout(250); await page.screenshot({ path: 'tests/out/2-scan.png' });
await at(9.6, '() => { holobody.rig.goal.dist = 1.5; holobody.rig.goal.y = 1.25; holobody.rig.goal.yaw = 0.4 }'); await page.waitForTimeout(400); await page.screenshot({ path: 'tests/out/2-torse.png' });
await at(9.6, '() => { holobody.rig.home(); holobody.body.setExplode(1); holobody.body.explode = 1; holobody.body.select(holobody.body.byId.get("heart")) }'); await page.waitForTimeout(1200); await page.screenshot({ path: 'tests/out/2-eclate-select.png' });
console.log('erreurs', errors); await browser.close();
