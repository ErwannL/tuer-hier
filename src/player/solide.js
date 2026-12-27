// Collisions préparées en tâche de fond : même assemblage que physics.build, découpé en blocs compacts (une racine d'arbre par bloc)
// pour ne jamais bloquer l'affichage. Le décor naturel (relief, rochers, troncs) ne change pas d'époque : son arbre n'est construit qu'une fois, le bâti a le sien.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { souffle } from '../core/souffle.js';
const v = new THREE.Vector3(), m4 = new THREE.Matrix4(), BLOC = 9000;

/** Sommets dans le repère du monde, triangles, et numéro de l'objet d'origine de chaque sommet. */
async function fusion(meshes, objets) {
  let nv = 0, ni = 0; const L = []; for (const m of meshes) { const g = m.geometry; if (!g?.attributes.position) continue; m.updateWorldMatrix(true, false); const pc = g.attributes.position.count, ic = g.index ? g.index.count : pc, k = m.isInstancedMesh ? m.count : 1; L.push([m, g, pc, ic, k]); nv += pc * k; ni += ic * k; }
  const P = new Float32Array(nv * 3), I = new Uint32Array(ni), O = new Uint32Array(nv); let a = 0, b = 0;
  for (const [m, g, pc, ic, k] of L) {
    const id = objets.push({ object: m, surface: m.userData.surface ?? 'concrete', a }) - 1, pa = g.attributes.position, ix = g.index?.array;
    for (let j = 0; j < k; j++) {
      if (m.isInstancedMesh) { m.getMatrixAt(j, m4); m4.premultiply(m.matrixWorld); } else m4.copy(m.matrixWorld); const flip = m4.determinant() < 0;
      for (let i = 0; i < pc; i++) { if ((i & 8191) === 8191) { const M = m4.clone(); await souffle(); m4.copy(M); } v.fromBufferAttribute(pa, i).applyMatrix4(m4); P[(a + i) * 3] = v.x; P[(a + i) * 3 + 1] = v.y; P[(a + i) * 3 + 2] = v.z; O[a + i] = id; }
      for (let i = 0; i < ic; i += 3) { const x = ix ? ix[i] : i, y = ix ? ix[i + 1] : i + 1, z = ix ? ix[i + 2] : i + 2; I[b++] = a + x; I[b++] = a + (flip ? z : y); I[b++] = a + (flip ? y : z); }
      a += pc;
    }
    await souffle();
  }
  return { P, I, O, racines: null };
}
/** Range les triangles par blocs compacts : [début, nombre] en triangles. */
async function blocs(P, I) {
  const n = I.length / 3, C = new Float32Array(n * 3); for (let t = 0; t < n; t++) { if ((t & 16383) === 0) await souffle(); for (let a = 0; a < 3; a++) C[t * 3 + a] = P[I[t * 3] * 3 + a] + P[I[t * 3 + 1] * 3 + a] + P[I[t * 3 + 2] * 3 + a]; }
  const out = [], pile = [[0, n]]; while (pile.length) {
    const [a, k] = pile.pop(); if (k <= BLOC) { if (k) out.push([a, k]); continue; } await souffle();
    let bon = -1; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let t = a; t < a + k; t++) for (let q = 0; q < 3; q++) { const x = C[t * 3 + q]; if (x < lo[q]) lo[q] = x; if (x > hi[q]) hi[q] = x; }
    const ax = [0, 1, 2].sort((x, y) => hi[y] - lo[y] - hi[x] + lo[x])[0]; let s = 0; for (let t = a; t < a + k; t++) s += C[t * 3 + ax]; s /= k; await souffle();
    let i = a, j = a + k - 1; while (i <= j) { while (i <= j && C[i * 3 + ax] < s) i++; while (i <= j && C[j * 3 + ax] >= s) j--; if (i < j) { for (let q = 0; q < 3; q++) { let x = I[i * 3 + q]; I[i * 3 + q] = I[j * 3 + q]; I[j * 3 + q] = x; x = C[i * 3 + q]; C[i * 3 + q] = C[j * 3 + q]; C[j * 3 + q] = x; } i++; j--; } }
    bon = i - a; if (bon <= 0 || bon >= k) { out.push([a, k]); continue; } pile.push([i, k - bon], [a, bon]);
  }
  return out;
}
/** Réunit les arbres des blocs sous une seule racine (nœuds de 32 octets : boîte, décalage du fils droit, axe), pour que les rayons aillent aussi vite qu'avec un arbre unique. */
function reunir(R) {
  const L = R.map(b => { const f = new Float32Array(b, 0, 6); return { b, f, n: b.byteLength / 32, c: [f[0] + f[3], f[1] + f[4], f[2] + f[5]] }; }), total = L.reduce((a, x) => a + x.n, 0) + L.length - 1, o = new Uint8Array(total * 32), F = new Float32Array(o.buffer), U = new Uint32Array(o.buffer); let at = 0;
  (function pose(l) {
    if (l.length === 1) { o.set(new Uint8Array(l[0].b), at * 32); at += l[0].n; return; }
    const i = at++, B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const x of l) for (let a = 0; a < 3; a++) { B[a] = Math.min(B[a], x.f[a]); B[a + 3] = Math.max(B[a + 3], x.f[a + 3]); lo[a] = Math.min(lo[a], x.c[a]); hi[a] = Math.max(hi[a], x.c[a]); }
    const ax = [0, 1, 2].sort((x, y) => hi[y] - lo[y] - hi[x] + lo[x])[0], t = l.sort((x, y) => x.c[ax] - y.c[ax]); F.set(B, i * 8); U[i * 8 + 7] = ax; const m = t.length >> 1; pose(t.slice(0, m)); U[i * 8 + 6] = at - i; pose(t.slice(m));
  })(L); return [o.buffer];
}
const geo = (P, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingBox = new THREE.Box3(); return g; };
/** Un monde de collision : { bvh, objects, vObj } ; les maillages d'origine peuvent rendre leur mémoire ensuite. */
async function monde(meshes) {
  const objects = [], { P, I, O } = await fusion(meshes, objects), g = geo(P, I), R = []; let bvh = null; for (const [a, k] of await blocs(P, I)) { await souffle(true); bvh = new MeshBVH(g, { targetLeafSize: 8, range: { start: a * 3, count: k * 3 } }); R.push(...bvh._roots); }
  if (!bvh) return null; bvh._roots = reunir(R); g.boundingBox = null; return { bvh, objects, vObj: O };
}
const nature = new WeakMap(); // décor naturel d'un site : construit une fois, partagé par ses époques, oublié avec lui
/** env, niveau : listes de maillages. Rend { mondes, n, dernier } pour physics.build([...env, ...niveau]). Rien n'est recopié d'une époque à l'autre. */
export async function assembler(env, niveau) {
  if (!nature.has(env)) { const m = await monde(env); nature.set(env, m); for (const x of env) alleger(x); }
  const N = await monde(niveau), r = { mondes: [nature.get(env), N].filter(Boolean), n: env.length + niveau.length, dernier: niveau.at(-1) }; for (const x of niveau) alleger(x); return r;
}
/** Le maillage de collision a servi : on ne garde que son nom et sa surface. */
function alleger(m) { m.geometry.dispose(); m.geometry = VIDE; }
const VIDE = new THREE.BufferGeometry();
