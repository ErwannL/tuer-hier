// Lots : gros maillages fixes découpés en cases, triés du plus gros morceau au plus petit, dessinés en un seul appel (multi-draw).
// À chaque passe on ne garde que les cases vues et, dans chacune, les morceaux assez gros pour couvrir un ou deux pixels.
// Ici aussi : la « vue » (plans de coupe) commune au décor instancié, et la vue d'ombre, qui écarte ce dont l'ombre ne peut pas entrer dans l'image.
import * as THREE from 'three';
import { souffle } from '../core/souffle.js';

export const COUCHE_OMBRE = 5; // couche des maillages qui n'existent que dans la carte d'ombre
const M4 = new THREE.Matrix4(), e3 = new THREE.Vector3();

/** Ensemble de plans + point de vue. test(x, y, z, r) : la sphère touche-t-elle l'image ? */
export class Vue {
  constructor() { this.p = new Float64Array(24); this.q = new Float64Array(24); this.n = 6; this.x = this.y = this.z = 0; this.angle = 0; this.min = 0; this.ombre = false; this.tout = false; this.bx = this.by = this.bz = 0; this.cam = null; this.v = 0; } // v : numéro de version, change à chaque nouveau calcul des plans
  static plans(m, o) { const e = m.elements; for (let i = 0; i < 6; i++) { const a = i >> 1, s = i & 1 ? 1 : -1, k = i * 4; const x = e[3] + s * e[a], y = e[7] + s * e[4 + a], z = e[11] + s * e[8 + a], w = e[15] + s * e[12 + a], l = 1 / Math.hypot(x, y, z); o[k] = x * l; o[k + 1] = y * l; o[k + 2] = z * l; o[k + 3] = w * l; } }
  /** angle : taille apparente minimale (radians) d'un morceau. */
  camera(cam, angle = 0) { M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); Vue.plans(M4, this.p); e3.setFromMatrixPosition(cam.matrixWorld); this.x = e3.x; this.y = e3.y; this.z = e3.z; this.angle = cam.isPerspectiveCamera ? angle : 0; this.min = 0; this.ombre = false; this.tout = false; this.cam = cam; this.v++; return this; }
  /** Repousse tous les plans de `m` mètres. */
  marge(m) { for (let k = 3; k < 24; k += 4) this.p[k] += m; return this; }
  /** Vue d'une cascade d'ombre. oeil : vue du joueur ; dir : direction du soleil ; L : portée d'une ombre ; min : plus petit morceau utile (m) ; angle : plus petite ombre utile, vue de l'œil (radians). */
  soleil(cam, oeil, dir, L, min, pres = 0, loin = 0, angle = 0) { M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); Vue.plans(M4, this.p); this.q.set(oeil.p); this.x = oeil.x; this.y = oeil.y; this.z = oeil.z; this.bx = -dir.x * L; this.by = -dir.y * L; this.bz = -dir.z * L; this.angle = angle; this.min = min; this.ombre = true; this.tout = false; this.v++;
    if (loin) { const q = this.q, e = oeil.cam.matrixWorld.elements, fx = -e[8], fy = -e[9], fz = -e[10], d = fx * oeil.x + fy * oeil.y + fz * oeil.z; q[16] = -fx; q[17] = -fy; q[18] = -fz; q[19] = loin + d; q[20] = fx; q[21] = fy; q[22] = fz; q[23] = -d - Math.max(0, pres); } // tranche de profondeur de la cascade
    return this; }
  test(x, y, z, r) {
    if (this.tout) return true; const p = this.p; for (let k = 0; k < 24; k += 4) if (p[k] * x + p[k + 1] * y + p[k + 2] * z + p[k + 3] < -r) return false;
    if (this.ombre) { const q = this.q; for (let k = 0; k < 24; k += 4) { const d = q[k] * x + q[k + 1] * y + q[k + 2] * z + q[k + 3]; if (d < -r && d + q[k] * this.bx + q[k + 1] * this.by + q[k + 2] * this.bz < -r) return false; } }
    return true;
  }
}

