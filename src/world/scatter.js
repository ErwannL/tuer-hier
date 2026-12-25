// Semis à niveaux de détail : une liste fixe d'instances, répartie à chaque déplacement de caméra entre plusieurs InstancedMesh.
import * as THREE from 'three';
export class Scatter {
  /** items : [{ x, y, z, v (variante), m (Matrix4), c? (Color), ref (rayon pour la distance) }] ; lods[v] = [{ meshes:[{geo, mat, cast}], from, to }] */
  constructor(items, lods, { step = 3, max } = {}) {
    this.group = new THREE.Group(); this.items = items; this.step = step; this.last = new THREE.Vector3(1e9, 0, 0); this.k = 1;
    const count = []; for (const it of items) count[it.v] = (count[it.v] || 0) + 1;
    this.sets = lods.map((L, v) => L.map(l => { const cap = Math.max(1, Math.min(count[v] || 1, l.cap || max || 1e9)); return { ...l, cap, n: 0, im: l.meshes.map(p => { const im = new THREE.InstancedMesh(p.geo, p.mat, cap); im.frustumCulled = false; im.castShadow = !!p.cast; im.receiveShadow = p.receive !== false; im.count = 0; im.userData.n = 0; if (p.shadowOnly) { im.onBeforeShadow = () => { im.count = im.userData.n; }; im.onBeforeRender = () => { im.count = 0; }; im.onAfterRender = im.onAfterShadow = () => { im.count = im.userData.n; }; } im.matrixAutoUpdate = false; if (items[0]?.c) im.setColorAt(0, items[0].c); this.group.add(im); return im; }) }; }));
  }
  /** Multiplie toutes les distances (qualité). */
  setScale(k) { if (k !== this.k) { this.k = k; this.last.x = 1e9; } }
  update(cam) {
    if (cam.distanceToSquared(this.last) < this.step * this.step) return; this.last.copy(cam); const k = this.k;
    for (const L of this.sets) for (const s of L) s.n = 0;
    for (const it of this.items) {
      const d = Math.hypot(it.x - cam.x, it.y - cam.y, it.z - cam.z) / it.ref, L = this.sets[it.v];
      for (const s of L) { const o = s.hard ? 0 : this.step; if (d >= s.from * k - (s.from ? o + (s.pre || 0) : 0) && d < s.to * k + o && s.n < s.cap) { for (const im of s.im) { im.instanceMatrix.array.set(it.m.elements, s.n * 16); if (it.c) it.c.toArray(im.instanceColor.array, s.n * 3); } s.n++; } }
    }
    for (const L of this.sets) for (const s of L) for (const im of s.im) { im.count = im.userData.n = s.n; im.visible = s.n > 0; im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, s.n * 16); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  }
}
