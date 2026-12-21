// Souris + tactile : glisser = tourner, molette / pincement = zoom, clic = sélection.
import * as THREE from 'three';

export function attachMouse(el, { rig, body, camera, onSelect = (p) => body.select(p) }) {
  const pts = new Map(); let moved = 0, pinch = 0;
  const ndc = new THREE.Vector2();
  const toNdc = (e) => ndc.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  let hoverEvt = null, queued = false;
  const hover = () => {
    queued = false; if (!hoverEvt || pts.size) return;
    body.hovered = body.pick(toNdc(hoverEvt), camera);
    el.classList.toggle('pointing', !!body.hovered);
  };
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId); pts.set(e.pointerId, e);
    if (pts.size === 1) moved = 0; rig.held = rig.mouse = true; rig.vel = 0; el.classList.add('dragging');
  });
  el.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) { hoverEvt = e; if (!queued) { queued = true; requestAnimationFrame(hover); } return; }
    const dx = e.clientX - p.clientX, dy = e.clientY - p.clientY;
    moved += Math.abs(dx) + Math.abs(dy); pts.set(e.pointerId, e);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinch) rig.zoom(pinch / d); pinch = d;
    } else if (e.shiftKey || e.buttons & 2) rig.pan(dy * 0.0016);
    else rig.rotate(dx * 0.0075, dy * 0.004);
  });
  const up = (e) => {
    if (!pts.delete(e.pointerId)) return;
    pinch = 0; if (pts.size) return;
    rig.held = rig.mouse = false; el.classList.remove('dragging');
    if (e.type === 'pointerup' && moved < 6 && e.button === 0) onSelect(body.pick(toNdc(e), camera));
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('wheel', (e) => { e.preventDefault(); rig.zoom(Math.exp(e.deltaY * 0.0011)); }, { passive: false });
}
