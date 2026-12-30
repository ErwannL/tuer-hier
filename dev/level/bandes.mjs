// Les deux enregistreurs du chapitre d'une époque sont-ils accessibles à pied ? On remonte le chemin à l'envers depuis chacun, jusqu'à LOIN mètres, puis on cherche s'il y a où se tenir.
// Sans grappin ni appuis mobiles : « isolé » veut dire à vérifier, pas impossible. node dev/level/bandes.mjs <époque> [enregistreur]
import { world, pathfinder } from './chemin.mjs'; import { SPAWNS, siteDe } from '../../src/world/layout.js'; import { CHAPTERS, LORE } from '../../src/story/story.js';
import { LORE_SPOTS } from '../../src/level/lore.js'; import { bandesDe } from '../../src/level/caches.js'; import { ATELIERS } from '../../src/sites/index.js';
const era = process.argv[2] ?? 'nuit', LOIN = 35, c = CHAPTERS.findIndex(C => C.era === era), W = world(era), P = pathfinder(W), id = siteDe(era).id, L = id === 'institut' ? LORE_SPOTS : bandesDe(id, ATELIERS[id].site.height, ATELIERS[id].niveau.lore); let mal = 0;
const SAUTS = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const d = Math.hypot(i, j); if (d > 1.5 && d <= 6.5) SAUTS.push([i, j, d]); }
for (const l of L.filter(l => LORE.find(x => x.id === l.id).chapter === c + 1 && (!process.argv[3] || process.argv[3] === l.id))) {
  const [x, y, z] = l.at(W.k), Q = [], vu = new Set(), K = n => `${n.i},${n.j},${Math.round(n.y * 2)}`, met = n => { const k = K(n); if (!vu.has(k)) { vu.add(k); Q.push(n); } }, t0 = Date.now();
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = Math.round(x) + i, b = Math.round(z) + j; for (const h of P.levels(a, b)) if (Math.hypot(a - x, h - y, b - z) < 1.85) met({ i: a, j: b, y: h }); }
  const debout = Q.length; let loin = null, sauts = false;
  for (const saute of [false, true]) { if (loin) break; sauts = saute; for (let q = 0; q < Q.length && !loin && Date.now() - t0 < 40000; q++) { const n = Q[q]; if (Math.hypot(n.i - x, n.j - z) > LOIN) { loin = n; break; }
    for (const [a, b, d] of saute ? SAUTS : [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [-1, 1, 1.42], [1, -1, 1.42], [-1, -1, 1.42]]) for (const h of P.levels(n.i + a, n.j + b)) { const p = { i: n.i + a, j: n.j + b, y: h }; if (!vu.has(K(p)) && (saute ? P.jumpable : P.walkable)(p, n.i, n.j, n.y, d)) met(p); }
    if (saute) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const h of P.levels(n.i + a, n.j + b)) { const p = { i: n.i + a, j: n.j + b, y: h }; if (!vu.has(K(p)) && P.walkable(p, n.i, n.j, n.y, 1)) met(p); } } }
  if (!loin) mal++; const bas = Q.reduce((m, n) => n.y < m.y ? n : m, Q[0] ?? { y: 0 });
  console.log(c + 1, l.id, l.lieu, [x, y, z].map(v => v.toFixed(1)).join(), CHAPTERS[c].loops.map((b, k) => `b${k + 1} ${Math.round(Math.hypot(SPAWNS[b.spawn].pos[0] - x, SPAWNS[b.spawn].pos[2] - z))} m`).join(' '), '->', !debout ? 'NULLE PART OÙ SE TENIR' : loin ? `accessible ${sauts ? 'en sautant' : 'en marchant'}` : `ISOLÉ (${Q.length} appuis, le plus bas ${bas.y.toFixed(1)} en ${bas.i},${bas.j})`);
}
process.exitCode = mal ? 1 : 0;
