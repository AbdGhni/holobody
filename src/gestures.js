// Moteur de gestes : fonction pure de (mains, temps) -> événements. Aucune dépendance au DOM ni à MediaPipe.
// Coordonnées attendues : miroir (x croît vers la droite de l'écran), x multiplié par le ratio de l'image.
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Filtre One Euro : stable à l'arrêt, sans retard en mouvement.
export class OneEuro {
  constructor(min = 1.4, beta = 6, dcut = 1) { Object.assign(this, { min, beta, dcut, x: null, dx: 0 }); }
  a(fc, dt) { const r = 2 * Math.PI * fc * dt; return r / (r + 1); }
  next(v, dt) {
    if (this.x === null) { this.x = v; return v; }
    this.dx += this.a(this.dcut, dt) * ((v - this.x) / dt - this.dx);
    this.x += this.a(this.min + this.beta * Math.abs(this.dx), dt) * (v - this.x);
    return this.x;
  }
}

export function readHand(lm) {
  const size = Math.max(dist(lm[0], lm[9]), dist(lm[5], lm[17]) * 1.25, 1e-4); // robuste si la main est inclinée
  const out = (tip, pip) => dist(lm[tip], lm[0]) > dist(lm[pip], lm[0]) * 1.12;
  const index = out(8, 6), middle = out(12, 10), ring = out(16, 14), pinky = out(20, 18);
  return {
    size, pinchGap: dist(lm[4], lm[8]) / size,
    palm: { x: (lm[0].x + lm[5].x + lm[17].x) / 3, y: (lm[0].y + lm[5].y + lm[17].y) / 3 },
    grab: { x: (lm[4].x + lm[8].x) / 2, y: (lm[4].y + lm[8].y) / 2 }, tip: { x: lm[8].x, y: lm[8].y },
    canPinch: dist(lm[8], lm[0]) > dist(lm[5], lm[0]) * 1.02, // un poing fermé n'est pas un pincement
    open: index && middle && ring && pinky, point: index && !middle && !ring && !pinky,
  };
}

export const TUNE = { pinchOn: 0.3, pinchOff: 0.45, grace: 0.22, settle: 0.16, dwell: 0.75, spreadRange: 0.62, yaw: 5.2, pitch: 2.6 };

export class GestureEngine {
  constructor(aspect = 4 / 3) { this.aspect = aspect; this.tracks = []; this.mode = 'none'; this.since = 0; this.want = 'none'; this.wantAt = 0; this.seen = -1; this.t = null; }

  // hands : [{ landmarks: [21 × {x, y}] }] ; t en secondes ; explode : ouverture actuelle (0..1)
  update(hands, t, explode = 0) {
    const dt = this.t === null ? 1 / 30 : clamp(t - this.t, 1 / 240, 0.2); this.t = t;
    const seen = this.track(hands, dt);
    const h = seen.map((k) => k.read);
    const pinched = seen.filter((k) => k.pinch);
    let want = 'none';
    if (h.length === 2 && pinched.length === 2) want = 'zoom';
    else if (h.length === 2 && h.every((x) => x.open) && !pinched.length) want = 'spread';
    else if (pinched.length === 1) want = 'rotate';
    else if (h.some((x) => x.point)) want = 'point';

    const ev = { mode: this.mode, hands: seen, rotate: null, zoom: null, explode: null, cursor: null, click: false, dwell: 0 };
    if (want !== this.want) { this.want = want; this.wantAt = t; }
    // Entrée confirmée après « settle », sortie tolérée pendant « grace » (pertes de suivi).
    const hold = want === 'none' ? TUNE.grace : want === 'rotate' && this.mode === 'none' ? 0.05 : TUNE.settle;
    if (want !== this.mode && t - this.wantAt >= hold) { this.mode = want; this.since = t; this.ref = null; this.dwellAt = null; this.clicked = false; }
    ev.mode = this.mode;
    if (this.mode !== want) return ev;

    if (this.mode === 'rotate') {
      const k = pinched[0], p = k.read.grab;
      if (this.ref?.id === k.id) ev.rotate = { dx: ((p.x - this.ref.x) / this.aspect) * TUNE.yaw, dy: (p.y - this.ref.y) * TUNE.pitch };
      this.ref = { id: k.id, x: p.x, y: p.y };
    } else if (this.mode === 'zoom') {
      const d = dist(h[0].grab, h[1].grab);
      if (this.ref) ev.zoom = clamp(this.ref.d / d, 0.85, 1.18);
      this.ref = { d };
    } else if (this.mode === 'spread') {
      const d = dist(h[0].palm, h[1].palm) / this.aspect;
      this.ref ??= { d, e: explode };
      const e = this.ref.e + (d - this.ref.d) / TUNE.spreadRange * 1.35;
      // au-delà des butées on décale la référence : le retour répond immédiatement
      if (e < 0) this.ref = { d, e: 0 }; else if (e > 1) this.ref = { d, e: 1 };
      ev.explode = clamp(e, 0, 1);
    } else if (this.mode === 'point') {
      const k = seen.find((s) => s.read.point), p = k.read.tip;
      // zone utile : 70 % du cadre, pour atteindre les bords sans sortir du champ
      ev.cursor = { x: clamp((p.x / this.aspect - 0.15) / 0.7, 0, 1), y: clamp((p.y - 0.12) / 0.66, 0, 1) };
    }
    return ev;
  }

  // Le maintien dépend de la cible visée (connue de la scène) : l'app rappelle dwell(id) à chaque image.
  dwell(id, t) {
    if (this.mode !== 'point' || !id) { this.dwellAt = null; this.dwellId = null; return { p: 0, click: false }; }
    if (id !== this.dwellId) { this.dwellId = id; this.dwellAt = t; this.clicked = false; }
    const p = clamp((t - this.dwellAt) / TUNE.dwell, 0, 1), click = p >= 1 && !this.clicked;
    if (click) this.clicked = true;
    return { p, click };
  }

  // Associe chaque main à la piste la plus proche (l'étiquette gauche/droite de MediaPipe peut basculer).
  track(hands, dt) {
    const free = [...this.tracks], out = [];
    for (const hand of hands.slice(0, 2)) {
      const raw = hand.landmarks.map((p) => ({ x: p.x, y: p.y })), c = raw[9];
      let best = null, bd = 0.35;
      for (const k of free) { const d = dist(k.lm[9], c); if (d < bd) { bd = d; best = k; } }
      if (best) free.splice(free.indexOf(best), 1);
      else best = { id: (this.nextId = (this.nextId ?? 0) + 1), f: raw.map(() => [new OneEuro(), new OneEuro()]), pinch: false };
      best.lm = raw.map((p, i) => ({ x: best.f[i][0].next(p.x, dt), y: best.f[i][1].next(p.y, dt) }));
      best.lost = 0; best.read = readHand(best.lm);
      best.pinch = best.read.pinchGap < (best.pinch ? TUNE.pinchOff : TUNE.pinchOn) && (best.pinch || best.read.canPinch);
      out.push(best);
    }
    for (const k of free) k.lost += dt;
    this.tracks = [...out, ...free.filter((k) => k.lost < TUNE.grace)];
    return out.sort((a, b) => a.read.palm.x - b.read.palm.x);
  }
}
