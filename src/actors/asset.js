// Chargement des personnages cuits (public/assets/actors) : géométries partagées par niveau de détail, textures, matières.
import * as THREE from 'three';
import { NB } from './rig.js';
const BASE = 'assets/actors/';
export async function loadCharacter(name, { albedo = true, loader, small = false } = {}) {
  const fl = new THREE.FileLoader(loader); fl.setResponseType('arraybuffer');
  const buf = await fl.loadAsync(BASE + name + '.bin'), hl = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))); let o = 4 + hl; const n = h.nv;
  const q = new Uint16Array(buf, o, n * 4); o += n * 8; const nor = new Int8Array(buf, o, n * 4); o += n * 4; const uv = new Uint16Array(buf, o, n * 2); o += n * 4; const si = new Uint8Array(buf, o, n * 4); o += n * 4; const sw = new Uint8Array(buf, o, n * 4); o += n * 4;
  const pos = new Float32Array(n * 3), B = h.box; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = B[k] + q[i * 4 + k] / 65535 * (B[k + 3] - B[k]);
  const A = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 4, true), uv: new THREE.BufferAttribute(uv, 2, true), skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4, true) };
  const lods = h.lods.map(c => { const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, A[k]); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, o, c), 1)); o += c * 2; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .95, 0), 1.35); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -.2, -1), new THREE.Vector3(1, 2.1, 1)); return g; });
  const tl = new THREE.TextureLoader(loader), tex = async (s, srgb) => { const t = await tl.loadAsync(BASE + name + s + '.webp'); t.flipY = false; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [map, normalMap, ormMap] = await Promise.all([albedo ? tex('_c', true) : null, tex('_n'), tex('_orm')]);
  return { name, lods, map, normalMap, ormMap };
}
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
