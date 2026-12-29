// Monde de calcul du Site 12 : relief, parois, blocs, chaussées et bâti (sans mobiles ni troncs), pour dev/level/chemin.mjs.
import { roches, rochesDesert, bois, sapins, formeBloc } from '../level/nature-ph.mjs';
import * as THREE from 'three'; import { MeshBVH } from 'three-mesh-bvh'; const side = THREE.DoubleSide;
import { V } from '../level/chemin.mjs'; import { buildKit, collidersOf } from '../../src/level/index.js'; import { buildTerrain } from '../../src/world/terrain.js'; import { ATELIERS } from '../../src/sites/index.js';
import { batirParois } from '../../src/sites/desert/parois.js'; import { chaussees, congeres, semerBlocs, solides } from '../../src/sites/desert/nature.js';
export async function monde(era) {
  const k = buildKit(era), t = buildTerrain({ settings: { quality: 'low' } }, new THREE.MeshBasicMaterial(), null, { uHeight: {}, uMask: {} }, ATELIERS.desert.site), { geo, demoiselles } = await batirParois(async () => {}), { g: rg } = chaussees(), { gros } = semerBlocs(t, geo, demoiselles, 0);
  const L = [], tri = (g, nom) => { const p = g.attributes.position.array, ix = g.index?.array; let o; if (ix) { o = new Float32Array(ix.length * 3); for (let i = 0; i < ix.length; i++) for (let c = 0; c < 3; c++) o[i * 3 + c] = p[ix[i] * 3 + c]; } else o = p; L.push([o, nom]); };
  tri(t.collider.geometry, 'terrain'); for (const m of solides(t, geo, gros, [], rg, congeres().g, rochesDesert.formes)) tri(m.geometry, m.name); for (const m of collidersOf(k, null)) tri(m.geometry, 'kit');
  const n = L.reduce((a, b) => a + b[0].length, 0), all = new Float32Array(n), noms = []; let q = 0; for (const [o, nom] of L) { all.set(o, q); q += o.length; noms.push([q / 9, nom]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(all, 3)); const bvh = new MeshBVH(g, { indirect: true }), ray = new THREE.Ray(), o = V(0, 0, 0), e = V(0, 0, 0), DOWN = V(0, -1, 0), qui = f => noms.find(a => f < a[0])?.[1];
  const hit = (a, d, m) => { ray.origin.copy(a); ray.direction.copy(d); const r = bvh.raycastFirst(ray, side); return r && r.distance < m ? r : null; }, floor = (x, z, y, drop = 60) => hit(V(x, y, z), DOWN, drop), ground = (x, z, y, drop) => floor(x, z, y, drop)?.point.y ?? null;
  const clear = (a, b) => { const d = b.clone().sub(a), l = d.length(); if (l < 1e-4) return true; d.divideScalar(l); return !hit(a, d, l); };
  const wide = (a, b, w = .3) => { if (!clear(a, b)) return false; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < 1e-3) return true; for (const s of [-w, w]) { o.set(-dz / l * s, 0, dx / l * s); e.copy(b).add(o); if (!clear(o.add(a), e)) return false; } return true; };
  const sph = new THREE.Sphere(), libre = (x, y, z, r) => { sph.set(V(x, y, z), r); return !bvh.intersectsSphere(sph); }, free = (x, y, z) => libre(x, y + .75, z, .36) && libre(x, y + 1.4, z, .36);
  return { terrain: t, meshes: [Object.assign(t.collider, { userData: { surface: 'dirt' } }), ...solides(t, geo, gros, [], rg, congeres().g, rochesDesert.formes), ...collidersOf(k, null)], k, lim: 385, bas: -30, hit, floor, ground, clear, wide, free, libre, qui };
}
