// Démo automatique de 20 s (touche D). Même chorégraphie que VIDEO.md, sans les mains.
export class Tour {
  constructor({ rig, body, clock }) { Object.assign(this, { rig, body, clock }); this.t = -1; }
  get active() { return this.t >= 0; }
  start() {
    this.body.select(null); this.body.setExplode(0); this.body.explode = 0; this.rig.home(); this.rig.goal.yaw = this.rig.now.yaw = -0.7; this.clock.boot = 0; this.t = 0; this.done = new Set();
  }
  stop() { this.t = -1; this.rig.held = false; }
  at(s, f) { if (this.t >= s && !this.done.has(s)) { this.done.add(s); f(); } }
  update(dt) {
    if (!this.active) return; this.t += dt; const { rig, body, t } = this; rig.idle = 0; rig.vel = 0;
    if (t < 4) rig.goal.yaw = -0.7 + 0.175 * t;                               // assemblage
    this.at(4.2, () => { rig.goal.dist = 1.75; rig.goal.y = 1.22; });
    if (t > 4 && t < 8) rig.goal.yaw = Math.PI * 2 * (0.5 - 0.5 * Math.cos(Math.PI * (t - 4) / 4)); // tour complet
    this.at(8, () => { rig.goal.dist = 3.5; rig.goal.y = 1; rig.goal.pitch = 0.08; });
    this.at(8.4, () => body.setExplode(1));
    if (t > 8.4 && t < 12) rig.goal.yaw = Math.PI * 2 + Math.sin((t - 8.4) / 3.6 * Math.PI) * 0.55;
    this.at(12, () => body.setExplode(0));
    this.at(13.4, () => body.select(body.groups.get('heart')));
    this.at(16.4, () => body.select(body.groups.get('liver')));
    this.at(18.6, () => { body.select(null); rig.home(); });
    if (t > 20) this.stop();
  }
}
