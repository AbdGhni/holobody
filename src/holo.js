import * as THREE from 'three';
export function makeMaterial(system, color) {
  const skin = system === 'peau';
  return new THREE.MeshStandardMaterial({ color, roughness: 0.5, transparent: skin, opacity: skin ? 0.12 : 1, depthWrite: !skin });
}
