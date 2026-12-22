import { open } from './shot.mjs';
const { browser, page, errors } = await open();
const go = async (f, n, ms = 500) => { await page.evaluate(`(() => { const { rig, body, clock } = holobody; clock.boot = 9.6; (${f})(rig, body, clock); body.explode = body.explodeGoal; rig.settle(); rig.idle = 0; })()`); await page.waitForTimeout(ms); await page.evaluate(() => holobody.rig.settle()); await page.waitForTimeout(250); await page.screenshot({ path: `tests/out/4-${n}.png` }); };
console.log(await page.evaluate(() => ({ source: document.querySelector('#source').textContent, pieces: holobody.body.parts.length, tris: holobody.body.parts.reduce((a, p) => a + p.mesh.geometry.index.count / 3, 0) })));
await go('(r) => { r.goal.yaw = 0 }', 'face');
await go('(r) => { r.goal.dist = 1.7; r.goal.y = 1.3; r.goal.yaw = .5 }', 'torse');
await go('(r, b) => { r.home(); b.setExplode(1) }', 'eclate', 900);
await go('(r, b) => { r.home(); b.setExplode(0); b.select(b.groups.get("liver")); }', 'foie', 1500);
console.log('erreurs', errors); await browser.close();
