// Plan du site : courbes de niveau tirées du terrain réel, zones, lac, points d'insertion.
import { SITES, PADS, SPAWNS, CORE } from '../world/layout.js';
import { ATELIERS } from '../sites/index.js'; import { INSTITUT } from '../world/institut.js';
import { s } from './dom.js';
const paths = {}, NB = 80;
function contours(S, terrainHeight) {
  if (paths[S.id]) return paths[S.id];
  const STEP = S.courbes ?? 12, R = S.size / 2, c = S.size / NB, H = new Float32Array((NB + 1) ** 2), at = (i, j) => H[j * (NB + 1) + i];
  for (let j = 0; j <= NB; j++) for (let i = 0; i <= NB; i++) H[j * (NB + 1) + i] = terrainHeight(-R + i * c, -R + j * c) || 0;
  const out = ['', '']; const E = (a, b, l) => (l - a) / (b - a);
  for (let l = -8 - 1e-4, n = 0; l <= 100; l += STEP, n++) for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) {
    const a = at(i, j), b = at(i + 1, j), d = at(i + 1, j + 1), e = at(i, j + 1), p = [];
    if (a > l !== b > l) p.push([i + E(a, b, l), j]); if (b > l !== d > l) p.push([i + 1, j + E(b, d, l)]);
    if (e > l !== d > l) p.push([i + E(e, d, l), j + 1]); if (a > l !== e > l) p.push([i, j + E(a, e, l)]);
    for (let k = 0; k + 1 < p.length; k += 2) out[n % 3 ? 0 : 1] += `M${(-R + p[k][0] * c).toFixed(1)} ${(-R + p[k][1] * c).toFixed(1)}L${(-R + p[k + 1][0] * c).toFixed(1)} ${(-R + p[k + 1][1] * c).toFixed(1)}`;
  }
  return paths[S.id] = out;
}
/** Où trouver la cible quand elle bouge loin du centre : sa place au départ, puis ses trente premières secondes. null à l'Institut, sans trajet, ou s'il a un sosie (le plan le trahirait) ; en filature, sa seule place. */
export function piste(spawn, m) {
  if (!m?.chemin || m.double || (SPAWNS[spawn]?.site ?? 'institut') === 'institut') return null; const L = [], q = {};
  try { for (let t = 0; t <= (m.type === 'filature' ? 0 : 30); t += .5) { m.chemin(t, q); if (!Number.isFinite(q.x + q.z)) return null; L.push([q.x, q.z]); } } catch { return null; } return L;
}
/** plan({ spawn, mission, past: [ids déjà courus], label, large }) ; un site peut fournir `courbes` (pas des niveaux) ou `pates` (tracé SVG des pâtés de maisons : il remplace les niveaux) ; couleurs héritées de currentColor. */
export function plan({ spawn, mission, past = [], label = true, large = false } = {}) {
  const S = SITES[SPAWNS[spawn]?.site] ?? SITES.institut, chez = S === SITES.institut, k = S.size / 480, L = S.lac, view = large ? `${-300 * k} ${-205 * k} ${600 * k} ${425 * k}` : `${-215 * k} ${-205 * k} ${430 * k} ${425 * k}`;
  let c = ['', '']; if (!S.pates) try { c = contours(S, (ATELIERS[S.id]?.site ?? INSTITUT).height); } catch { /* plan sans relief */ }
  const g = s('svg', { class: 'plan', viewBox: view, 'aria-hidden': 'true' },
    s('path', { d: c[0], class: 'niv' }), s('path', { d: c[1], class: 'niv maitre' }),
    L && s('ellipse', { cx: L.x, cy: L.z, rx: L.rx, ry: L.rz, class: 'lac' }), S.pates ? s('path', { d: S.pates, class: 'pates' }) : S.rues && s('path', { d: S.rues, class: 'rues' }));
  const T = piste(spawn, mission), [bx, bz] = T?.[0] ?? [0, 0];
  if (chez) for (const p of PADS) if (p.id !== 'noyau') g.append(p.shape === 'c' ? s('circle', { cx: p.x, cy: p.z, r: p.r, class: 'zone' }) : s('rect', { x: p.x - p.hx, y: p.z - p.hz, width: p.hx * 2, height: p.hz * 2, class: 'zone' }));
  for (const id of past) { const q = SPAWNS[id]?.pos; if (q && id !== spawn) g.append(s('path', { d: `M${q[0]} ${q[2]}L${CORE.x} ${CORE.z}`, class: 'passe' }), s('circle', { cx: q[0], cy: q[2], r: 4, class: 'passe' })); }
  g.append(...[s('circle', { cx: 0, cy: 0, r: S.coeur.r, class: 'noyau' }), chez && s('circle', { cx: 0, cy: 0, r: CORE.terraceR, class: 'noyau' }), T && s('path', { d: 'M' + T.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'), class: 'va' }), s('circle', { cx: bx, cy: bz, r: 7 * k, class: 'cible' })].filter(Boolean));
  const q = SPAWNS[spawn]?.pos;
  if (q) {
    g.append(s('path', { d: `M${q[0]} ${q[2]}L${bx} ${bz}`, class: 'trajet', pathLength: 1 }), s('path', { d: `M${q[0] - 9} ${q[2]}h18M${q[0]} ${q[2] - 9}v18`, class: 'ici' }));
    if (label) g.append(s('text', { transform: `scale(${k})`, x: (q[0] + (q[0] > 60 ? -14 : 14)) / k, y: (q[2] + (q[2] < 0 ? -12 : 20)) / k, 'text-anchor': q[0] > 60 ? 'end' : 'start' }, SPAWNS[spawn].name));
  }
  return g;
}
export const spawnName = id => SPAWNS[id]?.name || '';
export const spawnDist = (id, m) => { const p = SPAWNS[id]?.pos, b = piste(id, m)?.[0] ?? [0, 0]; return p ? Math.round(Math.hypot(p[0] - b[0], p[2] - b[1])) : 0; };
