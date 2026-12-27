// Temps de référence de chaque boucle, détour de l'objectif compris, par le calcul de trajet du niveau : node dev/jeu/missions-par.mjs [chapitre.boucle]
// Vérifie aussi que chaque objectif est atteignable, à toutes ses variantes.
import { world, pathfinder, V } from '../level/chemin.mjs'; import { MISSIONS } from '../../src/game/missions/data.js'; import { SPAWNS, ERAS } from '../../src/world/layout.js'; import { CHAPTERS } from '../../src/story/story.js';
const only = process.argv[2], eras = Object.keys(ERAS);
for (const [c, C] of MISSIONS.entries()) {
  if (only && +only.split('.')[0] !== c || ERAS[eras[c]].site !== 'institut') continue; /* ville et désert : temps donnés par le plan du site, détour estimé à la main */ const W = world(eras[c]), F = pathfinder(W); let bad = 0;
  const vers = (a, b, r = 2.5) => { const n = F.find(a, true, 400000, (i, y, j) => Math.hypot(i - b[0], j - b[2]) < r && Math.abs(y - b[1]) < 2); return n ? { t: n.t, p: [n.i, n.y, n.j] } : null; };
  /** Premier point du trajet d'où l'on voit b à moins de d mètres : on tire le relais sans aller le toucher. */
  const voit = (a, b, j = false, d = 26) => { const e = V(b[0], b[1] + 1, b[2]), n = F.find(a, j, 400000, (i, y, k) => Math.hypot(i - b[0], k - b[2]) < d && W.clear(V(i, y + 1.6, k), e)); return n ? { t: n.t, p: [n.i, n.y, n.j] } : null; };
  for (const [l, m] of C.entries()) {
    if (only?.includes('.') && +only.split('.')[1] !== l) continue; const saut = ['tourelles', 'badge', 'perchoir'].includes(m.type); /* en sautant : la marche seule n'y mène pas toujours */ const s = SPAWNS[CHAPTERS[c].loops[l].spawn].pos, but = (a, j = false) => F.find(a, j)?.t ?? NaN, sec = but(s), R = [];
    if (['relais', 'courant'].includes(m.type)) { for (let i = 0; i < m.points.length; i++) for (let j = 0; j < m.points.length; j++) if (i !== j) { const a = voit(s, m.points[i]), b = a && voit(a.p, m.points[j]); R.push([`${i}>${j}`, b ? a.t + .8 + b.t + .8 + but(b.p) : NaN]); } }
    else if (['effondrement', 'tourelles'].includes(m.type)) for (const [i, q] of m.points.entries()) { const a = voit(s, q, saut); R.push([i, a ? a.t + .8 + but(a.p, saut) : NaN]); }
    else if (m.type === 'badge') for (const [i, q] of m.points.entries()) { const a = vers(s, q); R.push([i, a ? a.t + but(a.p, saut) : NaN]); }
    else if (m.type === 'perchoir') for (const [i, q] of m.points.entries()) { const a = vers(s, q); R.push([i, a ? a.t + 3 : NaN]); }
    else if (m.type === 'piste') { const o = m.chemin(20), a = vers(s, [o.x, o.y, o.z], 20); R.push(['piste', a?.t ?? NaN]); }
    else if (m.type === 'passerelle') { const n = F.find(s, saut, 400000, (i, y, j) => Math.abs(y - 34) < .5 && Math.hypot(i, j) < 14); R.push(['monter', n?.t ?? NaN]); }
    if (R.some(r => !Number.isFinite(r[1]))) bad++;
    console.log(`${c}.${l}`, m.type.padEnd(13), 'direct', sec.toFixed(1), '| avec objectif', R.map(r => `${r[0]}: ${r[1].toFixed(1)}`).join('  '), '| par', m.par, 'avance', m.avance);
  }
  if (bad) process.exitCode = 1;
}
