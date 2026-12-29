// Détails fins communs aux objets vus de près : tours à normales lissées, boulons, cordons de soudure, manomètres, flexibles, cordages, tôles pliées, écaillures.
// Chaque petit morceau est séparé des autres : world/lots.js cesse de le dessiner dès qu'il couvre moins d'un ou deux pixels, le détail ne coûte donc que près du joueur.
// bloc() vaut pour les massifs répétés des zones, massif() pour ceux qu'on touche.
// Aucun tirage dans la suite commune : graine(k) tire son hasard de la place de l'objet.
import { TAU, TILE, rng, clamp } from '../builder.js';

const ACIER = [.62, .62, .60], SOMBRE = [.2, .2, .21];
/** Hasard propre à l'endroit où l'on bâtit. */
export const graine = (k, n = 0) => { const e = k.M.elements; return rng(Math.round(e[12] * 37 + e[13] * 101 + e[14] * 53 + e[0] * 211) * 7919 + n * 104729 + 17); };
const AXES = { y: [0, 0], '-y': [Math.PI, 0], z: [Math.PI / 2, 0], '-z': [-Math.PI / 2, 0], x: [0, -Math.PI / 2], '-x': [0, Math.PI / 2] };
/** Repère dont l'axe y suit l'axe voulu ('x', '-z'…). */
export const vers = (k, x, y, z, axe, f) => k.at(x, y, z, 0, f, ...AXES[axe]);

