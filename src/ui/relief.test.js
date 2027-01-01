import test from 'node:test'; import assert from 'node:assert/strict'; import { etage, ombrer } from './relief.js';
test('mini-carte : au-dessus, en dessous, même étage', () => { assert.deepEqual([9, 1, -1, -9].map(etage), [1, 0, 0, -1]); });
test('mini-carte : un toit est plus clair que la rue, le pied du mur plus sombre, l’extérieur transparent', () => {
  const n = 9, H = new Float32Array(81).fill(0); for (let j = 3; j < 6; j++) for (let i = 3; i < 6; i++) H[j * n + i] = 12; H[80] = NaN; const p = ombrer(H, n, 2), L = (i, j) => p[(j * n + i) * 4 + 1];
  assert.ok(L(4, 4) > L(0, 4) + 60); assert.ok(L(2, 4) < L(0, 4)); assert.equal(p[80 * 4 + 3], 0);
});
import { tailler } from './maquette.js';
test('maquette : murs droits, toit à sa hauteur, tranche fermée au bord', () => {
  const n = 8, H = new Float32Array(64).fill(1); for (let j = 3; j < 5; j++) for (let i = 3; i < 5; i++) H[j * 8 + i] = 11; const m = tailler(H, n, 2, new Uint8ClampedArray(256).fill(100)), ys = []; for (let k = 1; k < m.P.length; k += 3) ys.push(m.P[k]);
  assert.deepEqual([...new Set(ys)].sort((a, b) => a - b), [-9, 1, 11]); assert.equal(m.I.length / 6, 64 + 8 + 32); assert.equal(m.C.length, m.P.length);
});
