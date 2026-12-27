// Emprises du bâti du Site 12, lues dans ses collisions : node tools/desert/emprises.mjs → src/sites/desert/emprises.js. À relancer quand le bâti change.
import { writeFileSync } from 'node:fs'; import { deflateSync } from 'node:zlib';
import { buildKit } from '../../src/level/index.js'; import { height } from '../../src/sites/desert/relief.js';
const N = 800, M = new Uint8Array(N * N); let n = 0;
for (const era of ['sables', 'tempete']) for (const [, b] of buildKit(era).coll) for (let i = 0, o = b.out; i < b.n; i += 9) {
  const x = [o[i], o[i + 3], o[i + 6]], y = [o[i + 1], o[i + 4], o[i + 7]], z = [o[i + 2], o[i + 5], o[i + 8]], i0 = Math.floor(Math.min(...x) + 400), i1 = Math.floor(Math.max(...x) + 400), j0 = Math.floor(Math.min(...z) + 400), j1 = Math.floor(Math.max(...z) + 400), bas = Math.min(...y); if (i0 < 0 || j0 < 0 || i1 >= N || j1 >= N) continue;
  const A = (x[1] - x[0]) * (z[2] - z[0]) - (x[2] - x[0]) * (z[1] - z[0]); for (let j = j0; j <= j1; j++) for (let c = i0; c <= i1; c++) {
    if (M[j * N + c] || bas > height(c - 399.5, j - 399.5) + 2.4) continue; // en hauteur : rien au sol
    if (Math.abs(A) > 3) { const px = c - 399.5, pz = j - 399.5, w = [0, 1, 2].map(k => { const l = (k + 1) % 3, m = (k + 2) % 3; return ((x[l] - px) * (z[m] - pz) - (x[m] - px) * (z[l] - pz)) / A; }); if (Math.min(...w) < -.75 / Math.sqrt(Math.abs(A))) continue; } M[j * N + c] = 1; n++; } }
const bits = new Uint8Array(N * N / 8); for (let i = 0; i < N * N; i++) if (M[i]) bits[i >> 3] |= 1 << (i & 7); const s = deflateSync(bits, { level: 9 }).toString('base64');
writeFileSync('src/sites/desert/emprises.js', `// Produit par tools/desert/emprises.mjs : une case d'un mètre par bit, 800 × 800, posée sur les collisions du bâti. Ni rocher ni buisson dessus.\nexport const EMPRISES = '${s}';\n`); console.log(n, 'm² occupés,', s.length, 'octets');