/** Surface de révolution autour de y à arêtes douces. prof : [[r, y, ombre?], …] de bas en haut. o : { col, vif (cosinus au-delà duquel l'arête est lissée), bosse(a, y) -> écart de rayon, a0, a1 (radians) } */
export function tour(k, mat, prof, seg = 24, o = {}) {
  const B = k.bucket(mat), T = TILE[mat] || 1, S = [], a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, R = Math.max(...prof.map(p => p[0])), tours = (a1 - a0) * R / T, full = tours < 1.5 ? tours : Math.round(tours), vif = o.vif ?? .72;
  for (let j = 0; j < prof.length - 1; j++) { const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], l = Math.hypot(r1 - r0, y1 - y0); if (l > 1e-6) S.push({ p: prof[j], q: prof[j + 1], n: [(y1 - y0) / l, (r0 - r1) / l], l }); }
  const moy = (a, b) => { if (!a || !b || a[0] * b[0] + a[1] * b[1] < vif) return null; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
  let V = 0;
  S.forEach((s, j) => { const n0 = moy(S[j - 1]?.n, s.n) ?? s.n, n1 = moy(s.n, S[j + 1]?.n) ?? s.n, plat = Math.abs(s.n[1]) > .9; let pr;
    for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, x = Math.sin(a), z = -Math.cos(a), u = i / seg * full, e = [[s.p, n0, V], [s.q, n1, V + s.l]].map(([p, n, v]) => { const r = p[0] + (o.bosse && p[0] ? o.bosse(a, p[1]) : 0); return k.vert(B, x * r, p[1], z * r, x * n[0], n[1], z * n[0], o.col, p[2] ?? 1, ...(plat ? [x * r / T, z * r / T] : [u, v / T])); }); if (pr) { if (s.p[0] || !s.q[0]) k.tri(B, pr[0], pr[1], e[0]); if (s.q[0]) k.tri(B, pr[1], e[1], e[0]); } pr = e; }
    V += s.l; });
  return k;
}
/** Ligne brisée aux coudes arrondis (rayon r, n points par coude). */
export function coudes(P, r = .06, n = 4) {
  const o = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], c = P[i + 1], d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), la = d(a, b), lc = d(c, b), ta = Math.min(r, la * .48) / la, tc = Math.min(r, lc * .48) / lc, A = b.map((v, q) => v + (a[q] - v) * ta), D = b.map((v, q) => v + (c[q] - v) * tc); for (let j = 0; j <= n; j++) { const t = j / n; o.push(b.map((v, q) => A[q] * (1 - t) ** 2 + 2 * v * t * (1 - t) + D[q] * t * t)); } } o.push(P.at(-1)); return o;
}
/** Tube le long de points, repère transporté d'un point au suivant : jamais de pincement, même à la verticale. r : nombre ou fonction de t (0..1). o : { col, caps, ferme (boucle), plat (rapport hauteur / largeur) } */
export function gaine(k, mat, P, r, seg = 8, o = {}) {
  if (mat === 'gomme' && !o.col) o = { ...o, col: [.05, .05, .055] };
  const B = k.bucket(mat), T = TILE[mat] || 1, n = P.length, un = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; let u = null, av = null, L = 0;
  for (let i = 0; i < n; i++) {
    const p = P[i], t = un(sub(P[i < n - 1 ? i + 1 : o.ferme ? 1 : i], P[i ? i - 1 : o.ferme ? n - 2 : 0])); u ??= Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; const d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = un([u[0] - t[0] * d, u[1] - t[1] * d, u[2] - t[2] * d]); const w = cr(t, u), R = typeof r === 'function' ? r(i / (n - 1)) : r, row = []; if (i) L += Math.hypot(...sub(p, P[i - 1]));
    for (let q = 0; q <= seg; q++) { const a = q / seg * TAU, c = Math.cos(a), s = Math.sin(a), x = u[0] * c + w[0] * s, y = u[1] * c + w[1] * s, z = u[2] * c + w[2] * s; row.push(k.vert(B, p[0] + x * R, p[1] + y * R, p[2] + z * R, x, y, z, o.col, o.ombre ? o.ombre(i / (n - 1)) : 1, q / seg * (TAU * R / T < 1.5 ? TAU * R / T : Math.round(TAU * R / T)), L / T)); }
    if (av) for (let q = 0; q < seg; q++) { k.tri(B, av[q], av[q + 1], row[q + 1]); k.tri(B, av[q], row[q + 1], row[q]); }
    if (o.caps && (i === 0 || i === n - 1)) { const g = i ? 1 : -1, N = [t[0] * g, t[1] * g, t[2] * g], c = k.vert(B, p[0], p[1], p[2], ...N, o.col), e = []; for (let q = 0; q < seg; q++) { const a = q / seg * TAU, C = Math.cos(a) * R, S = Math.sin(a) * R; e.push(k.vert(B, p[0] + u[0] * C + w[0] * S, p[1] + u[1] * C + w[1] * S, p[2] + u[2] * C + w[2] * S, ...N, o.col)); } for (let q = 0; q < seg; q++) g > 0 ? k.tri(B, c, e[q], e[(q + 1) % seg]) : k.tri(B, c, e[(q + 1) % seg], e[q]); }
    av = row;
  }
  return k;
}
/** Tube aux coudes arrondis. */
export const tuyau = (k, mat, P, r, seg = 10, o = {}) => gaine(k, mat, coudes(P, o.coude ?? r * 4, o.n ?? 4), r, seg, o);
/** Profil galbé : passe par les points donnés en courbe douce, n points entre deux. */
export function galbe(P, n = 3) { const o = [], a = i => P[clamp(i, 0, P.length - 1)]; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n; o.push([0, 1, 2].map(q => { const v = z => a(z)[q] ?? 1, A = v(i - 1), B = v(i), C = v(i + 1), D = v(i + 2); return .5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t ** 3); })); } o.push(P.at(-1)); return o; }
/** Tête de vis hexagonale chanfreinée, axe au choix ; s : rayon. o.rondelle, o.tige : longueur de filet qui dépasse. */
export function boulon(k, x, y, z, s, axe = 'y', o = {}) {
  vers(k, x, y, z, axe, () => { const mat = o.mat || 'steel', B = k.bucket(mat), h = o.h ?? s * .95, col = o.col || ACIER, ph = o.ph ?? (x * 91 + y * 57 + z * 33) % 1;
    if (o.rondelle) tour(k, mat, [[s * 1.62, 0, .6], [s * .8, s * .24]], 7, { col: col.map(v => v * .85) });
    const c = k.vert(B, 0, h, 0, 0, 1, 0, col), T = []; for (let i = 0; i < 6; i++) { const a = ph + i * TAU / 6, b = ph + (i + 1) * TAU / 6, m = (a + b) / 2, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), nx = Math.sin(m), nz = Math.cos(m), v = [k.vert(B, sa * s, 0, ca * s, nx, 0, nz, col, .55), k.vert(B, sb * s, 0, cb * s, nx, 0, nz, col, .55), k.vert(B, sb * s, h * .8, cb * s, nx, .3, nz, col), k.vert(B, sa * s, h * .8, ca * s, nx, .3, nz, col)]; k.tri(B, v[0], v[1], v[2]); k.tri(B, v[0], v[2], v[3]); T.push(k.vert(B, sa * s * .84, h, ca * s * .84, nx * .4, .9, nz * .4, col)); T.push(v[3], v[2]); }
    for (let i = 0; i < 6; i++) { const t = T[i * 3], u = T[(i * 3 + 3) % 18]; k.tri(B, c, t, u); k.tri(B, t, T[i * 3 + 1], T[i * 3 + 2]); k.tri(B, t, T[i * 3 + 2], u); }
    if (o.tige) tour(k, mat, [[s * .5, h], [s * .5, h + o.tige], [0, h + o.tige + s * .1]], 5, { col }); });
}
/** Couronne de boulons sur un cercle de rayon r, axe y. */
export function couronne(k, r, y, n, s, o = {}) { for (let i = 0; i < n; i++) { const a = (i + (o.dep ?? 0)) * TAU / n; boulon(k, Math.sin(a) * r, y, Math.cos(a) * r, s, o.axe || 'y', { ph: a, ...o }); } }
/** Vis à tête bombée fendue (cruciforme), face à l'axe. */
export function vis(k, x, y, z, s, axe = 'z', col = ACIER) { vers(k, x, y, z, axe, () => { tour(k, 'steel', [[s, 0, .6], [s * .8, s * .38], [0, s * .46]], 7, { col }); const a = (x * 71 + y * 43 + z * 29) % 3; k.box('dark', 0, s * .4, 0, s * 1.2, s * .12, s * .22, { ry: a }); }); }
/** Cordon de soudure circulaire (axe y) : écailles régulières, un peu bleuies. */
export function soudure(k, r, y, e = .009, seg = 24, o = {}) { seg = Math.min(seg, 24); const col = o.col || [.62, .60, .58]; tour(k, o.mat || 'steel', [[r - e * .2, y - e, .6], [r + e * .6, y], [r - e * .2, y + e, .7]], seg, { col, bosse: a => e * .14 * Math.sin(a * seg / 2.02), vif: .3 }); }
/** Cordon de soudure droit de p à q. n : normale approximative du coin. */
export function filet(k, p, q, e = .007, col = [.6, .58, .56]) { const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = clamp(Math.round(L / (e * 2)), 2, 26); gaine(k, 'steel', Array.from({ length: n + 1 }, (_, i) => p.map((v, a) => v + (q[a] - v) * i / n)), t => e * (.8 + .3 * (Math.round(t * n) & 1)), 4, { col }); }
/** Bride boulonnée sur une conduite d'axe y : deux plateaux, joint, boulons traversants, cordons de soudure. */
export function bride(k, R, y, o = {}) {
  const e = o.e ?? .026, L = R + (o.l ?? Math.max(.05, R * .45)), col = o.col || [.34, .35, .36], seg = o.seg ?? 26, mat = o.mat || 'steel', n = o.n ?? Math.max(6, Math.round(R * 55)), s = o.s ?? .013;
  for (const q of [-1, 1]) { const a = y + q * .004, b = y + q * (e + .004), P = [[R, a], [L - .003, a, .7], [L, a + q * .004], [L, b - q * .003], [L - .004, b], [R, b + q * .006, .65]]; tour(k, mat, q > 0 ? P : P.reverse(), seg, { col }); if (o.soude !== 0) soudure(k, R + .001, b + q * .016, .008, seg); }
  tour(k, 'gomme', [[L - .008, y - .005], [L - .008, y + .005]], seg, { col: [.05, .05, .05] });
  const r = (R + L) / 2 + .006; for (let i = 0; i < n; i++) { const a = (i + .5) * TAU / n, x = Math.sin(a) * r, z = Math.cos(a) * r; boulon(k, x, y + e + .004, z, s, 'y', { ph: a, rondelle: o.simple ? 0 : 1, tige: o.simple ? 0 : .012, col: o.vis }); if (!o.simple) boulon(k, x, y - e - .004, z, s, '-y', { ph: a, col: o.vis }); }
}
/** Manomètre, cadran vers +z, centre en (x, y, z) : lunette, graduations, chiffres, plage rouge, aiguille. v : 0..1 */
export function manometre(k, x, y, z, R = .08, v = .4) {
  k.at(x, y, z, 0, () => { vers(k, 0, 0, 0, 'z', () => { tour(k, 'laque', [[0, -R * .42], [R * .8, -R * .42, .6], [R * .92, -R * .3], [R * .92, R * .1]], 28, { col: [.05, .05, .055] }); tour(k, 'chrome', [[R * .92, R * .02, .6], [R * 1.05, R * .06], [R * 1.08, R * .16], [R * 1.02, R * .28], [R * .92, R * .3], [R * .87, R * .2, .5]], 32, { col: [.8, .79, .76] }); tour(k, 'papier', [[R * .88, R * .1, .75], [R * .7, R * .1], [0, R * .1]], 28, { col: [.86, .85, .8] }); });
    const zc = R * .1 + .0012, A = t => (225 - 270 * t) * Math.PI / 180, trait = (t, r0, r1, l, col, mat = 'laque', e = 0) => { const a = A(t), c = Math.cos(a), s = Math.sin(a); k.quad(mat, [c * r0 + s * l, s * r0 - c * l, zc + e], [c * r1 + s * l, s * r1 - c * l, zc + e], [c * r1 - s * l, s * r1 + c * l, zc + e], [c * r0 - s * l, s * r0 + c * l, zc + e], { col }); };
    for (let i = 0; i <= 30; i++) trait(i / 30, R * (i % 5 ? .74 : .66), R * .81, R * (i % 5 ? .008 : .016), [.03, .03, .03]);
    for (let i = 0; i < 6; i++) { const a = A(.8 + i / 30), b = A(.8 + (i + 1) / 30), p = (g, r) => [Math.cos(g) * r, Math.sin(g) * r, zc - .0004]; k.quad('laque', p(b, R * .73), p(a, R * .73), p(a, R * .8), p(b, R * .8), { col: [.62, .05, .03] }); }
    for (let i = 0; i <= 3; i++) { const a = A(i / 3); k.decal('n' + i * 2, Math.cos(a) * R * .52, Math.sin(a) * R * .52, zc, 180, R * .12, undefined, { off: .0006, col: [.04, .04, .04] }); }
    { const a = A(v), c = Math.cos(a), s = Math.sin(a), l = R * .035, e = zc + .003; k.quad('laque', [-c * R * .2 + s * l, -s * R * .2 - c * l, e], [c * R * .7, s * R * .7, e], [c * R * .7, s * R * .7, e], [-c * R * .2 - s * l, -s * R * .2 + c * l, e], { col: [.03, .03, .03] }); vers(k, 0, 0, zc, 'z', () => tour(k, 'chrome', [[R * .07, 0], [R * .06, .005], [0, .006]], 10, { col: [.5, .5, .5] })); }
  });
}
/** Gaine annelée ou flexible hydraulique le long de points. */
export function flexible(k, P, r, o = {}) { const Q = coudes(P, o.coude ?? r * 7, 7); let L = 0; const l = [0]; for (let i = 1; i < Q.length; i++) l.push(L += Math.hypot(...Q[i].map((v, a) => v - Q[i - 1][a]))); const n = clamp(Math.round(L / (r * .8)), 6, o.max ?? 90), R = []; let j = 0; for (let i = 0; i <= n; i++) { const d = L * i / n; while (j < Q.length - 2 && l[j + 1] < d) j++; const t = (d - l[j]) / (l[j + 1] - l[j] || 1); R.push(Q[j].map((v, a) => v + (Q[j + 1][a] - v) * t)); } gaine(k, o.mat || 'gomme', R, t => r * (Math.round(t * n) & 1 ? 1 : o.creux ?? .86), o.seg ?? 9, { col: o.col || [.05, .05, .055] }); }
/** Cordage toronné : une seule peau à trois brins qui tournent. */
export function corde(k, P, r = .012, o = {}) {
  const Q = coudes(P, o.coude ?? r * 5, 5), B = k.bucket('sack'), col = o.col || [.52, .42, .27]; let L = 0; const l = [0]; for (let i = 1; i < Q.length; i++) l.push(L += Math.hypot(...Q[i].map((v, a) => v - Q[i - 1][a]))); const n = clamp(Math.round(L / (r * 1.5)), 4, o.max ?? 160), s = 9; let j = 0, av = null, u = null;
  for (let i = 0; i <= n; i++) { const d = L * i / n; while (j < Q.length - 2 && l[j + 1] < d) j++; const e = l[j + 1] - l[j] || 1, t = (d - l[j]) / e, c = Q[j].map((v, a) => v + (Q[j + 1][a] - v) * t), T = Q[j].map((v, a) => (Q[j + 1][a] - v) / e); if (!u) u = Math.abs(T[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let k0 = u[0] * T[0] + u[1] * T[1] + u[2] * T[2]; u = u.map((v, a) => v - T[a] * k0); k0 = Math.hypot(...u) || 1; u = u.map(v => v / k0); const w = [T[1] * u[2] - T[2] * u[1], T[2] * u[0] - T[0] * u[2], T[0] * u[1] - T[1] * u[0]], tw = d / r * .55, row = [];
    for (let q = 0; q <= s; q++) { const a = q / s * TAU, b = Math.cos(3 * (a + tw)), R = r * (1 + .2 * b), nn = a + .5 * Math.sin(3 * (a + tw)), v = [0, 1, 2].map(z => u[z] * Math.cos(a) + w[z] * Math.sin(a)), N = [0, 1, 2].map(z => u[z] * Math.cos(nn) + w[z] * Math.sin(nn)); row.push(k.vert(B, c[0] + v[0] * R, c[1] + v[1] * R, c[2] + v[2] * R, N[0], N[1], N[2], col, .62 + .38 * (b * .5 + .5), q / s, d * 3)); }
    if (av) for (let q = 0; q < s; q++) { k.tri(B, av[q], av[q + 1], row[q + 1]); k.tri(B, av[q], row[q + 1], row[q]); } av = row; }
}
/** Tôle nervurée vraie, dans le plan xy, face vers +z : W × H, pied en y0. o : { pas, creux, n (nervures), dos : ferme aussi l'arrière, col, mat } */
export function tole(k, W, H, x, y0, z, ry, o = {}) {
  const p = o.pas ?? .28, n = o.n ?? Math.max(2, Math.round(W / p)), c = o.creux ?? .036, P = W / n, mat = o.mat || 'paint', B = k.bucket(mat), col = o.col, y1 = y0 + H, f = [[0, 0], [.27, 0], [.5, -c], [.77, -c], [1, 0]];
  k.at(x, 0, z, ry, () => { for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const [a, za] = f[j], [b, zb] = f[j + 1], xa = -W / 2 + (i + a) * P, xb = -W / 2 + (i + b) * P, l = Math.hypot(xb - xa, zb - za), nx = -(zb - za) / l, nz = (xb - xa) / l; for (const s of o.dos ? [1, -1] : [1]) { const sa = (za ? .62 : 1) * (s < 0 ? .7 : 1), sb = (zb ? .62 : 1) * (s < 0 ? .7 : 1), e = s < 0 ? -.004 : 0, v = [[xa, y0, za, sa * .72], [xb, y0, zb, sb * .72], [xb, y1, zb, sb], [xa, y1, za, sa]].map(q => k.vert(B, q[0], q[1], q[2] + e, nx * s, 0, nz * s, col, q[3])); if (s > 0) { k.tri(B, v[0], v[1], v[2]); k.tri(B, v[0], v[2], v[3]); } else { k.tri(B, v[0], v[2], v[1]); k.tri(B, v[0], v[3], v[2]); } } } });
}
/** Éclat de peinture : petit polygone irrégulier à plat, normale n, allongé selon u. */
export function eclat(k, p, n, u, l, h, r, mat, col) {
  const B = k.bucket(mat), w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], m = 7, V = Array.from({ length: m }, (_, i) => { const a = i / m * TAU, q = .55 + .5 * r(), x = Math.cos(a) * l * q, y = Math.sin(a) * h * q; return k.vert(B, p[0] + u[0] * x + w[0] * y, p[1] + u[1] * x + w[1] * y, p[2] + u[2] * x + w[2] * y, n[0], n[1], n[2], col, .8 + .3 * r()); }); for (let i = 1; i < m - 1; i++) k.tri(B, V[0], V[i], V[i + 1]);
}
/** Écaillures le long des arêtes d'une boîte (centre x, z ; pied y0) : le métal nu dessous, la rouille si le lieu est vieux. n : nombre pour un objet neuf ; le double, vieux. */
export function ecaille(k, x, y0, z, sx, sy, sz, n, o = {}) {
  const r = o.r ?? graine(k, n), vieux = k.decay > .5, m = Math.round(n * (.35 + 1.6 * k.decay)), e = .0015, h = [sx / 2, sy / 2, sz / 2], c = [x, y0 + sy / 2, z], b = o.c ?? .02, rouille = o.rouille ?? vieux;
  for (let i = 0; i < m; i++) { const a = r() < .5 ? 1 : r() < .5 ? 0 : 2, [f, g] = [[1, 2], [0, 2], [0, 1]][a], sf = f === 1 && r() < .7 ? 1 : r() < .5 ? -1 : 1, sg = g === 1 && r() < .7 ? 1 : r() < .5 ? -1 : 1, face = r() < .5 ? f : g, bord = face === f ? g : f, sb = bord === f ? sf : sg, sn = face === f ? sf : sg, p = [0, 0, 0], N = [0, 0, 0], u = [0, 0, 0]; if (face === 1 && sn < 0) continue;
    const l = (.004 + .02 * r() ** 3) * (o.s ?? 1), t = l * (.25 + .3 * r()); p[a] = (r() * 2 - 1) * (h[a] - b - l); p[bord] = sb * (h[bord] - b - t * 1.05); p[face] = sn * (h[face] + e); N[face] = sn; u[a] = 1; eclat(k, p.map((v, q) => v + c[q]), N, u, l, t, r, rouille ? 'rust' : 'steel', rouille ? [.8, .6, .5] : SOMBRE.map(v => v * 1.6)); }
}
/** Charnière à trois fourreaux, axe vertical, contre une face +z. */
export function charniere(k, x, y, z, h = .1, o = {}) { const col = o.col || ACIER, l = o.l ?? h * .32; for (const s of [-1, 1]) { k.box('steel', x + s * l * .62, y, z, l, h, .004, { col }); for (const t of [.22, .78]) vis(k, x + s * l * .7, y + h * t, z + .002, h * .045, 'z', col.map(v => v * .7)); } k.at(x, y, z + .003, 0, () => { for (let i = 0; i < 3; i++) tour(k, 'steel', [[h * .05, h * i / 3 + .001, .5], [h * .062, h * i / 3 + .004], [h * .062, h * (i + 1) / 3 - .002]], 8, { col }); tour(k, 'steel', [[h * .04, h], [h * .05, h + h * .05], [0, h + h * .07]], 8, { col }); }); }
/** Anse en fil d'acier contre une face +z, largeur w. */
export function anse(k, x, y, z, w = .12, o = {}) { const r = o.r ?? .006, d = o.d ?? .04; for (const s of [-1, 1]) vers(k, x + s * w / 2, y, z, 'z', () => tour(k, 'steel', [[r * 2.4, 0, .6], [r * 2.2, .004], [r, .006, .7]], 10, { col: o.col || ACIER })); tuyau(k, o.mat || 'steel', o.debout ? [[x, y - w / 2, z], [x, y - w / 2, z + d], [x, y + w / 2, z + d], [x, y + w / 2, z]] : [[x - w / 2, y, z], [x - w / 2, y - (o.tombe ?? 0), z + d], [x + w / 2, y - (o.tombe ?? 0), z + d], [x + w / 2, y, z]], r, 8, { coude: d * .7, col: o.col || ACIER }); }
/** Massif de béton aux arêtes ébréchées : mêmes cotes qu'une boîte, le chanfrein varie le long des arêtes et des éclats montrent le granulat. */
export function massif(k, x, y0, z, sx, sy, sz, o = {}) {
  const go = () => { const r = o.r ?? graine(k, 5), mat = o.mat || 'concrete', B = k.bucket(mat), h = [sx / 2, sy / 2, sz / 2], c0 = Math.min(o.c ?? .018, h[0] * .4, h[1] * .4, h[2] * .4), pas = o.pas ?? .16, us = .5 + k.decay, col = o.col, g = o.g ?? .74;
    const nx = clamp(Math.round(sx / pas), 1, 14), nz = clamp(Math.round(sz / pas), 1, 14), dx = [], dz = []; const cas = () => c0 * (.7 + .6 * r() + (r() < .13 * us ? 1.2 + r() * 1.6 : 0)), T = []; // contour du dessus : deux anneaux, le bord bas du chanfrein puis le bord haut
    for (let i = 0; i < nx; i++) T.push([-h[0] + sx * i / nx, -h[2], 0, -1]); for (let i = 0; i < nz; i++) T.push([h[0], -h[2] + sz * i / nz, 1, 0]); for (let i = 0; i < nx; i++) T.push([h[0] - sx * i / nx, h[2], 0, 1]); for (let i = 0; i < nz; i++) T.push([-h[0], h[2] - sz * i / nz, -1, 0]); void dx; void dz;
    const n = T.length, E = T.map(() => [cas(), cas()]), Y = h[1], b = -h[1]; const coin = i => i === 0 || i === nx || i === nx + nz || i === 2 * nx + nz, haut = T.map((p, i) => { const e = E[i][0], q = coin(i) ? [Math.sign(p[0]), Math.sign(p[1])] : [p[2], p[3]]; return [p[0] - q[0] * e, p[1] - q[1] * e]; }), basA = E.map(e => Y - e[1]), rc = c0 * .8;
    const lisse = T.map((p, i) => coin(i) ? [p[0] - Math.sign(p[0]) * rc * .5, p[1] - Math.sign(p[1]) * rc * .5] : [p[0], p[1]]);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, f = T[i], N = [f[2], 0, f[3]], A = lisse[i], D = lisse[j]; // flanc
      const v = [[A[0], b, A[1], N, g], [D[0], b, D[1], N, g], [D[0], basA[j], D[1], N, 1], [A[0], basA[i], A[1], N, 1]].map(q => k.vert(B, q[0], q[1], q[2], ...q[3], col, q[4])); k.tri(B, v[1], v[0], v[3]); k.tri(B, v[1], v[3], v[2]);
      const M = [f[2] * .7, .72, f[3] * .7], w = [k.vert(B, A[0], basA[i], A[1], f[2], .15, f[3], col, .97), k.vert(B, D[0], basA[j], D[1], f[2], .15, f[3], col, .97), k.vert(B, haut[j][0], Y, haut[j][1], M[0] * .3, 1, M[2] * .3, col, 1.06), k.vert(B, haut[i][0], Y, haut[i][1], M[0] * .3, 1, M[2] * .3, col, 1.06)]; k.tri(B, w[1], w[0], w[3]); k.tri(B, w[1], w[3], w[2]); }
    const m = k.vert(B, 0, Y, 0, 0, 1, 0, col, 1), C = haut.map(p => k.vert(B, p[0], Y, p[1], 0, 1, 0, col, 1)); for (let i = 0; i < n; i++) k.tri(B, m, C[(i + 1) % n], C[i]);
    for (let i = 0, q = Math.round((sx + sz) * 1.4 * us); i < q; i++) { const j = r() * n | 0; if (coin(j)) continue; const p = T[j], e = .015 + .035 * r(); eclat(k, [p[0] + p[2] * .0015, Y - E[j][1] - e * .4, p[1] + p[3] * .0015], [p[2], 0, p[3]], [-p[3], 0, p[2]], e * 1.4, e * .6, r, 'rubble', [.86, .84, .8]); }
    if (o.surf) k.cbox(o.surf, 0, b, 0, sx, sy, sz); };
  k.at(x, y0 + sy / 2, z, o.ry || 0, go, o.rx || 0, o.rz || 0); return k;
}
const LAMES = [.876, .707, .543, .381, .211, .042]; // milieu de chaque lame dans la texture
/** Planche au fil du bois : le veinage suit la longueur, une seule lame de la texture par planche. Mêmes arguments que k.box ; q : hasard. */
export function planche(k, x, y0, z, sx, sy, sz, o = {}, q = Math.random) {
  const B = k.bucket('wood'), s = B.u.n, S = [sx, sy, sz], L = S.indexOf(Math.max(sx, sy, sz)), T = S.indexOf(Math.min(sx, sy, sz)), W = T === L ? (L + 1) % 3 : 3 - L - T, l = LAMES[q() * LAMES.length | 0], u0 = q() * 3, d = Math.min(S[W] / 1.6, .112), c = l + (q() - .5) * (.112 - d), sens = q() < .5 ? -1 : 1; k.box('wood', x, y0, z, sx, sy, sz, { c: Math.min(.003, S[T] * .2), ...o });
  for (let i = 0; i < 24; i++) { const a = i >> 3, m = i & 7, e = [m & 1 ? .5 : -.5, m & 2 ? .5 : -.5, m & 4 ? .5 : -.5]; B.u.a[s + i * 2] = u0 + (a === L ? e[T] * S[T] / 1.6 : e[L] * S[L] / 1.6 * sens); B.u.a[s + i * 2 + 1] = c + (a === W ? e[T] * Math.min(.05, S[T] / 1.6) : e[W] * d); }
}
/** Caisse de bois vraie : planches séparées, montants d'angle, traverses, pointes, poignées de corde. Centre x, z ; pied y0. o : { s, W, col, corde } */
export function caisse(k, x, y0, z, W, h, D, o = {}) {
  k.at(x, y0, z, 0, () => { const q = graine(k, Math.round(W * 100)), col = o.col || [.98, .93, .86], cc = [.75, .68, .6], t = .022, teinte = (c, a = .13) => { const g = 1 - a + 2 * a * q(); return c.map(v => v * g); }, e = Math.min(.09, W * .14, h * .2);
    k.box('dark', 0, t, 0, W - t * 2.4, h - t * 2, D - t * 2.4, { col: [.5, .45, .4] }); const n = Math.max(2, Math.round(h / .17)), H = h / n;
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const dy = i * H + .003, hh = H - .006; planche(k, (q() - .5) * .006, dy, s * (D / 2 - t / 2), W - .004, hh, t, { c: 0, col: teinte(col), g: i ? .85 : .7 }, q); planche(k, s * (W / 2 - t / 2), dy, (q() - .5) * .006, t, hh, D - t * 2, { c: 0, col: teinte(col), g: i ? .85 : .7 }, q); }
    const m = Math.max(2, Math.round(D / .17)), M = D / m; for (let i = 0; i < m; i++) planche(k, 0, h - t, -D / 2 + (i + .5) * M, W - .004, t, M - .006, { col: teinte(col) }, q);
    const c = (px, pz, sx, sz, yy = 0, hh = h) => planche(k, px, yy, pz, sx, hh, sz, { col: teinte(cc), g: .8 }, q), p = .024, clou = (px, py, pz, ax) => vers(k, px, py, pz, ax, () => { const B = k.bucket('steel'), g = [.4, .34, .3], C = k.vert(B, 0, .0018, 0, 0, 1, 0, g), v = []; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; v.push(k.vert(B, Math.cos(a) * .005, .0005, -Math.sin(a) * .005, Math.cos(a) * .6, .8, -Math.sin(a) * .6, g)); } for (let i = 0; i < 6; i++) k.tri(B, C, v[i], v[(i + 1) % 6]); });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { c(a * (W / 2 - e / 2 + p), b * (D / 2 + p / 2), e, p); c(a * (W / 2 + p / 2), b * (D / 2 - e / 2), p, e); for (let i = 0; i < n; i++) { const y = (i + .5) * H; clou(a * (W / 2 - e * .3), y + .02, b * (D / 2 + p), b > 0 ? 'z' : '-z'); clou(a * (W / 2 + p), y, b * (D / 2 - e * .5), a > 0 ? 'x' : '-x'); } }
    for (const b of [-1, 1]) for (const yy of [.002, h - e - .002]) { planche(k, 0, yy, b * (D / 2 + p / 2), W - e * 2 + p * 2, e, p, { col: teinte(cc), g: yy > .1 ? 1 : .7 }, q); planche(k, b * (W / 2 + p / 2), yy, 0, p, e, D - e * 2, { col: teinte(cc), g: yy > .1 ? 1 : .7 }, q); for (let i = 1; i < 4; i++) { clou((i / 4 - .5) * (W - e * 2), yy + e / 2, b * (D / 2 + p), b > 0 ? 'z' : '-z'); clou(b * (W / 2 + p), yy + e / 2, (i / 4 - .5) * (D - e * 2), b > 0 ? 'x' : '-x'); } }
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const yy of [0, h - .05]) { k.box('steel', a * (W / 2 + p - .02), yy, b * (D / 2 + p + .001), .046, .05, .003, { col: [.42, .38, .34] }); k.box('steel', a * (W / 2 + p + .001), yy, b * (D / 2 + p - .02), .003, .05, .046, { col: [.42, .38, .34] }); }
    if (o.corde !== 0 && h > .35 && D > .4) for (const a of [-1, 1]) { const X = a * (W / 2 + .004), y = h * .66; for (const s of [-1, 1]) vers(k, X + a * .0, y, s * .11, a > 0 ? 'x' : '-x', () => tour(k, 'dark', [[.02, .001], [0, .0012]], 10)); corde(k, [[X - a * .02, y, -.11], [X + a * .02, y - .01, -.11], [X + a * .035, y - .09, -.06], [X + a * .035, y - .1, .06], [X + a * .02, y - .01, .11], [X - a * .02, y, .11]], .0095, { coude: .04, max: 34 }); }
  }, 0, 0);
}
/** Repère dont l'axe y suit la direction d (quelconque). */
export const selon = (k, p, d, f) => { const l = Math.hypot(...d) || 1; return k.at(p[0], p[1], p[2], Math.atan2(d[0], d[2]), f, Math.acos(clamp(d[1] / l, -1, 1))); };

