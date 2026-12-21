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

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.querySelector('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 30);
const post = makePost(renderer, scene, camera);

const pivot = new THREE.Group(); const stage = makeStage(); scene.add(stage, makeDust(900), pivot);
const body = new Body(); pivot.add(body.root);
const rig = new Rig(camera, pivot); rig.autoSpin = !calm;
let surface;
function setBody(defs) {
  body.load(defs);
  if (surface) { pivot.remove(surface); surface.geometry.dispose(); surface.material.dispose(); }
  surface = makeSurfaceParticles(body.byId.get('skin').geometry, 11000); pivot.add(surface);
}
setBody(buildPlaceholders());
attachMouse(canvas, { rig, body, camera });

const $ = (q) => document.querySelector(q);
const btn = $('#btn-explode');
btn.onclick = () => body.setExplode(body.explodeGoal < 0.5 ? 1 : 0);
$('#btn-reset').onclick = () => { rig.home(); body.select(null); body.setExplode(0); };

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
    const d = engine.dwell(body.hovered === body.selected ? null : body.hovered?.id, t); hand.p = d.p;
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

function resize() {
  const pr = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); post.resize(innerWidth, innerHeight, pr);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); pixel.value = innerHeight * pr / 2;
  handsView.resize(innerWidth, innerHeight, pr);
}
addEventListener('resize', resize); resize();

// Le corps s'assemble des pieds à la tête, puis un scan passe toutes les 9 s.
const clock = { t: 0, boot: calm ? 9 : 0 };
let last = performance.now();
renderer.setAnimationLoop((t) => {
  const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; clock.t += dt; clock.boot += dt;
  const b = Math.min(1, clock.boot / 3.4);
  shared.uTime.value = clock.t;
  shared.uReveal.value = b < 1 ? -0.1 + 2.15 * b * b * (3 - 2 * b) : 9;
  const s = calm ? 9 : ((clock.boot + 4) % 9) / 4.2; shared.uScan.value = b < 1 || s > 1 ? -9 : 2.0 - 2.1 * (0.5 - 0.5 * Math.cos(Math.PI * s));
  shared.uExplode.value = body.explode; stage.userData.sheet.position.y = shared.uScan.value;
  post.finish.uniforms.uTime.value = clock.t % 100;
  btn.setAttribute('aria-pressed', body.explodeGoal > 0.5);
  if (cam.active || handsView.dirty) handsView.draw(performance.now() - hand.at < 400 ? hand.ev : null, cam.aspect, hand.cursor, hand.p, dt);
  rig.update(dt); body.update(dt); post.composer.render(dt);
});
window.holobody = { onHands, cam, hand, engine, rig, body, renderer, clock, shared, post };
