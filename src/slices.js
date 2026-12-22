// Coupes scanner : atlas CT + atlas d'identifiants -> une image avec l'organe coloré.
import * as THREE from 'three';
export class Slices {
  constructor(meta, base = './models/slices/') {
    this.m = meta.slices; this.groups = meta.groups; this.base = base; this.cache = new Map();
    this.canvas = Object.assign(document.createElement('canvas'), { width: this.m.w, height: this.m.h });
    this.g = this.canvas.getContext('2d', { willReadFrequently: true });
    this.tmp = Object.assign(document.createElement('canvas'), { width: this.m.w, height: this.m.h }).getContext('2d', { willReadFrequently: true });
  }
  atlas(kind, n) {
    const key = kind + n; if (this.cache.has(key)) return this.cache.get(key);
    const p = new Promise((ok, ko) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), ko); i.onerror = () => ko(new Error('coupe introuvable')); i.src = `${this.base}${kind}_${String(n).padStart(2, '0')}.${kind === 'ct' ? 'webp' : 'png'}`; });
    p.catch(() => this.cache.delete(key)); this.cache.set(key, p); return p;
  }
  yOf(i) { return this.m.y0 + i * this.m.dy; }
  // étendue de l'organe en numéros de coupe, d'après les hauteurs de voxels
  range(parts) {
    const z = parts.filter((p) => p.z), n = (v) => (v - this.m.first) / this.m.step;
    if (!z.length) return null;
    const a = Math.ceil(n(Math.min(...z.map((p) => p.z[0])))), b = Math.floor(n(Math.max(...z.map((p) => p.z[1])) - 1));
    const c = (v) => Math.min(this.m.count - 1, Math.max(0, v)); return a <= b ? [c(a), c(b)] : [c(Math.round((a + b) / 2)), c(Math.round((a + b) / 2))];
  }
  async draw(i, groupId, color) {
    const { grid: N, w, h } = this.m, n = Math.floor(i / (N * N)), j = i % (N * N), sx = (j % N) * w, sy = Math.floor(j / N) * h;
    const ticket = this.ticket = {}; const [ct, id] = await Promise.all([this.atlas('ct', n), this.atlas('id', n)]);
    if (ticket !== this.ticket) return null;
    this.g.drawImage(ct, sx, sy, w, h, 0, 0, w, h); this.tmp.drawImage(id, sx, sy, w, h, 0, 0, w, h);
    const px = this.g.getImageData(0, 0, w, h), a = px.data, b = this.tmp.getImageData(0, 0, w, h).data, k = this.groups.indexOf(groupId) + 1;
    const c = new THREE.Color(color), rgb = [c.r ** (1 / 2.2) * 255, c.g ** (1 / 2.2) * 255, c.b ** (1 / 2.2) * 255]; let count = 0;
    for (let q = 0, o = 0; q < w * h; q++, o += 4) {
      if (b[o] !== k) continue; count++;
      const edge = b[o - 4] !== k || b[o + 4] !== k || b[o - w * 4] !== k || b[o + w * 4] !== k, t = edge ? 0.95 : 0.34;
      for (let e = 0; e < 3; e++) a[o + e] = a[o + e] * (1 - t) + rgb[e] * t;
    }
    this.g.putImageData(px, 0, 0); return { count };
  }
}
// La même coupe, posée dans l'hologramme à sa vraie hauteur.
export function makeSlicePlane(slices) {
  const { plane } = slices.m, tex = new THREE.CanvasTexture(slices.canvas); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: tex }, a: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform float a; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = dot(c, vec3(.33)); float s = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); gl_FragColor = vec4((c * mix(vec3(.3, .62, .75), vec3(1.0), smoothstep(.08, .3, s)) * (.45 + l * .9)) * a, 1.0); }',
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(plane.w, plane.h), m);
  // image radiologique (droite du patient à gauche, avant en haut) -> plan horizontal, avant en +Z
  mesh.rotation.x = Math.PI / 2; mesh.scale.y = 1; mesh.position.set(plane.x, 0, plane.z); mesh.renderOrder = 6; mesh.visible = false;
  mesh.userData.tex = tex; return mesh;
}
