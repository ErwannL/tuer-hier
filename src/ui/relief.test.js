import test from 'node:test'; import assert from 'node:assert/strict'; import { etage, ombrer } from './relief.js';
test('mini-carte : au-dessus, en dessous, même étage', () => { assert.deepEqual([9, 1, -1, -9].map(etage), [1, 0, 0, -1]); });
test('mini-carte : un toit est plus clair que la rue, le pied du mur plus sombre, l’extérieur transparent', () => {
  const n = 9, H = new Float32Array(81).fill(0); for (let j = 3; j < 6; j++) for (let i = 3; i < 6; i++) H[j * n + i] = 12; H[80] = NaN; const p = ombrer(H, n, 2), L = (i, j) => p[(j * n + i) * 4 + 1];
  assert.ok(L(4, 4) > L(0, 4) + 60); assert.ok(L(2, 4) < L(0, 4)); assert.equal(p[80 * 4 + 3], 0);
});
