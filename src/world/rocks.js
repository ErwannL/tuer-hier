// Rochers : vrais scans (src/world/roches.js), blocs, dalles de falaise et cailloux.
import { occupied } from '../level/footprint.js';
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Scatter } from './scatter.js'; import { compacte } from './roches.js';
import { rng, smooth } from './shared.js';
import { noise2, pathDistance, anyPadDistance, padDistance } from './heightmap.js';
import { PADS, SPAWNS } from './layout.js';

const N3 = (x, y, z, f) => (noise2(x * f + 3.1, y * f) + noise2(y * f + 7.7, z * f) + noise2(z * f, x * f + 5.3)) / 1.5;
export function shape(seed, detail, fin = detail > 3) {
  const r = rng(seed), planes = Array.from({ length: 11 }, () => { const t = r() * 6.283, y = r() * 2 - 1, q = Math.sqrt(1 - y * y); return [Math.cos(t) * q, y, Math.sin(t) * q, 0.52 + r() * 0.34]; });
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, detail).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    for (const a of planes) { const d = x * a[0] + y * a[1] + z * a[2] - a[3]; if (d > 0) { x -= a[0] * d; y -= a[1] * d; z -= a[2] * d; } }
    const n = 1 + N3(x + seed, y, z, 1.7) * 0.1 + (fin ? N3(x, y + seed, z, 5.1) * 0.055 + (Math.abs(N3(x + 9, y, z + seed, 3.2)) - 0.2) * 0.09 : 0);
    let m = n; if (detail > 7) { const c = Math.abs(N3(x + seed * 2, y * 1.6, z, 8.3)), f = N3(x, y * 2.2, z + seed, 17); m += Math.min(0, c - 0.09) * 0.16 + f * 0.012 + (detail > 14 ? N3(x + 5, y, z + seed, 34) * 0.007 : 0); } // de près : fissures en creux et grain de cassure, au plus deux centimètres
    p.setXYZ(i, x * m, y * m * 0.86, z * m);
  }
  g.computeVertexNormals(); return g;
}

