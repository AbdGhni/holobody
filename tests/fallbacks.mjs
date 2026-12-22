// Cas d'échec : maillages absents, caméra refusée, caméra absente.
import { open } from './shot.mjs'; import assert from 'node:assert/strict';
await Promise.all([
  (async () => { const { browser, page } = await open('/?factice'); assert.match(await page.textContent('#source'), /factices/); assert.equal(await page.evaluate(() => holobody.body.parts.length), 21); await browser.close(); console.log('ok repli organes factices'); })(),
  (async () => { const { browser, page } = await open('/', { args: ['--use-fake-device-for-media-stream', '--deny-permission-prompts'] }); await page.click('#btn-camera'); await page.waitForSelector('#camera-note.error', { timeout: 20000 }); console.log('ok caméra refusée :', await page.textContent('#camera-note')); await browser.close(); })(),
  (async () => { const { browser, page } = await open('/', { args: ['--use-fake-ui-for-media-stream'] }); await page.click('#btn-camera'); await page.waitForSelector('#camera-note.error', { timeout: 20000 }); console.log('ok caméra absente :', await page.textContent('#camera-note')); await browser.close(); })(),
]);
