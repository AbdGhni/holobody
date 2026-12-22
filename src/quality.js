// Surveille la cadence et adapte la résolution interne. ?stats affiche les mesures à l'écran.
export class Quality {
  constructor(onChange) { this.onChange = onChange; this.scale = 1; this.min = 0.5; this.t = []; this.skip = 90; this.fps = 0; }
  sample(ms) {
    if (document.hidden || ms > 400 || ms <= 0) { this.skip = 30; return; }
    if (this.skip-- > 0) return; this.t.push(ms); if (this.t.length < 75) return;
    const m = this.t.sort((a, b) => a - b)[37]; this.t = []; this.fps = 1000 / m; // médiane : insensible aux à-coups
    if (m > 19.5 && this.scale > this.min) { this.scale = Math.max(this.min, this.scale * (m > 34 ? 0.7 : 0.85)); this.skip = 45; this.onChange(); }
  }
  show(renderer) {
    const el = Object.assign(document.createElement('p'), { id: 'stats' }); document.body.append(el); renderer.info.autoReset = false; let n = 0, t0 = performance.now();
    const tick = () => { n++; const t = performance.now(); if (t - t0 > 500) { el.textContent = `${Math.round(n * 1000 / (t - t0))} i/s, échelle ${this.scale.toFixed(2)}, ${Math.round(renderer.info.render.calls / n)} appels, ${Math.round(renderer.info.render.triangles / n / 1000)} k triangles`; renderer.info.reset(); n = 0; t0 = t; } requestAnimationFrame(tick); };
    tick();
  }
}
