// Main synthétique : 21 points, posture paramétrable. Coordonnées miroir, x déjà multiplié par le ratio.
export function hand(cx, cy, { pose = 'open', s = 0.22 } = {}) {
  const P = [[0, 0]]; const thumb = pose === 'pinch' ? [[-.25, -.2], [-.38, -.5], [-.3, -.85], [-.2, -1.12]] : pose === 'point' || pose === 'fist' ? [[-.25, -.2], [-.35, -.45], [-.2, -.65], [-.02, -.72]] : [[-.25, -.2], [-.5, -.4], [-.7, -.6], [-.85, -.75]];
  P.push(...thumb);
  [[-.28, 'i'], [0, 'm'], [.2, 'r'], [.38, 'p']].forEach(([x, f]) => {
    if (pose === 'pinch' && f === 'i') return P.push([x, -.95], [x - .05, -1.3], [x + .02, -1.35], [-.16, -1.15]);
    const up = pose === 'open' || pose === 'pinch' || (pose === 'point' && f === 'i');
    P.push(...(up ? [[x, -1], [x, -1.4], [x, -1.65], [x, -1.85]] : [[x, -1], [x, -1.25], [x, -1.0], [x, -.7]]));
  });
  return { landmarks: P.map(([x, y]) => ({ x: cx + x * s, y: cy + y * s })) };
}
