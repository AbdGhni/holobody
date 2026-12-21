import test from 'node:test'; import assert from 'node:assert/strict';
import { GestureEngine } from '../../src/gestures.js'; import { hand } from './fake-hand.mjs';
const A = 4 / 3;
function play(eng, seconds, f, t0 = 0, explode = 0) { const out = []; for (let i = 0; i <= seconds * 30; i++) { const t = t0 + i / 30, e = eng.update(f(i / 30 / seconds), t, explode); if (e.explode !== null) explode = e.explode; out.push(e); } return out; }
const sum = (l, k) => l.reduce((a, e) => a + (e.rotate?.[k] ?? 0), 0);

test('pincer et glisser à droite fait tourner à droite', () => {
  const r = play(new GestureEngine(A), 1, (p) => [hand(.4 + p * .5, .6, { pose: 'pinch' })]);
  assert.equal(r.at(-1).mode, 'rotate'); assert.ok(sum(r, 'dx') > 1, String(sum(r, 'dx'))); assert.ok(Math.abs(sum(r, 'dy')) < .05);
});
test('saisir ne fait pas sauter la rotation', () => {
  const e = new GestureEngine(A); play(e, .5, () => [hand(.3, .6)]);
  const r = play(e, .3, () => [hand(.9, .3, { pose: 'pinch' })], .55); assert.ok(Math.abs(sum(r, 'dx')) < .25, String(sum(r, 'dx')));
});
test('écarter deux mains ouvertes éclate, les rapprocher referme', () => {
  const e = new GestureEngine(A), f = (d) => [hand(.66 - d, .6), hand(.66 + d, .6)];
  const r = play(e, 1.5, (p) => f(.2 + p * .32)); assert.equal(r.at(-1).mode, 'spread'); assert.ok(r.at(-1).explode > .85, String(r.at(-1).explode));
  const b = play(e, 1.5, (p) => f(.52 - p * .34), 1.55, r.at(-1).explode); assert.ok(b.at(-1).explode < .1, String(b.at(-1).explode));
});
test('pointer donne un curseur, puis un seul clic après maintien', () => {
  const e = new GestureEngine(A); let clicks = 0, last;
  for (let i = 0; i < 90; i++) { last = e.update([hand(.66, .8, { pose: 'point' })], i / 30); if (e.dwell('heart', i / 30).click) clicks++; }
  assert.equal(last.mode, 'point'); assert.ok(last.cursor.x > 0 && last.cursor.x < 1); assert.equal(clicks, 1);
});
test('deux pincements zooment', () => {
  const r = play(new GestureEngine(A), 1, (p) => [hand(.5 - p * .2, .6, { pose: 'pinch' }), hand(.9 + p * .2, .6, { pose: 'pinch' })]);
  assert.equal(r.at(-1).mode, 'zoom'); assert.ok(r.reduce((a, e) => a * (e.zoom ?? 1), 1) < .75);
});
test('un poing fermé ne déclenche rien', () => assert.equal(play(new GestureEngine(A), 1, () => [hand(.6, .6, { pose: 'fist' })]).at(-1).mode, 'none'));
test('une perte de suivi de 100 ms ne coupe pas la rotation', () => {
  const e = new GestureEngine(A); play(e, .5, () => [hand(.5, .6, { pose: 'pinch' })]);
  const lost = play(e, .1, () => [], .53); assert.equal(lost.at(-1).mode, 'rotate');
  assert.equal(play(e, .5, () => [], .66).at(-1).mode, 'none');
});
