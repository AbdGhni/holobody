// Webcam -> worker. L'image reste dans le navigateur : rien n'est envoyé ni enregistré.
const REASONS = {
  NotAllowedError: 'Caméra refusée ou indisponible ici. Autorisez-la, puis réessayez, ou ouvrez HoloBody dans Chrome sur un ordinateur.',
  NotFoundError: 'Aucune caméra détectée. La souris pilote tout aussi bien le corps.',
  NotReadableError: 'La caméra est utilisée par une autre application. Fermez-la, puis réessayez.',
};
export class HandCamera {
  constructor(onHands) { this.onHands = onHands; this.video = document.createElement('video'); this.video.muted = true; this.video.playsInline = true; this.active = false; this.stats = { ms: 0, n: 0 }; }
  get aspect() { return this.video.videoWidth / this.video.videoHeight || 4 / 3; }
  async start(onLost) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('La caméra exige une page en HTTPS ou sur localhost.');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' } });
      this.video.srcObject = this.stream; await this.video.play();
      this.stream.getVideoTracks()[0].onended = () => { this.stop(); onLost?.('La caméra a été déconnectée.'); };
      this.worker = new Worker(new URL('./hand-worker.js', import.meta.url), { type: 'module' });
      await new Promise((ok, ko) => {
        const timer = setTimeout(() => ko(new Error('Le suivi des mains met trop de temps à charger. Vérifiez la connexion, puis réessayez.')), 60000);
        this.worker.onerror = (e) => { clearTimeout(timer); ko(new Error('Suivi des mains indisponible : ' + e.message)); };
        this.worker.onmessage = ({ data }) => { clearTimeout(timer); data.type === 'ready' ? (this.delegate = data.delegate, ok()) : ko(new Error('Suivi des mains indisponible : ' + data.message)); };
        const q = new URLSearchParams(location.search);
        this.worker.postMessage({ type: 'init', base: new URL('mediapipe', document.baseURI).href, delegate: q.get('delegate') ?? 'GPU' });
      });
    } catch (e) { this.stop(); throw new Error(REASONS[e.name] ?? (e.name === 'Error' ? e.message : 'La caméra n\'a pas pu démarrer dans ce navigateur. La souris reste disponible.')); }
    this.worker.onmessage = ({ data }) => {
      this.busy = false; if (data.type === 'error') return console.warn(data.message);
      this.stats.ms += (data.ms - this.stats.ms) * 0.1; this.stats.n++;
      const a = this.aspect; // miroir + correction du ratio
      this.onHands(data.hands.map((h) => ({ landmarks: h.landmarks.map((p) => ({ x: (1 - p.x) * a, y: p.y })) })), data.t / 1000);
    };
    this.active = true; this.busy = false; this.loop();
  }
  loop() {
    const next = () => this.active && (this.video.requestVideoFrameCallback ? this.video.requestVideoFrameCallback(send) : setTimeout(send, 33));
    const send = async () => {
      if (!this.active) return;
      if (!this.busy && !document.hidden) {
        this.busy = true;
        try { const frame = await createImageBitmap(this.video); this.worker?.postMessage({ type: 'frame', frame, t: performance.now() }, [frame]); } catch { this.busy = false; }
      }
      next();
    };
    next();
  }
  stop() { this.active = false; this.stream?.getTracks().forEach((t) => t.stop()); this.worker?.terminate(); this.worker = this.stream = null; this.video.srcObject = null; }
}
