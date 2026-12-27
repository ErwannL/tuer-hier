// Semis à niveaux de détail : une liste fixe d'instances. Tous les quelques mètres, chaque niveau retient ses candidates (update) ;
// à chaque image, seules celles qui touchent la vue, ou dont l'ombre touche la vue, sont envoyées (couper, couperOmbre).
import * as THREE from 'three';
import { COUCHE_OMBRE } from './lots.js';
const AB = new THREE.Matrix4(), AC = new THREE.Matrix4();
export class Scatter {
  /** items : [{ x, y, z, v (variante), m (Matrix4), ref (rayon pour la distance), h (hauteur du centre), r (rayon) }] ; lods[v] = [{ meshes: [{ geo, mat }], from, to, cap?, ombre? : cascade (0 | 1) }] */
  constructor(items, lods, { step = 3 } = {}) {
    this.group = new THREE.Group(); this.items = items; this.step = step; this.last = new THREE.Vector3(1e9, 0, 0); this.k = 1; const count = []; for (const it of items) count[it.v] = (count[it.v] || 0) + 1;
    this.mats = new Float32Array(items.length * 16); items.forEach((it, i) => { it.i = i; it.m.toArray(this.mats, i * 16); it.cy = it.y + (it.h || 0); it.r ??= 1; });
    this.sets = lods.map((L, v) => L.map(l => { const cap = Math.max(1, Math.min(count[v] || 1, l.cap || 1e9)); return { ...l, n: 0, cap, list: new Int32Array(cap), im: l.meshes.map(p => { const im = new THREE.InstancedMesh(p.geo, p.mat, cap); im.frustumCulled = false; im.castShadow = l.ombre !== undefined; im.receiveShadow = !im.castShadow; if (im.castShadow) im.layers.set(COUCHE_OMBRE); im.count = 0; im.visible = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.matrixAutoUpdate = false; this.group.add(im); return im; }) }; }));
  }
  /** Arbre abattu (level/casse.js) : it tourne de q autour de base, puis va en p ; q nul : il se redresse. */
  abat(it, q, base, p) { const o = it.i * 16; if (!q) { it.m.toArray(this.mats, o); if (it.r0) { it.r = it.r0; it.r0 = 0; } it.abattu = false; return; } it.r0 ||= it.r; it.r = it.r0 * 1.7; it.abattu = true; AB.makeRotationFromQuaternion(q).multiply(AC.makeTranslation(-base.x, -base.y, -base.z)).premultiply(AC.makeTranslation(p.x, p.y, p.z)).multiply(it.m).toArray(this.mats, o); }
  /** Multiplie toutes les distances (qualité). */
  setScale(k) { if (k !== this.k) { this.k = k; this.last.x = 1e9; } }
  update(cam) {
    if (cam.distanceToSquared(this.last) < this.step * this.step) return; this.last.copy(cam); const k = this.k;
    for (const L of this.sets) for (const s of L) s.n = 0;
    for (const it of this.items) {
      const d = Math.hypot(it.x - cam.x, it.y - cam.y, it.z - cam.z) / it.ref, L = this.sets[it.v];
      for (const s of L) { const o = s.hard ? 0 : this.step; if (d >= s.from * k - (s.from ? o + (s.pre || 0) : 0) && d < s.to * k + o && s.n < s.cap) s.list[s.n++] = it.i; }
    }
  }
  couper(vue) { for (const L of this.sets) for (const s of L) if (s.ombre === undefined) this.remplir(s, vue); }
  couperOmbre(c, vue) { for (const L of this.sets) for (const s of L) if (s.ombre !== undefined) { if (s.ombre === c) this.remplir(s, vue); else for (const im of s.im) im.visible = false; } }
  remplir(s, vue) {
    const M = this.mats, I = this.items, a = s.im[0].instanceMatrix.array; let n = 0;
    for (let q = 0; q < s.n; q++) { const i = s.list[q], it = I[i]; if (it.r < vue.min || !vue.test(it.x, it.cy, it.z, it.r)) continue; for (let e = 0, o = i * 16, p = n * 16; e < 16; e++) a[p + e] = M[o + e]; n++; }
    for (let j = 0; j < s.im.length; j++) { const im = s.im[j], t = im.instanceMatrix; if (j) t.array.set(a.subarray(0, n * 16)); im.count = n; im.visible = n > 0; if (n) { t.clearUpdateRanges(); t.addUpdateRange(0, n * 16); t.needsUpdate = true; } }
  }
}