function vide() { this.array = null; }
/** Géométrie fixe : la mémoire du programme est rendue dès que la carte a reçu les tampons (une carte perdue recharge la page). Ne pas s'en servir pour ce qu'on relit ensuite. */
export function rendre(g) { if (!g.boundingSphere) g.computeBoundingSphere(); for (const k in g.attributes) g.attributes[k].onUpload(vide); g.index?.onUpload(vide); return g; }

let mats = null, ids = null; // une seule matrice, l'identité : la géométrie est déjà en place
function textures() {
  if (mats) return; const n = 16, d = new Float32Array(n * n * 4); for (let i = 0; i < 4; i++) d[i * 5] = 1; mats = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.FloatType); mats.needsUpdate = true;
  ids = new THREE.DataTexture(new Uint32Array(64 * 64), 64, 64, THREE.RedIntegerFormat, THREE.UnsignedIntType); ids.needsUpdate = true; // tout pointe vers la matrice 0
}
const vueLibre = new Vue();

/** Maillage multi-plages. pieces : { n, c: Float32Array(x, y, z, r), d: début d'index, e: première entrée, s: tailles décroissantes, f: fins d'index cumulées, fin } */
export class Lot extends THREE.Mesh {
  constructor(geo, mat, cases) {
    super(geo, mat); textures(); this.isBatchedMesh = true; this._matricesTexture = mats; this._indirectTexture = ids; this._colorsTexture = null;
    this.cases = cases; this._multiDrawStarts = new Int32Array(cases.n); this._multiDrawCounts = new Int32Array(cases.n); this._multiDrawCount = 0; this.octets = geo.index.array.BYTES_PER_ELEMENT;
    this.frustumCulled = false; this.matrixAutoUpdate = false; this.vue = null; this.pour = null; this.version = -1; this.triangles = 0; if (mat.transparent) { this.rang = new Float64Array(cases.n); }
  }
  remplir(v) {
    if (v === this.pour && v.v === this.version) return; this.pour = v; this.version = v.v; // déjà trié pour cette vue
    const C = this.cases, S = this._multiDrawStarts, N = this._multiDrawCounts, b = this.octets, R = this.rang; let n = 0, tri = 0;
    for (let i = 0; i < C.n; i++) {
      const k = i * 4, x = C.c[k], y = C.c[k + 1], z = C.c[k + 2], r = C.c[k + 3]; if (!v.test(x, y, z, r)) continue;
      const D = Math.hypot(x - v.x, y - v.y, z - v.z), need = Math.max(v.min, Math.max(0, D - r) * v.angle); let lo = C.e[i], hi = C.e[i + 1];
      if (need > 0) while (lo < hi) { const m = (lo + hi) >> 1; if (C.s[m] >= need) lo = m + 1; else hi = m; } else lo = hi;
      if (lo === C.e[i]) continue; const c = C.f[lo - 1] - C.d[i]; let j = n++; if (R) { while (j > 0 && R[j - 1] < D) { R[j] = R[j - 1]; S[j] = S[j - 1]; N[j] = N[j - 1]; j--; } R[j] = D; }
      S[j] = C.d[i] * b; N[j] = c; tri += c / 3;
    }
    this._multiDrawCount = n; this.triangles = tri;
  }
  onBeforeRender(r, sc, cam) { this.remplir(this.vue && cam === this.vue.cam ? this.vue : vueLibre.camera(cam)); }
  onBeforeShadow() { if (this.vueOmbre) this.remplir(this.vueOmbre()); }
}

/**
 * Découpe des triangles en cases de `pas` mètres. geo : { position, index } ; fixe : ne pas trier par taille (décalques).
 * Un morceau = sommets reliés ou confondus ; sa taille = moyenne géométrique de ses deux plus grandes dimensions.
 */
