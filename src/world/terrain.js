import { occupied } from '../level/footprint.js';
// Terrain jouable : 8×8 morceaux de 60 m partageant une grille de 1,5 m (la même que la collision), trois niveaux de détail
// avec jupes, plus une couronne de montagnes lointaines (hauteurs érodées précalculées dans far.bin).
import * as THREE from 'three';
import { CELL, GRID, terrainHeight, pathDistance, padDistance } from './heightmap.js';
import { PADS } from './layout.js';
import { smooth } from './shared.js';

const NATURAL = new Set(['foret', 'ravin', 'crete']); // zones sans dalle : l'herbe y pousse
const N = GRID + 1, HALF = GRID * CELL / 2, CH = 8, CC = GRID / CH;

export function buildTerrain(ctx, material, farBin, U) {
  const group = new THREE.Group(); group.name = 'terrain';
  const H = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = terrainHeight(i * CELL - HALF, j * CELL - HALF);
  const at = (i, j) => H[(j < 0 ? 0 : j >= N ? N - 1 : j) * N + (i < 0 ? 0 : i >= N ? N - 1 : i)];
  const nrm = (i, j, o, k) => { const x = at(i - 1, j) - at(i + 1, j), z = at(i, j - 1) - at(i, j + 1), l = 1 / Math.hypot(x, 2 * CELL, z); o[k] = x * l; o[k + 1] = 2 * CELL * l; o[k + 2] = z * l; };

  // --- textures lues par l'herbe, l'eau, la météo
  const ht = new THREE.DataTexture(H, N, N, THREE.RedFormat, THREE.FloatType); ht.minFilter = ht.magFilter = THREE.NearestFilter; ht.needsUpdate = true; U.uHeight.value = ht;
  const mask = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * CELL - HALF, z = j * CELL - HALF, k = (j * N + i) * 4; let pad = 1e9; for (const p of PADS) { const d = padDistance(p, x, z); if (!NATURAL.has(p.id)) pad = Math.min(pad, d); }
    const pd = pathDistance(x, z), path = 1 - smooth(1.2, 4.2, pd), nx = at(i - 1, j) - at(i + 1, j), nz = at(i, j - 1) - at(i, j + 1), ny = 2 * CELL / Math.hypot(nx, 2 * CELL, nz);
    mask[k] = path * 255; mask[k + 1] = (1 - smooth(-1, 5, pad)) * 255; mask[k + 3] = 255 * smooth(0.76, 0.9, ny) * (1 - path) * smooth(0.5, 6, pad) * smooth(0.8, 2.2, at(i, j)) * (occupied(x, z, 1) ? 0 : 1);
  }
  const mt = new THREE.DataTexture(mask, N, N); mt.minFilter = mt.magFilter = THREE.LinearFilter; mt.needsUpdate = true; U.uMask.value = mt;

  // --- index par niveau de détail (diagonale constante) + jupes
  const V = CC + 1, base = V * V, idx = [1, 2, 4].map(s => {
    const o = []; for (let j = 0; j < CC; j += s) for (let i = 0; i < CC; i += s) { const a = j * V + i, b = a + s, c = a + s * V, d = c + s; o.push(a, c, b, b, c, d); }
    const edge = (top, rev) => { for (let q = 0; q < CC; q += s) { const a = top(q), b = top(q + s), a2 = a[1], b2 = b[1]; rev ? o.push(a[0], b[0], a2, b[0], b2, a2) : o.push(a[0], a2, b[0], b[0], a2, b2); } };
    edge(q => [q, base + q], true); edge(q => [CC * V + q, base + V + q], false); edge(q => [q * V, base + 2 * V + q], false); edge(q => [q * V + CC, base + 3 * V + q], true);
    return new THREE.BufferAttribute(new Uint16Array(o), 1);
  });
  const chunks = [];
  for (let cj = 0; cj < CH; cj++) for (let ci = 0; ci < CH; ci++) {
    const pos = new Float32Array((base + 4 * V) * 3), nor = new Float32Array(pos.length); let k = 0;
    const put = (i, j, drop) => { pos[k] = i * CELL - HALF; pos[k + 1] = at(i, j) - drop; pos[k + 2] = j * CELL - HALF; nrm(i, j, nor, k); k += 3; };
    const i0 = ci * CC, j0 = cj * CC; for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) put(i0 + i, j0 + j, 0);
    for (let q = 0; q < V; q++) put(i0 + q, j0, 3); for (let q = 0; q < V; q++) put(i0 + q, j0 + CC, 3); for (let q = 0; q < V; q++) put(i0, j0 + q, 3); for (let q = 0; q < V; q++) put(i0 + CC, j0 + q, 3);
    const pa = new THREE.BufferAttribute(pos, 3), na = new THREE.BufferAttribute(nor, 3); let sphere;
    const geos = idx.map(ix => { const g = new THREE.BufferGeometry(); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setIndex(ix); if (!sphere) { g.computeBoundingSphere(); sphere = g.boundingSphere; } g.boundingSphere = sphere; return g; });
    const m = new THREE.Mesh(geos[1], material); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.geos = geos; m.userData.lod = 1; group.add(m); chunks.push(m);
  }

  // --- montagnes lointaines
  const F = new Int16Array(farBin), farAt = (x, z) => { const u = Math.min(510.99, Math.max(0, (x + 1536) / 6 - 0.5)), v = Math.min(510.99, Math.max(0, (z + 1536) / 6 - 0.5)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * 512 + i; return ((F[k] * (1 - f) + F[k + 1] * f) * (1 - g) + (F[k + 512] * (1 - f) + F[k + 513] * f) * g) / 10; };
  const per = 320, rings = ctx.settings.quality === 'low' ? 38 : 60, fp = new Float32Array((per + 1) * (rings + 1) * 3), fn = new Float32Array(fp.length), fi = []; let k = 0;
  for (let r = 0; r <= rings; r++) for (let q = 0; q <= per; q++) {
    const a = q / per * 4, s = a | 0, f = (a - s) * 2 - 1, sx = s % 4 === 0 ? f : s % 4 === 1 ? 1 : s % 4 === 2 ? -f : -1, sz = s % 4 === 0 ? -1 : s % 4 === 1 ? f : s % 4 === 2 ? 1 : -f;
    const g = Math.max(0, r - 1) / (rings - 1), R = HALF + (Math.pow(g, 1.75)) * 1290, c = Math.min(1, g * 1.4), l = Math.hypot(sx, sz), rx = sx * (1 - c) + sx / l * c * 1.08, rz = sz * (1 - c) + sz / l * c * 1.08;
    const x = rx * R, z = rz * R, edge = smooth(HALF, HALF + 14, Math.max(Math.abs(x), Math.abs(z)));
    let h = edge < 1 ? terrainHeight(x, z) * (1 - edge) + farAt(x, z) * edge : farAt(x, z); if (r === 0) h -= 4; if (r === rings) h -= 120;
    fp[k] = x; fp[k + 1] = h; fp[k + 2] = z; fn[k + 1] = 1; k += 3;
    if (r < rings && q < per) { const o = r * (per + 1) + q, w = o + per + 1; fi.push(o, o + 1, w, o + 1, w + 1, w); }
  }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('normal', new THREE.BufferAttribute(fn, 3)); fg.setIndex(fi); fg.computeVertexNormals(); fg.computeBoundingSphere();
  const far = new THREE.Mesh(fg, material); far.receiveShadow = false; far.castShadow = false; far.matrixAutoUpdate = false; far.name = 'lointain'; group.add(far);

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
  const D = { low: [45, 110], medium: [45, 110], high: [62, 150], ultra: [120, 240] };
  function update(cam) {
    const [d0, d1] = D[ctx.settings.quality] || D.high;
    for (const m of chunks) { const s = m.userData.geos[0].boundingSphere, d = cam.distanceTo(s.center) - 42, l = d < d0 ? 0 : d < d1 ? 1 : 2; if (l !== m.userData.lod) { m.userData.lod = l; m.geometry = m.userData.geos[l]; } }
  }
  return { group, collider, update, meshY, farAt, stampTrees, far, mask, slopeAt: (x, z) => { const i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL), nx = at(i - 1, j) - at(i + 1, j), nz = at(i, j - 1) - at(i, j + 1); return 2 * CELL / Math.hypot(nx, 2 * CELL, nz); } };
}
