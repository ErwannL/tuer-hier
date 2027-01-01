// Mobilier urbain : terrasses de café, kiosque, colonne d'affiches, abris de tram, bancs, vélos, voitures garées, tramway, arbres d'alignement.
import { poser as vrai } from '../../level/objets-ph.js';
import * as THREE from 'three';
import { TAU, rng, cassant, clamp } from '../../level/builder.js';
import { C, cable } from '../../level/parts.js';
import { garee } from '../../level/props/autos.js';
import { veloFixe } from '../../level/props/bateaux.js';
import { TRAM, tram } from './tram.js';

import { PLANCHE } from './planche.js';
import { pinceau } from './vitrines.js';
import { moulure, panneau } from './immeuble.js';
import { sansOmbre, tour, courbe, latte, boulon, enseigne, lueur, balustrade, NOIR, FONTE, CHAUD, SODIUM, BLANC, T0, sol, trottoir, lerp } from './outils.js';

const ROTIN = [.62, .44, .24], CREME = [.78, .72, .58];
export const chaiseBistro = cassant('chaise', chaiseBistroNu);
/** Chaise de terrasse : rotin cintré, assise et dossier cannés de deux tons, ligatures, croisillon. */
function chaiseBistroNu(k, x, z, ry) {
  const g = Math.abs(Math.round(x * 31 + z * 57)) % 3, T = [[.07, .17, .12], [.34, .06, .05], [.08, .13, .24]][g], T2 = (i, j) => (i + j) % 2 ? T : CREME; k.at(x, 0, z, ry, () => { k.cbox('wood', 0, 0, 0, .42, .46, .42); k.cbox('wood', 0, .46, -.19, .42, .42, .05);
    const t = (P, r, n = 6) => k.tube('paint', P.length > 3 ? courbe(P) : P, r, Math.min(n, 5), { col: ROTIN }); for (const s of [-1, 1]) { t([[s * .215, 0, .2], [s * .19, .24, .185], [s * .175, .44, .165]], .0135); t([[s * .2, 0, -.24], [s * .185, .25, -.2], [s * .18, .46, -.175], [s * .19, .68, -.21], [s * .165, .85, -.25], [s * .08, .925, -.27], [0, .935, -.272]], .0135); sansOmbre(k, () => t([[s * .185, .3, .185], [s * .12, .4, .18], [0, .425, .178]], .008, 4)); }
    sansOmbre(k, () => { for (const P of [[[-.2, .15, .19], [.19, .17, -.21]], [[.2, .15, .19], [-.19, .17, -.21]]]) t(P, .007, 4); for (const [a, b] of [[.175, .165], [-.175, .165], [.18, -.175], [-.18, -.175]]) tour(k, 'paint', a, b, [[.017, .415], [.018, .44], [.017, .462]], 4, { col: CREME }); });
    const n = 10, Rk = q => (a => [Math.sin(a) * .2, Math.cos(a) * .185])(q * TAU / n), nn = 6; // assise : damier canné, légèrement creusée
    sansOmbre(k, () => { for (let i = 0; i < nn; i++) for (let j = 0; j < nn; j++) { const p = (u, v) => { const X = (u / nn - .5) * .37, Z = (v / nn - .5) * .35, e = 1 - .16 * (Math.abs(u / nn - .5) * 2) ** 3 * (Math.abs(v / nn - .5) * 2) ** 3; return [X * e, .474 - .014 * Math.cos((u / nn - .5) * 3) * Math.cos((v / nn - .5) * 3), Z * e]; }; k.quad('sack', p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j), { col: T2(i, j) }); } }, 'sack');
    k.quad('sack', [-.18, .455, -.17], [.18, .455, -.17], [.18, .455, .17], [-.18, .455, .17], { col: CREME.map(v => v * .6) }); k.tube('paint', Array.from({ length: n + 1 }, (_, i) => { const [a, b] = Rk(i); return [a, .465, b]; }), .013, 4, { col: ROTIN });
    sansOmbre(k, () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const p = (u, v) => { const a = (u / 4 - .5), h = .56 + v / 4 * .3; return [a * (.34 - .05 * v / 4), h, -.196 - .055 * (h - .56) / .3 - .03 * (1 - 4 * a * a)]; }, q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]; k.quad('sack', ...q, { col: T2(i, j) }); k.quad('sack', ...[q[1], q[0], q[3], q[2]].map(v => [v[0], v[1], v[2] - .006]), { col: T2(i, j).map(v => v * .75) }); } }, 'sack'); sansOmbre(k, () => { t([[-.18, .555, -.2], [0, .555, -.226], [.18, .555, -.2]], .009, 5); t([[-.163, .865, -.252], [0, .865, -.282], [.163, .865, -.252]], .009, 5); });
  });
}
/** Guéridon : trois pieds de fonte, fût mouluré, marbre cerclé de laiton. */
export function tableBistro(k, x, y, z, o = {}) {
  const r = k.r; k.at(x, y, z, r() * 6, () => {
    k.casse('table', () => {
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5, S = Math.sin(a), C = Math.cos(a); k.tube('paint', courbe([[S * .02, .15, C * .02], [S * .07, .13, C * .07], [S * .14, .05, C * .14], [S * .2, .025, C * .2], [S * .24, .012, C * .24]]), t => .021 - .007 * t, 5, { col: NOIR }); tour(k, 'paint', S * .24, C * .24, [[.02, 0], [.022, .012], [0, .024]], 5, { col: NOIR }); }
      tour(k, 'paint', 0, 0, [[.03, .1], [.042, .13], [.03, .17], [.024, .2], [.02, .3], [.032, .34], [.032, .37], [.019, .41], [.018, .6], [.03, .64], [.05, .66], [.16, .688], [.16, .7]], 9, { col: NOIR }); k.lathe('pierre', 0, 0, [[0, .7], [.335, .7]], 24, { col: [.95, .93, .9] }); k.lathe('steel', 0, 0, [[.335, .699], [.343, .703], [.343, .727], [.337, .732]], 24, { col: [.80, .58, .26] }); k.lathe('pierre', 0, 0, [[.337, .731], [0, .731]], 24, { col: [.95, .93, .9] });
      if (o.dresse) sansOmbre(k, () => { for (const s of [-.12, .13]) { const X = s, Z = s * .6, P = C.white; tour(k, 'paint', X, Z, [[.03, .732], [.062, .742], [.064, .745], [.03, .738], [0, .737]], 10, { col: P }); tour(k, 'paint', X, Z, [[.02, .738], [.03, .75], [.036, .775], [.037, .79], [.034, .79], [.031, .779]], 9, { col: P }); tour(k, 'paint', X, Z, [[.032, .778], [0, .778]], 9, { col: [.09, .045, .02] }); k.tube('paint', [[X + .034, .782, Z], [X + .055, .778, Z], [X + .053, .758, Z], [X + .031, .753, Z]], .004, 4, { col: P }); k.beam('steel', [X - .045, .745, Z + .03], [X + .01, .749, Z + .055], .009, .002, { col: C.light }); }
        tour(k, 'paint', -.05, .18, [[.036, .732], [.039, .737], [.039, .875], [.032, .915], [.016, .95], [.0145, 1.0], [.017, 1.004], [.017, 1.016], [.013, 1.02], [0, 1.02]], 9, { col: [.05, .13, .06] }); tour(k, 'paint', -.05, .18, [[.0396, .775], [.0396, .845]], 9, { col: [.80, .74, .58] }); tour(k, 'paint', .16, -.16, [[.045, .732], [.05, .737], [.05, .757], [.045, .757], [.042, .742], [0, .74]], 9, { col: [.72, .5, .08] }); });
      k.cbox('metal', 0, 0, 0, .55, .73, .55);
    }); const n = o.n ?? 2; for (let i = 0; i < n; i++) { const a = i * TAU / n + .4; chaiseBistro(k, Math.sin(a) * .62, Math.cos(a) * .62, a + Math.PI + r.s(.35)); }
  });
}
export const parasol = cassant('panneau', parasolNu, { tenue: 200, masse: 45, mat: 'tissu' });
/** Parasol de terrasse. Ouvert : toile tendue sur huit baleines, lambrequin festonné, chapeau d'aération ; fermé : plis serrés par une sangle. */
function parasolNu(k, x, y, z, col, ouvert = 1) {
  k.at(x, y, z, k.r() * 2, () => {
    const F = [.16, .17, .17], TOILE = 'sack', B = k.bucket(TOILE); tour(k, 'paint', 0, 0, [[.29, 0], [.29, .035], [.27, .06], [.1, .085], [.055, .1], [.05, .3], [.042, .31]], 20, { col: F }); for (let i = 0; i < 4; i++) k.at(Math.sin(i * TAU / 4) * .22, 0, Math.cos(i * TAU / 4) * .22, i * TAU / 4, () => tour(k, 'paint', 0, 0, [[.016, .06], [.016, .08], [0, .084]], 6, { col: C.dark })); k.at(.05, .24, 0, 0, () => tour(k, 'paint', 0, 0, [[.011, 0], [.011, .04], [.024, .045], [.024, .06], [0, .062]], 8, { col: F }), 0, -Math.PI / 2);
    k.cyl('wood', 0, .3, 0, .027, 2.46, { seg: 12, col: ROTIN, open: true }); tour(k, 'paint', 0, 0, [[.027, 2.76], [.045, 2.8], [.05, 2.83], [.03, 2.86], [.042, 2.9], [.03, 2.94], [0, 2.96]], 12, { col: ROTIN });
    if (!ouvert) { // pli : le rayon ondule, la sangle serre à 1,75 m
      const n = 48, H = [[1.02, .115, .5], [1.09, .125, .42], [1.25, .15, .34], [1.45, .152, .30], [1.63, .12, .26], [1.74, .083, .14], [1.80, .083, .14], [1.95, .108, .24], [2.3, .088, .22], [2.62, .058, .16], [2.8, .034, .06]], I = [], R = (r, a, q, h) => r * (1 + q * (Math.pow(Math.abs(Math.sin(a * 4 + .25 * Math.sin(h * 3))), .7) - .6) + .06 * Math.sin(a * 3 + h * 5));
      H.forEach(([h, r, q], i) => { for (let j = 0; j <= n; j++) { const a = j / n * TAU, e = .01, r0 = R(r, a, q, h), dr = (R(r, a + e, q, h) - r0) / e, up = H[Math.min(i + 1, H.length - 1)], dn = H[Math.max(i - 1, 0)], dy = (dn[1] - up[1]) / (up[0] - dn[0]), S = Math.sin(a), Co = Math.cos(a), creux = clamp(.55 + .6 * (r0 / r - .72)); I.push(k.vert(B, S * r0, h + (i ? 0 : .035 * Math.sin(a * 8)), Co * r0, S * r0 - Co * dr, dy * r0, Co * r0 + S * dr, col, creux, a * .6, h / 1.6)); } }); for (let i = 0; i + 1 < H.length; i++) for (let j = 0; j < n; j++) { const p = i * (n + 1) + j, q = p + n + 1; k.tri(B, I[p], I[p + 1], I[q + 1]); k.tri(B, I[p], I[q + 1], I[q]); }
      k.lathe(TOILE, 0, 0, [[.03, 1.1], [.1, 1.03]], 12, { col: col.map(v => v * .3) }); tour(k, 'paint', 0, 0, [[.088, 1.745], [.093, 1.75], [.093, 1.79], [.088, 1.795]], 16, { col: col.map(v => v * .5 + .01) }); k.tube('paint', [[.09, 1.77, .02], [.115, 1.7, .03], [.105, 1.58, .035]], .006, 4, { col: col.map(v => v * .5 + .01) }); return;
    }
    const n = 8, R = 1.55, m = 4, cr = [.86, .82, .74], p = (t, r, h) => [Math.sin(t) * r, h, Math.cos(t) * r], Y = (q, s) => 2.84 - .52 * Math.pow(q, 1.12) - .035 * Math.sin(Math.PI * s) * q; // la toile creuse entre deux baleines
    for (let i = 0; i < n; i++) { const a = i * TAU / n, b = (i + 1) * TAU / n, c = i % 2 ? cr : col, d = c.map(v => v * .6), P = (q, s) => { const A = p(a, R * q, 0), D = p(b, R * q, 0); return [lerp(A[0], D[0], s), Y(q, s), lerp(A[2], D[2], s)]; };
      for (let q = 0; q < 3; q++) for (let s = 0; s < 2; s++) { const q0 = q ? q / 3 : .05, q1 = (q + 1) / 3, V = [P(q1, s / 2), P(q1, (s + 1) / 2), P(q0, (s + 1) / 2), P(q0, s / 2)]; k.quad(TOILE, ...V, { col: c }); sansOmbre(k, () => k.quad(TOILE, ...[V[1], V[0], V[3], V[2]].map(v => [v[0], v[1] - .008, v[2]]), { col: d }), 'sack'); }
      const A = p(a, R, 0), D = p(b, R, 0), L = (s, h) => [lerp(A[0], D[0], s), h, lerp(A[2], D[2], s)]; for (let s = 0; s < m; s++) { const f = v => 2.13 - .055 * Math.sin(Math.PI * v), u = s / m, v = (s + 1) / m, q = [L(u, f(u)), L(v, f(v)), L(v, Y(1, v)), L(u, Y(1, u))]; k.quad(TOILE, ...q, { col: c, shade: [.92, .92, 1, 1] }); sansOmbre(k, () => k.quad(TOILE, q[1], q[0], q[3], q[2], { col: d }), 'sack'); }
      k.beam('wood', p(a, .05, 2.79), p(a, R - .01, 2.295), .017, .022, { col: ROTIN }); k.beam('wood', p(a, .04, 2.2), p(a, R * .5, 2.535), .013, .016, { col: ROTIN }); }
    tour(k, 'paint', 0, 0, [[.03, 2.17], [.055, 2.18], [.055, 2.22], [.03, 2.23]], 12, { col: C.dark }); k.lathe(TOILE, 0, 0, [[.24, 2.79], [.15, 2.86], [.03, 2.9]], 16, { col });
  });
}
/** Couvert pour les gardes : le lieu courant, en mètres du monde. */
const abriTir = k => { const e = k.M.elements; k.cover.push([e[12], e[13], e[14]]); };
/** Affiche galbée collée sur un cylindre. */
function galbe(k, nom, R, a, y, l, h, feu, n = 6) { const [x, t, w, m] = PLANCHE[nom], da = l / R, uv = (u, v) => [(x + 1 + u * (w - 2)) / 2048, 1 - (t + 1 + v * (m - 2)) / 1024], p = (u, v) => { const b = a + (u - .5) * da; return [Math.sin(b) * R, y + (v - .5) * h, Math.cos(b) * R]; }, N = u => { const b = a + (u - .5) * da; return [Math.sin(b), 0, Math.cos(b)]; }; for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n; k.quad('enseigne', p(u, 0), p(v, 0), p(v, 1), p(u, 1), { col: [1, 1, 1, feu], n: [N(u), N(v), N(v), N(u)], uv: [uv(u, 1), uv(v, 1), uv(v, 0), uv(u, 0)] }); } }
export const colonne = cassant('kiosque', colonneNu, { tenue: 9000, masse: 900, mode: 'tombe' });
/** Colonne d'affiches : socle et corniche de fonte moulurée, affiches galbées sous joncs, dôme à écailles, fleuron. */
function colonneNu(k, x, y, z) {
  k.at(x, y, z, k.r() * 3, () => {
    abriTir(k); const n = 24, F = FONTE, F2 = FONTE.map(v => v * 1.5); k.lathe('pierre', 0, 0, [[.9, -.05], [.9, .07], [.88, .09], [.8, .09]], n, { col: [.62, .6, .55] }); tour(k, 'paint', 0, 0, [[.86, .09], [.86, .2], [.84, .23], [.8, .25], [.785, .3], [.785, .5], [.8, .53], [.81, .56], [.795, .59], [.74, .62], [.72, .64]], n, { col: F }); for (let i = 0; i < 12; i++) k.at(0, 0, 0, (i + .5) * TAU / 12, () => k.box('paint', 0, .31, .785, .3, .17, .012, { c: .005, col: F2 }));
    tour(k, 'paint', 0, 0, [[.7, .6], [.7, 2.86]], n, { col: [.34, .33, .28] }); sansOmbre(k, () => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; galbe(k, ['aff1', 'aff2', 'aff3', 'aff4', 'avis', 'aff2'][i], .706, a, 1.72, .69, 1.62, .12); k.at(0, 0, 0, a + TAU / 12, () => { k.box('paint', 0, .64, .705, .032, 2.2, .022, { c: .006, col: F }); for (const h of [.8, 2.62]) k.at(0, h, .716, 0, () => boulon(k, 0, 0, 0, .012, F2), Math.PI / 2); }); }
    tour(k, 'paint', 0, 0, [[.71, 2.82], [.75, 2.84], [.75, 2.88], [.72, 2.9], [.72, 3.0], [.76, 3.03], [.8, 3.05], [.9, 3.08], [.95, 3.1], [.96, 3.13], [.94, 3.16], [.9, 3.17]], n, { col: F }); for (let i = 0; i < 24; i++) k.at(0, 0, 0, i * TAU / 24, () => k.box('paint', 0, 2.915, .735, .06, .075, .03, { c: .008, col: F2 })); for (let i = 0; i < 12; i++) k.at(Math.sin(i * TAU / 12) * .9, 3.17, Math.cos(i * TAU / 12) * .9, i * TAU / 12, () => tour(k, 'paint', 0, 0, [[.05, 0], [.055, .03], [.03, .07], [.035, .09], [0, .15]], 6, { col: F2 })); });
    const D = [[.84, 3.17], [.8, 3.27], [.71, 3.4], [.59, 3.53], [.46, 3.66], [.34, 3.8], [.26, 3.92]]; for (let i = 0; i + 1 < D.length; i++) tour(k, 'paint', 0, 0, [[D[i][0] + .012, D[i][1] - .012], [D[i + 1][0], D[i + 1][1]]], 24, { col: F.map(v => v * (1.1 + .25 * (i % 2))) }); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; k.tube('paint', D.map(([r, h]) => [Math.sin(a) * (r + .008), h, Math.cos(a) * (r + .008)]), .014, 4, { col: F2 }); }
    tour(k, 'paint', 0, 0, [[.27, 3.92], [.3, 3.94], [.3, 3.97], [.2, 4.0], [.12, 4.06], [.09, 4.12], [.13, 4.18], [.12, 4.24], [.05, 4.3], [.03, 4.36], [.045, 4.39], [.02, 4.43], [0, 4.5]], 16, { col: F }); k.cbox('metal', 0, 0, 0, 1.35, 3.6, 1.35);
  });
}
/** Kiosque à journaux octogonal : soubassement à panneaux, présentoirs garnis derrière les glaces, frise, marquise de fonte, toit de zinc à écailles. */
export const kiosque = cassant('kiosque', kiosqueNu, { tenue: 9000, masse: 1100 });
function kiosqueNu(k, x, y, z, ry = 0) {
  for (let i = 0; i < 24; i++) k.r(); // mêmes tirages qu'avant
  k.at(x, y, z, ry, () => {
    const R = 1.5, n = 8, V = [.045, .10, .075], V2 = V.map(v => v * 1.7), OR = [.62, .44, .16], P = i => [Math.sin((i + .5) * TAU / n) * R, Math.cos((i + .5) * TAU / n) * R], J = ['aff1', 'avis', 'aff3', 'plan', 'aff2', 'menu', 'aff4', 'avis', 'aff1', 'aff3']; let q = 0;
    const E = pinceau(k, Array.from({ length: 4 }, (_, i) => [Math.sin(i * TAU / 4) * .85, 2.28, Math.cos(i * TAU / 4) * .85, .8]), .1, [1, .86, .64]);
    k.lathe('dark', 0, 0, [[1.3, .02], [1.3, .85], [0, .86]], n, { a0: 22.5, a1: 382.5 }); sansOmbre(k, () => { for (let i = 0; i < n; i++) { const [a, b] = P(i - 1), [c, d] = P(i), L = Math.hypot(c - a, d - b), l = L / 2; k.at((a + c) / 2, 0, (b + d) / 2, i * TAU / n, () => {
      moulure(k, 'paint', -l, l, [[.05, 0], [.05, .1], [.03, .13], [0, .15]], V); k.quad('paint', [-l, .15, 0], [l, .15, 0], [l, .86, 0], [-l, .86, 0], { col: V }); panneau(k, -l + .09, -.02, .2, .82, .004, V); panneau(k, .02, l - .09, .2, .82, .004, V); moulure(k, 'paint', -l, l, [[0, .86], [.05, .88], [.07, .9], [.07, .93], [.05, .945], [-.1, .955]], V2); if (i % 2) { k.box('paint', 0, .9, .16, L - .06, .035, .24, { c: .01, col: V2 }); for (const s of [-.38, .38]) k.tube('paint', [[s, .66, .01], [s, .7, .12], [s, .88, .24]], .012, 5, { col: V }); }
      // intérieur : trois gradins de journaux, un fil de magazines pincés
      for (let e = 0; e < 3; e++) { const h = 1.0 + e * .33, zz = -.12 - e * .13; E.b(0, h - .02, zz - .05, L - .08, .016, .12, [.30, .18, .09], 'ah'); for (let j = 0; j < 4; j++) { const X = (j - 1.5) * .245; if ((q * 7 + e * 3) % 11 === 5) { q++; continue; } E.im(J[q++ * 3 % 10], X, h + .145, zz - .02, .2, .28, { rx: -.22, col: [1.25, 1.25, 1.2] }); } } E.f([[-l + .06, 2.2, -.09], [l - .06, 2.2, -.09]], .003, 3, [.1, .1, .1]); for (let j = 0; j < 5; j++) { const X = (j - 2) * .2; E.im(J[q++ * 3 % 10], X, 2.075, -.085, .15, .21, { rz: .05 * Math.sin(q * 3), col: [1.25, 1.25, 1.2] }); E.b(X, 2.175, -.085, .012, .035, .012, [.5, .3, .12], 'ah'); }
      E.q([-l, .95, -.62], [l, .95, -.62], [l, 2.4, -.62], [-l, 2.4, -.62], [.26, .15, .08], [.6, .6, 1, 1]); k.quad('glass', [-l, .95, -.03], [l, .95, -.03], [l, 2.32, -.03], [-l, 2.32, -.03]); for (const s of [-1, 1]) k.box('paint', s * (l - .035), .95, -.02, .07, 1.4, .06, { col: V }); k.box('paint', 0, 1.0, -.025, .03, 1.3, .035, { col: V });
      for (const s of [-1, 1]) k.quad('fer', ...(s > 0 ? [[-l + .06, 2.16, .005], [l - .06, 2.16, .005], [l - .06, 2.33, .005], [-l + .06, 2.33, .005]] : [[l - .06, 2.16, .001], [-l + .06, 2.16, .001], [-l + .06, 2.33, .001], [l - .06, 2.33, .001]]), { uv: [[0, .53], [.5, .53], [.5, .96], [0, .96]], col: V });
      moulure(k, 'paint', -l - .02, l + .02, [[0, 2.33], [.05, 2.35], [.05, 2.38], [.03, 2.4], [.03, 2.66], [.06, 2.68], [.12, 2.7]], V); if (i % 2 === 0) enseigne(k, ['tabac', 'librairie'][i / 2 % 2], 0, 2.53, .062, L - .1, .2, { feu: .8 }); else enseigne(k, 'livres', 0, 1.045, .2, L - .15, .2, { rx: -.3 }); if (i % 2) panneau(k, -l + .08, l - .08, 2.43, 2.63, .034, V2, 'paint', .008, .03);
      tour(k, 'paint', l, 0, [[.085, 0], [.085, .12], [.065, .15], [.055, .2], [.05, 2.3], [.07, 2.33], [.075, 2.4], [.06, 2.42], [.06, 2.7]], 8, { col: V2 }); tour(k, 'paint', l, 0, [[.056, 1.0], [.062, 1.01], [.062, 1.04], [.056, 1.05]], 8, { col: OR });
      // marquise : lambrequin de fonte
      { const f = 2.06 / R, lf = l * f, zf = (f - 1) * R * Math.cos(Math.PI / n); for (const s of [1, -1]) k.quad('fer', ...(s > 0 ? [[-lf, 2.55, zf], [lf, 2.55, zf], [lf, 2.72, zf], [-lf, 2.72, zf]] : [[lf, 2.55, zf - .004], [-lf, 2.55, zf - .004], [-lf, 2.72, zf - .004], [lf, 2.72, zf - .004]]), { uv: [[0, .03], [1, .03], [1, .47], [0, .47]], col: V2 }); }
    }); } });
    const Z = [.30, .36, .33], T = [[2.1, 2.7], [2.13, 2.72], [2.13, 2.76], [2.08, 2.79]]; k.lathe(null, 0, 0, [[2.1, 2.7], [2.05, 2.82], [1.3, 3.1], [.7, 3.55], [.3, 3.7], [.1, 4.1], [0, 4.15]], n, { a0: 22.5, a1: 382.5, surf: 'metal' }); k.lathe('paint', 0, 0, T, n, { col: V, a0: 22.5, a1: 382.5 }); const D = [[2.08, 2.79], [1.72, 2.88], [1.36, 3.02], [1.05, 3.2], [.8, 3.42], [.55, 3.58], [.34, 3.66]]; for (let i = 0; i + 1 < D.length; i++) k.lathe('paint', 0, 0, [[D[i][0] + .012, D[i][1] - .012], D[i + 1]], n, { col: Z.map(v => v * (.9 + .16 * (i % 2))), a0: 22.5, a1: 382.5 });
    for (let i = 0; i < n; i++) { const a = (i + .5) * TAU / n, S = Math.sin(a), Co = Math.cos(a); k.tube('paint', D.map(([r, h]) => [S * r, h + .012, Co * r]), .022, 5, { col: Z.map(v => v * .8) }); tour(k, 'paint', S * 2.1, Co * 2.1, [[.045, 2.74], [.05, 2.79], [.025, 2.83], [.035, 2.86], [0, 2.93]], 7, { col: OR }); }
    tour(k, 'paint', 0, 0, [[.36, 3.64], [.4, 3.67], [.4, 3.71], [.28, 3.75], [.2, 3.8], [.14, 3.9], [.17, 3.97], [.13, 4.03], [.05, 4.07], [.07, 4.11], [.03, 4.15], [0, 4.22]], 16, { col: V2 }); k.lathe('paint', 0, 0, [[0, 2.7], [2.1, 2.7]], n, { col: [.4, .42, .38], a0: 22.5, a1: 382.5 }); k.lathe('lamp', 0, 0, [[1.3, 2.685], [1.42, 2.685]].reverse(), n, { col: [.5, .38, .24, 1], a0: 22.5, a1: 382.5 });
    k.cbox('metal', 0, 0, 0, 2.6, 2.8, 2.6); lueur(k, 0, 2.2, 1.9, CHAUD, .9, 2.5, { vraie: .5 }); lueur(k, 0, 2.2, -1.9, CHAUD, .7, 2.5, { vraie: 0 });
  });
}
/** Abri de tramway, 5 m, ouvert vers +z. */
export const abri = cassant('abri', abriNu);
function abriNu(k, x, z, ry) {
  const y = trottoir(z); k.at(x, y, z, ry, () => {
    const V = [.05, .10, .08]; for (const s of [-2.4, 0, 2.4]) { tour(k, 'paint', s, -.7, [[.09, 0], [.09, .06], [.065, .09], [.055, .14], [.05, .5], [.06, .53], [.06, .57], [.042, .6], [.038, 2.2], [.06, 2.24], [.065, 2.3], [.05, 2.34], [.05, 2.5]], 12, { col: V }); k.beam('paint', [s, 2.36, -.72], [s, 2.6, .84], .05, .07, { col: V }); k.tube('paint', [[s, 1.95, -.67], [s, 2.02, -.4], [s, 2.2, -.12], [s, 2.44, .02]], .014, 6, { col: V }); k.tube('paint', Array.from({ length: 12 }, (_, i) => { const t = i / 11, a = .4 + t * 7, q = .12 * (1 - .78 * t); return [s, 2.21 + Math.sin(a) * q, -.5 + Math.cos(a) * q]; }), .009, 4, { col: V }); }
    for (const s of [-1.2, 1.2]) { k.quad('glass', [s - 1.14, .3, -.7], [s + 1.14, .3, -.7], [s + 1.14, 2.2, -.7], [s - 1.14, 2.2, -.7]); for (const h of [.26, 1.2, 2.2]) k.box('paint', s, h, -.7, 2.32, .04, .04, { c: .006, col: V }); k.box('paint', s, .28, -.7, .028, 1.94, .03, { col: V }); for (const [a, b] of [[-1.1, .36], [1.1, .36], [-1.1, 2.12], [1.1, 2.12]]) k.box('steel', s + a, b, -.688, .04, .04, .012, { col: C.light }); } k.cbox('glass', 0, .1, -.7, 4.8, 2.2, .06);
    k.box(null, 0, 2.44, 0, 5.2, .07, 1.9, { rx: -.13, surf: 'metal' }); k.at(0, 2.475, 0, 0, () => { k.box('paint', 0, -.02, 0, 5.2, .035, 1.9, { col: [.42, .45, .44] }); for (let i = 0; i <= 13; i++) k.box('paint', -2.55 + i * .392, .015, 0, .022, .03, 1.88, { col: [.36, .39, .38] }); for (const e of [-.94, .94]) k.box('paint', 0, -.05, e, 5.24, .09, .03, { c: .008, col: V }); for (const e of [-2.61, 2.61]) k.box('paint', e, -.05, 0, .03, .09, 1.9, { c: .008, col: V }); }, -.13); for (const f of [1, -1]) k.quad('fer', ...(f > 0 ? [[-2.6, 2.43, .955], [2.6, 2.43, .955], [2.6, 2.56, .955], [-2.6, 2.56, .955]] : [[2.6, 2.43, .95], [-2.6, 2.43, .95], [-2.6, 2.56, .95], [2.6, 2.56, .95]]), { uv: [[0, .53], [4, .53], [4, .97], [0, .97]], col: V }); k.tube('paint', [[2.55, 2.32, -.92], [2.55, 2.2, -.86], [2.55, .1, -.8]], .03, 7, { col: V });
    for (let i = 0; i < 4; i++) latte(k, 0, .447, -.285 - i * .09, 3.6, .078, .034, i + 2, { col: [1.05, .72, .42] }); for (const s of [-1.6, 0, 1.6]) { k.tube('paint', [[s, 0, -.27], [s, .2, -.31], [s, .41, -.27], [s, .425, -.57], [s, .2, -.52], [s, 0, -.58]], .02, 6, { col: V }); for (const e of [-.285, -.555]) k.at(s, .464, e, 0, () => boulon(k, 0, 0, 0, .01, C.grey)); } k.cbox('wood', 0, 0, -.42, 3.6, .47, .36);
    k.box('paint', -1.4, .72, -.672, .93, 1.27, .026, { c: .008, col: V, surf: 'metal' }); enseigne(k, 'plan', -1.4, 1.35, -.655, .85, 1.2, { feu: .3 }); k.box('paint', 2.45, .52, -.1, .11, 1.62, 1.14, { c: .02, col: V, surf: 'metal' }); for (const e of [-.5, .3]) k.box('paint', 2.45, 0, e, .07, .54, .07, { col: V }); enseigne(k, 'aff1', 2.388, 1.32, -.1, 1, 1.4, { ry: -Math.PI / 2, feu: .7 }); enseigne(k, 'aff3', 2.512, 1.32, -.1, 1, 1.4, { ry: Math.PI / 2, feu: .7 });
    k.lathe('steel', 3.1, .5, [[.07, 0], [.07, .05], [.04, .08], [.034, .12], [.034, 3.08], [.045, 3.1], [.03, 3.14], [0, 3.16]], 10, { col: C.grey }); enseigne(k, 'arret', 3.1, 2.8, .54, .55, .55, { double: .08 }); k.box('paint', 3.1, 1.25, .54, .3, .42, .03, { c: .008, col: V }); enseigne(k, 'menu', 3.1, 1.46, .558, .24, .34);
    k.box('steel', 0, 2.42, .1, 3.3, .06, .13, { c: .015, col: C.light }); k.light(0, 2.4, .1, 3.2, .025, .08, BLANC); lueur(k, 0, 2.2, .3, BLANC, .8, 2.4, { vraie: .5 });
  });
}
export const velo = cassant('velo', veloNu);
function veloNu(k, x, y, z, ry, col = [.10, .20, .16]) { k.at(x, y, z, ry, () => veloFixe(k, col), 0, .13); }
export const corbeille = cassant('poubelle', corbeilleNu);
/** Corbeille de rue : lames d'acier galbées, cerclages, couvercle relevé, sac. */
function corbeilleNu(k, x, y, z) {
  k.at(x, y, z, 0, () => {
    const n = 16, F = FONTE, V = [.055, .11, .085]; tour(k, 'paint', 0, 0, [[.13, 0], [.13, .03], [.045, .06], [.045, .14]], 10, { col: F }); tour(k, 'paint', 0, 0, [[.18, .12], [.18, .15]], 16, { col: F });
    for (let i = 0; i < n; i++) { const a = i * TAU / n, w = .62 * TAU / n / 2, p = (r, h, s) => [Math.sin(a + s * w) * r, h, Math.cos(a + s * w) * r], H = [[.178, .14], [.208, .52], [.245, .78]]; for (let j = 0; j < 2; j++) { const [r0, h0] = H[j], [r1, h1] = H[j + 1]; k.quad('paint', p(r0, h0, -1), p(r0, h0, 1), p(r1, h1, 1), p(r1, h1, -1), { col: V }); } }
    for (const [h, r] of [[.3, .194], [.68, .226]]) tour(k, 'paint', 0, 0, [[r + .007, h - .012], [r + .01, h + .012]], 16, { col: F }); tour(k, 'paint', 0, 0, [[.25, .77], [.262, .785], [.25, .805], [.232, .79]], 16, { col: F }); k.lathe('dark', 0, 0, [[.165, .15], [.228, .79], [.19, .73], [0, .71]], 12, { col: [1.1, 1.2, 1.35] }); k.cbox('metal', 0, 0, 0, .38, .8, .38);
  });
}
export const boiteLettres = cassant('boite', boiteLettresNu);
/** Boîte aux lettres de fonte jaune : corps à angles arrondis, fronton, deux fentes sous auvent, porte, serrure, plaque des levées. */
function boiteLettresNu(k, x, y, z, ry) {
  k.at(x, y, z, ry, () => {
    const J = [.74, .47, .045], J2 = J.map(v => v * .8), N = NOIR.map(v => v * 1.3); k.box('paint', 0, 0, 0, .44, .05, .36, { c: .012, col: N }); k.box('paint', 0, .04, 0, .3, .24, .27, { c: .02, col: N }); k.box('paint', 0, .25, 0, .5, .06, .42, { c: .018, col: J2 }); k.box('paint', 0, .3, 0, .48, .96, .4, { c: .035, col: J }); k.box('paint', 0, 1.25, 0, .52, .05, .44, { c: .018, col: J }); k.box('paint', 0, 1.29, 0, .45, .06, .37, { c: .028, col: J }); k.box('paint', 0, 1.34, 0, .3, .05, .24, { c: .022, col: J2 });
    k.box('dark', 0, 1.105, .196, .32, .042, .012, { col: [.2, .2, .2] }); k.at(0, 1.165, .2, 0, () => k.box('paint', 0, -.008, .018, .36, .014, .06, { c: .004, col: J2 }), .35); k.box('paint', 0, 1.075, .205, .35, .016, .026, { c: .005, col: J2 }); // fente et auvent
    k.box('paint', 0, .4, .199, .38, .6, .012, { c: .004, col: J }); for (const [w, h, X, Y] of [[.004, .6, -.192, .4], [.004, .6, .192, .4], [.384, .004, 0, .396], [.384, .004, 0, 1.0]]) k.box('dark', X, Y, .2005, w, h, .004); for (const h of [.5, .86]) tour(k, 'paint', -.196, .207, [[0, h - .035], [.009, h - .032], [.009, h + .032], [0, h + .035]], 6, { col: J2 }); k.at(.15, .7, .205, 0, () => { k.lathe('steel', 0, 0, [[.018, 0], [.018, .006], [.013, .009], [0, .009]], 10, { col: C.light }); k.box('dark', 0, .009, 0, .003, .001, .012); }, Math.PI / 2);
    k.box('steel', 0, .76, .206, .22, .16, .006, { col: [.9, .9, .88] }); enseigne(k, 'avis', 0, .84, .2105, .2, .145); for (const a of [-.1, .1]) for (const b of [.77, .91]) k.at(a, b, .212, 0, () => boulon(k, 0, 0, 0, .005, C.dark), Math.PI / 2); k.tube('paint', [[-.09, .56, .206], [0, .5, .208], [.09, .56, .206]], .009, 5, { col: J2 }); k.tube('paint', [[-.09, .56, .206], [.09, .56, .206]], .009, 5, { col: J2 }); // cor postal, simplifié
    k.cbox('metal', 0, 0, 0, .5, 1.4, .42);
  });
}
export const bancPublic = cassant('banc', bancPublicNu);
/** Banc public : deux piétements de fonte à volutes, lattes rabattues au fil du bois, boulons. */
function bancPublicNu(k, x, y, z, ry) {
  k.at(x, y, z, ry, () => {
    const V = [.80, .92, .68], F = FONTE, g = Math.abs(Math.round(x * 13 + z * 29)); sansOmbre(k, () => { for (const s of [-.8, .8]) {
      const t = (P, r, n = 6, c = 2) => k.tube('paint', courbe(P.map(([h, d]) => [s, h, d]), c), r, n, { col: F }); t([[0, .285], [.05, .265], [.16, .22], [.3, .235], [.415, .24], [.42, 0], [.425, -.19], [.5, -.25], [.93, -.36]], q => .021 - .006 * q, 5); t([[0, -.33], [.04, -.3], [.18, -.22], [.32, -.2], [.42, -.17]], .019, 5); t([[.18, -.21], [.22, -.05], [.2, .1], [.17, .22]], .011, 5); t([[.42, .235], [.56, .26], [.66, .22], [.665, .05], [.67, -.29]], q => .015 + .005 * Math.sin(q * 3), 5); t(Array.from({ length: 8 }, (_, i) => { const u = i / 7, a = u * 5.8 - 1, q = .062 * (1 - .75 * u); return [.31 + Math.sin(a) * q, .06 + Math.cos(a) * q]; }), .008, 4, 1);
      for (const d of [.285, -.33]) k.box('paint', s, 0, d, .06, .022, .075, { col: F }); tour(k, 'paint', s, -.363, [[.016, .915], [.024, .94], [0, .965]], 6, { col: F });
      for (let i = 0; i < 4; i++) boulon(k, s, .465, .18 - i * .11, .0085, C.grey); for (let i = 0; i < 3; i++) k.at(s, .61 + i * .13, -.24 - i * .035 + .016, 0, () => boulon(k, 0, 0, 0, .0085, C.grey), Math.PI / 2 - .22); } });
    for (let i = 0; i < 4; i++) latte(k, 0, .4475, .18 - i * .11, 1.9, .092, .035, g + i, { col: V.map(v => v * (.92 + (g + i * 3) % 4 * .05)), c: .008 }); for (let i = 0; i < 3; i++) latte(k, 0, .61 + i * .13, -.24 - i * .035, 1.9, .1, .03, g + i + 5, { col: V.map(v => v * (.92 + (g + i * 5) % 4 * .05)), c: .008, rx: Math.PI / 2 - .22 });
    k.cbox('wood', 0, 0, 0, 1.9, .47, .5); k.cbox('wood', 0, .45, -.3, 1.9, .45, .08);
  });
}