export const decouper = (...a) => { const g = decoupe(...a); let r; do r = g.next(); while (!r.done); return r.value; };
/** Même calcul en laissant respirer l'affichage entre deux tranches. */
async function lentement(g) { for (;;) { const r = g.next(); if (r.done) return r.value; await souffle(); } }
function* decoupe(P, I, pas, fixe = false) {
  const nv = P.length / 3, nt = I.length / 3, up = new Int32Array(nv); for (let i = 0; i < nv; i++) up[i] = i; const top = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  if (!fixe) { let cap = 1; while (cap < nv * 2) cap <<= 1; const T = new Int32Array(cap).fill(-1), g = v => Math.round(v * 500); // sommets confondus
    for (let i = 0; i < nv; i++) { if ((i & 8191) === 0) yield; const x = g(P[i * 3]), y = g(P[i * 3 + 1]), z = g(P[i * 3 + 2]); let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & cap - 1; for (;;) { const j = T[h]; if (j < 0) { T[h] = i; break; } if (g(P[j * 3]) === x && g(P[j * 3 + 1]) === y && g(P[j * 3 + 2]) === z) { const a = top(i), b = top(j); if (a !== b) up[a] = b; break; } h = h + 1 & cap - 1; } } }
  for (let t = 0; t < nt; t++) { if ((t & 16383) === 0) yield; const a = top(I[t * 3]), b = top(I[t * 3 + 1]); if (a !== b) up[a] = b; const c = top(I[t * 3 + 2]), d = top(b); if (c !== d) up[c] = d; }
  const B = new Float32Array(nv * 6); for (let i = 0; i < nv; i++) { B[i * 6] = B[i * 6 + 1] = B[i * 6 + 2] = 1e9; B[i * 6 + 3] = B[i * 6 + 4] = B[i * 6 + 5] = -1e9; }
  for (let i = 0; i < nv; i++) { if ((i & 32767) === 0) yield; const r = top(i) * 6; for (let a = 0; a < 3; a++) { const v = P[i * 3 + a]; if (v < B[r + a]) B[r + a] = v; if (v > B[r + a + 3]) B[r + a + 3] = v; } }
  const pieces = new Map(), list = [], of = new Int32Array(nt);
  for (let t = 0; t < nt; t++) {
    if ((t & 8191) === 0) yield;
    const r = top(I[t * 3]), k = r * 6, dx = B[k + 3] - B[k], dy = B[k + 4] - B[k + 1], dz = B[k + 5] - B[k + 2], big = Math.max(dx, dz) > pas * .8; let x, z;
    if (big) { x = (P[I[t * 3] * 3] + P[I[t * 3 + 1] * 3] + P[I[t * 3 + 2] * 3]) / 3; z = (P[I[t * 3] * 3 + 2] + P[I[t * 3 + 1] * 3 + 2] + P[I[t * 3 + 2] * 3 + 2]) / 3; } else { x = (B[k] + B[k + 3]) / 2; z = (B[k + 2] + B[k + 5]) / 2; }
    const c = (Math.floor(x / pas) + 64) * 128 + Math.floor(z / pas) + 64, key = r * 16384 + c; let p = pieces.get(key); if (p === undefined) { pieces.set(key, p = list.length); const m = Math.max(dx, dy, dz), n = Math.min(dx, dy, dz), mid = dx + dy + dz - m - n; list.push({ c, s: fixe ? 1e3 : Math.sqrt(m * Math.max(mid, 1e-3)), n: 0, o: p }); } of[t] = p; list[p].n++;
  }
  yield; const ord = list.slice().sort((a, b) => a.c - b.c || b.s - a.s || a.o - b.o), n = ord.length, s = new Float32Array(n), f = new Int32Array(n), d = [], e = []; let at = 0, last = -1;
  ord.forEach((p, i) => { if (p.c !== last) { last = p.c; d.push(at); e.push(i); } p.at = at; at += p.n * 3; s[i] = p.s; f[i] = at; }); e.push(n);
  yield; const out = new Uint32Array(I.length); for (let t = 0; t < nt; t++) { const p = list[of[t]]; out[p.at++] = I[t * 3]; out[p.at++] = I[t * 3 + 1]; out[p.at++] = I[t * 3 + 2]; }
  const N = d.length, c = new Float32Array(N * 4); d.push(at);
  for (let i = 0; i < N; i++) { if ((i & 15) === 0) yield; const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let j = d[i]; j < d[i + 1]; j++) for (let a = 0; a < 3; a++) { const v = P[out[j] * 3 + a]; if (v < b[a]) b[a] = v; if (v > b[a + 3]) b[a + 3] = v; } let r = 0; const m = [0, 1, 2].map(a => (b[a] + b[a + 3]) / 2); for (let j = d[i]; j < d[i + 1]; j++) { const q = out[j] * 3; r = Math.max(r, Math.hypot(P[q] - m[0], P[q + 1] - m[1], P[q + 2] - m[2])); } c.set([...m, r], i * 4); }
  return { index: nv < 65536 ? Uint16Array.from(out) : out, cases: { n: N, c, d: Int32Array.from(d), e: Int32Array.from(e), s, f } };
}

