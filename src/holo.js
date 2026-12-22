// Matériau holographique. Mélange prémultiplié : alpha = 1 -> verre sombre qui occulte,
// alpha = 0 -> pure lumière additive. On glisse de l'un à l'autre pour sélectionner / estomper.
import * as THREE from 'three';

export const shared = {
  uTime: { value: 0 }, uScan: { value: -1 }, uReveal: { value: 3 }, uExplode: { value: 0 }, uGlow: { value: 1 }, uCalm: { value: 0 },
};

const vertex = /* glsl */`
varying vec3 vN, vView, vLocal; varying float vY;
void main() {
  vLocal = position;
  vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y;
  vec4 mv = viewMatrix * w; vView = -mv.xyz; vN = normalMatrix * normal;
  gl_Position = projectionMatrix * mv;
}`;

const fragment = /* glsl */`
uniform vec3 uColor; uniform float uTime, uScan, uReveal, uExplode, uGlow;
uniform float uBody, uRim, uFill, uPower, uLines, uFocus, uDim, uFade;
varying vec3 vN, vView, vLocal; varying float vY;
float line(float x, float w) { float f = fwidth(x); return (1.0 - smoothstep(w, w + f * 1.5, abs(fract(x - .5) - .5))) * (1.0 - smoothstep(.25, .6, f)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float edge = uReveal - vY + (hash(floor(vLocal.xz * 260.0)) - .5) * .05;
  if (edge < 0.0) discard;
  vec3 n = normalize(vN), v = normalize(vView);
  float ndv = abs(dot(n, v));
  float rim = pow(1.0 - ndv, uPower);
  float wrap = .5 + .5 * dot(n, normalize(vec3(-.35, .75, .55)));
  vec3 hot = mix(uColor, vec3(1.0), .28);
  // relief discret + contour néon
  vec3 c = uColor * (uFill * (.25 + .75 * wrap * wrap)) + mix(uColor, hot, rim * rim) * rim * uRim;
  c += uColor * line(vLocal.y * 90.0, .06) * uLines * (.35 + rim);
  // nappe de scan : trait vif + traînée
  float d = vY - uScan;
  float beam = exp(-d * d * 26000.0) + .22 * exp(-abs(d) * 16.0) * step(d, 0.0);
  c += (hot * .75 + .1) * beam * (.35 + rim) * (1.0 - uDim * .8);
  // front d'assemblage au démarrage
  c += vec3(.55, .93, 1.0) * exp(-edge * 34.0) * .7;
  // respiration lumineuse
  c *= 1.0 + .035 * sin(uTime * 2.1 + vY * 9.0);
  float pulse = .85 + .15 * sin(uTime * 3.2);
  c *= 1.0 + uFocus * .5 * pulse; c += uColor * uFocus * .22 * rim;
  float a = uBody * (1.0 - uDim);
  c *= mix(1.0, .16, uDim) * uFade * uGlow;
  gl_FragColor = vec4(c, a * uFade);
}`;

// body : opacité ; rim : contour ; fill : relief ; power : finesse du contour ; lines : courbes de niveau
const LOOK = {
  organe: { uBody: 0.94, uRim: 0.8, uFill: 0.26, uPower: 2.4, uLines: 0.05, order: 0 },
  respiratoire: { uBody: 0.3, uRim: 0.55, uFill: 0.1, uPower: 1.9, uLines: 0.05, order: 1 }, // translucide : on voit le cœur
  os:     { uBody: 0.0, uRim: 0.36, uFill: 0.03, uPower: 2.0, uLines: 0.0, order: 2 },
  muscle: { uBody: 0.0, uRim: 0.16, uFill: 0.015, uPower: 2.2, uLines: 0.1, order: 3 },
  peau:   { uBody: 0.0, uRim: 0.3, uFill: 0.0, uPower: 3.0, uLines: 0.05, order: 4 },
};

export function makeMaterial(system, color) {
  const { order, ...look } = LOOK[system] ?? LOOK.organe;
  const uniforms = { ...shared, uColor: { value: color }, uFocus: { value: 0 }, uDim: { value: 0 }, uFade: { value: 1 } };
  for (const k in look) uniforms[k] = { value: look[k] };
  const m = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, uniforms, transparent: true, depthWrite: look.uBody > 0.5,
    side: THREE.FrontSide, blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  m.userData.order = order;
  m.setState = (part, body) => {
    uniforms.uFocus.value = part.focus; uniforms.uDim.value = part.dim;
    if (look.uBody > 0.5) m.depthWrite = part.dim < 0.5;
    // la peau et les muscles s'effacent quand le corps s'ouvre
    if (system === 'peau') uniforms.uFade.value = 1 - body.explode * 0.85;
    if (system === 'muscle') uniforms.uFade.value = 1 - body.explode * 0.45;
  };
  return m;
}
