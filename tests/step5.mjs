// Panneau : contenu, curseur de coupe, bornes, organe factice, clavier, mobile.
import { open } from './shot.mjs'; import assert from 'node:assert/strict';
const { browser, page, errors } = await open();
await page.evaluate(() => { holobody.clock.boot = 9.6; });
const read = () => page.evaluate(() => ({ nom: document.querySelector('#panel h2').textContent, vol: document.querySelector('#panel-volume').textContent, note: document.querySelector('#panel-note').textContent, pos: document.querySelector('#slice-pos').textContent, coupe: !document.querySelector('#slice').hidden, ouvert: document.querySelector('#panel').classList.contains('open') }));
await page.selectOption('#organ-list', 'heart'); await page.waitForTimeout(1500); let r = await read(); console.log(r); assert.equal(r.nom, 'Cœur'); assert.ok(r.coupe);
// la coupe contient-elle bien l'organe, à chaque hauteur du curseur ?
const cov = await page.evaluate(async () => { const { panel, body } = holobody, s = panel.slices, out = {}; for (const g of body.groups.values()) { const q = g.parts.some((p) => p.ml) && s.range(g.parts); if (!q) continue; let hit = 0; for (let i = q[0]; i <= q[1]; i++) hit += (await s.draw(i, g.id, g.color)).count > 0; out[g.id] = `${hit}/${q[1] - q[0] + 1}`; } return out; });
console.log('coupes contenant l\'organe', JSON.stringify(cov)); assert.ok(Object.values(cov).every((v) => +v.split('/')[0] >= 1));
await page.selectOption('#organ-list', 'lung_right'); await page.waitForTimeout(400); const p0 = (await read()).pos; await page.focus('#slice-range'); for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(1200); assert.notEqual((await read()).pos, p0); await page.screenshot({ path: 'tests/out/5-poumon.png' });
await page.selectOption('#organ-list', 'kidney_left'); await page.waitForTimeout(1200); r = await read(); console.log(r); assert.equal(r.coupe, false); assert.match(r.note, /factice/); await page.screenshot({ path: 'tests/out/5-rein.png' });
await page.keyboard.press('Escape'); await page.waitForTimeout(300); assert.equal((await read()).ouvert, false);
// clic réel sur le cœur projeté à l'écran
await page.click('#btn-reset'); await page.waitForTimeout(1500);
const xy = await page.evaluate(() => { const { body, rig } = holobody; rig.autoSpin = false; rig.settle(); const c = body.worldCenter(body.groups.get('liver')); c.y += 0.045; c.x -= 0.03; c.project(rig.camera); return [(c.x + 1) / 2 * innerWidth, (1 - c.y) / 2 * innerHeight]; });
await page.mouse.click(...xy); await page.waitForTimeout(1200); r = await read(); console.log('clic ->', r.nom); assert.equal(r.nom, 'Foie');
await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(1500); await page.screenshot({ path: 'tests/out/5-mobile.png' });
console.log('erreurs', errors); await browser.close();