const RELUS = new Set(['lamp', 'led', 'window']); // lampes et vitres : props/vivant.js les relit pour les éteindre et les briser
const MUET = new Set(['decal', 'glass', 'lamp', 'led', 'window', 'core', 'asphalt', 'fer', 'enseigne', 'croisee']); // matières sans ombre (comme level/index.js)
/** Remplace les maillages fixes du niveau par un lot par matière, plus un lot d'ombre commun. Rend { lots, ombres, dispose }. */
export function regrouperNiveau(racine) {
  const par = new Map(); let hote = null;
  for (const dyn of racine.children) for (const m of dyn.children) if (m.isMesh && !m.isInstancedMesh && !m.isBatchedMesh && /^[^:]+:[^:]+$/.test(m.name) && m.geometry.attributes.color && m.geometry.index) { hote = dyn; const k = m.material; let l = par.get(k); if (!l) par.set(k, l = []); l.push(m); }
  if (!hote) return null; const lots = [], ombres = []; let op = [], oi = [], base = 0;
  for (const [mat, l] of par) {
    const nom = l[0].name.split(':')[1]; let nv = 0, ni = 0; for (const m of l) { nv += m.geometry.attributes.position.count; ni += m.geometry.index.count; }
    const p = new Float32Array(nv * 3), no = new Int8Array(nv * 3), uv = new Float32Array(nv * 2), co = new Uint8Array(nv * 4), ix = new Uint32Array(ni); let v = 0, q = 0;
    for (const m of l) { const g = m.geometry, a = g.attributes, I = g.index.array; p.set(a.position.array, v * 3); no.set(a.normal.array, v * 3); uv.set(a.uv.array, v * 2); co.set(a.color.array, v * 4); for (let i = 0; i < I.length; i++) ix[q++] = I[i] + v; v += a.position.count; hote.remove(m); g.dispose(); }
    const dec = decouper(p, ix, 24, nom === 'decal'), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(co, 4, true)); g.setIndex(new THREE.BufferAttribute(dec.index, 1));
    const lot = new Lot(g, mat, dec.cases); lot.name = 'lot:' + nom; lot.receiveShadow = l[0].receiveShadow; lot.renderOrder = l[0].renderOrder; lot.castShadow = nom === 'grating'; hote.add(lot); lots.push(lot); if (nom === 'grating') ombres.push(lot);
    if (!MUET.has(nom) && nom !== 'grating') { op.push(p); oi.push([ix, base]); base += nv; }
  }
  if (op.length) { // un seul maillage de positions pour toutes les matières opaques
    const P = new Float32Array(base * 3), I = new Uint32Array(oi.reduce((a, b) => a + b[0].length, 0)); let a = 0, b = 0; for (const p of op) { P.set(p, a); a += p.length; } for (const [ix, o] of oi) for (let i = 0; i < ix.length; i++) I[b++] = ix[i] + o; const dec = decouper(P, I, 24), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(dec.index, 1));
    const o = new Lot(g, new THREE.MeshBasicMaterial(), dec.cases); o.name = 'lot:ombre'; o.castShadow = true; o.layers.set(COUCHE_OMBRE); hote.add(o); ombres.push(o);
  }
  hote.updateMatrixWorld(true); return { lots, ombres, hote };
}

