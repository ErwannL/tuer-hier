// Barres et fils minces, solides, à hauteur de corps, qui ne sont pas des garde-corps : ce qui arrête le joueur ou un engin sans raison visible. node dev/level/fils.mjs [époques]
import { world, V } from './chemin.mjs';
for (const era of (process.argv[2] ?? 'nuit,tempete,averse').split(',')) {
  const W = world(era), N = new Map(); let n = 0; for (const b of W.k.boites) { const e = b.m.elements, sc = [0, 1, 2].map(a => Math.hypot(e[a * 4], e[a * 4 + 1], e[a * 4 + 2])), h = b.h.map((x, a) => x * sc[a]), o = [0, 1, 2].sort((p, q) => h[p] - h[q]); if (h[o[1]] > .04 || h[o[2]] < 1) continue;
    const c = V(...b.c).applyMatrix4(b.m), L = o[2], d = V(e[L * 4], e[L * 4 + 1], e[L * 4 + 2]).normalize(); if (Math.abs(d.y) > .75) continue; let bas = 0, nu = 0; for (const t of [-.7, -.35, 0, .35, .7]) { const p = c.clone().addScaledVector(d, h[L] * t), y = W.ground(p.x, p.z, p.y - .06, 40); if (y === null) continue; const u = p.y - y; if (u > .5 && u < 2.3) bas++; }
    if (bas < 3) continue; n++; const K = `${Math.round(c.x / 8) * 8} ${Math.round(c.z / 8) * 8}`, q = N.get(K) ?? { n: 0, c, l: 0 }; q.n++; q.l = Math.max(q.l, h[L] * 2); N.set(K, q); }
  console.log(era, n, 'barres minces'); for (const [, q] of [...N].sort((a, b) => b[1].l - a[1].l).slice(0, 30)) console.log('   ', q.n, 'longueur', q.l.toFixed(1), 'vers', q.c.toArray().map(x => x.toFixed(1)).join(' '));
}