/** Bloc de béton banché de toute taille : arêtes verticales et du dessus ébréchées, plus de dégradé au pied. Mêmes arguments et même boîte de choc que k.box('concrete', …) ; au-delà de 11 m, ou s'il porte un dessus d'une autre matière, il reste une boîte. */
export function bloc(k, x, y0, z, sx, sy, sz, o = {}) {
  if (o.top || Math.max(sx, sy, sz) > 11 || Math.min(sx, sz) < .24 || sy < .1) return k.box('concrete', x, y0, z, sx, sy, sz, o);
  k.at(x, y0 + sy / 2, z, o.ry || 0, () => { const r = graine(k, 9), B = k.bucket('concrete'), h = [sx / 2, sy / 2, sz / 2], c = Math.min(Math.max(.012, (o.c ?? .02) * .5), .03, h[0] * .3, h[1] * .4, h[2] * .3), us = .4 + k.decay, col = o.col, g = o.g ?? .8, uo = k.uo, vo = k.vo; if (o.uo !== undefined) { k.uo = o.uo; k.vo = o.vo || 0; }
    const ny = clamp(Math.round(sy / .85), 1, 5), nx = clamp(Math.round(sx / .5), 1, 8), nz = clamp(Math.round(sz / .5), 1, 8), e = q => c * (.7 + .6 * r() + (r() < .16 * us ? q * (.8 + 1.8 * r()) : 0)), Y = Array.from({ length: ny + 1 }, (_, j) => -h[1] + sy * j / ny), bande = Math.min(.07, sy * .3); Y[ny] = h[1] - bande;
    const C = Array.from({ length: 4 }, () => Y.map((_, j) => j && j < ny ? e(1) : c)), sg = [[-1, -1], [1, -1], [1, 1], [-1, 1]], om = j => Y[j] < -h[1] + .001 ? g : 1, T = [];
    const V = (p, n, sh) => k.vert(B, p[0], p[1], p[2], n[0], n[1], n[2], col, sh), quad = (a, b, d, f) => { k.tri(B, a, b, d); k.tri(B, a, d, f); };
    for (let i = 0; i < 4; i++) { const A = sg[i], D = sg[(i + 1) % 4], N = i === 0 ? [0, 0, -1] : i === 1 ? [1, 0, 0] : i === 2 ? [0, 0, 1] : [-1, 0, 0], d = [D[0] - A[0], 0, D[1] - A[1]].map(v => v / 2), m = i % 2 ? nz : nx, L = i % 2 ? sz : sx, ci = C[i], cn = C[(i + 1) % 4], P = (s, y) => [N[0] * h[0] + d[0] * s, y, N[2] * h[2] + d[2] * s], a = L / 2;
      for (let j = 0; j < ny; j++) quad(V(P(a - cn[j], Y[j]), N, om(j)), V(P(-a + ci[j], Y[j]), N, om(j)), V(P(-a + ci[j + 1], Y[j + 1]), N, 1), V(P(a - cn[j + 1], Y[j + 1]), N, 1)); // flanc
      const K = d.map((v, q) => (v + N[q]) * .7071); for (let j = 0; j < ny; j++) { const M = i % 2 ? [0, 1, 0] : 0, N2 = [d[0], 0, d[2]]; void M; quad(V([D[0] * h[0] - (N2[0] ? 0 : D[0] * cn[j]), Y[j], D[1] * h[2] - (N2[2] ? 0 : D[1] * cn[j])], K, om(j)), V(P(a - cn[j], Y[j]), K, om(j)), V(P(a - cn[j + 1], Y[j + 1]), K, 1.04), V([D[0] * h[0] - (N2[0] ? 0 : D[0] * cn[j + 1]), Y[j + 1], D[1] * h[2] - (N2[2] ? 0 : D[1] * cn[j + 1])], K, 1.04)); } // arête verticale
      for (let q = 0; q <= m; q++) { const s = q === 0 ? -a + c : q === m ? a - c : -a + L * q / m, bout = q === 0 || q === m; T.push({ p: P(s, 0), N, v: bout ? c : e(1), w: bout ? c : e(1), bout }); } }
    // bande du haut et chanfrein : un point tous les 50 cm, chacun mordu à sa façon
    const n = T.length, R = T.map(t => [t.p[0] - t.N[0] * t.w, h[1], t.p[2] - t.N[2] * t.w]), bas = T.map(t => [t.p[0], h[1] - t.v, t.p[2]]);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, t = T[i], u = T[j], coin = t.N !== u.N, N = coin ? [(t.N[0] + u.N[0]) * .7, 0, (t.N[2] + u.N[2]) * .7] : t.N, M = [N[0] * .5, .8, N[2] * .5]; quad(V([u.p[0], Y[ny], u.p[2]], N, 1), V([t.p[0], Y[ny], t.p[2]], N, 1), V(bas[i], N, 1), V(bas[j], N, 1)); quad(V(bas[j], M, 1.05), V(bas[i], M, 1.05), V(R[i], M, 1.06), V(R[j], M, 1.06)); }
    const O = V([0, h[1], 0], [0, 1, 0], 1), W = R.map(p => V(p, [0, 1, 0], 1)); for (let i = 0; i < n; i++) k.tri(B, O, W[(i + 1) % n], W[i]);
    const S = V([0, -h[1], 0], [0, -1, 0], g), Q = T.map(t => V([t.p[0], -h[1], t.p[2]], [0, -1, 0], g)); if (sy < 1 || y0 > 1.5) for (let i = 0; i < n; i++) k.tri(B, S, Q[i], Q[(i + 1) % n]);
    k.uo = uo; k.vo = vo; if (o.surf) k.cbox(o.surf, 0, -h[1], 0, sx, sy, sz); }, o.rx || 0, o.rz || 0); return k;
}
/** Conduite peinte le long d'un mur : tube rond, colliers boulonnés tous les pas mètres, bride au départ. vers1 : direction du mur, pour les pattes. */
export function conduite(k, P, R, o = {}) {
  const col = o.col || [.5, .5, .5], seg = o.seg ?? (R > .1 ? 12 : 9), mur = o.mur; gaine(k, 'laque', P, R, seg, { col });
  let L = 0; const pas = o.pas ?? 1.9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); for (let d = pas * .5 - L % pas; d < l; d += pas) { if (d < 0) continue; const p = a.map((v, q) => v + (b[q] - v) * d / l); selon(k, p, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], () => tour(k, 'steel', [[R + .001, -.02, .5], [R + .009, -.019], [R + .009, .019], [R + .001, .02, .5]], seg, { col: SOMBRE.map(v => v * 1.6) })); if (mur) { const m = mur(p); k.beam('steel', p, m, .034, .012, { col: SOMBRE }); } } L += l; }
  if (o.bride !== 0) { const a = P[0], b = P[1], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), p = a.map((v, q) => v + (b[q] - v) * Math.min(.5, .35 / d)); selon(k, p, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], () => bride(k, R, 0, { seg: 16, n: 6, simple: 1, soude: 0, l: .045, col: col.map(v => v * .8) })); }
}
/** Bollard de quai en fonte à double tête, scellé par quatre goujons ; un tour de cordage usé si o.corde. */
export function bollard(k, x, y, z, o = {}) {
  k.at(x, y, z, o.ry || 0, () => { const col = o.col || [.1, .1, .105], R = graine(k, 3);
    k.box('steel', 0, 0, 0, .62, .05, .5, { c: .012, col }); for (const a of [-1, 1]) for (const b of [-1, 1]) boulon(k, a * .25, .05, b * .19, .022, 'y', { rondelle: 1, tige: .03 });
    tour(k, 'laque', [[.25, .045, .5], [.235, .07], [.19, .1], [.165, .15], [.155, .3], [.165, .42], [.2, .47], [.262, .5], [.285, .535], [.28, .57], [.24, .6], [.13, .625], [0, .632]], 26, { col, vif: .3, bosse: (a, h) => (Math.sin(a * 3 + h * 9) + Math.sin(a * 7)) * .0014 }); for (const s of [-1, 1]) vers(k, s * .14, .4, 0, s > 0 ? 'x' : '-x', () => tour(k, 'steel', [[.052, 0], [.05, .16], [.07, .175], [.068, .2], [.05, .213], [0, .216]], 14, { col, vif: .3 }));
    // tête polie par les amarres
    tour(k, 'chrome', [[.2632, .5005], [.2862, .5355], [.2812, .5705]], 26, { col: [.34, .33, .31], vif: .3, a0: 2.2, a1: 4.4 });
    if (o.corde) { const P = [], n = 58, t = o.corde; for (let i = 0; i <= n; i++) { const a = i / n * TAU * 3.4 + R(); P.push([Math.sin(a) * (.185 + .006 * Math.sin(i)), .14 + i / n * .19 + .008 * Math.sin(i * 1.7), Math.cos(a) * (.185 + .006 * Math.sin(i))]); } P.push([.3, .2, .34], [.5, .035, .5]); for (let i = 1; i <= 46; i++) { const a = i / 46 * TAU * 2.7, q = .34 - i / 46 * .16; P.push([.62 + Math.sin(a) * q, .03 + (i > 17 ? .036 : 0) + (i > 34 ? .034 : 0) + R() * .008, .78 - Math.cos(a) * q]); } corde(k, P, t === true ? .021 : t, { max: 300 }); } });
}
/** Défense d'accostage : boudin de caoutchouc usé, pendu au quai par deux chaînes. */
export function defense(k, x, y0, z, h, R = .22) {
  k.at(x, y0, z, 0, () => { const P = [[.05, .02, .5], [R - .03, 0, .6], [R, .04]], n = Math.max(3, Math.round(h / .3)), pas = (h - .08) / n, q = graine(k, 3), pl = q() * TAU; for (let i = 1; i < n; i++) { const y = .04 + i * pas; P.push([R, y - .02], [R - .016, y - .009, .45], [R - .016, y + .009, .45], [R, y + .02]); } P.push([R, h - .04], [R - .03, h], [.05, h - .02, .5]);
    tour(k, 'gomme', P, 28, { col: [.055, .055, .06], bosse: (a, y) => .004 * Math.sin(y * 9 + a) - .022 * Math.max(0, Math.cos(a - pl)) ** 6 }); /* flanc usé par les coques */ for (let i = 0; i < 9; i++) { const a = pl + (q() - .5) * .9, y = .1 + q() * (h - .2), r = R + .003 - .022 * Math.max(0, Math.cos(a - pl)) ** 6; eclat(k, [Math.sin(a) * r, y, -Math.cos(a) * r], [Math.sin(a), 0, -Math.cos(a)], [Math.cos(a), 0, Math.sin(a)], .03 + .05 * q(), .006 + .01 * q(), q, 'gomme', [.16, .155, .15]); }
    for (const s of [-1, 1]) k.at(s * R * .5, h - .012, -.02, 0, () => { tour(k, 'steel', [[.045, 0, .6], [.045, .012], [.03, .016]], 14, { col: [.34, .27, .22] }); gaine(k, 'steel', Array.from({ length: 11 }, (_, j) => { const a = j / 10 * Math.PI; return [Math.cos(a) * .026, .012 + Math.sin(a) * .045, 0]; }), .009, 7, { col: [.42, .33, .27] }); });
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.at(s * R * .5, h + .015 + i * .052, -.03 - i * .018, i % 2 ? 1.5708 : 0, () => gaine(k, 'steel', Array.from({ length: 11 }, (_, j) => { const a = j / 10 * TAU; return [Math.cos(a) * .018, Math.sin(a) * .035, 0]; }), .0065, 5, { ferme: 1, col: [.42, .33, .27] })); });
}
/** Pieu de bois battu : fût un peu tors et fendu, tête cerclée, éclatée sous le mouton. */
export function pieu(k, x, y0, z, R, h, o = {}) {
  k.at(x, y0, z, 0, () => { const r = graine(k, 5), p = r() * 6, m = Math.max(2, Math.min(9, Math.round(h / .5))), P = []; for (let j = 0; j <= m; j++) P.push([R * (1 + .06 * Math.sin(j * 1.9 + p)), h * j / m - (j === m ? .025 : 0), j ? 1 : .7]); P.push([R * .9, h], [0, h - .012, .8]);
    tour(k, 'bark', P, 14, { bosse: (a, y) => R * (.035 * Math.sin(a * 5 + y * .6 + p) + .02 * Math.sin(a * 11 + p)), vif: .4, col: [.8, .74, .68] }); if (o.tete) tour(k, 'steel', [[R * 1.05, h - .17, .5], [R * 1.12, h - .165], [R * 1.12, h - .085], [R * 1.05, h - .08, .6]], 16, { col: [.4, .32, .27] }); }); if (o.surf) k.cyl(null, x, y0, z, R, h, { seg: 8, surf: o.surf });
}

