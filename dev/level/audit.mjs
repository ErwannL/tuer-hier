// Détails du décor, sans l'œil : ce qui flotte, ce qui clignote, ce qui montre son envers.   node dev/level/audit.mjs [époque = nuit] [lignes = 40]
//   flottant : groupe de pièces qui ne touche ni le sol ni rien qui y mène ; envers : première face vue depuis un endroit atteignable, mais de dos (trou, face oubliée) ;
//   battement : deux matières posées dans le même plan (à moins de 3 mm), les deux visibles ; vide : regard qui ne rencontre rien sous l'horizon.
import { roches, rochesDesert, bois, sapins, formeBloc } from './nature-ph.mjs';
import * as THREE from 'three'; import { MeshBVH, ExtendedTriangle } from 'three-mesh-bvh';
import { world, pathfinder } from './chemin.mjs'; import { rng, Kit } from '../../src/level/builder.js'; import { spawnsDe } from '../../src/world/layout.js'; import { buildTerrain } from '../../src/world/terrain.js'; import { buildRocks } from '../../src/world/rocks.js'; import { U } from '../../src/world/shared.js';
const [era = 'nuit', lignes = 40] = process.argv.slice(2), N = +lignes, V = (x, y, z) => new THREE.Vector3(x, y, z), f1 = p => [p.x, p.y, p.z].map(v => v.toFixed(1)).join(' ');
// Chaque triangle retient la pièce (un appel de la trousse) et la ligne du niveau qui l'a posée.
let piece = -1; const lignesDe = []; { const K = Kit.prototype; let prof = 0; for (const n of ['box', 'beam', 'quad', 'tube', 'lathe', 'ring', 'prism', 'stairs', 'decal']) { const f = K[n]; K[n] = function (...a) { if (!prof++) { piece++; lignesDe[piece] = new Error().stack.split('\n').slice(2).filter(l => l.includes('/src/level/') && !l.includes('builder.js') && !l.includes('k.box [as box]') && !/placement\.js:48:/.test(l)).slice(0, 5).map(l => l.match(/([\w-]+)\.js:(\d+):(\d+)/)).filter(Boolean).map(m => m[1] + ':' + m[2] + ':' + m[3]).join('<'); } try { return f.apply(this, a); } finally { prof--; } }; } const t = K.tri; K.tri = function (b, i, j, k) { (b.src ??= []).push(piece); t.call(this, b, i, j, k); }; }
const W = world(era), F = pathfinder(W), pos = [], tp = [], tm = [], noms = []; const mat = n => { let i = noms.indexOf(n); return i < 0 ? noms.push(n) - 1 : i; };
const add = (p, ix, m, src, M) => { const a = V(0, 0, 0), q = mat(m); for (let i = 0; i < ix.length; i++) { a.set(p[ix[i] * 3], p[ix[i] * 3 + 1], p[ix[i] * 3 + 2]); if (M) a.applyMatrix4(M); pos.push(a.x, a.y, a.z); if (i % 3 === 0) { tp.push(src ? src[i / 3] : -1); tm.push(q); } } };
for (const b of W.k.buckets.values()) if (b.mat !== 'decal') add(b.p.out, b.i.out, b.mat, b.src);
{ const w = console.warn; console.warn = () => {}; const ctx = { settings: { quality: 'low' } }, m = new THREE.MeshBasicMaterial(), t = buildTerrain(ctx, m, new ArrayBuffer(512 * 512 * 2), U), R = buildRocks(ctx, m, t, roches, bois), S = roches.formes.map((_, v) => formeBloc(v)); for (const it of R.items) add(S[it.v].attributes.position.array, S[it.v].index.array, 'rocher', null, it.m); add(t.collider.geometry.attributes.position.array, t.collider.geometry.index.array, 'terrain'); console.warn = w; }
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: pos.length / 3 }, (_, i) => i), 1)); const bvh = new MeshBVH(g, { indirect: true }), NT = tp.length;
const A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), tri = (i, o) => { o.a.fromArray(pos, i * 9); o.b.fromArray(pos, i * 9 + 3); o.c.fromArray(pos, i * 9 + 6); return o; };
const montre = (titre, l) => { console.log(`-- ${era} ${titre} : ${l.length}`); for (const s of l.slice(0, N)) console.log('   ' + s); };
// ---------- ce qui flotte ----------
{
  const NP = piece + 1, pere = Int32Array.from({ length: NP + 1 }, (_, i) => i), rac = i => { while (pere[i] !== i) i = pere[i] = pere[pere[i]]; return i; }, SOL = NP, lie = (a, b) => { a = rac(a); b = rac(b); if (a !== b) pere[a] = b; }, de = Array.from({ length: NP }, () => []);
  for (let i = 0; i < NT; i++) if (tp[i] >= 0) de[tp[i]].push(i);
  const box = new THREE.Box3(), T = new ExtendedTriangle(), E = .03, bb = de.map(l => { const b = new THREE.Box3(); for (const i of l) for (let k = 0; k < 9; k += 3) b.expandByPoint(A.fromArray(pos, i * 9 + k)); return b; });
  // Contact : une boîte englobante gonflée de 3 cm, puis la distance vraie entre triangles.
  for (let p = 0; p < NP; p++) for (const i of de[p]) { tri(i, T); T.needsUpdate = true; T.update?.(); box.setFromPoints([T.a, T.b, T.c]).expandByScalar(E); const moi = rac(p); bvh.shapecast({ intersectsBounds: b => b.intersectsBox(box), intersectsTriangle: (t, i2) => { const q = tp[i2] < 0 ? SOL : tp[i2]; if (q === p || rac(q) === rac(p)) return false; if (t.distanceToTriangle(T) < E) lie(p, q); return false; } }); }
  const gr = new Map(); for (let p = 0; p < NP; p++) if (de[p].length && rac(p) !== rac(SOL)) (gr.get(rac(p)) ?? gr.set(rac(p), []).get(rac(p))).push(p);
  const VOULU = /debris:|elan:13|elan:12|elan:16/; /* la dalle éclatée tient par l'anomalie, les marches d'élan aussi */ const L = [...gr.values()].filter(l => !VOULU.test(lignesDe[l[0]])).map(l => { const b = new THREE.Box3(); for (const p of l) b.union(bb[p]); const c = b.getCenter(V(0, 0, 0)), s = b.getSize(V(0, 0, 0)); return { l, c, s, b }; }).sort((a, b) => b.s.length() - a.s.length());
  const S2 = new Map(); for (const e of L) { const k = lignesDe[e.l[0]].split('<').slice(0, 3).join('<'); const x = S2.get(k); if (x) x.nb++; else S2.set(k, (e.nb = 1, e)); } montre('flottant (' + L.length + ' groupes)', [...S2.values()].map(({ l, c, s, b, nb }) => { const r = []; for (const p of l) { for (const i of de[p].slice(0, 40)) for (let k = 0; k < 9; k += 3) r.push(A.fromArray(pos, i * 9 + k).clone()); } let m = 9; for (const q of r.slice(0, 400)) { let best = 9; bvh.shapecast({ boundsTraverseOrder: x => x.distanceToPoint(q), intersectsBounds: (x, _, sc) => (sc ?? x.distanceToPoint(q)) < Math.min(best, m), intersectsTriangle: (t, i2) => { if (tp[i2] >= 0 && l.includes(tp[i2])) return false; best = Math.min(best, t.closestPointToPoint(q, B).distanceTo(q)); return false; } }); m = Math.min(m, best); } return `${nb} fois  ${f1(c)}  taille ${f1(s)}  à ${(m * 100).toFixed(0)} cm du reste  ${noms[tm[de[l[0]][0]]]}  ${lignesDe[l[0]]}`; }));
}
const ray = new THREE.Ray(), n = V(0, 0, 0), o = V(0, 0, 0), d = V(0, 0, 0), T2 = new THREE.Triangle(), r = rng(12), perce = new Set(['glass', 'grating', 'rust', 'lamp', 'led', 'core']);
const tire = (o, d, m = Infinity) => { ray.origin.copy(o); ray.direction.copy(d); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, m); if (h) tri(h.faceIndex, T2).getNormal(n); return h; };
// ---------- deux matières dans le même plan ----------
{
  const sac = new Map(), UP = V(0, 0, 0), T = new THREE.Triangle(), nt = V(0, 0, 0);
  for (let i = 0; i < NT; i++) {
    if (tp[i] < 0) continue; tri(i, T); const aire = T.getArea(); if (aire < .004) continue; T.getNormal(nt); if (nt.y < -.9) continue; /* dessous : on ne s'y couche pas */ const k = Math.min(60, Math.ceil(aire * 3));
    for (let s = 0; s < k; s++) {
      let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } A.copy(T.a).multiplyScalar(1 - u - v).addScaledVector(T.b, u).addScaledVector(T.c, v);
      let mal = -1; const bo = new THREE.Box3().setFromCenterAndSize(A, V(.008, .008, .008)); bvh.shapecast({ intersectsBounds: b => b.intersectsBox(bo), intersectsTriangle: (t, j) => { if (tp[j] === tp[i] || tp[j] < 0 || tm[j] === tm[i]) return false; t.getNormal(UP); if (UP.dot(nt) < .9995) return false; if (t.closestPointToPoint(A, B).distanceTo(A) < .003) { mal = j; return true; } return false; } });
      if (mal < 0) continue; o.copy(A).addScaledVector(nt, .004); if (tire(o, nt, .06)) continue; // enterré : personne ne le voit
      const [a, b] = [lignesDe[tp[i]].split('<')[0] + ' ' + noms[tm[i]], lignesDe[tp[mal]].split('<')[0] + ' ' + noms[tm[mal]]].sort(), c = a + ' | ' + b, e = sac.get(c) ?? sac.set(c, { m2: 0, p: A.clone(), lieux: new Set() }).get(c); e.m2 += aire / k; e.lieux.add([A.x, A.y, A.z].map(v => Math.round(v / 3)).join()); break;
    }
  }
  montre('battement', [...sac].sort((a, b) => b[1].m2 - a[1].m2).map(([c, e]) => `${e.m2.toFixed(2)} m² en ${e.lieux.size}  ${f1(e.p)}  ${c}`));
}
// ---------- envers et vide, vus de partout où l'on peut aller ----------
{
  const vu = new Set(), P = [], q = [], put = (i, j, y) => { const k = i + ',' + j + ',' + Math.round(y * 2); if (vu.has(k)) return; vu.add(k); const e = { i, j, y }; q.push(e); P.push(e); };
  const dep = [...spawnsDe(era).map(s => s.pos ?? s), [28, 20, 24], [0, 20, -30], [0, 26, 14], [130, 41.4, -65]]; const { SPAWNS } = await import('../../src/world/layout.js'); for (const s of dep) { const p = typeof s === 'string' ? SPAWNS[s].pos : s; for (const y of F.levels(Math.round(p[0]), Math.round(p[2]))) if (Math.abs(y - p[1]) < 1.2) put(Math.round(p[0]), Math.round(p[2]), y); }
  while (q.length) { const e = q.pop(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) { const i = e.i + a, j = e.j + b; if (Math.abs(i) > 190 || Math.abs(j) > 190) continue; for (const y of F.levels(i, j)) if (F.walkable(e, i, j, y, Math.hypot(a, b))) put(i, j, y); } }
  const env = new Map(), vide = new Map(); let nb = 0; // un appui d'où tout se voit de dos est enfermé dans la matière : personne n'y va
  const libre = e => { let dos = 0; o.set(e.i, e.y + 1.2, e.j); for (let a = 0; a < 8; a++) { d.set(Math.cos(a * .785), .05, Math.sin(a * .785)).normalize(); const h = tire(o, d, 30); if (h && n.dot(d) > 0 && !perce.has(noms[tm[h.faceIndex]])) dos++; } return dos < 4; };
  for (const e of P) if (libre(e)) for (let s = 0; s < 34; s++) {
    const t = r() * 6.2832, h = s < 26 ? r.s(.6) : r.s(1), c = Math.sqrt(1 - h * h); d.set(Math.cos(t) * c, h, Math.sin(t) * c); o.set(e.i, e.y + (s % 5 ? 1.62 : 2.9), e.j); let dist = 0, hit; if (s % 5 === 0 && tire(V(e.i, e.y + .3, e.j), V(0, 1, 0), 2.8)) continue; nb++;
    for (let u = 0; u < 6; u++) { hit = tire(o, d); if (!hit) break; dist += hit.distance; if (!perce.has(noms[tm[hit.faceIndex]])) break; o.copy(hit.point).addScaledVector(d, .004); }
    if (!hit) { const lac = o.z + d.z * (o.y + 4) / -d.y; if (d.y < -.12 && !(lac > 132)) { const k = [e.i, e.j].map(v => Math.round(v / 8)).join(); const x = vide.get(k) ?? vide.set(k, { n: 0, e, d: d.clone() }).get(k); x.n++; } continue; }
    if (n.dot(d) < .02 || perce.has(noms[tm[hit.faceIndex]])) continue; const pt = hit.point.clone(), i = hit.faceIndex; o.copy(pt).addScaledVector(d, -.003); ray.origin.copy(o); const h2 = bvh.raycastFirst(ray, THREE.FrontSide), der = h2 ? h2.distance : 30; if (der < .3) continue; hit = { point: pt }; /* une tôle à deux faces : l'autre face bouche */ const k = tp[i] < 0 ? noms[tm[i]] + ' ' + [hit.point.x, hit.point.z].map(v => Math.round(v / 10)).join() : lignesDe[tp[i]] + ' ' + noms[tm[i]], x = env.get(k) ?? env.set(k, { n: 0, p: hit.point.clone(), e, best: 999, lieux: new Set() }).get(k); x.n++; x.lieux.add([hit.point.x, hit.point.y, hit.point.z].map(v => Math.round(v / 4)).join()); if (dist < x.best) { x.best = dist; x.p.copy(hit.point); x.e = e; }
  }
  montre(`envers (${P.length} appuis, ${nb} regards)`, [...env].sort((a, b) => b[1].n - a[1].n).map(([k, x]) => `${String(x.n).padStart(5)} en ${x.lieux.size}  ${f1(x.p)}  vu de ${x.e.i} ${x.e.y.toFixed(1)} ${x.e.j} à ${x.best.toFixed(1)} m  ${k}`));
  montre('vide', [...vide.values()].sort((a, b) => b.n - a.n).map(x => `${x.n}  de ${x.e.i} ${x.e.y.toFixed(1)} ${x.e.j} vers ${f1(x.d)}`));
}
