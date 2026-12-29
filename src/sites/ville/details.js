// Petites choses qui salissent et racontent la ville : affiches déchirées, sacs-poubelle, cartons, papiers mouillés, blocs de climatisation, câbles de façade.
// Peu de sommets : on réutilise la planche d'enseignes et des profils courts. Hasard local (graine), jamais celui du quartier.
import { poser as vrai, taille } from '../../level/objets-ph.js';
import { rng, cassant } from '../../level/builder.js';
import { C } from '../../level/parts.js';
import { PLANCHE } from './planche.js';
import { tour, sansOmbre, NOIR, lerp } from './outils.js';

const AFF = ['aff1', 'aff2', 'aff3', 'aff4'], KRAFT = [.42, .30, .17];
export const semis = (k, x, y, z, n = 0) => { const p = k.world(x, y, z); return rng((Math.round(p[0] * 37 + p[1] * 11 + p[2] * 101) + n * 7919) & 0x7fffffff); };
/** Feuille de la planche au contour déchiré, face +z, centrée. dech : 0 neuve, 1 en lambeaux ; coins : relief du papier décollé (m). */
export function lambeau(k, nom, x, y, z, w, h, r, dech = .4, col = [.82, .80, .74], coins = .012) {
  const [a, b, l, m] = PLANCHE[nom], B = k.bucket('enseigne'), P = [], n = 4, bas = r() < dech, droite = r() < dech * .8, haut = r() < dech * .45, cc = [...col, 0];
  for (let i = 0; i < n; i++) P.push([i / n, 1 - (bas ? r() * .55 * dech + .05 : r() * .015)]); for (let i = 0; i < n; i++) P.push([1 - (droite ? r() * .5 * dech : r() * .012), 1 - i / n]); for (let i = 0; i < n; i++) P.push([1 - i / n, haut ? r() * .35 * dech : 0]); for (let i = 0; i < n; i++) P.push([r() < .3 * dech ? r() * .25 : 0, i / n]);
  const V = ([u, v], c) => k.vert(B, x + (u - .5) * w, y + (.5 - v) * h, z + (c ? 0 : r() * coins), 0, 0, 1, c ? cc : cc.map((q, i) => i < 3 ? q * r.r(.72, 1) : q), 1, (a + u * l) / 2048, 1 - (b + v * m) / 1024), I = P.map(p => V(p)), M = V([.46, .48], 1);
  for (let i = 0; i < P.length; i++) k.tri(B, M, I[i], I[(i + 1) % P.length]);
}
/** Affiches collées les unes sur les autres entre u0 et u1, face +z. n : nombre ; y : bas. */
export function affiches(k, u0, u1, y, z, n, o = {}) {
  const r = semis(k, u0, y, z, 3), H = o.h ?? 1.05, W = H * .714, e = k.era === 'averse' ? .72 : .95; sansOmbre(k, () => { for (let i = 0; i < n; i++) { const t = n > 1 ? (i + .5) / n : .5, s = r.r(.72, 1.05); lambeau(k, AFF[r.i(0, 4)], lerp(u0 + W * .5, u1 - W * .5, t) + r.s(.09), y + H * .5 + r.s(.10), z + .006 + i * .004, W * s, H * s, r, r() < .35 ? .15 : .75, [e, e * .97, e * .90].map(v => v * r.r(.7, 1.05))); } }, 'enseigne');
}
/** Papiers aplatis, plaqués au sol par la pluie : 1 à 2 cm. y : altitude, ou fonction de z sur une rue en pente. */
export function papiers(k, x, y, z, R, n, seed = 1, pente = 0) {
  const fy = typeof y === 'function' ? y : () => y, r = semis(k, x, fy(z), z, seed), e = k.era === 'averse' ? .5 : .85; sansOmbre(k, () => { for (let i = 0; i < n; i++) { const Z = z + r.s(R * .8); k.at(x + r.s(R), fy(Z), Z, 0, () => k.at(0, .012 + i * .002, 0, r() * 6.283, () => lambeau(k, r() < .5 ? 'avis' : r() < .5 ? 'menu' : AFF[r.i(0, 4)], 0, 0, 0, r.r(.18, .30), r.r(.24, .40), r, .5, [e, e * .96, e * .88], .02), -Math.PI / 2), pente); } }, 'enseigne');
}
const SAC = [[.10, 0], [.24, .03], [.29, .16], [.27, .31], [.17, .43], [.05, .50], [.045, .53], [.09, .60], [.03, .585]];
/** Tas de sacs-poubelle noués et de cartons, contre un mur (dos en -z). */
export const rebut = cassant('caisse', rebutNu, { masse: 40, tenue: 200, mat: 'tissu' });
function rebutNu(k, x, y, z, ry = 0, n = 3, h = () => 0 /* pente du trottoir : altitude selon la place le long du mur */) {
  k.at(x, y, z, ry, () => { const r = semis(k, 0, 0, 0, 9), sombre = r() < .7 ? [.030, .032, .036] : [.05, .10, .17];
    for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * .46 + r.s(.06), Z = -.02 + r.s(.10), g = r.r(.82, 1.12); k.at(X, h(X), Z, r() * 6, () => vrai(k, 'sac', 0, 0, 0, 0, { s: g * 1.02 }) || tour(k, 'plastique', 0, 0, SAC.map(([a, h], j) => [a * g * (1 + (j % 2 ? .06 : -.04)), h * g]), 9, { col: sombre.map(v => v * r.r(.8, 1.3)) }), r.s(.10), r.s(.14)); k.cbox('sack', X, h(X), Z, .46 * g, .46 * g, .46 * g); }
    const c = KRAFT.map(v => v * (k.era === 'averse' ? .55 : 1)), b = (n / 2) * .46 + .22; { const a = r.s(.3); if (vrai(k, 'carton', b, h(b), 0, Math.PI / 2 + a, { s: .92, col: k.era === 'averse' ? [.55, .55, .55] : undefined })) { vrai(k, 'carton', b + .02, h(b) + .31, .02, Math.PI / 2 + a + .35, { s: .72, col: [.85, .82, .78] }); k.cbox('wood', b, h(b), 0, .46, .34, .36); } else k.box('papier', b, h(b), 0, .46, .34, .36, { ry: a, col: c, surf: 'wood' }); } if (!taille('carton')) for (const s of [-1, 1]) k.quad('papier', [b - .22, h(b) + .345, s * .16], [b + .22, h(b) + .345, s * .16], [b + .22, h(b) + .445, s * .30], [b - .22, h(b) + .445, s * .30], { col: c.map(v => v * .85) }); k.box('papier', -b, h(-b), -.16, .62, .82, .05, { rx: -.10, col: c.map(v => v * .9), surf: 'wood' });
  });
}
/** Bloc de climatisation en façade : caisson, grille ronde, équerres, tuyau et coulure de rouille. */
export function clim(k, x, y, z = 0) {
  { const w = k.world(x, y, z), q = rng(Math.round(w[0] * 31 + w[1] * 57 + w[2] * 13)); if (vrai(k, q() < .5 ? 'clim1' : 'clim2', x, y - .36, z + .12, 0, { niv: 1 })) return void k.cbox('metal', x, y, z + .23, .78, .54, .30); }
  sansOmbre(k, () => { const w = .78, h = .54, d = .30, B = [.60, .60, .56]; k.box('paint', x, y, z + .08 + d / 2, w, h, d, { c: .018, col: B, surf: 'metal' }); k.at(x - .12, y + h / 2, z + .082 + d, 0, () => { k.lathe('dark', 0, 0, [[.215, 0], [0, .002]], 14, { col: [.6, .6, .6] }); for (const R of [.05, .11, .17, .222]) tour(k, 'steel', 0, 0, [[R, .010], [R + .008, .016]], 14, { col: C.grey }); }, Math.PI / 2); for (let i = 0; i < 5; i++) k.quad('dark', [x + .20, y + .1 + i * .07, z + .082 + d], [x + .35, y + .1 + i * .07, z + .082 + d], [x + .35, y + .125 + i * .07, z + .082 + d], [x + .20, y + .125 + i * .07, z + .082 + d], { col: [.5, .5, .5] }); for (const s of [-1, 1]) { k.beam('steel', [x + s * .28, y - .02, z], [x + s * .28, y - .02, z + .40], .035, .035, { col: C.dark }); k.beam('steel', [x + s * .28, y - .30, z + .01], [x + s * .28, y - .03, z + .34], .025, .025, { col: C.dark }); } k.tube('plastique', [[x + w / 2, y + .12, z + .2], [x + w / 2 + .1, y + .1, z + .12], [x + w / 2 + .1, y - .5, z + .035], [x + w / 2 + .1, y - 1.6, z + .035]], .02, 5, { col: [.62, .6, .54] }); }, 'paint dark steel plastique');
}
/** Construit avec un hasard à part : ce qui suit dans le quartier ne bouge pas. */
export const aPart = (k, n, f) => { const r = k.r; k.r = rng(n); f(k); k.r = r; };
void NOIR;
