// Peau des objets : ce qu'on voit et qu'aucune boîte de collision ne couvre reçoit, tout seul, de petites boîtes serrées. Une toile, un câble ou un bord ne se traverse donc plus.
// Travail dans le repère local de l'objet, par cases de PAS ; les cases voisines de même section sont réunies.
import * as THREE from 'three';
const PAS = .3, MARGE = .13, PRES = .15, BAS = .3, HAUT = 3.4, MOU = new Set(['decal', 'lamp', 'led', 'core', 'feuilles', 'rideau', 'rameaux', 'herbe', 'gazon', 'glass', 'voile', 'croisee', 'window']);
const SURF = m => m === 'wood' || m === 'bark' || m === 'verni' || m === 'papier' || m === 'sack' ? 'wood' : m === 'concrete' || m === 'pierre' || m === 'rubble' || m === 'brique' || m === 'crepi' || m === 'faience' || m === 'dalle' || m === 'pave' ? 'concrete' : 'metal';
const inv = new THREE.Matrix4(), v = new THREE.Vector3(), w = new THREE.Vector3();

/** Repère de début : nombre d'indices de chaque lot, et boîtes de collision déjà posées. */
export const marque = k => { const av = new Map(); for (const [c, b] of k.buckets) av.set(c, [b.i.n, b.v]); const co = [k.coll, k.collC].map(L => new Map([...L].map(([c, b]) => [c, b.n]))); return { av, co, boites: k.boites.length }; };

/** Coupe le polygone P (points [x,y,z]) par le plan axe a = c ; garde le côté s. */
function coupe(P, a, c, s) { const R = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], d = (p[a] - c) * s, e = (q[a] - c) * s; if (d >= 0) R.push(p); if (d > 0 && e < 0 || d < 0 && e > 0) { const t = d / (d - e); R.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); } } return R; }

/**
 * Pose les boîtes manquantes de tout ce qui a été bâti depuis `m`. o.haut : hauteur au-dessus du point le plus bas où l'on s'arrête (Infinity pour tout) ; o.bas : en dessous, on enjambe.
 * Rend le nombre de boîtes posées.
 */