/** Même résultat que regrouperNiveau, directement depuis les tampons de la trousse, par petites tranches. buckets : Bucket[] de level/builder.js ; M : matières. */
export async function fondreNiveau(buckets, M, sansOmbre) {
  const par = new Map(), lots = [], ombres = [], op = []; let base = 0, no = 0; for (const b of buckets) { if (!b.v) continue; let l = par.get(b.mat); if (!l) par.set(b.mat, l = []); l.push(b); }
  for (const [nom, l] of par) {
    let nv = 0, ni = 0; for (const b of l) { nv += b.v; ni += b.i.n; }
    const p = new Float32Array(nv * 3), n = new Int8Array(nv * 3), uv = new Float32Array(nv * 2), co = new Uint8Array(nv * 4), ix = new Uint32Array(ni); let v = 0, q = 0;
    for (const b of l) { p.set(b.p.a.subarray(0, b.p.n), v * 3); n.set(b.n.a.subarray(0, b.n.n), v * 3); uv.set(b.u.a.subarray(0, b.u.n), v * 2); co.set(b.c.a.subarray(0, b.c.n), v * 4); const I = b.i.a, k = b.i.n; for (let i = 0; i < k; i++) ix[q++] = I[i] + v; v += b.v; await souffle(); }
    const dec = await lentement(decoupe(p, ix, 24, nom === 'decal')), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(co, 4, true)); g.setIndex(new THREE.BufferAttribute(dec.index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 400);
    const lot = new Lot(RELUS.has(nom) || M[nom].userData?.vitrage ? g : rendre(g), M[nom], dec.cases); lot.name = 'lot:' + nom; lot.receiveShadow = nom !== 'lamp' && nom !== 'led'; lot.renderOrder = nom === 'decal' ? 1 : nom === 'glass' ? 3 : 0; lot.castShadow = nom === 'grating'; lots.push(lot); if (nom === 'grating') ombres.push(lot);
    if (!MUET.has(nom) && nom !== 'grating') { op.push([p, ix, base]); base += nv; no += ni; }
  }
  if (op.length) {
    const P = new Float32Array(base * 3), I = new Uint32Array(no); let b = 0; for (const [p, ix, o] of op) { P.set(p, o * 3); for (let i = 0; i < ix.length; i++) { if ((i & 131071) === 0) await souffle(); I[b++] = ix[i] + o; } } const dec = await lentement(decoupe(P, I, 24)), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(dec.index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 400);
    const o = new Lot(rendre(g), sansOmbre, dec.cases); o.name = 'lot:ombre'; o.castShadow = true; o.layers.set(COUCHE_OMBRE); ombres.push(o);
  }
  return { lots, ombres };
}