/** Voiture garée (décor, props/autos.js) : 4,2 × 1,7 m, avant vers +z. genre 0 berline, 1 break, 2 fourgonnette. */
export const voiture = cassant('voiture', voitureNu, (x, y, z, ry, col, genre) => genre === 2 ? { masse: 1300 } : {});
function voitureNu(k, x, y, z, ry, col = PEINTURES[0], genre = 0, o = {}) {
  k.at(x, y, z, ry, () => { abriTir(k); if (genre === 0 && !o.casse && Math.abs(Math.round(x * 13 + z * 29)) % 2 === 0 && vrai(k, 'bachee', 0, 0, 0, 0, { s: [.95, 1, .97] })) { k.cbox('metal', 0, .1, 0, 1.6, .75, 4.1); k.cbox('metal', 0, .85, -.2, 1.35, .5, 2.2); return; } const W = 1.66, z0 = [.42, .42, .85][genre], z1 = [-.85, -1.78, -1.95][genre], ha = [1.36, 1.38, 1.74][genre]; garee(k, col, genre, o);
    if (genre === 2) for (const s of [-1, 1]) enseigne(k, o.nom ?? 'boulanger', s * (W / 2 - .115), 1.26, -1.21, 1.42, .27, { ry: s * Math.PI / 2 });
    k.cbox('metal', 0, .15, 0, W, .75, 4.2); k.cbox('metal', 0, .85, (z0 + z1) / 2, W - .3, ha - .86, z0 - z1 + .5);
  }, o.rx ?? 0);
}
export const PEINTURES = [[.32, .05, .04], [.12, .20, .30], [.58, .55, .46], [.14, .24, .18], [.48, .34, .12], [.10, .10, .11], [.62, .62, .60], [.26, .36, .40]];

