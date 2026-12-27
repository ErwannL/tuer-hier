// Tous les endroits où l'on tient et où l'on arrive à pied depuis les départs (un par mètre), gardés dans le dossier temporaire du système.
import { existsSync, readFileSync, writeFileSync, statSync, readdirSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { createHash } from 'node:crypto';
import { world, pathfinder } from './chemin.mjs'; import { SPAWNS } from '../../src/world/layout.js';
export function appuis(era, W) {
  const h = createHash('md5'); for (const d of ['src/level', 'src/level/zones', 'src/world']) for (const f of readdirSync(d)) if (f.endsWith('.js') && statSync(join(d, f)).isFile()) h.update(readFileSync(join(d, f))); const file = join(tmpdir(), `appuis-${era}-${h.digest('hex').slice(0, 10)}.json`); if (existsSync(file)) return JSON.parse(readFileSync(file));
  W ??= world(era); const F = pathfinder(W), seen = new Set(), P = [], q = [], put = (i, j, y) => { const k = i + ',' + j + ',' + Math.round(y * 2); if (seen.has(k)) return; seen.add(k); const n = { i, j, y }; q.push(n); P.push([i, +y.toFixed(3), j]); };
  for (const s of Object.values(SPAWNS).filter(s => s.site === 'institut')) for (const y of F.levels(Math.round(s.pos[0]), Math.round(s.pos[2]))) if (Math.abs(y - s.pos[1]) < 1) put(Math.round(s.pos[0]), Math.round(s.pos[2]), y);
  while (q.length) { const n = q.pop(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) { const i = n.i + a, j = n.j + b; if (Math.abs(i) > 190 || Math.abs(j) > 190) continue; for (const y of F.levels(i, j)) if (F.walkable(n, i, j, y, Math.hypot(a, b))) put(i, j, y); } }
  writeFileSync(file, JSON.stringify(P)); return P;
}
