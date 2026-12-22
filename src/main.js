import '@fontsource-variable/saira';
import '@fontsource-variable/martian-mono';
import './style.css';
import * as THREE from 'three';
import { Rig } from './rig.js';
import { Body } from './body.js';
import { buildPlaceholders } from './placeholders.js';
import { attachMouse } from './mouse.js';
import { shared } from './holo.js';
import { makeStage, makeSurfaceParticles, makeDust, pixel } from './effects.js';
import { makePost } from './post.js';
import { GestureEngine } from './gestures.js';
import { HandCamera } from './camera.js';
import { HandsView } from './hands-view.js';
import { loadBody } from './load-body.js';
import { Slices, makeSlicePlane } from './slices.js';
import { Panel } from './panel.js';
import { Tour } from './tour.js';
import { Quality } from './quality.js';

const clock = { t: 0, boot: 0 };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.querySelector('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 30);
const post = makePost(renderer, scene, camera);

const pivot = new THREE.Group(); const stage = makeStage(); scene.add(stage, makeDust(900), pivot);
const $ = (q) => document.querySelector(q);
const body = new Body(); pivot.add(body.root);
const rig = new Rig(camera, pivot); rig.autoSpin = !calm;
let surface, slicePlane;

const panel = new Panel($('#panel'), { onClose: () => { body.select(null); canvas.focus(); }, onSlice: () => { slicePlane.userData.tex.needsUpdate = true; } });
const list = $('#organ-list');
list.onchange = () => body.select(body.groups.get(list.value));
body.onSelect = (g) => {
  panel.open(g); list.value = g?.id ?? ''; rig.idle = 0;
  if (g) { const c = body.worldCenter(g); rig.focus(c.y, Math.min(rig.goal.dist, Math.max(1.25, Math.min(3.2, g.span * 3.4)))); rig.goal.pitch = Math.max(rig.goal.pitch, 0.24); }
};
function setBody(defs) {
  body.load(defs);
  if (surface) { pivot.remove(surface); surface.geometry.dispose(); surface.material.dispose(); }
  surface = makeSurfaceParticles(body.byId.get('skin').geometry, 11000); pivot.add(surface);
  list.length = 1;
  for (const g of [...body.groups.values()].filter((g) => g.system !== 'peau').sort((x, y) => x.name.localeCompare(y.name, 'fr'))) list.add(new Option(g.name, g.id));
}
// Vrais maillages si possible, organes factices sinon.
const ready = (async () => {
  try {
    if (new URLSearchParams(location.search).has('factice')) throw new Error('mode factice demandé');
    const { meta, defs } = await loadBody(); setBody(defs);
    const slices = new Slices(meta); panel.setSlices(slices); slicePlane = makeSlicePlane(slices); pivot.add(slicePlane);
    $('#source').textContent = 'Scanner réel : Visible Human Project, NLM (CC BY 4.0)';
  } catch (e) { console.info('HoloBody : organes factices,', e.message); setBody(buildPlaceholders()); $('#source').textContent = 'Organes factices : maillages du scanner non chargés'; }
  clock.boot = calm ? 9 : 0;
})();
attachMouse(canvas, { rig, body, camera });
const btn = $('#btn-explode');
btn.onclick = () => body.setExplode(body.explodeGoal < 0.5 ? 1 : 0);
$('#btn-reset').onclick = () => { body.select(null); body.setExplode(0); rig.home(); };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return body.select(null);
  if (/INPUT|SELECT|BUTTON/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return;
  const act = { ArrowLeft: () => rig.rotate(-0.12, 0), ArrowRight: () => rig.rotate(0.12, 0), ArrowUp: () => rig.zoom(0.92), ArrowDown: () => rig.zoom(1.08), e: () => btn.click(), r: () => $('#btn-reset').click(), d: () => $('#btn-tour').click(), a: () => { clock.boot = 0; }, h: () => document.body.classList.toggle('clean') }[e.key];
  if (act) { act(); e.preventDefault(); }
});