export { TRAM, tram };
/** Dedans la motrice : assises, dossiers et barres, au même format que CAISSE (x le long de la caisse). */
export const DEDANS = [...[-1, 1].flatMap(s => [-5, -3.6, -2.2, 2.2, 3.6, 5].flatMap(q => [[q, .56, s * .72, 1.08, .45, .42, 'wood'], [q, 1.03, s * .96, 1.08, .55, .08, 'wood']])), ...[-4.4, -2.9, 2.9, 4.4].map(x => [x, 1.6, 0, .07, 2.5, .07, 'metal'])];
/** Boîtes de collision de la motrice : [x, y, z, sx, sy, sz, matière] ; les portes du milieu restent ouvertes, on peut monter. */
export const CAISSE = (() => { const { L, W, y, H } = TRAM, o = [[0, y - .06, 0, L, .24, W, 'wood'], [0, H - .14, 0, L - .2, .26, W, 'metal']], l = (L - 1.5) / 2; for (const s of [-1, 1]) { o.push([0, .165, s * (W / 2 + .14), 1.4, .05, .3, 'metal']); o.push([s * (L / 2 - .2), 1.6, 0, .35, 2.7, W, 'metal']); for (const e of [-1, 1]) o.push([e * (.75 + l / 2), .75, s * (W / 2 - .04), l, 1, .1, 'metal'], [e * (.75 + l / 2), 1.85, s * (W / 2 - .04), l, 1.15, .06, 'glass']); } for (const [z, y, x, l, h, w, m] of DEDANS) o.push([z, y, x, l, h, w, m]); return o; })();

