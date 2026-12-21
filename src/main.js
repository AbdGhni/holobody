import '@fontsource-variable/saira';
import '@fontsource-variable/martian-mono';
import './style.css';
import * as THREE from 'three';
import { Rig } from './rig.js';
import { Body } from './body.js';
import { buildPlaceholders } from './placeholders.js';
import { attachMouse } from './mouse.js';

const canvas = document.querySelector('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x02070b);
const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 30);
scene.add(new THREE.HemisphereLight(0xbfefff, 0x102030, 2.2));
const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(1, 2, 3); scene.add(key);

const pivot = new THREE.Group(); scene.add(pivot);
const body = new Body(); pivot.add(body.root); body.load(buildPlaceholders());
const rig = new Rig(camera, pivot);
attachMouse(canvas, { rig, body, camera });

const btn = document.querySelector('#btn-explode');
btn.onclick = () => { const on = body.explodeGoal < 0.5; body.setExplode(on ? 1 : 0); btn.setAttribute('aria-pressed', on); };
document.querySelector('#btn-reset').onclick = () => { rig.home(); body.select(null); };

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
let last = performance.now();
renderer.setAnimationLoop((t) => {
  const dt = Math.min(0.05, (t - last) / 1000); last = t;
  rig.update(dt); body.update(dt); renderer.render(scene, camera);
});
window.holobody = { rig, body, renderer };