/** Objets cassables : un lot par matière, tampons gardés en mémoire pour pouvoir déplacer leurs sommets. Rend { lots, ombres, par: Map(matière → { lot, ombre, base, index }) }. */
export async function fondreCassables(buckets, M, sansOmbre) {
  const par = new Map(), lots = [], ombres = [], op = []; let base = 0, ni = 0; const attr = (g, nom, T, k, norme) => g.setAttribute(nom, new THREE.BufferAttribute(T, k, norme).setUsage(THREE.DynamicDrawUsage));
  for (const b of buckets) {
    if (!b.v) continue; const nom = b.mat, p = b.p.out, ix = b.i.out, dec = await lentement(decoupe(p, ix, 24, nom === 'decal')), g = new THREE.BufferGeometry(); attr(g, 'position', p, 3); attr(g, 'normal', b.n.out, 3, true); attr(g, 'uv', b.u.out, 2); attr(g, 'color', b.c.out, 4, true); g.setIndex(new THREE.BufferAttribute(dec.index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 500);
    const lot = new Lot(g, M[nom], dec.cases); lot.name = 'lot:' + nom + ':cassable'; lot.receiveShadow = nom !== 'lamp' && nom !== 'led'; lot.renderOrder = nom === 'decal' ? 1 : nom === 'glass' ? 3 : 0; lot.castShadow = nom === 'grating'; lots.push(lot); if (nom === 'grating') ombres.push(lot); const x = { lot, ombre: null, base: 0, index: ix }; par.set(nom, x);
    if (!MUET.has(nom) && nom !== 'grating') { op.push([p, ix, base]); x.base = base; x.ombre = true; base += b.v; ni += ix.length; }
  }
  if (op.length) {
    const P = new Float32Array(base * 3), I = new Uint32Array(ni); let q = 0; for (const [p, ix, o] of op) { P.set(p, o * 3); for (let i = 0; i < ix.length; i++) I[q++] = ix[i] + o; } const dec = await lentement(decoupe(P, I, 24)), g = new THREE.BufferGeometry(); attr(g, 'position', P, 3); g.setIndex(new THREE.BufferAttribute(dec.index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 500);
    const o = new Lot(g, sansOmbre, dec.cases); o.name = 'lot:ombre:cassable'; o.castShadow = true; o.layers.set(COUCHE_OMBRE); ombres.push(o); for (const x of par.values()) if (x.ombre) x.ombre = o;
  }
  return { lots, ombres, par };
}

/** Carte 960² (50 cm) de la proximité des murs : chaque face verticale qui passe à hauteur de plinthe laisse sa trace au sol, puis on étale sur un mètre. */
export const piedsDeMurs = (...a) => { const g = traces(...a); let r; do r = g.next(); while (!r.done); return r.value; };
export const piedsDeMursLent = (...a) => lentement(traces(...a));
function* traces(ombre, sol, vieux, cote = 480) {
  const N = 960, D = cote / 2, E = N / cote, A = new Float32Array(N * N);
  for (const lot of [ombre].flat()) for (let c = 0, P = lot.geometry.attributes.position.array, I = lot.geometry.index.array, S = lot.cases; c < S.n; c++) { yield; for (let j = S.e[c]; j < S.e[c + 1]; j++) { if (S.s[j] < 0.7) break; for (let t = j > S.e[c] ? S.f[j - 1] : S.d[c]; t < S.f[j]; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (Math.abs(ny) > 0.4 * Math.hypot(nx, ny, nz)) continue;
    const y = sol((P[a] + P[b] + P[d]) / 3, (P[a + 2] + P[b + 2] + P[d + 2]) / 3) + 0.3; let n = 0, x0 = 0, z0 = 0, x1 = 0, z1 = 0;
    for (const [p, q] of [[a, b], [b, d], [d, a]]) { const h = P[p + 1] - y, k = P[q + 1] - y; if (h < 0 === k < 0) continue; const f = h / (h - k), x = P[p] + (P[q] - P[p]) * f, z = P[p + 2] + (P[q + 2] - P[p + 2]) * f; if (n++) { x1 = x; z1 = z; } else { x0 = x; z0 = z; } }
    if (n < 2) continue; const L = Math.hypot(x1 - x0, z1 - z0), m = Math.ceil(L * 3) + 1; for (let k = 0; k <= m; k++) { const i = (x0 + (x1 - x0) * k / m + D) * E | 0, w = (z0 + (z1 - z0) * k / m + D) * E | 0; if (i >= 0 && w >= 0 && i < N && w < N) A[w * N + i] = 1; }
  } } }
  const T = new Float32Array(N * N); for (let pas = 0; pas < 2; pas++) { for (let j = 0; j < N; j++) { if ((j & 63) === 0) yield; for (let i = 1; i < N - 1; i++) { const k = j * N + i; T[k] = Math.max(A[k], (A[k - 1] + A[k] + A[k + 1]) * 0.3, Math.max(A[k - 1], A[k + 1]) * 0.55); } } for (let j = 1; j < N - 1; j++) { if ((j & 63) === 0) yield; for (let i = 0; i < N; i++) { const k = j * N + i; A[k] = Math.max(T[k], Math.max(T[k - N], T[k + N]) * 0.55); } } }
  yield; const o = new Uint8Array(N * N); for (let i = 0; i < o.length; i++) o[i] = Math.min(255, A[i] * 255); vieux?.dispose();
  const t = new THREE.DataTexture(o, N, N, THREE.RedFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

/** Tronc de vue donné à three pour les objets ordinaires : même tri que les lots. */
export class TroncOmbre extends THREE.Frustum { constructor(vue) { super(); this.vue = vue; } intersectsSphere(s) { const c = s.center; return s.radius >= this.vue.min * 0.6 && this.vue.test(c.x, c.y, c.z, s.radius); } }
