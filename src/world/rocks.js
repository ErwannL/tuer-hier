// Rochers : sphères taillées par des plans puis érodées par bruit (5 formes), blocs, dalles de falaise et cailloux.
import { occupied } from '../level/footprint.js';
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Scatter } from './scatter.js';
import { rng, smooth } from './shared.js';
import { noise2, pathDistance, anyPadDistance, padDistance } from './heightmap.js';
import { PADS, SPAWNS } from './layout.js';

const N3 = (x, y, z, f) => (noise2(x * f + 3.1, y * f) + noise2(y * f + 7.7, z * f) + noise2(z * f, x * f + 5.3)) / 1.5;
function shape(seed, detail) {
  const r = rng(seed), planes = Array.from({ length: 11 }, () => { const t = r() * 6.283, y = r() * 2 - 1, q = Math.sqrt(1 - y * y); return [Math.cos(t) * q, y, Math.sin(t) * q, 0.52 + r() * 0.34]; });
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, detail).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    for (const a of planes) { const d = x * a[0] + y * a[1] + z * a[2] - a[3]; if (d > 0) { x -= a[0] * d; y -= a[1] * d; z -= a[2] * d; } }
    const n = 1 + N3(x + seed, y, z, 1.7) * 0.1 + (detail > 3 ? N3(x, y + seed, z, 5.1) * 0.055 + (Math.abs(N3(x + 9, y, z + seed, 3.2)) - 0.2) * 0.09 : 0);
    p.setXYZ(i, x * n, y * n * 0.86, z * n);
  }
  g.computeVertexNormals(); return g;
}