// --- Gestes ---
const engine = new GestureEngine(); const handsView = new HandsView($('#hands'));
const LABEL = { rotate: 'Rotation', zoom: 'Zoom', spread: 'Éclatement', point: 'Visée', none: '' };
const hand = { ev: null, cursor: null, p: 0, at: 0 };
function onHands(hands, t) {
  engine.aspect = cam.aspect;
  const ev = engine.update(hands, t, body.explodeGoal); hand.ev = ev; hand.at = performance.now();
  rig.held = ev.mode === 'rotate' || rig.mouse;
  if (ev.rotate) rig.rotate(ev.rotate.dx, ev.rotate.dy);
  if (ev.zoom) rig.zoom(ev.zoom);
  if (ev.explode !== null) { body.setExplode(ev.explode); rig.idle = 0; }
  if (ev.cursor) {
    hand.cursor = ev.cursor; rig.idle = 0; rig.vel *= 0.5;
    body.hovered = body.pick(new THREE.Vector2(ev.cursor.x * 2 - 1, 1 - ev.cursor.y * 2), camera);
    // viser le vide désélectionne
    const d = engine.dwell(body.hovered === body.selected ? null : body.hovered?.id ?? 'vide', t); hand.p = d.p;
    if (d.click) body.select(body.hovered);
  } else if (ev.mode !== 'point') { if (hand.cursor) body.hovered = null; hand.cursor = null; hand.p = 0; }
  $('#gesture-now').textContent = ev.mode === 'spread' ? `Éclatement ${Math.round(body.explodeGoal * 100)} %` : LABEL[ev.mode];
  document.querySelectorAll('#gesture-help li').forEach((li) => li.classList.toggle('on', li.dataset.mode === ev.mode));
}
const cam = new HandCamera(onHands);
const camBtn = $('#btn-camera'), note = $('#camera-note'), noteText = note.textContent;
const say = (text, error = false) => { note.textContent = text; note.classList.toggle('error', error); };
const camOff = () => { camBtn.textContent = 'Piloter à la main'; camBtn.setAttribute('aria-pressed', false); onHands([], performance.now() / 1000 + 1); hand.ev = null; hand.cursor = null; rig.held = false; $('#gesture-now').textContent = ''; };
camBtn.onclick = async () => {
  if (cam.active) { cam.stop(); camOff(); return say(noteText); }
  camBtn.disabled = true; say('Chargement du suivi des mains…');
  try { await cam.start((m) => { camOff(); say(m, true); }); camBtn.textContent = 'Arrêter la caméra'; camBtn.setAttribute('aria-pressed', true); say(noteText); }
  catch (e) { say(e.message, true); }
  camBtn.disabled = false;
};

// Qualité adaptative : si le GPU ne suit pas, on baisse la résolution interne par paliers.
const quality = new Quality(() => resize());
function resize() {
  const pr = Math.min(devicePixelRatio, 2) * quality.scale;
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); post.resize(innerWidth, innerHeight, pr);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); pixel.value = innerHeight * pr / 2;
  handsView.resize(innerWidth, innerHeight, pr);
}
addEventListener('resize', resize); resize();

const tour = new Tour({ rig, body, clock });
$('#btn-tour').onclick = () => (tour.active ? tour.stop() : tour.start());
canvas.addEventListener('pointerdown', () => tour.stop());
let shift = 0, shiftY = 0;
// Le corps s'assemble des pieds à la tête, puis un scan passe toutes les 9 s.
let last = performance.now();
renderer.setAnimationLoop((t) => {
  quality.sample(t - last);
  const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; step(dt, true);
});
function step(dt, draw) {
  clock.t += dt; clock.boot += dt;
  const b = Math.min(1, clock.boot / 3.4);
  shared.uTime.value = clock.t;
  shared.uReveal.value = b < 1 ? -0.1 + 2.15 * b * b * (3 - 2 * b) : 9;
  const s = calm ? 9 : ((clock.boot + 4) % 9) / 4.2; shared.uScan.value = b < 1 || s > 1 || body.selected ? -9 : 2.0 - 2.1 * (0.5 - 0.5 * Math.cos(Math.PI * s));
  shared.uExplode.value = body.explode; shared.uCalm.value += ((body.selected ? 1 : 0) - shared.uCalm.value) * (1 - Math.exp(-dt * 5)); stage.userData.sheet.position.y = shared.uScan.value;
  post.finish.uniforms.uTime.value = clock.t % 100;
  btn.setAttribute('aria-pressed', body.explodeGoal > 0.5);
  if (cam.active || handsView.dirty) handsView.draw(performance.now() - hand.at < 400 ? hand.ev : null, cam.aspect, hand.cursor, hand.p, dt);
  // le panneau ouvert décale le corps vers la gauche
  const want = body.selected && innerWidth > 860 ? 175 : 0; shift += (want - shift) * (1 - Math.exp(-dt * 5));
  const wantY = body.selected && innerWidth <= 860 ? innerHeight * 0.24 : 0; shiftY += (wantY - shiftY) * (1 - Math.exp(-dt * 5));
  if (Math.abs(shift) > 0.5 || shiftY > 0.5) camera.setViewOffset(innerWidth, innerHeight, shift, shiftY, innerWidth, innerHeight); else if (camera.view?.enabled) camera.clearViewOffset();
  if (slicePlane) {
    const on = panel.index != null ? 1 - body.explode : 0, u = slicePlane.material.uniforms.a; u.value += (on * 0.8 - u.value) * (1 - Math.exp(-dt * 6));
    slicePlane.visible = u.value > 0.01; if (panel.index != null) slicePlane.position.y += (panel.slices.yOf(panel.index) - slicePlane.position.y) * (1 - Math.exp(-dt * 12));
  }
  tour.update(dt); rig.open = body.explode; rig.update(dt); body.update(dt); if (draw) post.composer.render(dt);
}
if (new URLSearchParams(location.search).has('stats')) quality.show(renderer);
window.holobody = { step, quality, ready, tour, panel, onHands, cam, hand, engine, rig, body, renderer, clock, shared, post };

// Publiée comme artifact Claude, la page peut s'installer en application de bureau. Ailleurs : bouton masqué.
(async () => {
  const install = (await window.claude?.use?.('desktop'))?.install; if (!install) return;
  const b = $('#btn-install'), sync = async () => { b.hidden = (await install.state()) !== 'available'; };
  b.onclick = async () => { try { await install.request(); } finally { sync(); } }; await sync();
})().catch(() => {});
