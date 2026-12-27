// Vérifie par le calcul : trajets de chaque point de départ au pied de la terrasse (A* sur les collisions réelles),
// ronde de la cible (sol, dégagement), lignes de tir depuis les départs, postes de garde, enregistreurs, budget.
// node dev/level/verify.mjs [époque,...]
import { V, world, pathfinder, flat } from './chemin.mjs'; import { SPAWNS, TARGET_ROUTES, ERAS } from '../../src/world/layout.js';
import { LORE_SPOTS } from '../../src/level/lore.js'; import { guardPosts } from '../../src/level/posts.js';
const eras = (process.argv.slice(2).find(a => a !== '-v') || Object.keys(ERAS).join()).split(','), full = process.argv.includes('-v');
// Voies B et C des débris : écart bord à bord entre appuis successifs, mobiles pris sur toute leur course.
import { STONES, MOVERS } from '../../src/level/zones/debris.js';
function lanes() { const st = (x, z, y, sx, sz) => ({ x0: x - sx / 2 + .3, x1: x + sx / 2 - .3, z0: z - sz / 2 + .3, z1: z + sz / 2 - .3, y }), L = {}; for (const [l, x, z, y, sx, sz] of STONES) (L[l] ??= []).push([st(x, z, y, sx, sz)]);
  for (const [i, m] of MOVERS.entries()) { const P = []; for (let a = 0; a < 6.28; a += .3) P.push(st(m.c[0] + m.d[0] * Math.sin(a), m.c[2] + m.d[2] * Math.cos(a), m.c[1] + m.size[1] / 2 + m.d[1] * Math.sin(a), m.size[0], m.size[2])); (i === 0 || i === 3 ? L.B : L.C).push(P); }
  const quai = [st(53, -6, 20.7, 13, 17)], belv = [st(168, -30, 30.06, 16, 13)], mur = [st(42, -17.4, 29.88, 1.4, 4)]; for (const l of 'ABC') { const N = [belv, ...L[l].sort((a, b) => b[0].x0 - a[0].x0), l === 'C' ? mur : quai], out = []; for (let i = 1; i < N.length; i++) { let best = 1e9; for (let j = Math.max(0, i - 2); j < i; j++) for (const a of N[j]) for (const b of N[i]) { const d = Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1)), dy = b.y - a.y; if (dy < 3) best = Math.min(best, d); } out.push(best.toFixed(1)); if (best > 6.2 && !((l === 'B' && (i === 2 || i === N.length - 1)) || (l === 'C' && i === 5))) warn('voie', l, 'saut de', best.toFixed(1), 'm avant l’appui', i); } console.log('voie', l, ': sauts (m)', out.join(' ')); } }
