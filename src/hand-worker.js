// MediaPipe Hand Landmarker dans un worker : la détection ne bloque jamais le rendu.
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
const REMOTE = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
let det;
async function init({ base, delegate }) {
  const files = await FilesetResolver.forVisionTasks(base, true);
  const head = await fetch(base + '/hand_landmarker.task', { method: 'HEAD' }).catch(() => null);
  // en ligne seulement si le fichier local manque vraiment (404, ou page HTML renvoyée à sa place)
  const local = !head || (head.status !== 404 && !(head.ok && /html/.test(head.headers.get('content-type') ?? '')));
  const make = (d) => HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: local ? base + '/hand_landmarker.task' : REMOTE, delegate: d },
    runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.55, minHandPresenceConfidence: 0.55, minTrackingConfidence: 0.5,
  });
  try { det = await make(delegate); } catch (e) { if (delegate === 'CPU') throw e; delegate = 'CPU'; det = await make('CPU'); }
  postMessage({ type: 'ready', delegate });
}
onmessage = async ({ data }) => {
  try {
    if (data.type === 'init') return await init(data);
    const t0 = performance.now(), r = det.detectForVideo(data.frame, data.t); data.frame.close();
    postMessage({ type: 'hands', t: data.t, ms: performance.now() - t0, hands: r.landmarks.map((lm) => ({ landmarks: lm.map((p) => ({ x: p.x, y: p.y })) })) });
  } catch (e) { data.frame?.close?.(); postMessage({ type: 'error', message: String(e?.message ?? e) }); }
};
