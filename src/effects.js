// Socle projecteur, faisceau, nappe de scan, particules de surface et poussière.
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { shared } from './holo.js';

const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const uvVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
export const pixel = { value: 1 };

export function makeStage() {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.ShaderMaterial({
    ...additive, side: THREE.DoubleSide, uniforms: shared, vertexShader: uvVert,
    fragmentShader: /* glsl */`
    varying vec2 vUv; uniform float uTime, uScan, uReveal;
    float ring(float r, float R, float w) { float f = fwidth(r); return 1.0 - smoothstep(w, w + f * 1.5, abs(r - R)); }
    void main() {
      vec2 p = (vUv - .5) * 3.4; float r = length(p), a = atan(p.y, p.x) / 6.28318;
      float c = ring(r, .46, .003) * .9 + ring(r, .52, .0012) * .5;
      c += ring(r, .6, .009) * step(.62, fract(a * 3.0 + uTime * .035)) * .55;
      c += ring(r, .74, .0012) * .35 + ring(r, .78, .012) * step(.86, fract(a * 72.0)) * .35;
      c += ring(r, .98, .002) * step(.3, fract(a * 5.0 - uTime * .02)) * .3 + ring(r, 1.3, .0012) * .12;
      c += exp(-r * r * 9.0) * .16;
      float w = fract(uTime * .22) * 1.6; c += ring(r, w, .004) * .3 * (1.0 - w / 1.6);
      vec3 col = mix(vec3(.18, .72, 1.0), vec3(.8, .97, 1.0), ring(r, .46, .003));
      gl_FragColor = vec4(col * c * smoothstep(1.7, .7, r) * .8, 1.0);
    }` }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.03; g.add(floor);

  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.46, 2.05, 64, 1, true), new THREE.ShaderMaterial({
    ...additive, side: THREE.DoubleSide, uniforms: shared, vertexShader: /* glsl */`
    varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 m = modelViewMatrix * vec4(position,1.); vV = -m.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * m; }`,
    fragmentShader: /* glsl */`
    varying vec2 vUv; varying vec3 vN, vV; uniform float uTime;
    void main() {
      float soft = pow(abs(dot(normalize(vN), normalize(vV))), 1.4);
      float rays = .65 + .35 * sin(vUv.x * 190.0 + sin(uTime * .3 + vUv.x * 30.0) * 2.0);
      gl_FragColor = vec4(vec3(.12, .5, .72) * pow(1.0 - vUv.y, 2.4) * rays * soft * .17, 1.0);
    }` }));
  cone.position.y = 1.0; g.add(cone);

  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.ShaderMaterial({
    ...additive, side: THREE.DoubleSide, uniforms: shared, vertexShader: uvVert,
    fragmentShader: /* glsl */`
    varying vec2 vUv; uniform float uTime, uScan;
    void main() {
      float r = length(vUv - .5) * 1.5, f = fwidth(r);
      float ring = 1.0 - smoothstep(.0015, .0015 + f * 1.5, abs(r - .52));
      float on = smoothstep(-.02, .1, uScan) * smoothstep(1.95, 1.85, uScan);
      gl_FragColor = vec4(vec3(.3, .85, 1.0) * (ring * .55 + smoothstep(.52, .2, r) * .035) * step(r, .53) * on, 1.0);
    }` }));
  sheet.rotation.x = -Math.PI / 2; g.add(sheet); g.userData.sheet = sheet;
  return g;
}

const glPoint = 'gl_PointSize = clamp(uPx * size * projectionMatrix[1][1] / -mv.z, 1.0, 14.0 * max(1.0, uPx / 900.0));';
const pointFrag = /* glsl */`varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.0; gl_FragColor = vec4(vC * vA * smoothstep(1.0, .1, d), 1.0); }`;

// Points posés sur la silhouette : ils scintillent, s'écartent au passage du scan et s'envolent à l'éclatement.
export function makeSurfaceParticles(geometry, count) {
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geometry)).build();
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), rnd = new Float32Array(count);
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < count; i++) { sampler.sample(p, n); p.toArray(pos, i * 3); n.toArray(nor, i * 3); rnd[i] = Math.random(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1));
  const m = new THREE.ShaderMaterial({ ...additive, uniforms: { ...shared, uPx: pixel }, fragmentShader: pointFrag, vertexShader: /* glsl */`
    attribute float rnd; uniform float uTime, uScan, uReveal, uExplode, uCalm, uPx; varying float vA; varying vec3 vC;
    void main() {
      vec3 q = position; float d = q.y - uScan;
      float hit = exp(-d * d * 1400.0);
      q += normal * (.004 + hit * .02 * rnd + uExplode * (.05 + .3 * rnd * rnd));
      q.y += uExplode * .12 * sin(uTime * .5 + rnd * 40.0);
      float edge = uReveal - position.y;                       // assemblage : pluie de points sous le front
      float fly = smoothstep(.0, -.55, edge); q.y += fly * (.3 + rnd * .5); q.xz *= 1.0 + fly * rnd * 1.4;
      vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv;
      float tw = pow(.5 + .5 * sin(uTime * (1.0 + rnd * 2.0) + rnd * 90.0), 3.0);
      float size = .0022 + .0018 * tw + .003 * hit; ${glPoint}
      vA = (.1 + .4 * tw + hit * .9) * (1.0 - uExplode * .55) * (1.0 - uCalm * .7) * smoothstep(-.6, -.2, edge) * (1.0 + fly);
      vC = mix(vec3(.16, .7, 1.0), vec3(.85, .98, 1.0), max(hit, tw * .4));
    }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; return pts;
}

export function makeDust(count) {
  const pos = new Float32Array(count * 3), rnd = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.283, r = 0.25 + Math.sqrt(Math.random()) * 1.7;
    pos.set([Math.cos(a) * r, Math.random() * 2.3, Math.sin(a) * r], i * 3); rnd[i] = Math.random();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1));
  const m = new THREE.ShaderMaterial({ ...additive, uniforms: { ...shared, uPx: pixel }, fragmentShader: pointFrag, vertexShader: /* glsl */`
    attribute float rnd; uniform float uTime, uPx; varying float vA; varying vec3 vC;
    void main() {
      vec3 q = position; q.y = mod(q.y + uTime * (.02 + rnd * .05), 2.3); q.x += sin(uTime * .3 + rnd * 50.0) * .03;
      vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv;
      float size = .002 + rnd * .0035; ${glPoint}
      vA = (.12 + .3 * rnd) * smoothstep(0.0, .25, q.y) * smoothstep(2.3, 1.7, q.y); vC = vec3(.25, .75, 1.0);
    }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; return pts;
}
