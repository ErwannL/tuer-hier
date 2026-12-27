// Compte la géométrie de la ville par matière. node dev/level/ville-compte.mjs [époque]
import { buildKit } from '../../src/level/index.js';
const t = Date.now(), k = buildKit(process.argv[2] ?? 'soir'); let V = 0, T = 0; const m = {}; for (const b of k.buckets.values()) { V += b.v; T += b.i.n / 3; const q = m[b.mat] ??= [0, 0]; q[0] += b.v; q[1] += b.i.n / 3; }
let c = 0; for (const b of k.coll.values()) c += b.n / 9; console.log((Date.now() - t) + ' ms,', V, 'sommets,', T, 'triangles,', c, 'triangles de collision,', k.lamps.length, 'lampes,', k.movers.length, 'mobiles'); for (const [n, q] of Object.entries(m).sort((a, b) => b[1][0] - a[1][0])) console.log(n.padEnd(10), q.join(' / '));
