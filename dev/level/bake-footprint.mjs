// Emprise au sol du niveau, pour que forêt, rochers et herbe s'écartent. node dev/level/bake-footprint.mjs -> src/level/footprint.js
import { writeFileSync } from 'node:fs'; import { buildKit } from '../../src/level/index.js'; import { terrainHeight as H } from '../../src/world/heightmap.js';
const N = 480, bits = new Uint8Array(N * N); // mailles de 1 m
for (const era of ['nuit', 'aube']) { const k = buildKit(era); for (const b of [...k.coll.values(), ...k.collC.values()]) { const a = b.out; for (let i = 0; i < a.length; i += 9) { const P = [0, 3, 6].map(q => [a[i + q], a[i + q + 1], a[i + q + 2]]), n = Math.max(1, Math.ceil(Math.max(...[[0, 1], [1, 2], [2, 0]].map(([u, v]) => Math.hypot(P[u][0] - P[v][0], P[u][2] - P[v][2]))) / .7)); for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const s = u / n, t = v / n, q = 1 - s - t, x = P[0][0] * q + P[1][0] * s + P[2][0] * t, y = P[0][1] * q + P[1][1] * s + P[2][1] * t, z = P[0][2] * q + P[1][2] * s + P[2][2] * t, h = y - H(x, z); if (h < 14 && h > -4) { const X = Math.floor(x + 240), Z = Math.floor(z + 240); if (X >= 0 && Z >= 0 && X < N && Z < N) bits[Z * N + X] = 1; } } } } }
const runs = []; let c = 0, v = 0; for (const b of bits) { if (b === v) c++; else { runs.push(c); c = 1; v = b; } } runs.push(c);
writeFileSync('src/level/footprint.js', `// Généré par dev/level/bake-footprint.mjs : emprise au sol du niveau, mailles de 1 m, plages alternées libre / occupé.
const R = '${runs.map(n => n.toString(36)).join(' ')}';
const N = 480, G = new Uint8Array(N * N); { let p = 0, v = 0; for (const s of R.split(' ')) { const n = parseInt(s, 36); if (v) G.fill(1, p, p + n); p += n; v ^= 1; } }
/** Vrai si une construction se trouve à moins de r mètres de (x, z). */
export function occupied(x, z, r = 0) { const X = Math.floor(x + 240), Z = Math.floor(z + 240), n = Math.ceil(r); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (i * i + j * j <= r * r + 1 && G[(Z + j) * N + X + i]) return true; return false; }
`); console.log(bits.reduce((a, b) => a + b, 0) + ' m² occupés,', runs.length, 'plages');
