// Chaque secret, à chacune de ses époques : posé sur quelque chose, atteignable depuis un départ, et d'où l'on revient au Noyau.
// node dev/level/secrets.mjs [époque]
import { world, pathfinder } from './chemin.mjs'; import { SECRETS, lieu } from '../../src/level/secrets.js'; import { ERAS, SPAWNS } from '../../src/world/layout.js'; import { terrainHeight } from '../../src/world/heightmap.js';
let bad = 0; for (const era of process.argv[2] ? [process.argv[2]] : Object.keys(ERAS)) {
  const W = world(era), F = pathfinder(W), L = SECRETS.filter(s => s.eres.includes(era)); console.log(`== ${era} : ${L.length} secrets`);
  for (const s of L) {
    const [x, y, z] = lieu(s, terrainHeight), g = W.ground(x, z, y + .25, 3), S = [...Object.values(SPAWNS).filter(s => s.site === 'institut').map(s => s.pos), [104, -7.9, 2], [28, 20.03, 24], [-6, 20.03, 40], [15, 20.03, -26], [130, 41.42, -65]].sort((a, b) => Math.hypot(a[0] - x, a[2] - z) - Math.hypot(b[0] - x, b[2] - z)), fin = (i, h, j) => Math.hypot(i - x, j - z) < 1.5 && y - h > -.7 && y - h < 2;
    let q = null, d = 0; for (const saut of [false, true]) for (const p of S.slice(0, 3)) if (!q) { q = F.find(p, saut, 260000, fin); d = saut; }
    const retour = q && (F.find([q.i, q.y, q.j], false, 260000) ?? F.find([q.i, q.y, q.j], true, 260000)), ok = g !== null && Math.abs(g - y) < .13 && q && retour; if (!ok) bad++;
    console.log(ok ? '  ' : '!!', s.id.padEnd(13), [x, y, z].map(v => +v.toFixed(2)).join(' '), 'sol', g?.toFixed(2), q ? `atteint en ${q.t.toFixed(1)} s${d ? ' (sauts)' : ''}` : 'INACCESSIBLE', retour ? `Noyau à ${retour.t.toFixed(1)} s` : 'SANS RETOUR');
  }
}
console.log(bad ? `${bad} à revoir` : 'Tous bons.');
