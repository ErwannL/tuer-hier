// Engins de la station : camion bâché, dameuse, hélicoptère léger, motoneige, remorque-citerne. Avant vers +z, sol à y = 0.
import { TAU, lerp, cassant } from '../builder.js';
import { C, WARM, RED, rebar } from '../parts.js';
import { camionFixe } from './camion.js'; import { mouler } from './atelier.js';
import { dameuseFixe, helicoFixe, motoneigeFixe, citerneFixe } from './engins.js';
import { vif, led, ORANGE, JAUNE, CREME, GRIS, ROUGE, BLEU, KAKI } from './outils.js';

/** Camion 4×4 de liaison, plateau à ridelles et bâche sur arceaux. o : { col, bache, phares, charge } ; 2,4 × 7,2 m. */
export const camion = cassant('benne', camionNu, { masse: 5200, tenue: 9000 });
function camionNu(k, o = {}) {
  const col = o.col || KAKI, W = 2.3, g = o.fin ?? 0, bache = o.bache !== 0, perdu = k.decay > .9 && bache; // fin : version des gros plans ; num : matricule peint sur les portières
  mouler(k, `camion${g}${+bache}${+(o.charge !== 0)}${+!!o.phares}${o.num ?? ''}:${col}`, K => camionFixe(K, { col, bache, charge: o.charge !== 0, phares: o.phares, num: o.num, perdu }, g), { haut: 2.7, propre: g ? (x, y, z) => y > 1.05 && z > .5 && z < 2.1 : null });
  if (o.phares) { for (const s of [-1, 1]) k.at(s * .885, 1.17, 3.41, s * .035, () => k.light(0, -.05, 0, .1, .1, .01, WARM, { flick: o.phares > 1 })); k.lamp(0, 1.3, 5, { range: 16, power: .9, flick: o.phares > 1 }); }
  for (const q of [-.55, .55]) { k.lathe('dark', q, 1.2, [[.07, 2.67], [.07, 2.71], [.05, 2.72]], 14); k.light(q, 2.70, 1.2, .07, .07, .07, [1, .55, .1], { mat: 'led', flick: k.decay > .9, c: .03 }); }
  if (bache) { const cb = [col[0] * .72 + .05, col[1] * .74 + .05, col[2] * .72 + .035]; vif(k, 'voile', 0, 2.98, -3.95, 0, { w: W - .1, h: 1.35, col: cb, mode: 'rideau' }); }
  k.cbox('metal', 0, .3, 2, W, 1.45, 2.95); k.cbox('metal', 0, 1.6, 1.25, W - .1, 1.08, 1.5); k.cbox('metal', 0, .5, -1.75, W, bache ? 2.5 : 1.15, 4.35);
}
/** Dameuse : cabine vitrée, chenilles larges, lame et fraise. 4,2 × 7 m. */
export const dameuse = cassant('benne', dameuseNu, { masse: 6500, tenue: 11000 });
function dameuseNu(k, o = {}) {
  const col = o.col || ROUGE; mouler(k, 'dameuse' + col, K => dameuseFixe(K, { col }), { haut: 2.4 });
  k.lamp(0, 2.6, 3.6, { range: 18, power: 1.2 }); led(k, .8, 2.9, .1, [1, .5, .06], .11, { flick: 1 });
  for (const s of [-1, 1]) k.cbox('metal', s * 1.42, 0, 0, 1.1, .94, 4.7); k.cbox('metal', 0, 0, 2.95, 3.9, 1.05, .4); k.cbox('metal', 0, .5, -.1, 2.4, 1.45, 4.2); k.cbox('metal', 0, 1.9, .6, 2.1, .95, 1.8); k.cbox('metal', 0, 0, -2.9, 4.1, .6, .75);
  k.decal('n4', 1.206, 1.41, .98, 90, .22); k.decal('n4', -1.206, 1.41, .98, 270, .22);
}
/** Hélicoptère léger, bulle vitrée et poutre en treillis. o.casse : pale brisée, queue rompue, vitre éclatée. Rotor de 9 m. */
export const helico = cassant('epave', helicoNu, { masse: 1500, tenue: 2500 });
function helicoNu(k, o = {}) {
  const col = o.col || ORANGE, X = o.casse, a0 = o.rotor ?? .5; mouler(k, `helico${+!!X}${a0}:${col}`, K => helicoFixe(K, { col, X, a0 }), { haut: 2 });
  for (const s of [-1, 1]) led(k, s * .32, 1.43, .915, [.7, .1, .05], .018); vif(k, 'ecran', 0, 1.12, 1.285, Math.PI, { w: .2, h: .07, genre: X ? 4 : 1 }, .2);
  if (X) rebar(k, [Math.sin(a0) * 2.3, 2.64, -.35 + Math.cos(a0) * 2.3], [.6, -.4, .8], .5, 3);
  const bout = f => X ? k.at(.4, -2.29, -.35, .06, f, .21) : f(); bout(() => { k.decal('n2', .026, 1.95, -5.65, 90, .2, .3); k.decal('n2', -.026, 1.95, -5.65, 270, .2, .3); led(k, 0, 2.31, -5.72, RED, .05); });
  k.cbox('metal', 0, 0, .4, 1.9, 2.3, 2.7); k.cbox('metal', 0, .7, -1.1, .9, 1.2, .8); X ? (k.cbox('metal', 0, 1, -2.6, .5, 1, 2.2), k.cbox('metal', .1, 0, -5.2, .5, .7, 1.9)) : k.cbox('metal', 0, 1, -3.6, .5, 1, 4.4); for (const s of [-1, 1]) k.cbox('metal', s * 1.02, 0, 0, .14, .14, 3.9);
}
/** Motoneige. 1,1 × 2,8 m. */
export const motoneige = cassant('voiture', motoneigeNu, { masse: 260, tenue: 300 });
function motoneigeNu(k, o = {}) {
  const col = o.col || BLEU; mouler(k, 'motoneige' + col, K => motoneigeFixe(K, { col }), { haut: 1, ao: 0 }); k.cbox('metal', 0, 0, -.1, .8, .85, 2.5);
}
/** Remorque-citerne à deux essieux. 2,1 × 4,6 m. */
export const citerne = cassant('remorque', citerneNu, { masse: 3000, tenue: 6000 });
function citerneNu(k, o = {}) {
  const col = o.col || CREME; mouler(k, 'citerne' + col, K => citerneFixe(K, { col }), { haut: 1.9 });
  k.decal('danger', .795, 1.5, .9, 90, .55); k.decal('danger', -.795, 1.5, .9, 270, .55); k.decal('bande', .797, 1.42, -.7, 90, 1.3, .13); k.decal('bande', -.797, 1.42, -.7, 270, 1.3, .13);
  k.cbox('metal', 0, .1, 0, 1.6, 2.2, 4.3);
}