/** Platane : houppier instancié, rameaux de vraies feuilles (15 cm) portés par des touffes au bout des branches. Trois variantes. */
export function platane(seed, taille = 1) {
  const r = rng(seed), P = [], N = [], T = [], I = [], V = (x, y, z) => new THREE.Vector3(x, y, z), B = [[V(0, 7.55, 0), 1.3]], nl = 6; for (let i = 0; i < nl; i++) { const a = i * TAU / nl + r.s(.35), d = r.r(1.45, 2.0); B.push([V(Math.sin(a) * d, r.r(5.5, 6.7), Math.cos(a) * d), r.r(1.1, 1.55)]); } for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + r(); B.push([V(Math.sin(a) * .8, r.r(6.6, 7.1), Math.cos(a) * .8), 1.25]); }
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + r(), d = r.r(1.9, 2.5); B.push([V(Math.sin(a) * d, r.r(4.9, 5.6), Math.cos(a) * d), r.r(.55, .8)]); } // rameaux bas, isolés : on voit le ciel entre eux
  const coeur = V(0, 5.9, 0); for (const [o, R] of B) for (let i = 0, n = Math.round(R * 8.4); i < n; i++) { // cartes pliées en deux : deux pans, deux normales
    const u = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r.s(.4), s = Math.sqrt(1 - u * u), n0 = V(s * Math.cos(a), u * .85 + .08, s * Math.sin(a)).normalize(), c = o.clone().addScaledVector(n0, R * r.r(.45, .95)).multiplyScalar(taille), n1 = n0.clone().multiplyScalar(.75).add(c.clone().sub(coeur).normalize().multiplyScalar(.6)); n1.y += .15; n1.normalize(); const t = V(r.s(1), r.s(.7), r.s(1)).cross(n0).normalize(), b = n0.clone().cross(t).normalize(), h = r.r(.57, .87) * taille, base = P.length / 3, pli = h * r.r(-.3, .3), mi = r() < .5 ? 0 : .5;
    for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const w = e * f * pli; P.push(c.x + (t.x * e + b.x * f) * h + n0.x * w, c.y + (t.y * e + b.y * f) * h + n0.y * w, c.z + (t.z * e + b.z * f) * h + n0.z * w); const m = n1.clone().addScaledVector(t, e * .42).addScaledVector(b, f * .42).normalize(); N.push(m.x, m.y, m.z); T.push(mi ? .5 - e * .5 : e * .5 + .5, f * .5 + .5); } I.push(base, base + 1, base + 2, base, base + 2, base + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g;
}
/** Fût de bois vivant : bosses, plaques d'écorce claires et olive en couleur de sommet. */
function fut(k, P, R, seg, col, o = {}) {
  const B = k.bucket('bark'), n = P.length, h = (i, j) => { const v = Math.sin(i * 127.1 + (j % seg) * 311.7 + (o.g ?? 0) * 7.3) * 43758.5453; return v - Math.floor(v); }; const tour1 = Math.max(1, Math.round(TAU * R[Math.min(2, n - 1)] / 1.1)); let av = null, L = 0; for (let i = 0; i < n; i++) {
    const p = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t); t.forEach((v, q) => t[q] = v / l); let S = Math.abs(t[1]) > .95 ? [1, 0, 0] : [t[2], 0, -t[0]]; const e = Math.hypot(...S); S = S.map(v => v / e); const U = [t[1] * S[2] - t[2] * S[1], t[2] * S[0] - t[0] * S[2], t[0] * S[1] - t[1] * S[0]]; if (i) L += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]); const q = R[i], row = [];
    for (let j = 0; j <= seg; j++) { const w = j / seg * TAU, C = Math.cos(w), s = Math.sin(w), bo = 1 + (o.bosse ?? .05) * (2 * h(i, j) - 1) + (o.pied && i < 3 ? o.pied * (3 - i) / 3 * Math.max(0, Math.cos(w * 5 + 1)) : 0), N = [0, 1, 2].map(d => S[d] * C + U[d] * s), z = h(i * 3 + 1, j), c = z < .28 ? [1.75, 1.62, 1.22] : z < .5 ? [1.05, 1.1, .72] : [1.2, 1.12, .95]; row.push(k.vert(B, p[0] + N[0] * q * bo, p[1] + N[1] * q * bo, p[2] + N[2] * q * bo, ...N, c.map((v, d) => v * col[d]), i || !o.pied ? 1 : .6, j / seg * tour1, L / 1.5)); }
    if (av) for (let j = 0; j < seg; j++) { k.tri(B, av[j], av[j + 1], row[j + 1]); k.tri(B, av[j], row[j + 1], row[j]); } av = row; }
}
export const tronc = cassant('arbre', troncNu, (x, y, z, s = 1) => ({ tenue: 24000 * s * s, masse: 700 * s, haut: 8 * s, houppier: .3 }));
function troncNu(k, x, y, z, s = 1) {
  const r = k.r, col = [.92, .9, .82], a1 = [r.s(.05), r.s(.05)], a2 = [r.s(.12), r.s(.12)], a3 = [r.s(.16), r.s(.16)], g = Math.abs(Math.round(x * 7 + z * 11)) % 97, W = k.world(x, y, z), loin = Math.max(Math.abs(W[0]), Math.abs(W[2])) > 62, X = (a, b, t) => lerp(a[0], b[0], t), Z = (a, b, t) => lerp(a[1], b[1], t);
  fut(k, [[x, y - .1, z], [x, y + .06 * s, z], [x + a1[0] * .5, y + .24 * s, z + a1[1] * .5], [x + a1[0], y + .6 * s, z + a1[1]], [x + X(a1, a2, .5), y + 1.25 * s, z + Z(a1, a2, .5)], [x + a2[0], y + 2 * s, z + a2[1]], [x + X(a2, a3, .5), y + 2.7 * s, z + Z(a2, a3, .5)], [x + a3[0], y + 3.3 * s, z + a3[1]], [x + a3[0], y + 3.8 * s, z + a3[1]]], [.31, .275, .24, .215, .205, .195, .185, .19, .08].map(v => v * s), loin ? 9 : 12, col, { pied: .28, g });
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + r.s(.3), h = r.r(3, 3.8) * s, l = r.r(1.3, 2.2) * s, S = Math.sin(a), C = Math.cos(a), c = [x + a3[0], z + a3[1]], p = (d, e, w = 0) => [c[0] + S * l * d + C * w * l, y + h + e * s, c[1] + C * l * d - S * w * l], q = i % 2 ? .1 : -.1; fut(k, [p(0, -.5), p(.2, -.1), p(.45, .55, q), p(.72, 1.25, q * .3), p(1, 2.1)], [.115, .095, .07, .048, .02].map(v => v * s), loin ? 4 : 6, col, { g: g + i, bosse: .08 }); if (!loin) for (const [d, e, u, v, w] of [[.45, .55, .95, 1.0, .5], [.72, 1.25, .8, 2.3, -.45]]) fut(k, [p(d, e, q * .6), p((d + u) / 2, (e + v) / 2 - .05, w * .55), p(u, v, w)], [.045, .032, .014].map(v => v * s), 4, col, { g: g + i + 9 }); }
  k.cbox('wood', x, y, z, .4 * s, 4.5 * s, .4 * s);
}
/** Fil tendu, avec sa légère flèche. */
export const fil = (k, a, b, f = .3, r = .012) => cable(k, a, b, f, r, 6);
export { sol, T0, balustrade, SODIUM };
/** Herbe en relief : brins isolés dans la pelouse, touffes serrées contre la bordure, là où la tondeuse ne passe pas. */
export function herbes(k, x0, z0, x1, z1, g) {
  let g0 = (x0 * 73 + z0 * 179 + 9001) | 0; const r = () => ((g0 = Math.imul(g0 ^ g0 >>> 15, 1 | g0) + 0x6D2B79F5 | 0) >>> 0) / 4294967296; r.r = (a, b) => a + (b - a) * r();
  const B = k.bucket('paint'), brin = (x, z, s) => { const a = r() * Math.PI * 2, h = s * r.r(.6, 1.2), l = h * r.r(.2, .7), w = .006 + s * .02, dx = Math.cos(a), dz = Math.sin(a), y = g(z) - .01, q = r.r(.7, 1.25), sec = r() < .14, c = sec ? [.22 * q, .19 * q, .09 * q, .1] : [.09 * q, .13 * q, .035 * q, .1], d = sec ? [.42 * q, .36 * q, .18 * q, .1] : [.20 * q, .27 * q, .07 * q, .1];
    const v = [k.vert(B, x - dz * w, y, z + dx * w, 0, 1, 0, c), k.vert(B, x + dz * w, y, z - dx * w, 0, 1, 0, c), k.vert(B, x + dx * l, y + h, z + dz * l, 0, 1, 0, d)]; k.tri(B, v[0], v[1], v[2]); k.tri(B, v[1], v[0], v[2]); };
  const W = x1 - x0, D = z1 - z0, n = Math.round(W * D * 9); for (let i = 0; i < n; i++) brin(x0 + .15 + r() * (W - .3), z0 + .15 + r() * (D - .3), .055 + .05 * r());
  for (const [L, f] of [[W, (t, e) => [x0 + t, z0 + e]], [W, (t, e) => [x0 + t, z1 - e]], [D, (t, e) => [x0 + e, z0 + t]], [D, (t, e) => [x1 - e, z0 + t]]]) for (let i = 0; i < L * 14; i++) { const [x, z] = f(r() * L, .1 + r() * r() * .3); brin(x, z, .10 + .12 * r()); }
}
