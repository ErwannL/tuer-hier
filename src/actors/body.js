// Corps affichable : maillage(s) + squelette à plat + animateur, avec niveaux de détail et cadence réduite au loin.
import * as THREE from 'three';
import { FlatSkeleton, FlatSkinnedMesh } from './asset.js'; import { Animator, Ragdoll, CAPS } from './anim.js'; import { litMaterial, ghostMaterials, Echoes } from './materials.js'; import { NB, B, COAT } from './rig.js';
/** Marge autour des os, mesurée contre la silhouette (dev/player/silhouette.mjs) : une balle qui croise le corps visible doit toucher. */
const MARGE = { head: .032, body: .03, limb: .02 }, MANTEAU = [0, 0, .085, 'body'], bas = new THREE.Vector3();
const I4 = new THREE.Matrix4(), v = new THREE.Vector3(), w = new THREE.Vector3(), d1 = new THREE.Vector3();
export class Body {
  constructor(ch, { spectral = false, color, coat = false, weapon = true, calm = false, fabric, emit }) {
    this.ch = ch; this.spectral = spectral; this.skel = new FlatSkeleton(); this.anim = new Animator({ coat, weapon, calm }); this.anim.tuyaux = ch.name === 'agent'; this.root = new THREE.Group(); this.lod = 0; this.acc = 0; this.rag = null; this.frame = Math.random() * 8 | 0;
    this.kits = {}; this.kit = this.habit = null; this.fabric = fabric; const mk = this.mk = (mat, ro, ch = this.ch) => { const m = new FlatSkinnedMesh(ch.lods[0], mat); m.bind(this.skel, I4); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.5); m.boundingBox = new THREE.Box3(new THREE.Vector3(-1.2, -.6, -1.2), new THREE.Vector3(1.2, 2.2, 1.2)); m.renderOrder = ro; this.root.add(m); return m; };
    if (spectral) { const g = ghostMaterials(ch, color, fabric); this.u = g.u; this.meshes = [mk(g.depth, 1), mk(g.mat, 2)]; this.meshes[0].userData.noShatter = true; this.echo = new Echoes(ch.lods[2], color); } else { const m = litMaterial(ch, fabric, { emit }); this.u = m.userData.u; const x = mk(m, 0); x.castShadow = x.receiveShadow = true; this.meshes = [x]; }
  }
  get mesh() { return this.meshes.at(-1); }
  /** Niveau de détail et cadence. Renvoie le dt à simuler, ou 0. */
  tick(dt, dist, onScreen, k = 1) {
    const q = this.spectral ? k * .75 : k, l = dist < 9 * q ? 0 : dist < 24 * q ? 1 : 2; if (l !== this.lod) { this.lod = l; for (const m of this.meshes) m.geometry = this.ch.lods[l]; if (this.kit) this.kit.geometry = this.kit.ch.lods[l]; if (this.habit) this.habit.geometry = this.habit.ch.lods[l]; }
    if (!this.spectral) { this.meshes[0].castShadow = dist < 45 * k; if (this.kit) this.kit.castShadow = dist < 30 * k; if (this.habit) this.habit.castShadow = dist < 30 * k; }
    this.acc += dt; this.frame++; const n = this.rag ? 1 : dist < 30 ? (onScreen ? 1 : 2) : dist < 70 ? (onScreen ? 2 : 4) : onScreen ? 3 : 6; if (this.frame % n) return 0; const a = Math.min(this.acc, .12); this.acc = 0; return a;
  }
  /** Équipement par-dessus le corps : même squelette, mêmes réglages d'effets. null = tenue normale. */
  setKit(ch) { this.kit = this.vetir(this.kit, ch); }
  /** Vêtement du site (veste de pluie en ville, chèche au désert), en plus de l'équipement. */
  setHabit(ch) { this.habit = this.vetir(this.habit, ch); }
  vetir(avant, ch) { if (avant) avant.visible = false; if (!ch) return null; let m = this.kits[ch.name]; if (!m) { m = this.kits[ch.name] = this.mk(litMaterial(ch, this.fabric, { share: this.u }), 0, ch); m.ch = ch; m.castShadow = m.receiveShadow = true; m.boundingSphere = this.meshes[0].boundingSphere; } m.visible = true; m.geometry = ch.lods[this.lod]; return m; }
  flush() { this.anim.write(this.skel.boneMatrices); this.skel.dirty = true; }
  die(vel, info, origin) { this.rag = new Ragdoll(this.anim, vel, info, origin); }
  /** Lancer de rayon par capsules. o, d dans le monde ; pos = position du mesh. out : { part, distance, point, normal }. */
  raycast(o, d, max, pos, out) {
    const P = this.anim.p; v.copy(o).sub(pos); w.set(0, .95, 0); const c = this.rag ? P[0] : w; d1.subVectors(c, v); const tca = d1.dot(d); if (tca < -1.6 || d1.lengthSq() - tca * tca > 1.9) return false; let best = max, hit = null, tete = -1;
    for (let i = 0; i < CAPS.length; i++) { const C = CAPS[i], A = P[C[0]]; let t; if (C[1] < 0) { w.set(0, .085, -.012).applyQuaternion(this.anim.q[C[0]]).add(A); t = tete = sph(v, d, w, C[2] + MARGE.head); } else t = capsule(v, d, A, P[C[1]], C[2] + MARGE[C[3]]); if (t >= 0 && t < best) { best = t; hit = C; } }
    if (tete >= 0 && hit !== CAPS[0] && hit?.[3] === 'body' && tete < best + .12) { best = tete; hit = CAPS[0]; } // visage visé, col touché : c'est une tête
    if (this.anim.coat && !this.rag) for (let i = 0; i < COAT.n; i++) { // pans du manteau
      const k0 = B.coat00 + i, k1 = B.coat10 + i; bas.set(0, COAT.y2 - COAT.y1, 0).applyQuaternion(this.anim.q[k1]).add(P[k1]);
      for (let j = 0; j < 2; j++) { const t = j ? capsule(v, d, P[k1], bas, .085) : capsule(v, d, P[k0], P[k1], .085); if (t >= 0 && t < best) { best = t; hit = MANTEAU; MANTEAU[0] = k0; MANTEAU[1] = k1; } } }
    if (!hit) return false; out.part = hit[3]; out.bone = hit[0]; out.distance = best; out.point.copy(d).multiplyScalar(best).add(o); w.copy(P[hit[0]]); if (hit[1] >= 0) { d1.subVectors(P[hit[1]], w); const u = Math.max(0, Math.min(1, v.copy(out.point).sub(pos).sub(w).dot(d1) / d1.lengthSq())); w.addScaledVector(d1, u); } out.normal.copy(out.point).sub(pos).sub(w).normalize(); return true;
  }
  dispose() { this.root.removeFromParent(); this.echo?.mesh.removeFromParent(); this.skel.dispose(); for (const m of [...this.meshes, ...Object.values(this.kits)]) m.material.dispose(); if (this.echo) { this.echo.tex.dispose(); this.echo.mesh.material.dispose(); this.echo.mesh.geometry.dispose(); } }
}
export function sph(o, d, c, r) { const x = c.x - o.x, y = c.y - o.y, z = c.z - o.z, b = x * d.x + y * d.y + z * d.z, q = x * x + y * y + z * z - b * b; if (q > r * r) return -1; const t = b - Math.sqrt(r * r - q); return t >= 0 ? t : -1; }
function capsule(o, d, a, b, r) { const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, ox = o.x - a.x, oy = o.y - a.y, oz = o.z - a.z, bb = bx * bx + by * by + bz * bz, bd = bx * d.x + by * d.y + bz * d.z, bo = bx * ox + by * oy + bz * oz, dq = d.x * ox + d.y * oy + d.z * oz, oo = ox * ox + oy * oy + oz * oz, A = bb - bd * bd, B2 = bb * dq - bo * bd, C = bb * oo - bo * bo - r * r * bb;
  if (A > 1e-9) { const h = B2 * B2 - A * C; if (h < 0) return -1; const t = (-B2 - Math.sqrt(h)) / A, y = bo + t * bd; if (t >= 0 && y > 0 && y < bb) return t; const e = y <= 0 ? a : b; return sph(o, d, e, r); } return Math.max(sph(o, d, a, r), -1); }
