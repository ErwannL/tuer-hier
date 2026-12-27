// Où est la cible ? Toujours une fonction pure du chrono et de l'état de mission : deux relectures donnent la même course.
const RAD = Math.PI / 180, DOS = Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
/** Point au rayon r et à l'azimut a en degrés (0 nord, 90 est). */
export const pol = (r, a, y) => [Math.sin(a * RAD) * r, y, -Math.cos(a * RAD) * r];
/** Arc de cercle autour du Noyau, en points tous les 6 degrés. */
export function arc(r, y, a0, a1) { const n = Math.max(1, Math.round(Math.abs(a1 - a0) / 6)); return Array.from({ length: n + 1 }, (_, i) => ({ p: pol(r, a0 + (a1 - a0) * i / n, y), wait: 0 })); }
export const allerRetour = P => [...P, ...P.slice(1, -1).reverse()];

/** Ronde à vitesse v (m/s) par des points { p, wait } ; ferme : revient au premier point, sinon s'arrête au dernier. Rend f(t, out). */
export function ronde(pts, v = 1.3, ferme = true) {
  const S = []; let T = 0; const n = pts.length, m = ferme ? n : n - 1;
  for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]) || 1e-3, w = a.wait ?? 0, d = L / v; S.push({ t: T, w, d, a: a.p, b: b.p, yaw: Math.atan2(-(b.p[0] - a.p[0]), -(b.p[2] - a.p[2])) }); T += w + d; }
  const f = (t, o = {}) => {
    t = Math.max(0, t); const fini = !ferme && t >= T; t = ferme ? t % T : Math.min(t, T - 1e-6);
    let i = S.length - 1; while (i > 0 && S[i].t > t) i--; const s = S[i], u = t - s.t, k = Math.max(0, u - s.w) / s.d, wait = fini || u < s.w, prev = ferme || i ? S[(i - 1 + S.length) % S.length].yaw : s.yaw;
    o.x = s.a[0] + (s.b[0] - s.a[0]) * k; o.y = s.a[1] + (s.b[1] - s.a[1]) * k; o.z = s.a[2] + (s.b[2] - s.a[2]) * k; o.vx = wait ? 0 : -Math.sin(s.yaw) * v; o.vz = wait ? 0 : -Math.cos(s.yaw) * v;
    const mid = s.w > 1.6 ? DOS : prev, y1 = prev + wrap(mid - prev) * smooth(u), turn = Math.min(.5, s.w > 0 ? .5 : s.d * .8); o.yaw = y1 + wrap(s.yaw - y1) * smooth((u - s.w + (s.w > 0 ? .3 : 0)) / turn); o.wait = wait; return o;
  };
  f.T = T; return f;
}
/** L'alarme a sonné à tA : la cible file sur l'anneau de la terrasse, sept secondes de course, deux et demie pour souffler, sans fin. */
const COURSE = 7, SOUFFLE = 2.5, VITE = 4.6, o1 = {};
export function fuite(base, t, tA, o = {}, ANNEAU = 16.5, RENTRE = 2.5) {
  if (tA == null || t <= tA) return base(t, o); base(tA, o1); const r0 = Math.hypot(o1.x, o1.z), a0 = Math.atan2(o1.x, -o1.z), dt = t - tA, n = Math.floor(dt / (COURSE + SOUFFLE)), u = dt - n * (COURSE + SOUFFLE), court = u < COURSE, s = VITE * (n * COURSE + Math.min(u, COURSE) - .4 * (1 - Math.exp(-dt / .4)));
  const r = r0 + (ANNEAU - r0) * smooth(dt / RENTRE), a = a0 + s / ANNEAU; o.x = Math.sin(a) * r; o.z = -Math.cos(a) * r; o.y = o1.y; const v = court ? VITE : 0, yaw = Math.atan2(-Math.cos(a), -Math.sin(a)); o.vx = Math.cos(a) * v; o.vz = Math.sin(a) * v; o.yaw = o1.yaw + wrap(yaw - o1.yaw) * smooth(dt / .5); o.wait = !court; return o;
}
/** La cible saute d'une station à l'autre toutes les `T` secondes. o.i : station en cours. */
export function phases(pts, T) { const f = (t, o = {}) => { const i = Math.floor(Math.max(0, t) / T) % pts.length, p = pts[i]; o.x = p[0]; o.y = p[1]; o.z = p[2]; o.vx = o.vz = 0; o.yaw = Math.atan2(-p[0], -p[2]); o.wait = true; o.i = i; return o; }; f.T = T * pts.length; return f; }

/**
 * Trajet le long de rues ou de pistes : points [x, z] (posés sur le relief H) ou [x, y, z], virages arrondis, allure réglée, arrêts en douceur.
 * o : { v (m/s), r (rayon des virages, m), ferme, H(x, z), arrets: [{ i: rang du point, s: secondes, dos: il se retourne }] }
 * Rend f(t, out), pure : x y z yaw vx vz, wait (à l'arrêt), arret (rang de l'arrêt en cours, sinon -1), k (part du trajet). f.T durée, f.L longueur, f.stops [{ t0, t1, i }].
 */
