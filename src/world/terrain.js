// Terrain jouable : 16×16 morceaux de 30 m partageant une grille de 1,5 m (la même que la collision), quatre niveaux de détail
// avec jupes choisis selon l'erreur visible à l'écran, le tout en un seul appel, plus une couronne de montagnes lointaines (hauteurs érodées précalculées dans far.bin).
import * as THREE from 'three';
import { GRID as GRILLE, padDistance, noise2 } from './heightmap.js';
import { INSTITUT } from './institut.js';
import { smooth } from './shared.js';
import { Lot, rendre } from './lots.js'; import { souffle } from '../core/souffle.js';

const CH = 16; // morceaux par côté

export const buildTerrain = (...a) => { const g = batir(...a); let r; do r = g.next(); while (!r.done); return r.value; };
/** Même terrain, construit par tranches pour laisser vivre le menu. */
export async function buildTerrainLent(...a) { const g = batir(...a); for (;;) { const r = g.next(); if (r.done) return r.value; await souffle(); } }
/** site : { size, grille (cellules par côté, multiple de 160, 320 par défaut), height, pathDistance, pads, occupied, naturel } ; U : uniformes à remplir (uHeight, uMask) ; farBin absent : pas de montagnes lointaines. */
function* batir(ctx, material, farBin, U, site = INSTITUT) {
  const GRID = site.grille ?? GRILLE, N = GRID + 1, CC = GRID / CH, CELL = site.size / GRID, HALF = site.size / 2, terrainHeight = site.height, { pathDistance, occupied, pads: PADS, naturel: NATURAL } = site;
  const group = new THREE.Group(); group.name = 'terrain';
  const H = new Float32Array(N * N); for (let j = 0; j < N; j++) { if ((j & 3) === 0) yield; for (let i = 0; i < N; i++) H[j * N + i] = terrainHeight(i * CELL - HALF, j * CELL - HALF); }
  const at = (i, j) => H[(j < 0 ? 0 : j >= N ? N - 1 : j) * N + (i < 0 ? 0 : i >= N ? N - 1 : i)];
  const nrm = (i, j, o, k) => { const x = at(i - 1, j) - at(i + 1, j), z = at(i, j - 1) - at(i, j + 1), l = 1 / Math.hypot(x, 2 * CELL, z); o[k] = x * l; o[k + 1] = 2 * CELL * l; o[k + 2] = z * l; };

  // --- textures lues par l'herbe, l'eau, la météo
  const ht = new THREE.DataTexture(H, N, N, THREE.RedFormat, THREE.FloatType); ht.minFilter = ht.magFilter = THREE.NearestFilter; ht.needsUpdate = true; U.uHeight.value = ht;
  const mask = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (i === 0 && (j & 3) === 0) yield;
    const x = i * CELL - HALF, z = j * CELL - HALF, k = (j * N + i) * 4; let pad = 1e9; for (const p of PADS) { const d = padDistance(p, x, z); if (!NATURAL.has(p.id)) pad = Math.min(pad, d); }
    const pd = pathDistance(x, z), path = 1 - smooth(1.2, 4.2, pd), nx = at(i - 1, j) - at(i + 1, j), nz = at(i, j - 1) - at(i, j + 1), ny = 2 * CELL / Math.hypot(nx, 2 * CELL, nz);
    mask[k] = path * 255; mask[k + 1] = (1 - smooth(-1, 5, pad)) * 255; mask[k + 3] = 255 * smooth(0.76, 0.9, ny) * (1 - path) * smooth(0.5, 6, pad) * smooth(0.8, 2.2, at(i, j)) * (occupied(x, z, 1) ? 0 : 1);
  }
  const mt = new THREE.DataTexture(mask, N, N); mt.minFilter = mt.magFilter = THREE.LinearFilter; mt.needsUpdate = true; U.uMask.value = mt;

  // --- un seul maillage : 256 morceaux × 4 niveaux d'index (diagonale constante) + jupes
  const V = CC + 1, base = V * V, NV = base + 4 * V, NIV = [1, 2, 5, 10], idx = NIV.map(s => {
    const o = []; for (let j = 0; j < CC; j += s) for (let i = 0; i < CC; i += s) { const a = j * V + i, b = a + s, c = a + s * V, d = c + s; o.push(a, c, b, b, c, d); }
    const edge = (top, rev) => { for (let q = 0; q < CC; q += s) { const a = top(q), b = top(q + s), a2 = a[1], b2 = b[1]; rev ? o.push(a[0], b[0], a2, b[0], b2, a2) : o.push(a[0], a2, b[0], b[0], a2, b2); } };
    edge(q => [q, base + q], true); edge(q => [CC * V + q, base + V + q], false); edge(q => [q * V, base + 2 * V + q], false); edge(q => [q * V + CC, base + 3 * V + q], true); return o;
  });
  const NC = CH * CH, pos = new Float32Array(NC * NV * 3), nor = new Int8Array(NC * NV * 3), all = new Uint32Array(NC * idx.reduce((n, l) => n + l.length, 0)), C = { n: NC, c: new Float32Array(NC * 4) }, deb = new Int32Array(NC * 4), err = new Float32Array(NC * 4), t3 = [0, 0, 0]; let kv = 0, ki = 0;
  /** Écart maximal entre le relief et sa version au pas s. */
  const ecart = (i0, j0, s) => { let m = 0; if (s > 1) for (let j = 0; j <= CC; j++) for (let i = 0; i <= CC; i++) { const a = Math.min(CC - s, i - i % s), b = Math.min(CC - s, j - j % s), f = (i - a) / s, g = (j - b) / s, p = at(i0 + a, j0 + b), q = at(i0 + a + s, j0 + b), r = at(i0 + a, j0 + b + s), t = at(i0 + a + s, j0 + b + s); const e = (f + g < 1 ? p + (q - p) * f + (r - p) * g : t + (r - t) * (1 - f) + (q - t) * (1 - g)) - at(i0 + i, j0 + j); m = Math.max(m, Math.abs(e), e > 0.015 && occupied((i0 + i) * CELL - HALF, (j0 + j) * CELL - HALF, 1.5) ? e * 25 : 0); } return m; }; // sous une route ou une dalle, le relief simplifié ne doit pas percer
  for (let cj = 0; cj < CH; cj++) for (let ci = 0; ci < CH; ci++) {
    yield; const n = cj * CH + ci, v0 = kv / 3, i0 = ci * CC, j0 = cj * CC; let lo = 1e9, hi = -1e9;
    const put = (i, j, drop) => { const y = at(i, j); lo = Math.min(lo, y); hi = Math.max(hi, y); pos[kv] = i * CELL - HALF; pos[kv + 1] = y - drop; pos[kv + 2] = j * CELL - HALF; nrm(i, j, t3, 0); nor[kv] = t3[0] * 127; nor[kv + 1] = t3[1] * 127; nor[kv + 2] = t3[2] * 127; kv += 3; };
    for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) put(i0 + i, j0 + j, 0);
    for (let q = 0; q < V; q++) put(i0 + q, j0, 3); for (let q = 0; q < V; q++) put(i0 + q, j0 + CC, 3); for (let q = 0; q < V; q++) put(i0, j0 + q, 3); for (let q = 0; q < V; q++) put(i0 + CC, j0 + q, 3);
    C.c.set([(i0 + CC / 2) * CELL - HALF, (lo + hi) / 2, (j0 + CC / 2) * CELL - HALF, Math.hypot(CC * CELL * 0.7072, (hi - lo) / 2 + 3)], n * 4);
    idx.forEach((l, k) => { deb[n * 4 + k] = ki; err[n * 4 + k] = ecart(i0, j0, NIV[k]); for (const x of l) all[ki++] = x + v0; });
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); geo.setIndex(new THREE.BufferAttribute(all, 1));
  class Sol extends Lot { remplir(v) { // niveau le plus grossier dont l'erreur reste sous le seuil angulaire
    const S = this._multiDrawStarts, N = this._multiDrawCounts, tol = { low: 0.011, medium: 0.008, high: 0.0055, ultra: 0.0025 }[ctx.settings.quality] || 0.0055; let n = 0, tri = 0;
    for (let i = 0; i < NC; i++) { const k = i * 4, x = C.c[k], y = C.c[k + 1], z = C.c[k + 2]; if (!v.test(x, y, z, C.c[k + 3])) continue; const d = Math.max(1, Math.hypot(Math.max(0, Math.abs(x - v.x) - CC * CELL / 2), Math.max(0, Math.abs(z - v.z) - CC * CELL / 2))), t = d * tol * (v.ombre ? 3 : 1); let l = 3; while (l > 0 && err[k + l] > t) l--; S[n] = deb[k + l] * 4; N[n++] = idx[l].length; tri += idx[l].length / 3; }
    this._multiDrawCount = n; this.triangles = tri; } }
  const sol = new Sol(rendre(geo), material, { ...C, d: deb, e: [], s: [], f: [] }); sol.name = 'sol'; sol.castShadow = sol.receiveShadow = true; group.add(sol);

  let far = null, farAt = null;
  if (farBin) {
  // --- montagnes lointaines
  const F = new Int16Array(farBin); farAt = (x, z) => { const u = Math.min(510.99, Math.max(0, (x + 1536) / 6 - 0.5)), v = Math.min(510.99, Math.max(0, (z + 1536) / 6 - 0.5)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * 512 + i; return ((F[k] * (1 - f) + F[k + 1] * f) * (1 - g) + (F[k + 512] * (1 - f) + F[k + 513] * f) * g) / 10; };
  /** Relief des sommets : interpolation cubique (pas de facettes de 6 m), puis arêtes et ravines là où la pente est forte. */
  const F2 = (i, j) => F[Math.min(511, Math.max(0, j)) * 512 + Math.min(511, Math.max(0, i))] / 10, cub = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  const cime = (x, z) => { const u = Math.min(510.99, Math.max(0, (x + 1536) / 6 - 0.5)), v = Math.min(510.99, Math.max(0, (z + 1536) / 6 - 0.5)), i = u | 0, j = v | 0, f = u - i, g = v - j, L = q => cub(F2(i - 1, j + q), F2(i, j + q), F2(i + 1, j + q), F2(i + 2, j + q), f), h = cub(L(-1), L(0), L(1), L(2), g), pente = Math.hypot(F2(i + 1, j) - F2(i - 1, j), F2(i, j + 1) - F2(i, j - 1)) / 12, k = smooth(0.55, 1.25, pente);
    if (k < 0.01) return h; const a = noise2(x * 0.031 + h * 0.012, z * 0.031), b = noise2(x * 0.083 + 9, z * 0.083 + h * 0.03), c = noise2(x * 0.21 + 4, z * 0.21 + 7); return h + k * ((0.3 - Math.abs(a)) * 9 + (0.28 - Math.abs(b)) * 4.2 + c * 1.5); };
  const bas = ctx.settings.quality === 'low', per = bas ? 320 : 640, rings = bas ? 40 : 110, fp = new Float32Array((per + 1) * (rings + 1) * 3), fn = new Float32Array(fp.length), fi = []; let k = 0;
  for (let r = 0; r <= rings; r++) for (let q = 0; q <= per; q++) {
    if (q === 0) yield; const a = q / per * 4, s = a | 0, f = (a - s) * 2 - 1, sx = s % 4 === 0 ? f : s % 4 === 1 ? 1 : s % 4 === 2 ? -f : -1, sz = s % 4 === 0 ? -1 : s % 4 === 1 ? f : s % 4 === 2 ? 1 : -f;
    const g = Math.max(0, r - 1) / (rings - 1), R = HALF + (Math.pow(g, 1.75)) * 1290, c = Math.min(1, g * 1.4), l = Math.hypot(sx, sz), rx = sx * (1 - c) + sx / l * c * 1.08, rz = sz * (1 - c) + sz / l * c * 1.08;
    const x = rx * R, z = rz * R, edge = smooth(HALF, HALF + 14, Math.max(Math.abs(x), Math.abs(z)));
    let h = edge < 1 ? terrainHeight(x, z) * (1 - edge) + farAt(x, z) * edge : farAt(x, z); { const e = smooth(HALF + 14, HALF + 60, Math.max(Math.abs(x), Math.abs(z))); if (e > 0) h += (cime(x, z) - h) * e; } if (r === 0) h -= 4; if (r === rings) h -= 120;
    fp[k] = x; fp[k + 1] = h; fp[k + 2] = z; fn[k + 1] = 1; k += 3;
    }
  const cas = { n: 0, c: [], d: [], e: [0], s: [], f: [] }, SEC = 20, BL = 10; // secteurs : on ne dessine que les montagnes de face
  for (let b = 0; b < rings; b += BL) for (let q0 = 0; q0 < per; q0 += SEC) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; cas.d.push(fi.length); for (let r = b; r < Math.min(rings, b + BL); r++) for (let q = q0; q < q0 + SEC; q++) { const o = r * (per + 1) + q, w = o + per + 1; fi.push(o, o + 1, w, o + 1, w + 1, w); for (const v of [o, w + 1]) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], fp[v * 3 + a]); hi[a] = Math.max(hi[a], fp[v * 3 + a]); } }
    cas.c.push((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 12); cas.s.push(1e6); cas.f.push(fi.length); cas.e.push(++cas.n);
  }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('normal', new THREE.BufferAttribute(fn, 3)); fg.setIndex(fi); fg.computeVertexNormals(); fg.computeBoundingSphere();
  far = new Lot(rendre(fg), material, cas); far.receiveShadow = false; far.castShadow = false; far.matrixAutoUpdate = false; far.name = 'lointain'; group.add(far);

  }
  yield;
  // --- collision : la même grille, en un seul Mesh (invisible)
  const cp = new Float32Array(N * N * 3), cx = new Uint32Array(GRID * GRID * 6); for (let j = 0, c = 0; j < N; j++) for (let i = 0; i < N; i++, c += 3) { cp[c] = i * CELL - HALF; cp[c + 1] = H[j * N + i]; cp[c + 2] = j * CELL - HALF; }
  for (let j = 0, c = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { const a = j * N + i, b = a + 1, d = a + N; cx[c++] = a; cx[c++] = d; cx[c++] = b; cx[c++] = b; cx[c++] = d; cx[c++] = d + 1; }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setIndex(new THREE.BufferAttribute(cx, 1));
  const collider = new THREE.Mesh(cg, new THREE.MeshBasicMaterial()); collider.name = 'col-terrain'; collider.visible = false; collider.userData.surface = 'grass';

  /** Hauteur exacte du maillage jouable. */
  const meshY = (x, z) => { const u = Math.min(GRID - 1e-4, Math.max(0, (x + HALF) / CELL)), v = Math.min(GRID - 1e-4, Math.max(0, (z + HALF) / CELL)), i = u | 0, j = v | 0, f = u - i, g = v - j, a = H[j * N + i], b = H[j * N + i + 1], c = H[(j + 1) * N + i], d = H[(j + 1) * N + i + 1]; return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g); };
  /** Écrit la densité d'arbres dans le masque (assombrit le sol, pose les aiguilles). */
  function stampTrees(list) {
    const acc = new Float32Array(N * N);
    for (const t of list) { const R = 4.6 * t.s, ci = (t.x + HALF) / CELL, cj = (t.z + HALF) / CELL, r = R / CELL; for (let j = Math.max(0, Math.ceil(cj - r)); j <= Math.min(N - 1, cj + r); j++) for (let i = Math.max(0, Math.ceil(ci - r)); i <= Math.min(N - 1, ci + r); i++) { const d = Math.hypot(i - ci, j - cj) / r; if (d < 1) acc[j * N + i] = Math.min(1, acc[j * N + i] + (1 - d) * 0.9); } }
    for (let i = 0; i < acc.length; i++) { mask[i * 4 + 2] = acc[i] * 255; mask[i * 4 + 3] *= 1 - 0.75 * acc[i]; } mt.needsUpdate = true;
  }
  return { group, collider, sol, meshY, farAt, stampTrees, far, mask, slopeAt: (x, z) => { const i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL), nx = at(i - 1, j) - at(i + 1, j), nz = at(i, j - 1) - at(i, j + 1); return 2 * CELL / Math.hypot(nx, 2 * CELL, nz); } };
}
