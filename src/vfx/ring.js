import * as THREE from 'three';
/** Tampon circulaire d'instances : un seul Float32Array entrelacé, envoi partiel vers la carte graphique, aucune allocation. */
export class Ring {
  constructor(base, layout, cap) {
    this.cap = cap; this.stride = Object.values(layout).reduce((a, b) => a + b, 0);
    this.data = new Float32Array(cap * this.stride);
    this.buf = new THREE.InstancedInterleavedBuffer(this.data, this.stride); this.buf.setUsage(THREE.DynamicDrawUsage); this.buf.onUpload(() => { this.lo = Infinity; this.hi = -1; }); // la plage en attente n'est oubliée qu'une fois reçue par la carte
    const g = this.geometry = new THREE.InstancedBufferGeometry(); g.index = base.index;
    for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    let o = 0; for (const k in layout) { g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, layout[k], o)); o += layout[k]; }
    g.instanceCount = 0; this.head = 0; this.lo = Infinity; this.hi = -1; this.until = -1; this.wrapped = false;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  }
  /** Réserve une instance ; renvoie son décalage dans data. */
  next(end) {
    const i = this.head; this.head = (i + 1) % this.cap; if (this.head === 0) this.wrapped = true;
    this.neuf = true; if (i < this.lo) this.lo = i; if (i > this.hi) this.hi = i; if (end > this.until) this.until = end;
    const g = this.geometry; if (i + 1 > g.instanceCount) g.instanceCount = i + 1;
    return i * this.stride;
  }
  flush() {
    if (this.hi < 0) return;
    this.buf.clearUpdateRanges(); this.buf.addUpdateRange(this.lo * this.stride, (this.hi - this.lo + 1) * this.stride); if (this.lo !== this.a || this.hi !== this.b || this.neuf) { this.buf.needsUpdate = true; this.a = this.lo; this.b = this.hi; this.neuf = false; }
  }
  clear() { this.data.fill(0); this.geometry.instanceCount = 0; this.head = 0; this.until = -1; this.lo = Infinity; this.hi = -1; }
}
