// Chargement des personnages cuits (public/assets/actors) : géométries partagées par niveau de détail, textures, matières.
import * as THREE from 'three';
import { NB } from './rig.js';
const BASE = 'assets/actors/';
export async function loadCharacter(name, { albedo = true, loader, small = false } = {}) {
  const fl = new THREE.FileLoader(loader); fl.setResponseType('arraybuffer');
  const { lods, h } = decode(await fl.loadAsync(BASE + name + '.bin'));
  const tl = new THREE.TextureLoader(loader), tex = async (s, srgb) => { const t = await tl.loadAsync(BASE + name + s + '.webp'); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [map, normalMap, ormMap] = await Promise.all([albedo ? tex('_c', true) : null, tex('_n'), tex('_orm')]);
  return { name, lods, map, normalMap, ormMap, tile: h.tile }; // tile : répétitions du microrelief sur l'atlas (tuile de 7 cm)
}
/** Fichier cuit -> géométries (sans texture : sert aussi aux essais hors navigateur). */
export function decode(buf) {
  const hl = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), o = 4 + hl, A = h.v === 2 ? serre(buf, o, h) : large(buf, o, h);
  const lods = h.lods.map(c => { const g = new THREE.BufferGeometry(); for (const k in A.att) g.setAttribute(k, A.att[k]); g.setIndex(new THREE.BufferAttribute(A.index(c), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .95, 0), 1.35); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -.2, -1), new THREE.Vector3(1, 2.1, 1)); return g; });
  return { lods, h };
}
/** Fichier simple (tenues de Blender) : tableaux tels quels. Le tissage suit l'atlas. */
function large(buf, o, h) {
  const n = h.nv, q = new Uint16Array(buf, o, n * 4), nor = new Int16Array(buf, o + n * 8, n * 4), uv = new Uint16Array(buf, o + n * 16, n * 2), si = new Uint8Array(buf, o + n * 20, n * 4), sw = new Uint8Array(buf, o + n * 24, n * 4), pos = new Float32Array(n * 3), fib = new Int16Array(n * 2), B = h.box; o += n * 28;
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) pos[i * 3 + k] = B[k] + q[i * 4 + k] / 65535 * (B[k + 3] - B[k]); for (let k = 0; k < 2; k++) fib[i * 2 + k] = Math.min(3.2, uv[i * 2 + k] / 65535 * (h.tile ?? 30) * .07) * 1e4; }
  return { att: attributs(pos, nor, 4, uv, fib, si, sw), index(c) { const a = new Uint16Array(buf, o, c); o += c * 2; return a; } };
}
/** Fichier serré (dev/actors/bake/ecrire.mjs) : écarts d'un sommet au suivant, octets forts et faibles séparés. */
function serre(buf, o, h) {
  const n = h.nv, D = new Uint8Array(buf), B = h.box, pos = new Float32Array(n * 3), nor = new Int16Array(n * 4), uv = new Uint16Array(n * 2), fib = new Int16Array(n * 2), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4); let haut = 0;
  const voie = f => { let q = 0; for (let i = 0; i < n; i++) { const v = D[o + i] | D[o + n + i] << 8; q = (q + (v & 1 ? -(v >> 1) - 1 : v >> 1)) & 65535; f(i, q); } o += n * 2; };
  for (let k = 0; k < 3; k++) { const e = (B[k + 3] - B[k]) / 16383; voie((i, v) => { pos[i * 3 + k] = B[k] + v * e; }); } voie((i, v) => { nor[i * 4] = v; }); voie((i, v) => { nor[i * 4 + 1] = v; });
  for (let i = 0; i < n; i++) { let x = nor[i * 4] / 1023.5 - 1, y = nor[i * 4 + 1] / 1023.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const s = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(s)) * (y < 0 ? -1 : 1); } const l = 32767 / Math.hypot(x, y, z); nor[i * 4] = x * l; nor[i * 4 + 1] = y * l; nor[i * 4 + 2] = z * l; }
  for (let k = 0; k < 2; k++) voie((i, v) => { uv[i * 2 + k] = v * 4; }); for (let k = 0; k < 2; k++) voie((i, v) => { fib[i * 2 + k] = v; }); for (const T of [si, sw]) for (let k = 0; k < 4; k++) { for (let i = 0; i < n; i++) T[i * 4 + k] = D[o + i]; o += n; }
  return { att: attributs(pos, nor, 4, uv, fib, si, sw), index(c) { const a = new Uint16Array(c); for (let i = 0; i < c; i++) { const v = haut - (D[o + i] | D[o + c + i] << 8); if (v === haut) haut++; a[i] = v; } o += c * 2; return a; } };
}
const attributs = (pos, nor, k, uv, fib, si, sw) => ({ position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, k, true), uv: new THREE.BufferAttribute(uv, 2, true), aFib: new THREE.BufferAttribute(fib, 2), skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4, true) });
/** Squelette à plat : on écrit directement dans boneMatrices, sans hiérarchie d'objets. */
export class FlatSkeleton extends THREE.Skeleton {
  constructor() { super(Array(NB).fill(null), Array.from({ length: NB }, () => I4)); this.computeBoneTexture(); this.dirty = true; for (let i = 0; i < NB; i++) I4.toArray(this.boneMatrices, i * 16); }
  update() { if (this.dirty) { this.boneTexture.needsUpdate = true; this.dirty = false; } }
}
const I4 = new THREE.Matrix4();
const sv = new THREE.Vector3(), sr = new THREE.Vector3();
/** SkinnedMesh dont les os viennent du squelette à plat (pour les effets qui échantillonnent la surface). */
export class FlatSkinnedMesh extends THREE.SkinnedMesh {
  constructor(g, m) { super(g, m); this.bindMode = THREE.DetachedBindMode; }
  applyBoneTransform(i, t) { const M = this.skeleton.boneMatrices, I = this.geometry.attributes.skinIndex, W = this.geometry.attributes.skinWeight; sv.set(t.x, t.y, t.z); sr.set(0, 0, 0); for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (!w) continue; const o = I.getComponent(i, k) * 16; sr.x += w * (M[o] * sv.x + M[o + 4] * sv.y + M[o + 8] * sv.z + M[o + 12]); sr.y += w * (M[o + 1] * sv.x + M[o + 5] * sv.y + M[o + 9] * sv.z + M[o + 13]); sr.z += w * (M[o + 2] * sv.x + M[o + 6] * sv.y + M[o + 10] * sv.z + M[o + 14]); } t.x = sr.x; t.y = sr.y; t.z = sr.z; return t; }
}
