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

const btn = document.querySelector('#btn-explode');
btn.onclick = () => { const on = body.explodeGoal < 0.5; body.setExplode(on ? 1 : 0); btn.setAttribute('aria-pressed', on); };
document.querySelector('#btn-reset').onclick = () => { rig.home(); body.select(null); };

function resize() {
  const pr = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); post.resize(innerWidth, innerHeight, pr);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); pixel.value = innerHeight * pr / 2;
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
  rig.update(dt); body.update(dt); post.composer.render(dt);
});
window.holobody = { rig, body, renderer, clock, shared, post };
