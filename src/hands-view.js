// Mains fantômes : squelettes néon plein écran, étincelle de pincement, arc d'éclatement, réticule de visée.
const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
export class HandsView {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.alpha = 0; this.dirty = false; }
  resize(w, h, pr) { this.c.width = w * pr; this.c.height = h * pr; this.w = w; this.h = h; this.pr = pr; }
  draw(ev, aspect, cursor, dwell, dt) {
    const live = ev?.hands.length > 0; this.alpha += ((live ? 1 : 0) - this.alpha) * Math.min(1, dt * 12);
    if (live) this.last = ev; const e = live ? ev : this.last;
    const g = this.g; if (this.alpha < 0.02 && !cursor) { if (this.dirty) g.clearRect(0, 0, this.c.width, this.c.height); this.dirty = false; return; }
    this.dirty = true; g.setTransform(this.pr, 0, 0, this.pr, 0, 0); g.clearRect(0, 0, this.w, this.h); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    // en visée, même zone utile que le curseur : le bout de l'index tombe sur le réticule
    const z = this.zone = (this.zone ?? 0) + ((cursor ? 1 : 0) - (this.zone ?? 0)) * Math.min(1, dt * 14);
    const X = (p) => { const x = p.x / aspect; return (x + ((x - 0.15) / 0.7 - x) * z) * this.w; };
    const Y = (p) => (p.y + ((p.y - 0.12) / 0.66 - p.y) * z) * this.h;
    const line = (pts, w, s) => { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); };
    for (const k of e?.hands ?? []) {
      const col = k.pinch ? '255,190,90' : '98,230,255', a = this.alpha * (cursor ? 0.45 : 0.75);
      for (const [i, j] of BONES) { const s = [[X(k.lm[i]), Y(k.lm[i])], [X(k.lm[j]), Y(k.lm[j])]]; line(s, 7, `rgba(${col},${a * 0.13})`); line(s, 1.6, `rgba(${col},${a * 0.7})`); }
      g.fillStyle = `rgba(230,250,255,${a})`;
      for (const i of [0, 4, 8, 12, 16, 20]) { g.beginPath(); g.arc(X(k.lm[i]), Y(k.lm[i]), 2.6, 0, 7); g.fill(); }
      if (k.pinch) this.glow(X(k.read.grab), Y(k.read.grab), 34, `rgba(255,190,90,${a * 0.6})`);
    }
    if (live && ev.mode === 'spread' && e.hands.length === 2) {
      const [p, q] = e.hands.map((k) => k.read.palm), x1 = X(p), y1 = Y(p), x2 = X(q), y2 = Y(q);
      g.setLineDash([3, 9]); g.lineWidth = 2; g.strokeStyle = 'rgba(98,230,255,.7)'; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 60, x2, y2); g.stroke(); g.setLineDash([]);
      this.glow(x1, y1, 46, 'rgba(98,230,255,.4)'); this.glow(x2, y2, 46, 'rgba(98,230,255,.4)');
    }
    if (cursor) {
      const x = cursor.x * this.w, y = cursor.y * this.h; this.glow(x, y, 26, 'rgba(98,230,255,.5)');
      g.lineWidth = 1.5; g.strokeStyle = 'rgba(217,246,255,.8)'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.stroke();
      if (dwell > 0) { g.lineWidth = 4; g.strokeStyle = 'rgba(98,230,255,1)'; g.beginPath(); g.arc(x, y, 21, -Math.PI / 2, -Math.PI / 2 + dwell * Math.PI * 2); g.stroke(); }
    }
  }
  glow(x, y, r, c) { const g = this.g, s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, c); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
}