/** scans : { formes } de roches.js ; bois : lot « sousbois » de lots-ph.js (formes), sa matière est dans matBois (absente hors du navigateur). */
export function buildRocks(ctx, material, terrain, scans, bois, matBois = material) {
  const r = rng(4242), items = [], pebbles = [], F = scans.formes, V = F.length, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3();
  const noyau = PADS[0], debris = PADS.find(p => p.id === 'debris');
  const free = (x, z, rad) => !occupied(x, z, rad + 1) && anyPadDistance(x, z) > rad + 3 && pathDistance(x, z) > rad + 3.4 && Object.values(SPAWNS).filter(s => s.site === 'institut').every(s => Math.hypot(s.pos[0] - x, s.pos[2] - z) > rad + 6);
  const add = (list, x, z, sx, sy, sz, sink) => { const y = terrain.meshY(x, z) - sink; e.set((r() - 0.5) * 0.7, r() * 6.283, (r() - 0.5) * 0.7); m4.compose(p3.set(x, y, z), q.setFromEuler(e), s3.set(sx, sy, sz)); list.push({ x, y, z, v: r() * V | 0, m: m4.clone(), ref: Math.max(0.6, Math.min(3, sx / 1.6)), size: Math.max(sx, sy, sz), r: Math.max(sx, sy, sz) * 1.15 }); };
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

  // sous-bois : souches, troncs couchés, branches et fougères, serrés sous les arbres
  const r3 = rng(818), BOIS = ['souche1', 'souche2', 'tronc1', 'tronc2'], MENU = ['branche1', 'branche2', 'branche3', 'fougere1', 'fougere2', 'fougere3', 'arbuste'], durs = [], menus = [], foret = PADS.find(p => p.id === 'foret'), nT = [0, 1, 0], haut = new THREE.Vector3(0, 1, 0), pen = new THREE.Quaternion();
  const couvert = (x, z) => smooth(-0.12, 0.3, noise2(x * 0.017 + 21, z * 0.017 + 4)) * 0.6 * smooth(52, 120, Math.hypot(x, z)) + (1 - smooth(20, 75, padDistance(foret, x, z))) * 0.5;
  const pose = (L, x, z, v, s, creux, rr) => { const y = terrain.meshY(x, z), k = .6; nT[0] = terrain.meshY(x - k, z) - terrain.meshY(x + k, z); nT[2] = terrain.meshY(x, z - k) - terrain.meshY(x, z + k); nT[1] = 2 * k; pen.setFromUnitVectors(haut, p3.fromArray(nT).normalize()); q.setFromAxisAngle(haut, r3() * 6.283).premultiply(pen); m4.compose(p3.set(x, y - creux * s, z), q, s3.set(s, s, s)); L.push({ x, y, z, v, m: m4.clone(), ref: Math.max(.45, rr * s), size: rr * s, h: .3 * s, r: rr * s + .3 }); };
  for (let i = 0; i < 6000 && durs.length < 110; i++) { const x = r3() * 440 - 220, z = r3() * 440 - 220, v = r3() < .55 ? r3() * 2 | 0 : 2 + (r3() * 2 | 0), g = [.8, .75, 1.55, 2.05][v], s = .8 + r3() * .45; if (r3() > couvert(x, z) || terrain.slopeAt(x, z) < .86 || terrain.meshY(x, z) < 1 || !free(x, z, g * s + .3) || durs.some(o => Math.hypot(o.x - x, o.z - z) < 5) || items.some(o => Math.hypot(o.x - x, o.z - z) < o.size + g)) continue; pose(durs, x, z, v, s, [.24, .22, .04, .16][v], g); }
  const nm = { low: 500, medium: 1100, high: 2200, ultra: 3000 }[ctx.settings.quality] || 2200;
  for (let i = 0; i < nm * 12 && menus.length < nm; i++) { const x = r3() * 440 - 220, z = r3() * 440 - 220, c = couvert(x, z), touffe = smooth(.02, .3, noise2(x * .09 + 3, z * .09 + 8)), v = r3() < .22 ? r3() * 3 | 0 : r3() < .06 ? 6 : 3 + (r3() * 3 | 0); if (r3() > c * (v < 3 ? .5 : touffe * 1.5) || terrain.slopeAt(x, z) < .8 || terrain.meshY(x, z) < .8 || occupied(x, z, .6) || anyPadDistance(x, z) < 1 || pathDistance(x, z) < 2.2) continue; pose(menus, x, z, v, v < 3 ? .8 + r3() * .6 : .75 + r3() * .7, .02, v < 3 ? .5 : .55); menus.at(-1).ref = v < 3 ? .5 : .7; }
  // vrais scans, cinq paliers. Ombre : formes simplifiées, une série par cascade ; bascule nette, les niveaux ne doivent pas se superposer
  const n1 = (geo, from, to, o) => ({ meshes: [{ geo, mat: material }], from, to, hard: true, ...o });
  const big = new Scatter(items, F.map(({ l }) => [n1(l[0], 0, 9), n1(l[1], 9, 30), n1(l[2], 30, 75), n1(l[3], 75, 170), n1(l[4], 170, 400), n1(l[2], 0, 40, { ombre: 0 }), n1(l[3], 0, 110, { ombre: 1 })]), { step: 3 });
  const small = new Scatter(pebbles, F.map(({ l }) => [n1(l[2], 0, 5, { cap: 60 }), n1(l[3], 5, 14, { cap: 260 }), n1(l[4], 14, 46, { cap: 1400 })]), { step: 4 });
  const B = bois.formes, b1 = (geo, from, to, o) => ({ meshes: [{ geo, mat: matBois }], from, to, hard: true, ...o });
  const gros = new Scatter(durs, BOIS.map(n => B[n].l).map(l => [b1(l[0], 0, 9), b1(l[1], 9, 26), b1(l[2], 26, 90), b1(l[1], 0, 30, { ombre: 0 }), b1(l[2], 0, 60, { ombre: 1 })]), { step: 3 }), menu = new Scatter(menus, MENU.map(n => B[n].l).map(l => [b1(l[0], 0, 9), b1(l[1], 9, 24), b1(l[2], 24, 60), b1(l[1], 0, 16, { ombre: 0 })]), { step: 3 });
  const tous = [big, small, gros, menu], group = new THREE.Group(); group.name = 'rochers'; for (const t of tous) group.add(t.group);

  // collision : un seul maillage pour tous les blocs où l'on bute, avec le même relief fin que celui qu'on voit de près ; plus dense sur les gros
  const src = [3, 2, 1].map(k => F.map(f => compacte(f.l[k]))), srcB = BOIS.map(n => compacte(B[n].l[2])), solid = [...items.filter(i => i.size > 0.3), ...durs], forme2 = it => durs.includes(it) ? srcB[it.v] : src[it.size > 5 ? 2 : it.size > 1.4 ? 1 : 0][it.v]; let nv = 0, ni = 0;
  for (const it of solid) { nv += forme2(it).attributes.position.count; ni += forme2(it).index.count; }
  const P = new Float32Array(nv * 3), I = new Uint32Array(ni); let a = 0, b = 0;
  for (const it of solid) { const g = forme2(it), pa = g.attributes.position, o = a / 3; for (let i = 0; i < pa.count; i++) { p3.fromBufferAttribute(pa, i).applyMatrix4(it.m); P[a++] = p3.x; P[a++] = p3.y; P[a++] = p3.z; } for (const i of g.index.array) I[b++] = i + o; }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(P, 3)); cg.setIndex(new THREE.BufferAttribute(I, 1));
  const collider = new THREE.Mesh(cg, new THREE.MeshBasicMaterial()); collider.name = 'col-rochers'; collider.visible = false; collider.userData.surface = 'rock';
  return { group, collider, items, durs, update(cam) { for (const t of tous) t.update(cam); }, couper(v) { for (const t of tous) t.couper(v); }, couperOmbre(c, v) { for (const t of tous) t.couperOmbre(c, v); }, setScale(k) { for (const t of tous) t.setScale(k); } };
}
