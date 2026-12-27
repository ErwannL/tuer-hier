// Construit le bâti hors navigateur : erreurs, tailles, triangles par zone. node dev/desert/kit.mjs [époque]
import { buildKit } from '../../src/level/index.js';
const t = Date.now(), k = buildKit(process.argv[2] ?? 'sables'), Z = {}; let T = 0, C = 0; for (const b of k.buckets.values()) { const n = b.i.n / 3; T += n; (Z[b.zone] ??= {})[b.mat] = n; } for (const b of k.coll.values()) C += b.n / 9;
for (const z in Z) console.log(z.padEnd(18), Object.values(Z[z]).reduce((a, b) => a + b, 0), Object.entries(Z[z]).sort((a, b) => b[1] - a[1]).slice(0, 5).map(e => e.join(' ')).join(', '));
console.log('triangles', T, 'collision', C, 'mobiles', k.movers.length, 'vivants', k.vifs?.length, 'abris', k.cover.length, 'lampes', k.lamps.length, Date.now() - t + ' ms');
