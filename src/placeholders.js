// Organes factices procéduraux. Repère : mètres, Y vers le haut, Z vers l'avant,
// pieds à y=0, gauche du patient en +X (il nous fait face).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function blob(cx, cy, cz, rx, ry, rz, { bump = 0.08, freq = 3, seed = 0, tilt = 0, detail = 24 } = {}) {
  const g = new THREE.SphereGeometry(1, detail * 2, detail);
  const p = g.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * freq + seed) * Math.cos(v.y * freq * 1.3 + seed * 2) + Math.sin(v.z * freq * 1.7 + seed * 3) * 0.5;
    v.multiplyScalar(1 + bump * n);
    p.setXYZ(i, v.x * rx, v.y * ry, v.z * rz);
  }
  g.rotateZ(tilt); g.translate(cx, cy, cz); g.computeVertexNormals();
  return g;
}
const tube = (pts, r, seg = 48) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, 10);
function limb(a, b, r1, r2) {
  const A = V(...a), B = V(...b), d = B.clone().sub(A);
  const g = new THREE.CylinderGeometry(r2, r1, d.length(), 20, 8);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
  g.translate(...A.clone().add(B).multiplyScalar(0.5).toArray());
  return g;
}
const merge = (list) => mergeGeometries(list.map((g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; }));
const both = (f) => [f(1), f(-1)];

