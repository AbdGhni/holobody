// Le corps : un groupe de pièces, avec éclatement, survol et sélection.
import * as THREE from 'three';
import { SYSTEMS } from './anatomy.js';
import { makeMaterial } from './holo.js';

const AXIS = new THREE.Vector3(0, 0, -0.03);
const ease = (t) => t * t * (3 - 2 * t);

export class Body {
  constructor() {
    this.root = new THREE.Group();
    this.parts = []; this.byId = new Map();
    this.explodeGoal = 0; this.explode = 0;
    this.hovered = null; this.selected = null;
    this.ray = new THREE.Raycaster();
  }
  load(defs) {
    for (const p of this.parts) { this.root.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); }
    this.parts = defs.map((d) => {
      const g = d.geometry; g.computeBoundingBox(); g.computeBoundingSphere();
      const sys = SYSTEMS[d.system];
      const mesh = new THREE.Mesh(g, makeMaterial(d.system, new THREE.Color(sys.color)));
      const center = g.boundingBox.getCenter(new THREE.Vector3());
      const part = { ...d, mesh, center, color: sys.color, offset: explodeOffset(d, center), focus: 0, dim: 0 };
      mesh.userData.part = part; mesh.renderOrder = mesh.material.userData.order; mesh.frustumCulled = d.system !== 'peau';
      this.root.add(mesh); return part;
    });
    this.byId = new Map(this.parts.map((p) => [p.id, p]));
    this.select(null);
  }
  setExplode(v) { this.explodeGoal = THREE.MathUtils.clamp(v, 0, 1); }
  select(part) { this.selected = part ?? null; }
  pick(ndc, camera) {
    this.ray.setFromCamera(ndc, camera);
    const hits = this.ray.intersectObjects(this.parts.filter((p) => p.system !== 'peau').map((p) => p.mesh), false);
    if (!hits.length) return null;
    // Corps fermé : un organe derrière une côte passe avant la côte. Éclaté : le plus proche gagne.
    if (this.explode < 0.35) hits.sort((a, b) => SYSTEMS[a.object.userData.part.system].pick - SYSTEMS[b.object.userData.part.system].pick || a.distance - b.distance);
    return hits[0].object.userData.part;
  }
  worldCenter(part, out = new THREE.Vector3()) { return part.mesh.localToWorld(out.copy(part.center)); }
  update(dt) {
    this.explode += (this.explodeGoal - this.explode) * (1 - Math.exp(-dt * 4.5));
    if (Math.abs(this.explodeGoal - this.explode) < 0.0005) this.explode = this.explodeGoal;
    for (const p of this.parts) {
      const delay = p.system === 'peau' ? 0 : 0.22 * (1 - Math.min(1, p.offset.length() * 1.6));
      const t = ease(THREE.MathUtils.clamp((this.explode - delay) / (1 - delay), 0, 1));
      p.mesh.position.copy(p.offset).multiplyScalar(t);
      const f = p === this.selected ? 1 : p === this.hovered ? 0.55 : 0;
      const d = this.selected && p !== this.selected ? 1 : 0;
      const k = 1 - Math.exp(-dt * 8);
      p.focus += (f - p.focus) * k; p.dim += (d - p.dim) * k;
      p.mesh.material.setState?.(p, this);
    }
  }
}

function explodeOffset(d, c) {
  if (d.system === 'peau') return new THREE.Vector3();
  if (d.explode) return new THREE.Vector3(...d.explode);
  const r = new THREE.Vector3().subVectors(c, AXIS); r.y = 0;
  const layer = { os: 0.9, muscle: 1.6, cardio: 1.9, veineux: 1.9 }[d.system] ?? 2.1;
  return new THREE.Vector3(r.x * layer, (c.y - 1.1) * 0.42, r.z * layer + (layer > 1 ? 0.12 : -0.1));
}
