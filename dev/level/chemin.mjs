// Monde de calcul (niveau, terrain, rochers, troncs ; sans les mobiles) et recherche de trajets A* au mètre, partagés par verify, robot et pieges.
import { roches, rochesDesert, bois, sapins, formeBloc } from './nature-ph.mjs';
import * as THREE from 'three'; import { MeshBVH } from 'three-mesh-bvh';
import { buildKit, collidersOf } from '../../src/level/index.js'; import { buildTerrain } from '../../src/world/terrain.js'; import { buildRocks } from '../../src/world/rocks.js'; import { buildForest } from '../../src/world/trees.js'; import { U } from '../../src/world/shared.js'; import { siteDe } from '../../src/world/layout.js'; import { ATELIERS } from '../../src/sites/index.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z); const side = THREE.DoubleSide;
let decorTris; /** Triangles du décor naturel : les mêmes maillages de collision que le jeu, identiques à toutes les époques. */
function decor() {
  if (decorTris) return decorTris; const warn = console.warn; console.warn = () => {}; // matières absentes ici
  const ctx = { settings: { quality: 'low' } }, mat = new THREE.MeshBasicMaterial(), t = buildTerrain(ctx, mat, new ArrayBuffer(512 * 512 * 2), U), L = [t.collider, buildRocks(ctx, mat, t, roches, bois).collider, buildForest(ctx, t, new THREE.Texture(), { pbr: () => ({}) }, sapins, { far: false }).collider]; console.warn = warn;
  return decorTris = L.map(m => { const p = m.geometry.attributes.position.array, ix = m.geometry.index.array, o = new Float32Array(ix.length * 3); for (let i = 0; i < ix.length; i++) for (let k = 0; k < 3; k++) o[i * 3 + k] = p[ix[i] * 3 + k]; return o; });
}
/** Autres sites que l'Institut : le relief seul. */
function relief(id) { const t = buildTerrain({ settings: { quality: 'low' } }, new THREE.MeshBasicMaterial(), null, { uHeight: {}, uMask: {} }, ATELIERS[id].site), p = t.collider.geometry.attributes.position.array, ix = t.collider.geometry.index.array, o = new Float32Array(ix.length * 3); for (let i = 0; i < ix.length; i++) for (let k = 0; k < 3; k++) o[i * 3 + k] = p[ix[i] * 3 + k]; return [o]; }
export function world(era, avecDecor = true) {
  const site = siteDe(era), k = buildKit(era, avecDecor), D = site.id === 'institut' ? decor() : relief(site.id), pos = [...collidersOf(k, null).map(c => c.geometry.attributes.position.array), ...D], all = new Float32Array(pos.reduce((a, b) => a + b.length, 0)); let q = 0; for (const p of pos) { all.set(p, q); q += p.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(all, 3)); const bvh = new MeshBVH(g), ray = new THREE.Ray(), o = V(0, 0, 0), e = V(0, 0, 0), DOWN = V(0, -1, 0);
  const hit = (a, d, m) => { ray.origin.copy(a); ray.direction.copy(d); const r = bvh.raycastFirst(ray, side); return r && r.distance < m ? r : null; };
  const floor = (x, z, y, drop = 60) => hit(V(x, y, z), DOWN, drop), ground = (x, z, y, drop) => floor(x, z, y, drop)?.point.y ?? null;
  const clear = (a, b) => { const d = b.clone().sub(a), l = d.length(); if (l < 1e-4) return true; d.divideScalar(l); return !hit(a, d, l); };
  /** Même chose pour un corps : trois rayons côte à côte, un joint de 4 cm ne laisse passer personne. */
  const wide = (a, b, w = .3) => { if (!clear(a, b)) return false; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < 1e-3) return true; for (const s of [-w, w]) { o.set(-dz / l * s, 0, dx / l * s); e.copy(b).add(o); if (!clear(o.add(a), e)) return false; } return true; };
  const sph = new THREE.Sphere(), free = (x, y, z) => { for (const h of [.75, 1.4]) { sph.set(V(x, y + h, z), .36); if (bvh.intersectsSphere(sph)) return false; } return true; };
  return { k, geometrie: g, lim: site.id === 'institut' ? 196 : site.size / 2 - 4, hit, floor, ground, clear, wide, free, tris: all.length / 9, colTris: (all.length - D.reduce((a, b) => a + b.length, 0)) / 9 };
}
/** Pied de la tour : là où tout trajet s'arrête. */
export const goal = (x, y, z) => { const r = Math.hypot(x, z); return r < 23.5 && r > 11.6 && Math.abs(y - 26) < .4; };
const JUMPS = []; for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const d = Math.hypot(i, j); if (d > 1.5 && d <= 6.9) JUMPS.push([i, j, d]); }
/** Renvoie levels(i, j) -> sols où l'on tient [y…] et find(départ, sauts?) -> nœud d'arrivée { i, j, y, t, L, jumps, prev } ou null.
 *  Marche, montée, saut, chute, rétablissement. Une pente trop raide se dévale mais ne se monte pas. */
