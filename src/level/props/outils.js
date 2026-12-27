// Briques communes aux objets du décor : roue, vitre éteinte, tôle courbée, et objets vivants (voir vivant.js).
import * as THREE from 'three';
import { TAU, cassant } from '../builder.js';
import { C } from '../parts.js';
import { bloc, pave } from './fin.js';

export const ORANGE = [.62, .27, .05], JAUNE = [.62, .43, .06], CREME = [.70, .68, .60], GRIS = [.42, .44, .45], ROUGE = [.52, .05, .03], BLEU = [.10, .19, .28], VERT = [.12, .22, .16], KAKI = [.24, .24, .15];

/** Roue à crampons, axe selon x, centre en (x, r, z). s : côté de la jante (+1 ou -1). */
export function roue(k, x, r, z, w, s = 1, o = {}) {
  k.at(x, o.y ?? r, z, 0, () => {
    k.lathe('dark', 0, 0, [[r * .56, -w / 2], [r * .9, -w / 2], [r, -w * .32], [r, w * .32], [r * .9, w / 2], [r * .56, w / 2]], 14);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; k.box('dark', Math.sin(a) * r, -w * .4, Math.cos(a) * r, .07, w * .8, .05, { ry: a, col: [.8, .8, .8] }); }
    k.at(0, 0, 0, 0, () => { k.lathe('paint', 0, 0, [[r * .58, w * .5], [r * .52, w * .3], [r * .2, w * .26], [r * .2, w * .44], [0, w * .44]], 14, { col: o.col || GRIS }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; k.cyl('steel', Math.sin(a) * r * .33, w * .27, Math.cos(a) * r * .33, .025, .05, { seg: 5, col: C.dark }); } }, 0, s > 0 ? Math.PI : 0);
  }, 0, Math.PI / 2);
}
/** Vitre sombre à reflets (pièce éteinte), quatre points vus de face. */
export const verre = (k, a, b, c, d, lit = .1) => k.quad('window', a, b, c, d, { uv: [[.1, .35], [.5, .35], [.5, .62], [.1, .62]], col: [1, 1, 1, lit] });
/** Profil (dans le plan y,z) extrudé sur la largeur w, chants fermés ; mats[i] : matière facultative de la face i -> i+1. */
export function coque(k, mat, P, w, o = {}) {
  let A = 0; for (let i = 0; i < P.length; i++) { const [z, y] = P[i], [Z, Y] = P[(i + 1) % P.length]; A += z * Y - Z * y; } const Q = A < 0 ? [...P].reverse() : P, h = w / 2, n = Q.length, wt = i => o.w ? o.w(Q[i][0], Q[i][1]) / 2 : h, c = [Q.reduce((s, p) => s + p[0], 0) / n, Q.reduce((s, p) => s + p[1], 0) / n];
  for (let i = 0; i < n; i++) { const [z, y] = Q[i], [Z, Y] = Q[(i + 1) % n], a = wt(i), b = wt((i + 1) % n); k.quad(mat, [-a, y, z], [a, y, z], [b, Y, Z], [-b, Y, Z], { col: o.col }); k.quad(mat, [h * (o.f ?? 1), c[1], c[0]], [b, Y, Z], [a, y, z], [a, y, z], { col: o.col }); k.quad(mat, [-h * (o.f ?? 1), c[1], c[0]], [-a, y, z], [-b, Y, Z], [-b, Y, Z], { col: o.col }); }
}
/** Objet vivant : reconstruit à part par vivant.js, qui l'anime, le brise et le remet en place à chaque boucle. */
export function vif(k, type, x, y, z, ry = 0, o = {}, rx = 0) { k.at(x, y, z, ry, () => (k.vifs ??= []).push({ type, m: k.M.clone(), zone: k.z, ...o }), rx); }
/** Cadre d'écran : coque, lèvre en relief autour de la dalle, capot au dos, bouton et vis. */
function cadre(k, w, h) {
  const g = [1, 1, 1], b = .034, W = w + .07, H = h + .07, y = h / 2, B = (x, y0, sx, sy) => k.at(x, y0 + sy / 2, -.008, 0, () => pave(k, 'dark', 0, 0, 0, sx, .022, sy, .005, g), Math.PI / 2); bloc(k, 'dark', 0, -.035, -.05, W, H, .09, .014, 1, { col: g }); B(0, -.035, W, b); B(0, h + .001, W, b); for (const s of [-1, 1]) B(s * (w / 2 + .018), 0, b, h);
  k.box('dark', 0, y - h * .3, -.105, w * .6, h * .6, .03, { col: [.8, .8, .8] }); k.box('steel', w / 2 - .03, -.026, .0145, .022, .012, .004, { col: C.light }); k.box('paint', -w / 2 + .05, -.023, .0145, .05, .007, .001, { col: [.6, .6, .55] });
}
/** Écran animé dans son cadre : w × h, face vers +z. genre : 0 onde, 1 barres, 2 texte, 3 radar, 4 alarme, 5 parasites. */
export function ecran(k, x, y, z, ry, w, h, genre, o = {}) {
  const dead = o.mort ?? (k.decay > .9 && k.r() < .35);
  k.at(x, y, z, ry, () => { cadre(k, w, h); if (o.pied) { k.box('dark', 0, -o.pied, -.07, .06, o.pied, .04); k.box('dark', 0, -o.pied, -.05, w * .5, .02, .2); } vif(k, 'ecran', 0, h / 2, .002, 0, { w, h, genre: dead ? 5 : k.decay > .9 && genre < 3 && k.r() < .4 ? 4 : genre }); }, o.rx || 0);
}
/** Voyant. */
export const led = (k, x, y, z, col, s = .03, o = {}) => k.light(x, y, z, s, s, s, col, { mat: 'led', ...o });
/** Fût explosif : corps mobile (il disparaît quand il saute), donc collision juste avant comme après. */
export const futRouge = cassant('baril', futRougeNu, { tenue: 400 });
function futRougeNu(k, x, z, y = 0, o = {}) {
  const gaz = o.gaz, r = gaz ? .17 : .29, h = gaz ? 1.32 : .9, etat = { mort: false }, w = k.world(x, y + h / 2, z);
  const at = (t, p, q) => { p.set(w[0], etat.mort ? -400 : w[1], w[2]); q.set(0, 0, 0, 1); };
  vif(k, gaz ? 'bonbonne' : 'fut', x, y, z, k.r() * 6.28, { etat, r, h, at });
  k.movers.push({ kit: { buckets: new Map() }, size: [r * 1.8, h, r * 1.8], surface: 'metal', at });
}
/** Vitre qui se brise : elle arrête le corps tant qu'elle est entière. Centre en (x, y), face +z. */
export const vitre = cassant('vitrine', vitreNu, { tenue: 60, masse: 14 });
function vitreNu(k, x, y, w, h, cassee = false) {
  const etat = { mort: cassee, depart: cassee }, c = k.world(x, y, 0), q = new THREE.Quaternion().setFromRotationMatrix(k.M), at = (t, p, r) => { p.set(c[0], etat.mort ? -400 : c[1], c[2]); r.copy(q); };
  vif(k, 'vitre', x, y, 0, 0, { w, h, etat, at }); k.movers.push({ kit: { buckets: new Map() }, size: [w, h, .06], surface: 'glass', at });
}