export function buildPlaceholders() {
  const parts = [];
  const add = (id, name, system, geometry) => parts.push({ id, name, system, geometry, placeholder: true });

  add('brain', 'Cerveau', 'nerveux', blob(0, 1.77, 0, 0.068, 0.062, 0.085, { bump: 0.05, freq: 14 }));
  add('lung_left', 'Poumon gauche', 'respiratoire', blob(0.085, 1.34, 0, 0.062, 0.13, 0.08, { bump: 0.1, tilt: 0.1 }));
  add('lung_right', 'Poumon droit', 'respiratoire', blob(-0.09, 1.34, 0, 0.068, 0.13, 0.08, { bump: 0.1, seed: 2, tilt: -0.1 }));
  add('trachea', 'Trachée', 'respiratoire', tube([[0, 1.55, 0.02], [0, 1.46, 0.01], [0, 1.40, 0]], 0.011));
  add('heart', 'Cœur', 'cardio', blob(0.025, 1.30, 0.045, 0.048, 0.06, 0.042, { bump: 0.13, tilt: 0.6 }));
  add('aorta', 'Aorte', 'cardio', tube([[0.01, 1.33, 0.03], [0.0, 1.41, 0.02], [0.02, 1.4, -0.03], [0.015, 1.25, -0.05], [0.01, 1.05, -0.045]], 0.012));
  add('liver', 'Foie', 'digestif', blob(-0.06, 1.17, 0.02, 0.1, 0.062, 0.075, { bump: 0.14, tilt: 0.25 }));
  add('stomach', 'Estomac', 'digestif', blob(0.07, 1.15, 0.03, 0.05, 0.07, 0.042, { bump: 0.16, seed: 4, tilt: -0.5 }));
  add('spleen', 'Rate', 'digestif', blob(0.115, 1.17, -0.045, 0.026, 0.05, 0.034));
  add('kidney_left', 'Rein gauche', 'urinaire', blob(0.065, 1.08, -0.055, 0.027, 0.052, 0.026, { tilt: 0.2 }));
  add('kidney_right', 'Rein droit', 'urinaire', blob(-0.065, 1.06, -0.055, 0.027, 0.052, 0.026, { seed: 1, tilt: -0.2 }));
  add('colon', 'Côlon', 'digestif', tube([[-0.1, 0.93, 0.03], [-0.11, 1.05, 0.02], [-0.08, 1.1, 0.05], [0, 1.07, 0.07], [0.09, 1.11, 0.04], [0.115, 1.02, 0.01], [0.1, 0.92, 0.02], [0.03, 0.89, 0.01], [0, 0.84, -0.03]], 0.021, 120));
  const loops = [];
  for (let i = 0; i <= 40; i++) loops.push([Math.sin(i * 1.15) * 0.06, 1.03 - i * 0.0032, 0.04 + Math.cos(i * 0.8) * 0.022]);
  add('small_bowel', 'Intestin grêle', 'digestif', tube(loops, 0.012, 260));
  add('urinary_bladder', 'Vessie', 'urinaire', blob(0, 0.85, 0.035, 0.036, 0.03, 0.032));
  add('skull', 'Crâne', 'os', merge([blob(0, 1.77, 0, 0.078, 0.082, 0.098, { bump: 0.02 }), blob(0, 1.68, 0.04, 0.045, 0.04, 0.045)]));
  add('spine', 'Colonne vertébrale', 'os', merge(Array.from({ length: 24 }, (_, i) => blob(0, 1.62 - i * 0.0295, -0.055 + Math.sin(i * 0.28) * 0.014, 0.018 + i * 0.0004, 0.011, 0.017, { detail: 8 }))));
  add('ribs', 'Cage thoracique', 'os', merge(Array.from({ length: 10 }, (_, i) => both((s) => {
    const w = 0.09 + Math.sin((i + 1) / 11 * Math.PI) * 0.06, y = 1.47 - i * 0.031;
    return tube([[0, y, -0.06], [s * w, y - 0.01, -0.055], [s * w * 1.12, y - 0.035, 0.01], [s * w * 0.65, y - 0.06, 0.08], [s * 0.012, y - 0.05, 0.095]], 0.0042, 30);
  })).flat()));
  add('pelvis', 'Bassin', 'os', merge(both((s) => blob(s * 0.085, 0.93, -0.01, 0.055, 0.07, 0.03, { bump: 0.2, tilt: s * 0.5 }))));
  add('legs', 'Os des jambes', 'os', merge(both((s) => [limb([s * 0.1, 0.52, 0], [s * 0.12, 0.88, 0], 0.017, 0.014), limb([s * 0.1, 0.08, -0.01], [s * 0.1, 0.49, 0], 0.011, 0.016)]).flat()));
  add('arms', 'Os des bras', 'os', merge(both((s) => [limb([s * 0.25, 1.14, 0], [s * 0.2, 1.45, -0.01], 0.012, 0.015), limb([s * 0.27, 0.88, 0.04], [s * 0.25, 1.12, 0], 0.008, 0.011)]).flat()));
  add('skin', 'Silhouette', 'peau', merge([
    blob(0, 1.75, 0.005, 0.088, 0.125, 0.11, { bump: 0 }), limb([0, 1.5, 0], [0, 1.66, 0], 0.065, 0.055),
    blob(0, 1.3, 0, 0.19, 0.24, 0.125, { bump: 0.02 }), blob(0, 1.0, 0, 0.165, 0.2, 0.115, { bump: 0.02 }),
    ...both((s) => [limb([s * 0.1, 0.5, 0], [s * 0.1, 0.92, 0], 0.058, 0.09), limb([s * 0.1, 0.07, -0.01], [s * 0.1, 0.5, 0], 0.035, 0.058),
      blob(s * 0.1, 0.04, 0.05, 0.042, 0.035, 0.11, { bump: 0 }), limb([s * 0.255, 1.13, 0], [s * 0.19, 1.46, 0], 0.042, 0.055),
      limb([s * 0.275, 0.88, 0.04], [s * 0.255, 1.13, 0], 0.028, 0.04), blob(s * 0.28, 0.82, 0.05, 0.022, 0.07, 0.036, { bump: 0 })]).flat(),
  ]));
  return parts;
}

// Reins factices en forme de haricot, placés d'après une vertèbre lombaire (illisibles sur le CT).
export function buildKidneys(l2) {
  return [1, -1].map((s) => {
    const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), hilum = Math.max(0, -x) * Math.exp(-y * y * 7) * 0.75; // creux côté colonne
      p.setXYZ(i, (x + hilum + 0.22 * (1 - y * y) - 0.1) * 0.029, y * 0.056, p.getZ(i) * 0.024);
    }
    if (s < 0) { g.scale(-1, 1, 1); g.index.array.reverse(); }
    g.rotateZ(s * 0.2); g.translate(l2.x + s * 0.066, l2.y + (s > 0 ? 0.022 : 0.006), l2.z - 0.012); g.computeVertexNormals();
    return { id: s > 0 ? 'kidney_left' : 'kidney_right', system: 'urinaire', geometry: g, placeholder: true };
  });
}
