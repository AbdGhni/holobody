// GLB brut -> quantifié + meshopt. usage : node scripts/pack-model.mjs work/body_raw.glb public/models/body.glb
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, prune, dedup, meshopt, normals } from '@gltf-transform/functions'; import { MeshoptEncoder } from 'meshoptimizer'; import { stat } from 'node:fs/promises';
const [, , src, dst] = process.argv; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(src);
for (const m of doc.getRoot().listMaterials()) m.dispose();
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) p.setMaterial(null);
await doc.transform(normals({ overwrite: false }), dedup(), weld(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8 }));
await io.write(dst, doc); console.log(dst, ((await stat(dst)).size / 1e6).toFixed(2), 'Mo');
