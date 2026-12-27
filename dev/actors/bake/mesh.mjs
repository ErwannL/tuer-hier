// Maillage : surface nets, décimation par quadriques, dépliage en îlots planaires, LOD par contraction d'arêtes.
import { V } from './sdf.mjs';
export function surfaceNets(model, h) {
  const B = model.bounds(), nx = Math.ceil((B[3] - B[0]) / h) + 1, ny = Math.ceil((B[4] - B[1]) / h) + 1, nz = Math.ceil((B[5] - B[2]) / h) + 1, D = new Float32Array(nx * ny * nz).fill(1), BS = 6, id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k += BS) for (let j = 0; j < ny; j += BS) for (let i = 0; i < nx; i += BS) {
    const c = model.eval(B[0] + (i + BS / 2) * h, B[1] + (j + BS / 2) * h, B[2] + (k + BS / 2) * h), skip = Math.abs(c) > Math.min(h * BS * 0.87 * 1.35 + 0.004, 0.035);
    for (let c2 = k; c2 < Math.min(nz, k + BS); c2++) for (let b = j; b < Math.min(ny, j + BS); b++) for (let a = i; a < Math.min(nx, i + BS); a++) D[id(a, b, c2)] = skip ? c : model.eval(B[0] + a * h, B[1] + b * h, B[2] + c2 * h);
  }
  const vi = new Int32Array(nx * ny * nz).fill(-1), P = [], T = [];
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0; const d = []; for (let c = 0; c < 8; c++) { const v = D[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; d.push(v); if (v < 0) mask |= 1 << c; } if (!mask || mask === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) if ((d[a] < 0) !== (d[b] < 0)) { const t = d[a] / (d[a] - d[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    vi[id(i, j, k)] = P.length / 3; P.push(B[0] + (i + x / n) * h, B[1] + (j + y / n) * h, B[2] + (k + z / n) * h);
  }
  const q = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? T.push(a, b, c, a, c, d) : T.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = D[id(i, j, k)] < 0;
    if (s !== D[id(i + 1, j, k)] < 0) q(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], s);
    if (s !== D[id(i, j + 1, k)] < 0) q(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], s);
    if (s !== D[id(i, j, k + 1)] < 0) q(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], s);
  }
  // projection sur l'isosurface
  for (let r = 0; r < 2; r++) for (let i = 0; i < P.length; i += 3) { const d = model.eval(P[i], P[i + 1], P[i + 2]), g = model.grad(P[i], P[i + 1], P[i + 2]), l = Math.hypot(...g); if (l < 1e-9) continue; const s = Math.max(-h * .5, Math.min(h * .5, d)) / l * 0.8; P[i] -= g[0] * s; P[i + 1] -= g[1] * s; P[i + 2] -= g[2] * s; }
  // on ne garde que les composantes connexes sérieuses (élimine les bulles internes)
  const par = Int32Array.from({ length: P.length / 3 }, (_, i) => i), find = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let i = 0; i < T.length; i += 3) { par[find(T[i])] = find(T[i + 1]); par[find(T[i + 2])] = find(T[i + 1]); }
  const cnt = new Map(); for (let i = 0; i < T.length; i += 3) { const r = find(T[i]); cnt.set(r, (cnt.get(r) || 0) + 1); }
  const T2 = []; for (let i = 0; i < T.length; i += 3) if (cnt.get(find(T[i])) > 60) T2.push(T[i], T[i + 1], T[i + 2]);
  return { P: Float64Array.from(P), T: Int32Array.from(T2) };
}
class Heap { a = []; push(c, v) { const a = this.a; let i = a.length; a.push([c, v]); while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } } pop() { const a = this.a, r = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } } return r; } get size() { return this.a.length; } }
/** Décimation. charts (facultatif) : îlot de chaque triangle ; alors contraction vers un sommet existant, compatible avec les coutures. */
export function decimate({ P, T }, target, charts = null, limites = 0) { // limites : poids des frontières entre îlots, pour qu'un bord de matière reste une ligne nette
  const nv = P.length / 3, nt = T.length / 3; P = P.slice(); T = T.slice(); const Q = new Float64Array(nv * 10), VT = Array.from({ length: nv }, () => []), alive = new Uint8Array(nt).fill(1), ver = new Int32Array(nv), dead = new Uint8Array(nv);
  const nrm = (a, b, c, o) => { const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az; o[0] = uy * vz - uz * vy; o[1] = uz * vx - ux * vz; o[2] = ux * vy - uy * vx; }, n = [0, 0, 0];
  for (let t = 0; t < nt; t++) { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; VT[a].push(t); VT[b].push(t); VT[c].push(t); nrm(a, b, c, n); const l = Math.hypot(...n); if (l < 1e-14) continue; const x = n[0] / l, y = n[1] / l, z = n[2] / l, d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]), w = l; for (const v of [a, b, c]) { const q = v * 10; Q[q] += w * x * x; Q[q + 1] += w * x * y; Q[q + 2] += w * x * z; Q[q + 3] += w * x * d; Q[q + 4] += w * y * y; Q[q + 5] += w * y * z; Q[q + 6] += w * y * d; Q[q + 7] += w * z * z; Q[q + 8] += w * z * d; Q[q + 9] += w * d * d; } }
  { const ec = new Map(); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const a = T[t * 3 + k], b = T[t * 3 + (k + 1) % 3], key = a < b ? a * 1e6 + b : b * 1e6 + a; const u = ec.get(key); if (limites && u >= 0 && charts[u] !== charts[t]) { borne(key, t, limites); borne(key, u, limites); } ec.set(key, u === undefined ? t : -1); } // bords libres
    for (const [key, t] of ec) if (t >= 0) borne(key, t, 8); }
  function borne(key, t, poids) { const a = Math.floor(key / 1e6), b = key % 1e6, e = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]]; nrm(T[t * 3], T[t * 3 + 1], T[t * 3 + 2], n); const u = V.norm(V.cross(e, n)), d = -(u[0] * P[a * 3] + u[1] * P[a * 3 + 1] + u[2] * P[a * 3 + 2]), w = poids * V.dot(e, e), c = [u[0], u[1], u[2], d]; for (const v of [a, b]) { let q = v * 10; for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) Q[q++] += w * c[i] * c[j]; } }
  const err = (q, x, y, z) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9], q = new Float64Array(10);
  const cs = charts && Array.from({ length: nv }, (_, v) => new Set(VT[v].map(t => charts[t]))), sub = (a, b) => { for (const x of cs[a]) if (!cs[b].has(x)) return false; return true; };
  const cost = (a, b) => {
    for (let i = 0; i < 10; i++) q[i] = Q[a * 10 + i] + Q[b * 10 + i]; const A = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], B = [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], len = 1e-7 * ((A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2 + (A[2] - B[2]) ** 2);
    if (charts) { const r = []; if (sub(a, b)) r.push([err(q, ...B) + len, B, b]); if (sub(b, a)) r.push([err(q, ...A) + len, A, a]); if (!r.length) return null; return r.length > 1 && r[1][0] < r[0][0] ? r[1] : r[0]; }
    const [a0, a1, a2, a3, a4, a5, a6, a7, a8] = q, c0 = a4 * a7 - a5 * a5, c1 = a2 * a5 - a1 * a7, c2 = a1 * a5 - a2 * a4, det = a0 * c0 + a1 * c1 + a2 * c2, M = V.mix(A, B, .5); let best = [err(q, ...M) + len, M, a];
    const tr = a0 + a4 + a7; if (Math.abs(det) > 1e-5 * tr ** 3) { const x = -(c0 * a3 + c1 * a6 + c2 * a8) / det, y = -(c1 * a3 + (a0 * a7 - a2 * a2) * a6 + (a1 * a2 - a0 * a5) * a8) / det, z = -(c2 * a3 + (a1 * a2 - a0 * a5) * a6 + (a0 * a4 - a1 * a1) * a8) / det; if (Math.hypot(x - M[0], y - M[1], z - M[2]) < 1.5 * Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2])) best = [err(q, x, y, z) + len, [x, y, z], a]; }
    for (const E of [A, B]) { const e = err(q, ...E) + len; if (e < best[0]) best = [e, E, a]; } return best;
  };
  const H = new Heap(), put = (a, b) => { const c = cost(a, b); if (c) H.push(c[0], [a, b, ver[a], ver[b], c[1], c[2]]); };
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const a = T[t * 3 + k], b = T[t * 3 + (k + 1) % 3]; if (a < b) put(a, b); }
  let left = nt; const m = [0, 0, 0];
  while (left > target && H.size) {
    let [, [a, b, va, vb, p, keep]] = H.pop(); if (dead[a] || dead[b] || ver[a] !== va || ver[b] !== vb) continue; if (keep === b) [a, b] = [b, a]; // on garde a
    // condition de lien et retournement
    const na = new Set(), nb = new Set(); for (const t of VT[a]) if (alive[t]) for (let k = 0; k < 3; k++) na.add(T[t * 3 + k]); for (const t of VT[b]) if (alive[t]) for (let k = 0; k < 3; k++) nb.add(T[t * 3 + k]); let sh = 0; for (const x of na) if (nb.has(x)) sh++; if (sh > 4) continue;
    let bad = false; for (const [v, o] of [[a, b], [b, a]]) for (const t of VT[v]) { if (!alive[t]) continue; const i = T[t * 3], j = T[t * 3 + 1], k = T[t * 3 + 2]; if (i === o || j === o || k === o) continue; nrm(i, j, k, n); const s = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]; P[v * 3] = p[0]; P[v * 3 + 1] = p[1]; P[v * 3 + 2] = p[2]; nrm(i, j, k, m); P[v * 3] = s[0]; P[v * 3 + 1] = s[1]; P[v * 3 + 2] = s[2]; const l = Math.hypot(...n) * Math.hypot(...m); if (l < 1e-16 ? Math.hypot(...m) < 1e-10 : V.dot(n, m) < 0.3 * l) { bad = true; break; } }
    if (bad) continue;
    P[a * 3] = p[0]; P[a * 3 + 1] = p[1]; P[a * 3 + 2] = p[2]; for (let i = 0; i < 10; i++) Q[a * 10 + i] += Q[b * 10 + i]; dead[b] = 1; ver[a]++;
    for (const t of VT[b]) { if (!alive[t]) continue; let has = false; for (let k = 0; k < 3; k++) if (T[t * 3 + k] === a) has = true; if (has) { alive[t] = 0; left--; } else { for (let k = 0; k < 3; k++) if (T[t * 3 + k] === b) T[t * 3 + k] = a; VT[a].push(t); } }
    VT[a] = VT[a].filter(t => alive[t]); if (charts) { cs[a] = new Set(VT[a].map(t => charts[t])); for (const t of VT[a]) for (let k = 0; k < 3; k++) { const v = T[t * 3 + k]; if (v !== a) cs[v] = new Set(VT[v].filter(t => alive[t]).map(t => charts[t])); } }
    const nb2 = new Set(); for (const t of VT[a]) for (let k = 0; k < 3; k++) nb2.add(T[t * 3 + k]); nb2.delete(a); for (const v of nb2) put(a, v);
  }
  const oT = [], oC = []; for (let t = 0; t < nt; t++) if (alive[t]) { oT.push(T[t * 3], T[t * 3 + 1], T[t * 3 + 2]); if (charts) oC.push(charts[t]); }
  if (charts) return { T: Int32Array.from(oT), charts: oC };
  const map = new Int32Array(nv).fill(-1), oP = []; for (let i = 0; i < oT.length; i++) { const v = oT[i]; if (map[v] < 0) { map[v] = oP.length / 3; oP.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } oT[i] = map[v]; }
  return { P: Float64Array.from(oP), T: Int32Array.from(oT) };
}
const fn = (P, T, t) => { const a = T[t * 3] * 3, b = T[t * 3 + 1] * 3, c = T[t * 3 + 2] * 3; return V.cross([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]); };
/** Îlots : croissance par angle autour de la normale moyenne. Renvoie { id par triangle, list:[{ n, u, v }] }. */
export function chart({ P, T }, cosMin = 0.5) {
  const nt = T.length / 3, N = [], A = [], adj = Array.from({ length: nt }, () => []), em = new Map();
  for (let t = 0; t < nt; t++) { const n = fn(P, T, t), l = Math.hypot(...n) || 1e-12; N.push(V.mul(n, 1 / l)); A.push(l); for (let k = 0; k < 3; k++) { const a = T[t * 3 + k], b = T[t * 3 + (k + 1) % 3], key = a < b ? a * 1e6 + b : b * 1e6 + a, o = em.get(key); if (o === undefined) em.set(key, t); else { adj[t].push(o); adj[o].push(t); } } }
  const id = new Int32Array(nt).fill(-1), list = [], order = [...Array(nt).keys()].sort((a, b) => A[b] - A[a]);
  for (const s of order) { if (id[s] >= 0) continue; const c = list.length; let sum = V.mul(N[s], A[s]); const H = new Heap(); H.push(0, s); const mine = [];
    while (H.size) { const t = H.pop()[1]; if (id[t] >= 0) continue; const n = V.norm(sum); if (t !== s && V.dot(n, N[t]) < cosMin) continue; id[t] = c; mine.push(t); sum = V.add(sum, V.mul(N[t], A[t])); for (const o of adj[t]) if (id[o] < 0) H.push(1 - V.dot(n, N[o]), o); }
    list.push({ n: V.norm(sum), t: mine });
  }
  // petits îlots rattachés au voisin le plus parallèle
  for (let pass = 0; pass < 5; pass++) for (let c = 0; c < list.length; c++) { const L = list[c]; if (!L.t.length || L.t.length > 26 + pass * 8) continue; for (const t of [...L.t]) { let b = -1, bd = 0.16; for (const o of adj[t]) if (id[o] !== c) { const d = V.dot(list[id[o]].n, N[t]); if (d > bd) { bd = d; b = id[o]; } } if (b >= 0) { id[t] = b; list[b].t.push(t); L.t.splice(L.t.indexOf(t), 1); } } }
  const re = new Map(), out = []; for (let c = 0; c < list.length; c++) if (list[c].t.length) { re.set(c, out.length); out.push(list[c]); } for (let t = 0; t < nt; t++) id[t] = re.get(id[t]);
  for (const c of out) { // axes : rectangle englobant minimal
    let u = V.norm(V.cross(Math.abs(c.n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], c.n)), v = V.cross(c.n, u), best = null;
    for (let a = 0; a < 24; a++) { const th = a / 24 * Math.PI, U = V.add(V.mul(u, Math.cos(th)), V.mul(v, Math.sin(th))), W = V.cross(c.n, U); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const t of c.t) for (let k = 0; k < 3; k++) { const i = T[t * 3 + k] * 3, p = [P[i], P[i + 1], P[i + 2]], x = V.dot(p, U), y = V.dot(p, W); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (x1 - x0 < y1 - y0) continue; const ar = (x1 - x0) * (y1 - y0); if (!best || ar < best.ar) best = { ar, u: U, v: W, x0, y0, w: x1 - x0, h: y1 - y0 }; }
    Object.assign(c, best);
  }
  return { id, list: out };
}
/** Range les îlots par leur vraie forme sur une grille de C pixels. items : { mask: [[x0, x1] | null par ligne], w, h, area } (en cellules). Renvoie faux si débordement. */
export function pack(items, n) {
  const run = new Int32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) run[y * n + x] = n - x; // cases libres vers la droite
  let yMin = 0; const o = [...items].sort((a, b) => b.area - a.area);
  for (const r of o) { let y = r.area < 12 ? yMin : 0, ok = false;
    for (; y + r.h <= n && !ok; y++) for (let x = 0; x + r.w <= n;) { let jump = 0; for (const [dy, a, b] of r.rows) { const k = (y + dy) * n + x + a, f = run[k]; if (f < b - a) { let q = f; while (x + a + q < n && run[k + q] === 0) q++; jump = Math.max(1, q); break; } } if (!jump) { r.x = x; r.y = y; ok = true; break; } x += jump; }
    if (!ok) return false; if (r.area < 12) yMin = r.y;
    for (const [dy, a, b] of r.rows) { const y0 = (r.y + dy) * n; for (let x = r.x + a; x < r.x + b; x++) run[y0 + x] = 0; for (let x = r.x + a - 1, c = 1; x >= 0 && run[y0 + x]; x--) run[y0 + x] = c++; } }
  return true;
}