let bad = 0; const warn = (...a) => { bad++; console.log('  !!', ...a); };
lanes();
for (const era of eras) {
  const W = world(era), { k, ground, clear, free, hit } = W; let T = 0; for (const b of k.buckets.values()) T += b.i.n / 3; for (const d of k.dyn) if (d.matrices) T += d.matrices.length * 20;
  console.log(`\n== ${era} : ${k.buckets.size} lots, ${T | 0} triangles, ${W.colTris | 0} triangles de collision, ${k.lamps.length} lampes`);
  // --- ronde de la cible
  const R = TARGET_ROUTES[era], pts = []; for (let i = 0; i < R.length; i++) { const a = R[i].p, b = R[(i + 1) % R.length].p, l = Math.hypot(a[0] - b[0], a[2] - b[2]); for (let d = 0; d < l; d += .5) { const t = d / l; pts.push([a[0] + (b[0] - a[0]) * t, a[1], a[2] + (b[2] - a[2]) * t]); } }
  for (const p of pts) { const g = ground(p[0], p[2], p[1] + 1); if (g === null || Math.abs(g - p[1]) > .06) { warn('ronde : sol', p.map(v => +v.toFixed(1)).join(), g?.toFixed(2)); break; } } for (const p of pts) if (!free(p[0], p[1] + .02, p[2])) { warn('ronde : obstacle', p.map(v => +v.toFixed(1)).join()); break; }
  // --- lignes de tir depuis les départs (rayon de 3 m) et depuis le site
  for (const [id, s] of Object.entries(SPAWNS).filter(e => e[1].site === 'institut')) { let n = 0; for (const [dx, dz] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) { const g = ground(s.pos[0] + dx, s.pos[2] + dz, s.pos[1] + 1.2); if (g === null) continue; for (const p of pts) for (const h of [.9, 1.65]) if (clear(V(s.pos[0] + dx, g + 1.68, s.pos[2] + dz), V(p[0], p[1] + h, p[2]))) n++; } if (n) warn('tir possible depuis le départ', id, n); }
  { const dirs = new Set(); for (let az = 0; az < 360; az += 15) for (const [r, y] of [[13.5, 35.7], [22, 27.7], [34, 21.7], [40, 21.7], [40, 37], [45.3, 31.5]]) { const x = Math.sin(az * Math.PI / 180) * r, z = -Math.cos(az * Math.PI / 180) * r, g = ground(x, z, y + .2, 3.5); if (g === null) continue; if (pts.some(p => clear(V(x, g + 1.68, z), V(p[0], p[1] + 1.3, p[2])))) dirs.add(az); } console.log('  azimuts avec ligne de tir :', dirs.size, '/ 24'); if (dirs.size < 10) warn('trop peu de lignes de tir'); }
  // --- trajets : A* au mètre ; marche, montée, saut, chute, rétablissement (chemin.mjs)
  const { levels, find } = pathfinder(W);
  for (const [id, s] of [...Object.entries(SPAWNS).filter(e => e[1].site === 'institut'), ['(gouffre)', { pos: [104, -7.95, 2] }]]) {
    const si = Math.round(s.pos[0]), sj = Math.round(s.pos[2]); if (!levels(si, sj).some(y => Math.abs(y - s.pos[1]) < 1.2)) { warn('départ bouché', id, levels(si, sj)); continue; } const g0 = ground(s.pos[0], s.pos[2], s.pos[1] + 1.5); if (Math.abs(g0 - s.pos[1]) > .25) warn('départ', id, 'sol à', g0?.toFixed(2)); if (!free(s.pos[0], g0 + .06, s.pos[2])) warn('départ encombré', id);
    const a = find(s.pos, false), b = find(s.pos, true); if (process.env.TRAJETS) for (const [m, r] of [['marche', a], ['parkour', b]]) (globalThis.TR ??= {})[era + '/' + id + '/' + m] = flat(r);
    const f = n => n ? `${n.t.toFixed(1)} s, ${n.L.toFixed(0)} m${n.jumps ? `, ${n.jumps} sauts` : ''}` : 'AUCUN'; console.log(`  ${id.padEnd(11)} marche ${f(a).padEnd(18)} parkour ${f(b)}`); if (!b || b.t > 60 || (id !== '(gouffre)' && a && a.t < 20)) warn('trajet impossible ou trop long', id); if (full && b) console.log(flat(b).filter((_, i) => i % 6 === 0).map(p => p.slice(0, 3).join(' ')).join(' | '));
  }
  // --- postes et cachettes
  const posts = guardPosts(k), seen = {}; for (const d of [0, .5, 1]) { const L = posts(era, d); seen[d] = L.length; if (d === 1) for (const p of L) if (p.type !== 'drone') for (const q of p.route) { const g = ground(q[0], q[2], q[1] + .8); if (g === null || Math.abs(g - q[1]) > .15) warn('poste sans sol', p.id, q.map(v => +v.toFixed(1)).join(), g?.toFixed(2)); else if (!free(q[0], q[1] + .08, q[2])) warn('poste encombré', p.id, q.map(v => +v.toFixed(1)).join()); } } for (const p of posts(era, 1)) if (p.type === 'garde') for (let i = 0; i < p.route.length && p.route.length > 1; i++) { const a = p.route[i], b = p.route[(i + 1) % p.route.length]; for (let t = 0; t < 1; t += .1) { const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; if (!free(x, a[1] + (b[1] - a[1]) * t + .08, z)) { warn('ronde encombrée', p.id, x.toFixed(1), z.toFixed(1)); break; } } } console.log('  gardes (facile/moyen/difficile) :', [seen[0], seen['0.5'], seen[1]].join(' / '));
  for (const l of LORE_SPOTS) { const p = l.at(k), g = ground(p[0], p[2], p[1] + .3, 1.2); if (g === null || Math.abs(g - p[1]) > .06) warn('enregistreur', l.id, p.map(v => +v.toFixed(2)).join(), 'sol', g?.toFixed(2)); }
}
console.log(bad ? `\n${bad} anomalie(s)` : '\nTout est bon.'); process.exitCode = bad ? 1 : 0;

if (process.env.TRAJETS) (await import('node:fs')).writeFileSync(process.env.TRAJETS, JSON.stringify(globalThis.TR));
