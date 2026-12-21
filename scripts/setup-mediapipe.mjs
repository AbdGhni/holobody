// Copie le runtime WASM (npm) et télécharge le modèle officiel dans public/mediapipe (hors Git).
import { mkdir, copyFile, access, writeFile } from 'node:fs/promises';
const out = new URL('../public/mediapipe/', import.meta.url);
const wasm = new URL('../node_modules/@mediapipe/tasks-vision/wasm/', import.meta.url);
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
await mkdir(out, { recursive: true });
for (const f of ['vision_wasm_module_internal.js', 'vision_wasm_module_internal.wasm']) await copyFile(new URL(f, wasm), new URL(f, out));
const model = new URL('hand_landmarker.task', out);
try { await access(model); } catch {
  try {
    const r = await fetch(MODEL); if (!r.ok) throw new Error(`HTTP ${r.status}`);
    await writeFile(model, Buffer.from(await r.arrayBuffer())); console.log('Modèle de mains téléchargé.');
  } catch (e) { console.warn(`Modèle de mains non téléchargé (${e.message}). L'app le chargera en ligne. Relancer : npm run setup`); }
}
