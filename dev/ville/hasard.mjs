// Ce qui a bougé entre deux versions du bâti : node dev/ville/hasard.mjs <époque>  écrit la liste des mobiles, lampes et objets cassables (à comparer avec diff).
import { buildKit } from '../../src/level/index.js'; const k = buildKit(process.argv[2] ?? 'soir');
for (const m of k.movers) { const p = { set(...a) { this.v = a; return this; }, copy() { return this; } }; try { m.at(0, p, { set() {}, setFromEuler() {}, copy() {} }); } catch {} console.log('mobile', m.surface, m.size?.map(v => v.toFixed(2)).join(','), p.v?.map(v => v.toFixed(1)).join(',')); }
for (const B of k.cassables) console.log('casse', B.genre, [B.boite.x, B.boite.y, B.boite.z].map(v => v?.toFixed(1)).join(','));
