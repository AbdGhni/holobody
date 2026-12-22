// Charge les maillages issus du CT. Toute erreur remonte : l'appelant garde alors les organes factices.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { NOTES, KIDNEY_NOTE } from './anatomy.js';
import { buildKidneys } from './placeholders.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export async function loadBody(base = './models/') {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [meta, gltf] = await Promise.all([
    fetch(base + 'body.json').then((r) => { if (!r.ok) throw new Error('body.json : HTTP ' + r.status); return r.json(); }),
    loader.loadAsync(base + 'body.glb'),
  ]);
  const info = new Map(meta.parts.map((p) => [p.id, p])), defs = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const id = info.has(o.name) ? o.name : o.parent?.name, d = info.get(id); if (!d) return;
    const g = new THREE.BufferGeometry(); g.setIndex(o.geometry.index);
    for (const k of ['position', 'normal']) { // attributs quantifiés -> flottants, transformés en mètres
      const a = o.geometry.attributes[k], f = new Float32Array(a.count * 3), v = new THREE.Vector3();
      for (let i = 0; i < a.count; i++) v.fromBufferAttribute(a, i).toArray(f, i * 3);
      g.setAttribute(k, new THREE.BufferAttribute(f, 3));
    }
    g.applyMatrix4(o.matrixWorld); defs.push({ ...d, note: NOTES[d.group], geometry: g });
  });
  if (defs.length < 20 || !defs.some((d) => d.id === 'skin')) throw new Error('modèle incomplet');
  const l2 = defs.find((d) => d.id === 'vertebrae_L2');
  if (l2 && !info.has('kidney_left')) { l2.geometry.computeBoundingBox(); defs.push(...buildKidneys(l2.geometry.boundingBox.getCenter(new THREE.Vector3())).map((k) => ({ ...k, note: KIDNEY_NOTE }))); }
  return { meta, defs };
}
