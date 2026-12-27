// Cherche les pièges : des marcheurs au hasard (graine fixe) explorent la carte avec la vraie physique, en repartant toujours des endroits
// les moins vus. Chaque endroit où l'un d'eux s'est posé doit avoir une sortie vers le Noyau. Signale aussi : sous le terrain, hors carte, immobile.
// node dev/level/pieges.mjs <époque> [secondes simulées par graine = 1500] [graine = 1]
import { banc } from './banc.mjs'; import { world, pathfinder, goal as noyau } from './chemin.mjs'; import { rng } from '../../src/level/builder.js'; import { SPAWNS as SI, LAKE as LI, siteDe, spawnsDe } from '../../src/world/layout.js'; import { terrainHeight } from '../../src/world/heightmap.js'; import { ATELIERS } from '../../src/sites/index.js';
const SITE = siteDe(process.argv[2] ?? 'nuit'), inst = SITE.id === 'institut', SPAWNS = inst ? SI : Object.fromEntries(spawnsDe(process.argv[2]).map(q => [q, SI[q]])), LAKE = inst ? LI : { z: 1e6, rz: 0 }, H = inst ? terrainHeight : ATELIERS[SITE.id].site.height, LIM = SITE.size / 2 - 1, PUITS = inst ? [[104, -7.9, 2]] : [], goal = inst ? noyau : Object.assign((x, y, z) => Math.hypot(x, z) < 26 && Math.abs(y - H(x, z)) < 1.2, { coeur: 26 });
const [era = 'nuit', total = 1500, seed = 1] = process.argv.slice(2).map((v, i) => i ? +v : v), b = await banc(era), { p, keys, hits, ctx } = b, r = rng(seed * 7919), F = pathfinder(world(era)), f1 = a => a.map(v => +v.toFixed(1)).join(' ');
const cell = v => [Math.floor(v[0] / 4), Math.floor(v[1] / 3), Math.floor(v[2] / 4)].join(), seen = new Map(), alert = new Map(), note = (type, pos, more = '') => { const k = type + cell(pos); if (!alert.has(k)) alert.set(k, `${type.padEnd(12)} ${f1(pos)} ${more}`); };
const see = v => { const c = cell(v), e = seen.get(c); if (e) return e; const n = { pos: v, n: 0 }; seen.set(c, n); return n; }; for (const s of Object.values(SPAWNS)) see(s.pos); for (const q of PUITS) see(q);
const t0 = Date.now(); let T = 0, morts = {}; ctx.events.on('playerDead', e => { morts[e.cause] = (morts[e.cause] || 0) + 1; });
const act = () => { const k = r(); keys.clear(); if (k < .9) keys.add('forward'); if (r() < .75) keys.add('sprint'); if (r() < .12) keys.add('crouch'); if (r() < .1) keys.add(r() < .5 ? 'left' : 'right'); };
while (T < total) {
  let e = null; for (let i = 0, L = [...seen.values()]; i < 12; i++) { const c = r.p(L); if (!e || c.n < e.n) e = c; } e.n++;
  b.pose(e.pos, r() * 6.283, r() * 40); let next = 0, still = 0; const from = p.pos.clone();
  for (let t = 0; t < 9 && p.alive; t += 1 / 60) {
    if ((next -= 1 / 60) < 0) { next = r.r(.3, 1.8); p.yaw += r.s(r() < .3 ? 3 : .9); act(); } if (r() < .035) hits.add('jump'); if (r() < .006) hits.add('dash'); b.pas(); T += 1 / 60;
    const { x, y, z } = p.pos; if (Math.abs(x) > LIM || Math.abs(z) > LIM || y > 150 || !Number.isFinite(x + y + z)) { note('HORS CARTE', [x, y, z], 'depuis ' + f1(e.pos)); break; }
    if (y < H(x, z) - 1.6 && y < b.ph.ground(x, z, y + 60) - 1 && y < 40) { const up = b.ph.raycast(p.eye, new b.T.Vector3(0, 1, 0), 80); if (up?.object?.name === 'col-terrain') { note('SOUS TERRE', [x, y, z], 'depuis ' + f1(e.pos)); break; } }
    if (p.body.grounded && p.vel.length() < 12) { const c = cell([x, y, z]); if (!seen.has(c) && b.ph.fits(x, y + .06, z, .36)) see([x, y + .02, z]); }
  }
  if (p.alive && from.distanceTo(p.pos) < .6) note('IMMOBILE', p.pos.toArray());
}
// --- toute position vue doit mener au Noyau
const t1 = Date.now(), good = new Set(), key = n => n.i + ',' + n.j + ',' + Math.round(n.y), fin = Object.assign((i, y, j) => goal(i, y, j) || good.has(i + ',' + j + ',' + Math.round(y)), { coeur: goal.coeur }), doubt = []; let n = 0; const relie = q => { for (; q; q = q.prev) good.add(key(q)); }; for (const s of [...Object.values(SPAWNS).map(s => s.pos), ...PUITS]) relie(F.find(s, false, 900000, fin) ?? F.find(s, true, 900000, fin));
for (const e of seen.values()) { n++; const [x, y, z] = e.pos; if (Math.max(Math.abs(x), Math.abs(z)) > SITE.size / 2 - 5) continue; if (z > LAKE.z - LAKE.rz * 1.2 && y < -1) continue; let q = F.find(e.pos, false, 1500, fin) ?? F.find(e.pos, true, 400, fin); if (!q) { doubt.push(e.pos); continue; } relie(q); }
for (const [m, j] of [[60000, false], [6000, true], [40000, true]]) for (let i = doubt.length - 1; i >= 0; i--) { const q = F.find(doubt[i], j, m, fin); if (q) { relie(q); doubt.splice(i, 1); } } // chaque succès raccourcit les suivants
const t2 = Date.now();
// --- les cas douteux (A* ne passe pas) : 40 essais du vrai joueur, chacun droit devant ou presque en sautant ; moins de 12 réussites = à regarder
for (const s of doubt) { let out = null, ok = 0; for (let k = 0; k < 40; k++) { b.pose(s, k / 40 * 25.1, k); let next = 0; for (let t = 0; t < 7 && p.alive; t += 1 / 60) { keys.add('forward'); if (k % 3) keys.add('sprint'); if ((next += 1 / 60) > .35 + (k % 4) * .1) { next = 0; hits.add('jump'); } if (k % 5 === 4 && r() < .02) hits.add('dash'); if (r() < .01) p.yaw += r.s(1.5); b.pas(); if (p.body.grounded && good.has(Math.round(p.pos.x) + ',' + Math.round(p.pos.z) + ',' + Math.round(p.pos.y)) && Math.hypot(p.pos.x - s[0], p.pos.z - s[2]) > 2) { ok++; out ??= p.pos.toArray(); break; } } } if (ok < 12) note(ok ? 'sortie dure' : 'PIÈGE', s, ok ? `${ok} essais sur 40 -> ${f1(out)}` : ''); }
console.log(`== ${era} graine ${seed} : ${n} cases posées, ${good.size} appuis reliés au Noyau, morts ${JSON.stringify(morts)}, ${doubt.length} doutes ; ${[t1 - t0, t2 - t1, Date.now() - t2].map(v => Math.round(v / 1000)).join(' + ')} s`); for (const l of [...alert.values()].sort()) console.log('  ' + l);