/** Sac de sable : toile gonflée, tassée sur ce qui la porte, oreilles cousues aux deux bouts. Mêmes cotes et mêmes angles que la boîte qu'il remplace. */
export function sac(k, x, y0, z, L, h, l, o = {}, q = 0) {
  k.at(x, y0 + h / 2, z, o.ry || 0, () => { const B = k.bucket('sack'), S = [[-.5, .14, .3], [-.485, .42, .56], [-.435, .71, .81], [-.30, .95, .97], [-.02, 1.02, 1.02], [.27, .96, .98], [.425, .73, .82], [.485, .42, .56], [.5, .14, .3]], n = 10, fin = S.length - 1, a0 = Math.sin(q * 7) * .06; let av = null;
    S.forEach(([t, H, W], j) => { const row = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), pc = Math.sign(c) * Math.abs(c) ** .72, ps = Math.sign(s) * Math.abs(s) ** (s < 0 ? .55 : .8), pli = 1 + .03 * Math.sin(a * 3 + t * 9 + q * 5) + .022 * Math.sin(a * 7 - t * 17 + q * 3) * Math.min(1, Math.abs(t) * 3), y = ps * h / 2 * H * pli - (j === 0 || j === fin ? h * .08 : 0) + a0 * h * t, zz = pc * l / 2 * W * pli; row.push(k.vert(B, t * L, y, zz, Math.sign(t) * (Math.abs(t) > .48 ? 2 : Math.abs(t) > .4 ? .8 : Math.abs(t) * .4), s, c * .8, o.col, .58 + .42 * Math.min(1, Math.max(0, s + .75)) - (Math.abs(t) > .4 ? .12 : 0), (t * L + q) / .9, i / n * (l + h) * 2 / .9)); } if (av) for (let i = 0; i < n; i++) { k.tri(B, av[i], row[i], row[i + 1]); k.tri(B, av[i], row[i + 1], av[i + 1]); } av = row; });
    for (const e of [-1, 1]) { const X = e * L * .5, y = -h * .08 + a0 * h * e * .5, W = l * .23, N = [0, .9, .3], cc = (o.col || [1, 1, 1]).map(v => v * .86), v = [[X - e * .02, y, -W], [X - e * .02, y, W], [X + e * .035, y - .012, W * 1.05], [X + e * .035, y - .012, -W * 1.05]].map(P => k.vert(B, ...P, ...N, cc)); if (e > 0) { k.tri(B, v[0], v[1], v[2]); k.tri(B, v[0], v[2], v[3]); } else { k.tri(B, v[1], v[0], v[3]); k.tri(B, v[1], v[3], v[2]); } } }, o.rx || 0, o.rz || 0);
}
/** Panneau de toile bombé entre les fils d'un gabion : face large de w, haute de h, tournée vers sz (±z). */
export function bombe(k, x, y, z, w, h, sz, o = {}) {
  const B = k.bucket('sack'), n = 8, m = Math.max(4, Math.round(h / .144)), b = o.b ?? .035, r = o.r, I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / m, cu = Math.abs(Math.sin(u * Math.PI * 4)), cv = Math.abs(Math.sin(v * m / 2 * Math.PI)), e = b * (.35 + .65 * cu) * (.35 + .65 * cv) * (i % n && j % m ? 1 : .2) * (r ? .7 + .6 * r() : 1); I.push(k.vert(B, x + (u - .5) * w, y + v * h, z + sz * e, Math.cos(u * Math.PI * 4) * .55 * (Math.sin(u * Math.PI * 4) < 0 ? 1 : -1) * -1, -Math.cos(v * m / 2 * Math.PI) * .45 * (Math.sin(v * m / 2 * Math.PI) < 0 ? -1 : 1), sz, o.col, .74 + .26 * cu * cv)); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = I[j * (n + 1) + i], c = I[j * (n + 1) + i + 1], d = I[(j + 1) * (n + 1) + i], e = I[(j + 1) * (n + 1) + i + 1]; if (sz > 0) { k.tri(B, a, c, e); k.tri(B, a, e, d); } else { k.tri(B, c, a, d); k.tri(B, c, d, e); } }
}