/** Nappe de tissu : at(u,v) -> { o, d } (rayon), f solide fermé ; renvoie les deux faces (dehors, doublure décalée de t). */
export function sheet(f, at, nu, nv, t = .006, wrapU = false) {
  const hit = (o, d) => { let a = 0, b = .6; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; f(o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m) < 0 ? a = m : b = m; } return V.add(o, V.mul(d, a)); };
  const P = [], I = [], T = [], W = wrapU ? nu : nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i < W; i++) { const { o, d } = at(i / nu, j / nv, hit), p = hit(o, d), e = .004, g = V.norm([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]), edge = j === 0 || j === nv || (!wrapU && (i === 0 || i === nu)); P.push(...p); I.push(...V.sub(p, V.mul(g, edge ? .0003 : t))); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = j * W + (i + 1) % W, c = a + W, d = b + W; (i + j) & 1 ? T.push(a, b, d, a, d, c) : T.push(a, b, c, b, d, c); }
  return { out: { P: Float64Array.from(P), T: Int32Array.from(T) }, in: { P: Float64Array.from(I), T: Int32Array.from(T).reverse() } };
}
export const joinLo = (...L) => { const P = [], T = []; for (const l of L) { const o = P.length / 3; P.push(...l.P); for (const t of l.T) T.push(t + o); } return { P: Float64Array.from(P), T: Int32Array.from(T) }; };
