// Plan du site : courbes de niveau tirées du terrain réel, zones, lac, points d'insertion.
import { MAP, PADS, LAKE, SPAWNS, CORE } from '../world/layout.js';
import { terrainHeight } from '../world/heightmap.js';
import { s } from './dom.js';
let paths; const NB = 80, STEP = 12;
function contours() {
  if (paths) return paths;
  const R = MAP.size / 2, c = MAP.size / NB, H = new Float32Array((NB + 1) ** 2), at = (i, j) => H[j * (NB + 1) + i];
  for (let j = 0; j <= NB; j++) for (let i = 0; i <= NB; i++) H[j * (NB + 1) + i] = terrainHeight(-R + i * c, -R + j * c) || 0;
  const out = ['', '']; const E = (a, b, l) => (l - a) / (b - a);
  for (let l = -8, n = 0; l <= 100; l += STEP, n++) for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) {
    const a = at(i, j), b = at(i + 1, j), d = at(i + 1, j + 1), e = at(i, j + 1), p = [];
    if (a > l !== b > l) p.push([i + E(a, b, l), j]); if (b > l !== d > l) p.push([i + 1, j + E(b, d, l)]);
    if (e > l !== d > l) p.push([i + E(e, d, l), j + 1]); if (a > l !== e > l) p.push([i, j + E(a, e, l)]);
    for (let k = 0; k + 1 < p.length; k += 2) out[n % 3 ? 0 : 1] += `M${(-R + p[k][0] * c).toFixed(1)} ${(-R + p[k][1] * c).toFixed(1)}L${(-R + p[k + 1][0] * c).toFixed(1)} ${(-R + p[k + 1][1] * c).toFixed(1)}`;
  }
  return paths = out;
}
/** plan({ spawn, past: [ids déjà courus], label }) ; couleurs héritées de currentColor. */
export function plan({ spawn, past = [], label = true, view = '-215 -205 430 425' } = {}) {
  let c = ['', '']; try { c = contours(); } catch { /* plan sans relief */ }
  const g = s('svg', { class: 'plan', viewBox: view, 'aria-hidden': 'true' },
    s('path', { d: c[0], class: 'niv' }), s('path', { d: c[1], class: 'niv maitre' }),
    s('ellipse', { cx: LAKE.x, cy: LAKE.z, rx: LAKE.rx, ry: LAKE.rz, class: 'lac' }));
  for (const p of PADS) if (p.id !== 'noyau') g.append(p.shape === 'c' ? s('circle', { cx: p.x, cy: p.z, r: p.r, class: 'zone' }) : s('rect', { x: p.x - p.hx, y: p.z - p.hz, width: p.hx * 2, height: p.hz * 2, class: 'zone' }));
  for (const id of past) { const q = SPAWNS[id]?.pos; if (q && id !== spawn) g.append(s('path', { d: `M${q[0]} ${q[2]}L${CORE.x} ${CORE.z}`, class: 'passe' }), s('circle', { cx: q[0], cy: q[2], r: 4, class: 'passe' })); }
  g.append(s('circle', { cx: 0, cy: 0, r: 46, class: 'noyau' }), s('circle', { cx: 0, cy: 0, r: CORE.terraceR, class: 'noyau' }), s('circle', { cx: 0, cy: 0, r: 7, class: 'cible' }));
  const q = SPAWNS[spawn]?.pos;
  if (q) {
    g.append(s('path', { d: `M${q[0]} ${q[2]}L0 0`, class: 'trajet', pathLength: 1 }), s('path', { d: `M${q[0] - 9} ${q[2]}h18M${q[0]} ${q[2] - 9}v18`, class: 'ici' }));
    if (label) g.append(s('text', { x: q[0] > 60 ? q[0] - 14 : q[0] < -60 ? q[0] + 14 : q[0] + 14, y: q[2] + (q[2] < 0 ? -12 : 20), 'text-anchor': q[0] > 60 ? 'end' : 'start' }, SPAWNS[spawn].name));
  }
  return g;
}
export const spawnName = id => SPAWNS[id]?.name || '';
export const spawnDist = id => { const p = SPAWNS[id]?.pos; return p ? Math.round(Math.hypot(p[0], p[2])) : 0; };