export function parcours(pts, { v = 1.4, r = 3, ferme = false, H = null, arrets = [], a = v / 1.2 } = {}) {
  const N = pts.length, P = [], D = [], pt = (q, u = 0) => q.length > 2 ? [q[0], q[1], q[2]] : [q[0], H ? H(q[0], q[1]) + .03 : .03, q[1]], mix = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
  const W = pts.map(q => pt(q)), len = (p, q) => Math.hypot(q[0] - p[0], q[2] - p[2]), marque = new Array(N), pas = Math.max(2, v * .3);
  const ajoute = p => { if (P.length) { const q = P.at(-1), l = len(q, p); if (l < 1e-4) return; const n = pts[0].length > 2 || !H ? 1 : Math.ceil(l / pas); for (let i = 1; i <= n; i++) { const m = mix(q, p, i / n); if (n > 1 && i < n) m[1] = H(m[0], m[2]) + .03; D.push(D.at(-1) + l / n); P.push(m); } } else { P.push(p); D.push(0); } };
  for (let i = 0; i < N + (ferme ? 1 : 0); i++) { // chaque coin devient une petite courbe, sauf là où il s'arrête
    const q = W[i % N], p = W[(i - 1 + N) % N], n = W[(i + 1) % N], bout = !ferme && (i === 0 || i === N - 1), stop = arrets.some(x => x.i === i % N), R = Math.min(r, len(p, q) * .45, len(q, n) * .45);
    if (bout || stop || R < .3) ajoute(q); else { const A = mix(q, p, R / len(p, q)), B = mix(q, n, R / len(q, n)); for (let k = 0; k <= (i === N ? 0 : 6); k++) ajoute(mix(mix(A, q, k / 6), mix(q, B, k / 6), k / 6)); }
    if (i < N) marque[i] = D.at(-1);
  }
  const L = D.at(-1), S = [], stops = []; let T = 0, d0 = 0; // tronçons : [t, durée, d0, longueur] ; entre deux, l'arrêt
  const bornes = arrets.map(x => ({ d: marque[x.i], s: x.s, dos: !!x.dos, i: x.i })).sort((x, y) => x.d - y.d); if (!ferme || bornes.length) bornes.push({ d: L, s: ferme ? 0 : 1e9, i: -1, fin: true });
  if (!bornes.length) { S.push({ t: 0, w: L / v, d: 0, l: L, fil: true }); T = L / v; } else for (const b of bornes) { const l = b.d - d0, w = l < 1e-3 ? 0 : l > v * v / a ? l / v + v / a : 2 * Math.sqrt(l / a); if (w) { S.push({ t: T, w, d: d0, l }); T += w; } if (b.s) { stops.push({ t0: T, t1: T + b.s, i: b.i, dos: b.dos, d: b.d }); if (b.s < 1e8) T += b.s; } d0 = b.d; }
  const lieu = (d, o) => { if (ferme) d = ((d % L) + L) % L; else d = Math.max(0, Math.min(L, d)); let i = 1, j = P.length - 1; while (i < j) { const m = i + j >> 1; if (D[m] < d) i = m + 1; else j = m; } const k = (d - D[i - 1]) / (D[i] - D[i - 1]), p = P[i - 1], q = P[i]; o.x = p[0] + (q[0] - p[0]) * k; o.y = p[1] + (q[1] - p[1]) * k; o.z = p[2] + (q[2] - p[2]) * k; return o; };
  const A = {}, B = {}, e = Math.max(.7, v * .22);
  const f = (t, o = {}) => {
    t = Math.max(0, t); if (ferme) t %= T; let i = S.length - 1; while (i > 0 && S[i].t > t) i--; const s = S[i], u = Math.max(0, Math.min(s.w, t - s.t)); let d, w;
    if (s.fil) { d = s.d + v * u; w = v; } else { const m = Math.min(v, a * s.w / 2), ta = m / a; if (u < ta) { w = a * u; d = s.d + .5 * a * u * u; } else if (u > s.w - ta) { const q = s.w - u; w = a * q; d = s.d + s.l - .5 * a * q * q; } else { w = m; d = s.d + .5 * a * ta * ta + m * (u - ta); } }
    const st = stops.find(x => t >= x.t0 && t < x.t1), wait = !!st || w < .02; lieu(d, o); lieu(d - e, A); lieu(d + e, B); let yaw = Math.atan2(-(B.x - A.x), -(B.z - A.z)); o.vx = -Math.sin(yaw) * (wait ? 0 : w); o.vz = -Math.cos(yaw) * (wait ? 0 : w);
    if (st?.dos) yaw += DOS * smooth((t - st.t0) / .55) * (1 - smooth((t - st.t1 + .55) / .55)); o.yaw = yaw; o.wait = wait; o.arret = st ? stops.indexOf(st) : -1; o.k = d / L; return o;
  };
  f.T = T; f.L = L; f.stops = stops; f.lieu = lieu; return f;
}
