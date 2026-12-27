// Hauteur libre sous chaque câble : là où l'on peut passer dessous, un fil doit laisser 3,2 m à un homme, 5 m à un engin sur une route. node dev/level/cables.mjs [époques]
import { world, V } from './chemin.mjs'; const MIN = +(process.env.MIN ?? 3.2);
for (const era of (process.argv[2] ?? 'nuit,neige,crepuscule,aube,tempete,averse,soir,zenith,sables').split(',')) {
  const W = world(era), L = []; for (const c of W.k.fils ?? []) { let pire = null, n = 0; for (let i = 0; i < c.p.length - 1; i++) for (let t = 0; t < 1; t += .1) { const a = c.p[i], b = c.p[i + 1], q = a.map((x, j) => x + (b[j] - x) * t), y = W.ground(q[0], q[2], q[1] + .02, 60), h = y === null ? -1 : q[1] - y; if (h >= 0 && h < .02 || h > MIN || Math.min(Math.hypot(q[0] - c.p[0][0], q[2] - c.p[0][2]), Math.hypot(q[0] - c.p.at(-1)[0], q[2] - c.p.at(-1)[2])) < (process.env.BOUT ?? 3)) continue; const F = y ?? W.ground(q[0], q[2], q[1] + 60, 90); if (h > .5 || h < 0) { n++; if (!pire || h < pire.h) pire = { h, q, y: F }; } }
    if (pire) L.push(`${c.zone} r${c.r} long ${Math.hypot(...c.p[0].map((x, j) => x - c.p.at(-1)[j])).toFixed(0)} m, ${n} points bas, pire ${pire.h.toFixed(1)} m en ${pire.q.map(x => x.toFixed(1)).join(' ')}`); }
  console.log(era, (W.k.fils ?? []).length, 'câbles,', L.length, 'bas'); for (const l of L) console.log('   ', l);
}