/** Poteau en H laminé à la place d'une boîte pleine : ailes, âme, platine boulonnée, goussets et raidisseurs. Mêmes cotes, même boîte de choc ; les ailes regardent ±z (o.x : ±x). */
export function profilH(k, x, y0, z, sx, h, sz, o = {}) {
  if (o.x) return k.at(x, y0, z, Math.PI / 2, () => profilH(k, 0, 0, 0, sz, h, sx, { ...o, x: 0 })); const col = o.col, t = Math.max(.014, sz * .055), W = sx, clair = col.map(v => v * 1.18);
  for (const s of [-1, 1]) k.box('steel', x, y0, z + s * (sz / 2 - t / 2), W, h, t, { col, g: .75 }); k.box('steel', x, y0, z, t * .8, h, sz - t * 2, { col, g: .7 });
  const pl = [W + .16, sz + .16]; k.box('steel', x, y0, z, pl[0], .025, pl[1], { c: .004, col }); for (const a of [-1, 1]) for (const b of [-1, 1]) boulon(k, x + a * (pl[0] / 2 - .045), y0 + .025, z + b * (pl[1] / 2 - .045), .02, 'y', { rondelle: 1, tige: .035, col: clair });
  for (let y = 1.6; y < h - .4; y += 2.1) for (const s of [-1, 1]) k.box('steel', x + s * W * .27, y0 + y, z, W * .42, .012, sz - t * 2, { col: clair });
  if (o.surf) k.cbox(o.surf, x, y0, z, sx, h, sz);
}
