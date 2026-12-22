// Rotation / zoom / cadrage amortis, partagés par la souris, le tactile et les gestes.
import * as THREE from 'three';

export const HOME = { yaw: 0, pitch: 0.02, dist: 3.35, y: 0.95 };
const clamp = THREE.MathUtils.clamp;

export class Rig {
  constructor(camera, pivot) {
    this.camera = camera; this.pivot = pivot;
    this.goal = { ...HOME }; this.now = { ...HOME, dist: HOME.dist + 1.6, yaw: -0.9 };
    this.vel = 0; this.idle = 0; this.held = false; this.autoSpin = true;
  }
  rotate(dx, dy) {
    this.goal.yaw += dx; this.goal.pitch = clamp(this.goal.pitch + dy, -0.7, 0.9);
    this.vel = this.vel * 0.6 + dx * 0.4; this.idle = 0;
  }
  zoom(f) { this.goal.dist = clamp(this.goal.dist * f, 0.55, 4.6); this.idle = 0; }
  pan(dy) { this.goal.y = clamp(this.goal.y + dy, 0.1, 1.85); this.idle = 0; }
  focus(y, dist) { this.goal.y = clamp(y, 0.1, 1.85); if (dist) this.goal.dist = dist; }
  home() { Object.assign(this.goal, HOME, { yaw: Math.round(this.goal.yaw / (2 * Math.PI)) * 2 * Math.PI }); this.vel = 0; }
  settle() { Object.assign(this.now, this.goal); }
  update(dt) {
    this.idle += dt;
    if (!this.held) { // inertie, puis rotation lente au repos
      this.goal.yaw += this.vel * dt * 60; this.vel *= Math.exp(-dt * 3.2);
      if (this.autoSpin && this.idle > 6) this.goal.yaw += dt * 0.16;
    }
    const k = 1 - Math.exp(-dt * 9), kz = 1 - Math.exp(-dt * 4);
    this.now.yaw += (this.goal.yaw - this.now.yaw) * k;
    this.now.pitch += (this.goal.pitch - this.now.pitch) * k;
    this.now.dist += (this.goal.dist - this.now.dist) * kz;
    this.now.y += (this.goal.y - this.now.y) * kz;
    const { yaw, pitch } = this.now, y = this.now.y + 0.05 * (this.open ?? 0), dist = this.now.dist * (1 + 0.18 * (this.open ?? 0)); // recule un peu quand le corps s'ouvre
    this.pivot.rotation.y = yaw;
    this.camera.position.set(0, y + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
    this.camera.lookAt(0, y, 0);
  }
}