export function peau(k, m, o = {}) {
  const lots = []; let y0 = 1e9; inv.copy(k.M).invert(); const e = inv.elements, X = (x, y, z) => [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]];
  /* les sommets nouveaux, une seule fois chacun, dans le repère de l'objet */
  for (const [c, b] of k.buckets) { const [n0, i0] = m.av.get(c) ?? [0, 0]; if (b.i.n <= n0) continue; const P = b.p.a, V = new Float32Array((b.v - i0) * 3); for (let i = i0 * 3, j = 0; j < V.length; i += 3, j += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], q = e[1] * x + e[5] * y + e[9] * z + e[13]; V[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; V[j + 1] = q; V[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; if (q < y0) y0 = q; } lots.push([b, n0, V, i0]); }
  const bas = y0 + (o.bas ?? BAS), haut = y0 + (o.haut ?? HAUT), cases = new Map(), B = k.boites.slice(m.boites);
  let der = -1, dq = null; const met = (a0, a1, a2, b0, b1, b2, surf) => {
    const i = Math.floor((a0 + b0) / 2 / PAS), j = Math.floor((a1 + b1) / 2 / PAS), l = Math.floor((a2 + b2) / 2 / PAS), c = (i + 2048) * 16777216 + (j + 2048) * 4096 + l + 2048, q = c === der ? dq : cases.get(c); der = c; if (!q) cases.set(c, dq = { i, j, l, surf, b: [a0, a1, a2, b0, b1, b2] }); else { dq = q; const b = q.b; if (a0 < b[0]) b[0] = a0; if (a1 < b[1]) b[1] = a1; if (a2 < b[2]) b[2] = a2; if (b0 > b[3]) b[3] = b0; if (b1 > b[4]) b[4] = b1; if (b2 > b[5]) b[5] = b2; } };
  const range = (P, a, surf) => { if (a === 3) { const m = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const p of P) for (let z = 0; z < 3; z++) { if (p[z] < m[z]) m[z] = p[z]; if (p[z] > m[z + 3]) m[z + 3] = p[z]; } met(...m, surf); return; } let u = 1e9, w = -1e9; for (const p of P) { if (p[a] < u) u = p[a]; if (p[a] > w) w = p[a]; } const i = Math.floor(u / PAS + 1e-6), j = Math.ceil(w / PAS - 1e-6); if (j - i <= 1) { range(P, a + 1, surf); return; } for (let q = i; q < j; q++) { let R = P; if (q > i) R = coupe(R, a, q * PAS, 1); if (q < j - 1 && R.length) R = coupe(R, a, (q + 1) * PAS, -1); if (R.length > 2) range(R, a + 1, surf); } };
  for (const [b, n0, V, i0] of lots) { if (MOU.has(b.mat)) continue; const I = b.i.a, s = o.surf ?? SURF(b.mat);
    for (let i = n0; i < b.i.n; i += 3) { const p = (I[i] - i0) * 3, q = (I[i + 1] - i0) * 3, r = (I[i + 2] - i0) * 3, py = V[p + 1], qy = V[q + 1], ry = V[r + 1], u1 = Math.min(py, qy, ry), w1 = Math.max(py, qy, ry); if (w1 < bas || u1 > haut) continue;
      const u0 = Math.min(V[p], V[q], V[r]), w0 = Math.max(V[p], V[q], V[r]), u2 = Math.min(V[p + 2], V[q + 2], V[r + 2]), w2 = Math.max(V[p + 2], V[q + 2], V[r + 2]);
      if (u1 >= bas && w1 <= haut && (w0 - u0 < .08 && w1 - u1 < .08 && w2 - u2 < .08 || Math.floor(u0 / PAS) === Math.floor(w0 / PAS) && Math.floor(u1 / PAS) === Math.floor(w1 / PAS) && Math.floor(u2 / PAS) === Math.floor(w2 / PAS))) { met(u0, u1, u2, w0, w1, w2, s); continue; } /* le cas courant : tout tient dans une case, ou le triangle est tout petit */
      let T = [[V[p], py, V[p + 2]], [V[q], qy, V[q + 2]], [V[r], ry, V[r + 2]]]; if (u1 < bas) T = coupe(T, 1, bas, 1); if (w1 > haut) T = coupe(T, 1, haut, -1); if (T.length > 2) range(T, 0, s); } }
  if (!cases.size) return 0;
  /* boîtes déjà posées, vues d'ici */
  const D = B.map(q => ({ m: new THREE.Matrix4().copy(q.m).invert().multiply(k.M).elements, c: q.c, h: q.h })), couvert = b => { for (const q of D) { const f = q.m; let ok = true; for (let z = 0; z < 8 && ok; z++) { const x = b[z & 1 ? 3 : 0], y = b[z & 2 ? 4 : 1], w = b[z & 4 ? 5 : 2]; for (let a = 0; a < 3 && ok; a++) ok = Math.abs(f[a] * x + f[a + 4] * y + f[a + 8] * w + f[a + 12] - q.c[a]) < q.h[a] + MARGE; } if (ok) return true; } return false; };
  /* le reste des surfaces de collision (tubes, plans) : une case dont chaque coin en est tout près est couverte */
  const Tr = []; [k.coll, k.collC].forEach((M, z) => { for (const [c, b] of M) for (let i = m.co[z].get(c) ?? 0; i < b.n; i += 9) { const P = [0, 3, 6].map(j => X(b.a[i + j], b.a[i + j + 1], b.a[i + j + 2])); Tr.push([new THREE.Triangle(...P.map(p => new THREE.Vector3(...p))), ...[0, 1, 2].map(a => Math.min(P[0][a], P[1][a], P[2][a]) - PRES), ...[0, 1, 2].map(a => Math.max(P[0][a], P[1][a], P[2][a]) + PRES)]); } });
  const frole = b => { const N = Tr.filter(t => t[1] < b[3] && t[2] < b[4] && t[3] < b[5] && t[4] > b[0] && t[5] > b[1] && t[6] > b[2]); if (!N.length) return false; for (let z = 0; z < 8; z++) { v.set(b[z & 1 ? 3 : 0], b[z & 2 ? 4 : 1], b[z & 4 ? 5 : 2]); if (!N.some(t => t[0].closestPointToPoint(v, w).distanceToSquared(v) < PRES * PRES)) return false; } return true; };
  const L = [...cases.values()].filter(q => !couvert(q.b) && !frole(q.b)), G = new Map(L.map(q => [q.i + ',' + q.j + ',' + q.l, q])); let n = 0;
  for (const a of [1, 0, 2]) for (const q of L) { if (q.mort) continue; const K = [q.i, q.j, q.l], [u, w] = a === 0 ? [1, 2] : a === 1 ? [0, 2] : [0, 1]; if ((q.axe ?? a) !== a) continue; for (;;) { K[a]++; const r = G.get(K.join()); if (!r || r.mort || r.axe !== undefined && r.axe !== a || r.surf !== q.surf) break; const b = q.b, c = r.b; if (Math.abs(b[u] - c[u]) > .02 || Math.abs(b[u + 3] - c[u + 3]) > .02 || Math.abs(b[w] - c[w]) > .02 || Math.abs(b[w + 3] - c[w + 3]) > .02 || c[a] - b[a + 3] > .05) break; for (const z of [0, 1, 2]) { b[z] = Math.min(b[z], c[z]); b[z + 3] = Math.max(b[z + 3], c[z + 3]); } r.mort = true; q.axe = a; } }
  for (const q of L) { if (q.mort) continue; const b = q.b, s = [0, 1, 2].map(a => b[a + 3] - b[a]); if (Math.max(...s) < .05) continue; const t = s.map(x => Math.max(x, .02)); k.cbox(q.surf, (b[0] + b[3]) / 2, (b[1] + b[4]) / 2 - t[1] / 2, (b[2] + b[5]) / 2, ...t); n++; }
  return n;
}