export function pathfinder(W) {
  const { floor, wide, clear, free } = W, surf = new Map(), key = (i, j, y) => i + ',' + j + ',' + Math.round(y * 2), steep = new Set();
  const levels = (i, j) => { const q = i * 1000 + j; let l = surf.get(q); if (l) return l; l = []; let y = 72; for (let n = 0; n < 20; n++) { const h = floor(i, j, y, 100), g = h?.point.y; if (!h || g < (W.bas ?? -13)) break; if (free(i, g + .06, j) && !((W.hit(V(i, g + .1, j), V(0, 1, 0), .7)?.distance ?? 0) > .235)) { /* pas entre le terrain et la chaussée */ l.push(g); if (Math.abs(h.face.normal.y) < .66) steep.add(key(i, j, g)); } y = g - .25; } surf.set(q, l); return l; };
  const walkable = (n, i, j, y, d) => { const dy = y - n.y; if (dy > d * .85 + .25 || dy < -3) return false; if (dy > .1 && (steep.has(key(i, j, y)) || steep.has(key(n.i, n.j, n.y)))) return false; if (dy > .45 && !(floor((n.i + i) / 2, (n.j + j) / 2, y + .5, 60)?.point.y > n.y + dy * .25)) return false; /* une pente, pas un mur bas */ return wide(V(n.i, n.y + .62, n.j), V(i, y + .62, j), .12) && wide(V(n.i, n.y + 1.5, n.j), V(i, y + 1.5, j), .12); };
  const jumpable = (n, i, j, y, d) => { const dy = y - n.y; if (dy > (d < 4 ? 3.4 : d < 5.6 ? 2 : .9) || dy < -14 || steep.has(key(i, j, y)) || steep.has(key(n.i, n.j, n.y))) return false; if (dy > 2 && !clear(V(n.i, y + .15, n.j), V(i, y + .15, j))) return false; /* pas de rebord de plus à passer */ const top = Math.max(n.y + 1.6, y + .5); return clear(V(n.i, n.y + 1, n.j), V(n.i, top + 1.8, n.j)) && wide(V(n.i, top + .2, n.j), V(i, top + .2, j)) && wide(V(n.i, top + 1.6, n.j), V(i, top + 1.6, j)) && clear(V(i, top + .3, j), V(i, y + .3, j)); };
  function find(from, jumps, max = 260000, fin = goal) { // autre arrivée que le Noyau : on cherche au plus près, sans cap
    const si = Math.round(from[0]), sj = Math.round(from[2]); let y0, s0 = [si, sj]; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { y0 = levels(si + a, sj + b).filter(y => Math.abs(y - from[1]) < 1.2)[0]; if (y0 !== undefined) { s0 = [si + a, sj + b]; break; } } if (y0 === undefined) return null;
    const heap = [], push = (f, n) => { heap.push([f, n]); let i = heap.length - 1; while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { const p = (i - 1) >> 1; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    const best = new Map(), vMax = jumps ? 9 : 8.4; best.set(key(...s0, y0), 0); push(0, { i: s0[0], j: s0[1], y: y0, t: 0, L: 0, jumps: 0, prev: null }); let it = 0; // vMax : vitesse moyenne réaliste en sprint
    while (heap.length && it++ < max) {
      const [, n] = pop(); if (n.t > best.get(key(n.i, n.j, n.y)) + 1e-6) continue; if (fin(n.i, n.y, n.j)) return n;
      const go = (di, dj, d, jump) => { const i = n.i + di, j = n.j + dj; if (Math.abs(i) > W.lim || Math.abs(j) > W.lim) return; for (const y of levels(i, j)) { const dy = y - n.y, c = jump ? d / 7 + .3 + (dy > 1.1 ? .45 : 0) + (dy < -4 ? .3 : 0) : d / vMax + Math.max(0, dy) * .06, t = n.t + c, K = key(i, j, y); if (t >= (best.get(K) ?? 1e9) - 1e-6 || !(jump ? jumpable : walkable)(n, i, j, y, d)) continue; best.set(K, t); push(t + (fin.cap ? Math.max(0, Math.hypot(i - fin.cap[0], j - fin.cap[1]) - fin.cap[2]) / vMax : fin === goal || fin.coeur ? Math.max(0, Math.hypot(i, j) - (fin.coeur ?? 23)) / vMax : 0), { i, j, y, t, L: n.L + d, jumps: n.jumps + (jump ? 1 : 0), prev: n }); } };
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) go(a, b, Math.hypot(a, b), false); if (jumps) for (const [a, b, d] of JUMPS) go(a, b, d, true);
    } return null;
  }
  return { levels, find, walkable, jumpable, steep: (i, j, y) => steep.has(key(i, j, y)) };
}
/** Trajet à plat : [[x, y, z, saut 0/1]…]. */
export const flat = n => { const P = []; for (; n; n = n.prev) P.unshift([n.i, +n.y.toFixed(2), n.j, n.prev && n.jumps > n.prev.jumps ? 1 : 0]); return P; };
