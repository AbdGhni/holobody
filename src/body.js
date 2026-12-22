// Le corps : un groupe de pièces, avec éclatement, survol et sélection.
import * as THREE from 'three';
import { SYSTEMS, GROUPS, TINT } from './anatomy.js';
import { makeMaterial } from './holo.js';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';

const AXIS = new THREE.Vector3(0, 0, -0.03);
const ease = (t) => t * t * (3 - 2 * t);

export class Body {
  constructor() {
    this.root = new THREE.Group();
    this.parts = []; this.byId = new Map();
    this.explodeGoal = 0; this.explode = 0;
    this.hovered = null; this.selected = null;
    this.ray = new THREE.Raycaster(); this.ray.firstHitOnly = true;
  }
  load(defs) {
    for (const p of this.parts) { this.root.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); }
    this.parts = defs.map((d) => {
      const g = d.geometry; g.computeBoundingBox(); g.computeBoundingSphere();
      const color = TINT[d.group ?? d.id] ?? SYSTEMS[d.system].color;
      const mesh = new THREE.Mesh(g, makeMaterial(d.system, new THREE.Color(color)));
      const center = g.boundingBox.getCenter(new THREE.Vector3());
      const part = { ...d, mesh, center, color, offset: explodeOffset(d, center), focus: 0, dim: 0 };
      mesh.userData.part = part; if (d.system !== 'peau') { g.boundsTree = new MeshBVH(g, { indirect: true }); mesh.raycast = acceleratedRaycast; } mesh.renderOrder = mesh.material.userData.order; mesh.frustumCulled = d.system !== 'peau';
      this.root.add(mesh); return part;
    });
    this.byId = new Map(this.parts.map((p) => [p.id, p]));
    this.targets = this.parts.filter((p) => p.system !== 'peau').map((p) => p.mesh);
    // Un groupe = une unité sélectionnable (24 côtes = « Cage thoracique »).
    this.groups = new Map();
    for (const p of this.parts) {
      p.groupId = p.group ?? p.id;
      let g = this.groups.get(p.groupId);
      if (!g) this.groups.set(p.groupId, g = { id: p.groupId, system: p.system, color: p.color, name: GROUPS[p.groupId]?.[0] ?? p.name ?? p.id, text: GROUPS[p.groupId]?.[1] ?? '', parts: [], box: new THREE.Box3() });
      g.parts.push(p); g.box.union(p.mesh.geometry.boundingBox); p.group = g;
    }
    this.selected = this.hovered = null;
  }
  setExplode(v) { this.explodeGoal = THREE.MathUtils.clamp(v, 0, 1); }
  select(group) { this.selected = group ?? null; this.onSelect?.(this.selected); }
  pick(ndc, camera) {
    this.ray.setFromCamera(ndc, camera);
    const hits = this.ray.intersectObjects(this.targets, false);
    if (!hits.length) return null;
    // Corps fermé : un organe derrière une côte passe avant la côte. Éclaté : le plus proche gagne.
    if (this.explode < 0.35) hits.sort((a, b) => SYSTEMS[a.object.userData.part.system].pick - SYSTEMS[b.object.userData.part.system].pick || a.distance - b.distance);
    return hits[0].object.userData.part.group;
  }
  worldCenter(group, out = new THREE.Vector3()) { // centre actuel, éclatement compris
    const box = new THREE.Box3(), b = new THREE.Box3();
    for (const p of group.parts) box.union(b.copy(p.mesh.geometry.boundingBox).translate(p.mesh.position));
    group.span = box.getSize(new THREE.Vector3()).length();
    return this.root.localToWorld(box.getCenter(out));
  }
  update(dt) {
    this.explode += (this.explodeGoal - this.explode) * (1 - Math.exp(-dt * 4.5));
    if (Math.abs(this.explodeGoal - this.explode) < 0.0005) this.explode = this.explodeGoal;
    for (const p of this.parts) {
      const delay = p.system === 'peau' ? 0 : 0.22 * (1 - Math.min(1, p.offset.length() * 1.6));
      const t = ease(THREE.MathUtils.clamp((this.explode - delay) / (1 - delay), 0, 1));
      p.mesh.position.copy(p.offset).multiplyScalar(t);
      const f = p.group === this.selected ? 1 : p.group === this.hovered ? 0.55 : 0;
      const d = this.selected && p.group !== this.selected ? 1 : 0;
      const k = 1 - Math.exp(-dt * 8);
      p.focus += (f - p.focus) * k; p.dim += (d - p.dim) * k;
      p.mesh.material.setState?.(p, this);
    }
  }
}

function explodeOffset(d, c) {
  if (d.system === 'peau') return new THREE.Vector3();
  const x = c.x - AXIS.x, z = c.z - AXIS.z, up = c.y - 1.12, y = up > 0 ? up * 0.2 : up * 0.1;
  const V = (a, b, e) => new THREE.Vector3(a, b, e), side = Math.sign(x) || 1;
  if (d.id === 'skull') return V(0, 0.1, -0.06);
  if (d.id === 'brain') return V(0, 0.13, 0.3);
  if (/^(vertebrae|sacrum)/.test(d.id)) return V(0, y, -0.12);
  if (/^rib_/.test(d.id)) return V(side * 0.3 + x * 0.55, y, z * 0.7 - 0.05);
  if (d.id === 'sternum' || d.id === 'costal_cartilages') return V(0, y, 0.42);
  if (d.system === 'os') return V(x * 1.0 + (Math.abs(x) > 0.05 ? side * 0.1 : 0), y, z * 0.6);
  if (d.system === 'muscle') return V(x * 2.2, y, z * 1.6 - 0.1);
  if (/lung/.test(d.id)) return V(x * 1.5 + side * 0.06, y + (/upper/.test(d.id) ? 0.05 : /lower/.test(d.id) ? -0.05 : 0), z * 0.6 + 0.24);
  if (/kidney/.test(d.id)) return V(side * 0.3, -0.03, 0.04);
  if (d.id === 'liver') return V(-0.3, 0, 0.24);
  if (d.id === 'stomach') return V(0.24, 0.04, 0.26);
  if (d.id === 'spleen') return V(0.44, 0.02, 0.05);
  if (d.id === 'colon') return V(0.02, -0.06, 0.3);
  if (d.id === 'small_bowel') return V(0.02, -0.12, 0.52);
  if (d.id === 'heart') return V(0, 0.03, 0.34);
  return V(x * 1.6, y, 0.16 + z * 0.8);
}