export function buildRocks(ctx, material, terrain) {
  const r = rng(4242), items = [], pebbles = [], V = 5, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3();
  const noyau = PADS[0], debris = PADS.find(p => p.id === 'debris');
  const free = (x, z, rad) => !occupied(x, z, rad + 1) && anyPadDistance(x, z) > rad + 3 && pathDistance(x, z) > rad + 3.4 && Object.values(SPAWNS).every(s => Math.hypot(s.pos[0] - x, s.pos[2] - z) > rad + 6);
  const add = (list, x, z, sx, sy, sz, sink) => { const y = terrain.meshY(x, z) - sink; e.set((r() - 0.5) * 0.7, r() * 6.283, (r() - 0.5) * 0.7); m4.compose(p3.set(x, y, z), q.setFromEuler(e), s3.set(sx, sy, sz)); list.push({ x, y, z, v: r() * V | 0, m: m4.clone(), ref: Math.max(0.6, Math.min(3, sx / 1.6)), size: Math.max(sx, sy, sz) }); };
  // affleurements : groupes de blocs là où le bruit les veut
  for (let i = 0; i < 9000 && items.length < 330; i++) {
    const x = r() * 460 - 230, z = r() * 460 - 230, ny = terrain.slopeAt(x, z), y = terrain.meshY(x, z); if (y < -0.3 || (z > 165 && y < 0.7 && r() < 0.6)) continue;
    const dens = smooth(-0.05, 0.42, noise2(x * 0.021 + 60, z * 0.021)) + (1 - ny) * 1.3; if (r() > dens * 0.75) continue;
    const big = r() ** 3.2, s = 0.55 + big * 3.4 + (ny < 0.75 ? 1.1 : 0); if (!free(x, z, s)) continue;
    add(items, x, z, s * (0.85 + r() * 0.5), s * (0.65 + r() * 0.45), s * (0.8 + r() * 0.4), s * 0.28);
    if (s > 1.6) for (let k = 0; k < 3; k++) { const a = r() * 6.28, d = s * (1.1 + r() * 0.8), t = s * (0.18 + r() * 0.25), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (free(X, Z, t)) add(items, X, Z, t * 1.2, t * 0.85, t, t * 0.2); }
  }
  // dalles de falaise encastrées dans les pentes raides du pourtour et du gouffre
  for (let i = 0, n = 0; i < 9000 && n < 150; i++) {
    const g = i % 3 === 0, x = g ? debris.x + (r() - 0.5) * 122 : r() * 476 - 238, z = g ? debris.z + (r() - 0.5) * 106 : r() * 476 - 238; if (terrain.slopeAt(x, z) > 0.66) continue;
    const s = g ? 1.8 + r() * 2 : 3 + r() * 4.5; if (g ? occupied(x, z, s + 1) || padDistance(debris, x, z) < 1.5 || padDistance(noyau, x, z) < s * 1.6 + 2 || pathDistance(x, z) < 8 : !free(x, z, s)) continue;
    add(items, x, z, s * 1.35, s * (1.1 + r() * 0.5), s * 1.1, s * 0.7); n++;
  }
  // cailloux
  const np = { low: 1500, medium: 3500, high: 6500, ultra: 9000 }[ctx.settings.quality] || 6500;
  for (let i = 0; i < np * 3 && pebbles.length < np; i++) { const x = r() * 420 - 210, z = r() * 420 - 210, y = terrain.meshY(x, z); if (occupied(x, z, .5) || anyPadDistance(x, z) < 0.8 || y < -1 || r() > 0.25 + smooth(-0.1, 0.4, noise2(x * 0.05, z * 0.05 + 9))) continue; const s = 0.05 + r() ** 3 * 0.26; add(pebbles, x, z, s * 1.2, s * 0.8, s, s * 0.25); pebbles.at(-1).ref = Math.max(0.35, s * 5); }

  const g0 = [], g1 = [], g2 = [], gp = []; for (let v = 0; v < V; v++) { g0.push(shape(v * 17 + 5, 6)); g1.push(shape(v * 17 + 5, 3)); g2.push(shape(v * 17 + 5, 1)); gp.push(shape(v * 17 + 5, 1)); }
  const big = new Scatter(items, g0.map((g, v) => [{ meshes: [{ geo: g, mat: material, cast: true }], from: 0, to: 26, cap: 60 }, { meshes: [{ geo: g1[v], mat: material, cast: true }], from: 26, to: 90 }, { meshes: [{ geo: g2[v], mat: material, cast: false }], from: 90, to: 400 }]), { step: 3 });
  // bascule nette : les niveaux ne doivent pas se superposer
  big.sets.forEach(L => L.forEach(s => { s.hard = true; }));
  const small = new Scatter(pebbles, gp.map(g => [{ meshes: [{ geo: g, mat: material, cast: false }], from: 0, to: 46, cap: 900 }]), { step: 4 });
  const group = new THREE.Group(); group.name = 'rochers'; group.add(big.group, small.group);

  // collision : un seul maillage pour tous les blocs de plus de 45 cm
  const src = Array.from({ length: V }, (_, v) => shape(v * 17 + 5, 2)), solid = items.filter(i => i.size > 0.45); let nv = 0, ni = 0;
  for (const it of solid) { nv += src[it.v].attributes.position.count; ni += src[it.v].index.count; }
  const P = new Float32Array(nv * 3), I = new Uint32Array(ni); let a = 0, b = 0;
  for (const it of solid) { const g = src[it.v], pa = g.attributes.position, o = a / 3; for (let i = 0; i < pa.count; i++) { p3.fromBufferAttribute(pa, i).applyMatrix4(it.m); P[a++] = p3.x; P[a++] = p3.y; P[a++] = p3.z; } for (const i of g.index.array) I[b++] = i + o; }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(P, 3)); cg.setIndex(new THREE.BufferAttribute(I, 1));
  const collider = new THREE.Mesh(cg, new THREE.MeshBasicMaterial()); collider.name = 'col-rochers'; collider.visible = false; collider.userData.surface = 'rock';
  return { group, collider, items, update(cam) { big.update(cam); small.update(cam); }, setScale(k) { big.setScale(k); small.setScale(k); } };
}
