// Itinéraire d'un engin conduit par un personnage : position fonction pure du chrono, vitesse réaliste (freine avant les virages, relance après). Pur : lisible par les tests et les missions.
/**
 * chemin(points, { vitesse: 16, boucle: false, depart: 0, accel: 5, frein: 7, adh: 7, lance: false }) → f(t, o) qui remplit o = { x, y, z, yaw, vx, vy, vz, v, wait, fini }.
 * points : [[x, y, z, vmax?], …] ou [{ p: [x, y, z], v?, wait? }, …]. y : hauteur approximative du sol, l'engin s'y pose tout seul. depart : heure du départ (s) ; lance : déjà en vitesse à l'heure 0.
 * f.duree : durée du trajet (s) ; f.longueur (m) ; f.points.
 */
export function chemin(points, { vitesse = 16, boucle = false, depart = 0, accel = 5, frein = 7, adh = 7, lance = false } = {}) {
  const W = points.map(p => Array.isArray(p) ? { p: p.slice(0, 3), v: p[3], wait: 0 } : { p: p.p, v: p.v, wait: p.wait ?? 0 }), n = W.length, m = boucle ? n : n - 1, G = i => W[boucle ? (i % n + n) % n : Math.max(0, Math.min(n - 1, i))].p, P = [], arrets = [];
  for (let i = 0; i < m; i++) { // Catmull-Rom centripète : passe par tous les points, sans boucle dans les virages serrés
    const a = G(i - 1), b = G(i), c = G(i + 1), d = G(i + 2), D = (u, v) => Math.max(1e-3, Math.sqrt(Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]))), d1 = D(a, b), d2 = D(b, c), d3 = D(c, d), L = d2 * d2, N = Math.max(2, Math.ceil(L / .5));
    if (W[i].wait) arrets.push([P.length, W[i].wait]);
    for (let k = 0; k < N; k++) { const u = k / N, q = []; for (let e = 0; e < 3; e++) { const m1 = d1 < .01 ? c[e] - b[e] : d2 * ((b[e] - a[e]) / d1 - (c[e] - a[e]) / (d1 + d2) + (c[e] - b[e]) / d2), m2 = d3 < .01 ? c[e] - b[e] : d2 * ((c[e] - b[e]) / d2 - (d[e] - b[e]) / (d2 + d3) + (d[e] - c[e]) / d3), u2 = u * u, u3 = u2 * u; q.push((2 * u3 - 3 * u2 + 1) * b[e] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * c[e] + (u3 - u2) * m2); } q.v = Math.min(vitesse, W[i].v ?? Infinity); P.push(q); }
  }
  P.push([...G(m)]); const M = P.length; P[M - 1].v = vitesse; if (W[n - 1].wait && !boucle) arrets.push([M - 1, W[n - 1].wait]);
  const S = new Float64Array(M), V = new Float64Array(M), T = new Float64Array(M), at = i => P[boucle ? (i % (M - 1) + M - 1) % (M - 1) : Math.max(0, Math.min(M - 1, i))];
  for (let i = 1; i < M; i++) S[i] = S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]);
  for (let i = 0; i < M; i++) { const a = at(i - 4), b = P[i], c = at(i + 4), x1 = b[0] - a[0], z1 = b[2] - a[2], x2 = c[0] - b[0], z2 = c[2] - b[2], l1 = Math.hypot(x1, z1), l2 = Math.hypot(x2, z2), an = l1 > .01 && l2 > .01 ? Math.abs(Math.atan2(x1 * z2 - z1 * x2, x1 * x2 + z1 * z2)) : 0; V[i] = Math.min(b.v, an > .004 ? Math.sqrt(adh * (l1 + l2) / 2 / an) : 99); }
  for (const [i] of arrets) V[Math.min(M - 1, i)] = 0; if (!boucle) { if (!lance) V[0] = 0; V[M - 1] = 0; }
  for (let r = 0; r < (boucle ? 2 : 1); r++) { if (boucle && r) V[0] = V[M - 1] = Math.min(V[0], V[M - 1]); for (let i = 1; i < M; i++) V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + 2 * accel * (S[i] - S[i - 1]))); for (let i = M - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * frein * (S[i + 1] - S[i]))); if (boucle) V[0] = V[M - 1] = Math.min(V[0], V[M - 1]); }
  const attente = new Map(arrets); let tt = 0; for (let i = 0; i < M; i++) { if (i) tt += 2 * (S[i] - S[i - 1]) / Math.max(.3, V[i] + V[i - 1]); T[i] = tt; tt += attente.get(i) ?? 0; } // T : heure de passage ; l'arrêt vient après
  const duree = tt;
  const f = (t, o = {}) => {
    let u = t - depart, fini = false; if (u < 0) u = 0; if (boucle) u %= duree; else if (u >= duree) { u = duree; fini = true; } let a = 0, b = M - 1; while (b - a > 1) { const c = a + b >> 1; if (T[c] <= u) a = c; else b = c; } b = Math.min(M - 1, a + 1);
    const w = attente.get(a) ?? 0, du = Math.max(0, u - T[a] - w), dur = T[b] - T[a] - w, va = V[a], vb = V[b], L = S[b] - S[a], k = b === a || dur <= 0 ? 0 : Math.min(1, va + vb < .3 ? du / dur : (va * du + (vb - va) * du * du / (2 * dur)) / L), A = P[a], B = P[b], h = at(a - 2), j = at(b + 2);
    o.x = A[0] + (B[0] - A[0]) * k; o.y = A[1] + (B[1] - A[1]) * k; o.z = A[2] + (B[2] - A[2]) * k; const e = 1 - k, tx = (B[0] - h[0]) * e + (j[0] - A[0]) * k, ty = (B[1] - h[1]) * e + (j[1] - A[1]) * k, tz = (B[2] - h[2]) * e + (j[2] - A[2]) * k, l = Math.hypot(tx, tz) || 1; // tangente fondue d'un point au suivant : le cap ne saute pas
    const v = t < depart || fini || du <= 0 && w ? 0 : va + (vb - va) * k; o.v = v; o.yaw = Math.atan2(-tx, -tz); o.vx = tx / l * v; o.vy = ty / l * v; o.vz = tz / l * v; o.wait = v < .05; o.fini = fini; return o;
  };
  f.duree = duree; f.longueur = S[M - 1]; f.points = P; return f;
}
