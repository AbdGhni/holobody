// Chaîne de post-traitement : bloom demi-résolution, puis une passe unique (tone mapping, vignette, grain).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function makePost(renderer, scene, camera) {
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.55, 0.55, 0.28);
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: 1 }, uGlitch: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uTime, uAspect, uGlitch;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0.0, 1.0); }
    void main() {
      vec2 uv = vUv, c = vUv - .5;
      float band = step(.93, hash(vec2(floor(uv.y * 60.0), floor(uTime * 24.0)))) * uGlitch;
      uv.x += band * .02 * (hash(vec2(floor(uTime * 24.0), 1.0)) - .5);
      vec2 ab = c * dot(c, c) * (.007 + uGlitch * .02);
      vec3 col = vec3(texture2D(tDiffuse, uv + ab).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - ab).b);
      vec2 q = c * vec2(uAspect, 1.0);
      col += vec3(.004, .021, .032) * smoothstep(1.0, .0, length(q * vec2(.8, 1.0))) + vec3(.0008, .0028, .0042);
      col *= 1.0 - smoothstep(.45, 1.15, length(q)) * .5;
      col = pow(aces(col * 1.05), vec3(1.0 / 2.2));
      col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - .5) * .014; // grain : casse les aplats sombres
      gl_FragColor = vec4(col, 1.0);
    }` });
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(finish);
  return { composer, bloom, finish, resize(w, h, pr) { composer.setPixelRatio(pr); composer.setSize(w, h); bloom.setSize(w * pr * 0.5, h * pr * 0.5); finish.uniforms.uAspect.value = w / h; } };
}
