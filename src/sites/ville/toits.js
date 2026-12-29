// La ville haute, au sens propre : immeuble à terrasse du faubourg (point de départ des toits), planches, passerelles, câbles et échafaudages d'un pâté de maisons à l'autre.
import { C, rail, cable, hvac } from '../../level/parts.js';
import { bouche, echafaudage, antenne, malles } from '../../level/props/objets.js';
import { futRouge, vif } from '../../level/props/outils.js';
import { chaiseBistro } from './mobilier.js';
import { papiers, aPart } from './details.js';
import { immeuble, cheminee, rateau } from './immeuble.js';
import { vitrage, balustrade, enseigne, lueur, GRIS, CHAUD, BLANC, T0, sol, lerp } from './outils.js';

export const TERRASSE = { x0: -172, x1: -136, z0: -106, z1: -88, y: 0 };
/** Immeuble du sommet : hall traversant, escalier en puits jusqu'au toit-terrasse. */
export function sommet(k) {
  k.zone('faubourg'); const { x0, x1, z0, z1 } = TERRASSE, r = k.r, xe = -158, ys = sol(z0) + T0, n = 5, hE = 2.85, yF = ys + 3.5, yE = yF + n * hE; TERRASSE.y = yE + .02;
  // deux ailes autour d'une cage d'escalier ouverte (4,4 m)
  immeuble(k, { x0, x1: xe - 2.2, z0, z1, style: 'sept', n, yF, seed: 331, f: { n: 'rue', s: 'cour', o: 'mur', e: 'mur' }, loggias: true }); immeuble(k, { x0: xe + 2.2, x1, z0, z1, style: 'sept', n, yF, seed: 332, f: { n: 'rue', s: 'cour', o: 'mur', e: 'mur' }, loggias: true });
  const ym = sol(z1) + T0, H = yE - ys, m = Math.round(H / 2.9), dh = H / m, zc = -97; k.box('concrete', xe, ys - 3, zc, 4.4, 3.02, z1 - z0, { col: [.8, .78, .74], surf: 'concrete' }); k.stairs('concrete', xe, ym - .02, z1 + (ys - ym) / .5, 0, 3.4, ys - ym + .02, (ys - ym) / .5, { col: GRIS });
  k.inside(() => { for (let i = 0; i < m; i++) for (const s of [0, 1]) { const y = ys + i * dh + s * dh / 2; k.stairs('concrete', xe + (s ? 1.1 : -1.1), y, s ? zc - 2.4 : zc + 2.4, s ? Math.PI : 0, 1.9, dh / 2, 4.8, { solid: false, col: [.85, .83, .78] }); k.box('concrete', xe, y + dh / 2 - .18, s ? zc + 3.5 : zc - 3.5, 4.4, .18, 2.2, { col: [.8, .78, .74], surf: 'concrete' }); rail(k, [[xe + (s ? .15 : -.15), y + .05, s ? zc - 2.4 : zc + 2.4], [xe + (s ? .15 : -.15), y + dh / 2, s ? zc + 2.4 : zc - 2.4]], { solid: 1 }); if (s) { k.light(xe, y + dh / 2 - .24, zc + 3.6, .7, .06, .16, BLANC); if (i % 2 === 0) k.lamp(xe, y + dh / 2 - .75, zc + 3, { power: .6, range: 10, color: 0xf0f4ff }); } } });
  // façades de la cage : claustra de béton et entrée
  for (const [z, s] of [[z0 + .1, -1], [z1 - .1, 1]]) { for (let j = 0; j < Math.floor((yE - ys - 3) / .5); j++) if (j % 6 < 4) k.box('concrete', xe, ys + 3.1 + j * .5, z, 4.4, .24, .16, { col: [.82, .80, .75], surf: 'concrete' }); k.box('concrete', xe, ys + 2.7, z + s * .5, 4.4, .2, 1.6, { col: [.8, .78, .74], surf: 'concrete' }); k.light(xe, ys + 2.6, z + s * .7, .9, .07, .2, CHAUD); lueur(k, xe, ys + 2.4, z + s * 1, CHAUD, .8, 3, { vraie: .5 }); enseigne(k, s < 0 ? 'r8' : 'r7', xe + 1.4, ys + 2.95, z + s * 1.31, .8, .22, { ry: s < 0 ? Math.PI : 0 }); }
  // édicule du toit, sortie au sud ; matériel, linge, antennes
  k.box('concrete', xe, yE + 2.5, zc - .2, 4.8, .25, 9.6, { col: [.7, .69, .66], surf: 'concrete' }); for (const s of [-1, 1]) k.box('concrete', xe + s * 2.312, yE + .001, zc - .2, .2, 2.5, 9.4, { col: [.82, .80, .75], surf: 'concrete' }); k.box('concrete', xe, yE + .001, zc - 4.8, 4.8, 2.5, .2, { col: [.82, .80, .75], surf: 'concrete' }); k.box('concrete', xe, yE - .2, z1 - 2.2, 4.4, .22, 4.4, { surf: 'concrete' }); k.box('concrete', xe, yE - .2, z0 + 1.6, 4.4, .22, 3.2, { surf: 'concrete' }); for (const [z] of [[z1 - .1], [z0 + .1]]) k.box('concrete', xe, yE, z, 4.6, .8, .24, { surf: 'concrete' });
  aPart(k, 912, () => k.at(0, yE + .02, 0, 0, () => { chaiseBistro(k, -146.4, -89.9, 2.6); chaiseBistro(k, -145.1, -89.5, 3.5); })); k.box('wood', -145.8, yE + .02, -89.2, .5, .38, .36, { ry: .2, col: [.5, .4, .28], surf: 'wood' }); papiers(k, -148.2, yE + .024, -93.4, 1.6, 5); hvac(k, -145, yE, -92, .2); k.at(-166, yE, -93, 0, () => bouche(k)); k.at(-141, yE, -101, .3, () => antenne(k, 5)); k.at(-150, yE, -92, .1, () => malles(k)); futRouge(k, -139, -91, yE + .02, { gaz: 1 }); futRouge(k, -163.5, -103.6, yE + .02); for (const [a, b] of [[-155, -146], [-155, -146]]) { const z = a === b ? 0 : -103; k.cyl('steel', a, yE, z, .04, 2, { seg: 6, col: C.grey, surf: 'metal' }); k.cyl('steel', b, yE, z, .04, 2, { seg: 6, col: C.grey, surf: 'metal' }); cable(k, [a, yE + 1.95, z], [b, yE + 1.95, z], .12, .012); } if (k.era === 'soir') for (let i = 0; i < 4; i++) k.at(-153.6 + i * 2.1, yE + 1.88, -103, 0, () => vif(k, 'voile', 0, 0, 0, 0, { w: 1.5, h: 1.3, col: [[.82, .80, .75], [.42, .52, .64], [.62, .22, .18], [.78, .72, .52]][i], mode: 'rideau' }));
}
/** Dessus d'un immeuble au point (x, z). */
const toit = (k, x, z) => k.toits.find(b => x > b.x0 - .01 && x < b.x1 + .01 && z > b.z0 - .01 && z < b.z1 + .01);
/** Altitude praticable du toit au point donné : terrasson plat, ou pente de tuiles. */
function dessus(b, x, z) { if (!b) return null; if (b.style !== 'alpin') return b.yS; const W = b.x1 - b.x0, D = b.z1 - b.z0, l = (b.long ? D : W) / 2, d = b.long ? Math.abs(z - (b.z0 + b.z1) / 2) : Math.abs(x - (b.x0 + b.x1) / 2); return b.yE + (l - d) * .52 + .17; }
/** Planches jetées entre deux toits, de (xa, za) à (xb, zb). */
function pont(k, xa, za, xb, zb, o = {}) {
  const A = toit(k, xa, za), B = toit(k, xb, zb), ya = o.ya ?? dessus(A, xa, za), yb = o.yb ?? dessus(B, xb, zb); if (ya == null || yb == null) throw Error('pont sans toit ' + [xa, za, xb, zb]); const L = Math.hypot(xb - xa, zb - za), a = Math.atan2(xb - xa, zb - za), c = Math.cos(a), s = Math.sin(a), l = o.l ?? 1.1;
  if (Math.abs(yb - ya) > L * .8) { (k.pontsRates ??= []).push([xa, za, xb, zb, ya, yb]); return false; } const n = Math.round(l / .28); for (let i = 0; i < n; i++) { const e = (i - (n - 1) / 2) * .28, j = k.r.s(.12); k.beam('wood', [xa + c * e - s * (.6 + j), ya + .06, za - s * e - c * (.6 + j)], [xb + c * e + s * (.6 - j), yb + .06, zb - s * e + c * (.6 - j)], .25, .06, { col: [.62, .50, .36].map(v => v * k.r.r(.8, 1.15)) }); } k.beam(null, [xa - s * .7, ya, za - c * .7], [xb + s * .7, yb, zb + c * .7], l, .16, { surf: 'wood' }); for (const t of [.12, .88]) { const T = (t * L + .6) / (L + 1.2); k.beam('wood', [lerp(xa, xb, t) - c * l * .6, lerp(ya, yb, T) - .008, lerp(za, zb, t) + s * l * .6], [lerp(xa, xb, t) + c * l * .6, lerp(ya, yb, T) - .008, lerp(za, zb, t) - s * l * .6], .1, .1, { col: [.5, .4, .3] }); }
  if (o.garde) for (const q of [-1, 1]) rail(k, [[xa + c * q * l * .5, ya + .1, za - s * q * l * .5], [xb + c * q * l * .5, yb + .1, zb - s * q * l * .5]], { solid: 1 }); (k.ponts ??= []).push([xa, za, xb, zb, ya, yb]); return true;
}
export function liens(k) {
  k.zone('liens'); const P = (...a) => pont(k, ...a);
  // du faubourg à la place : au-dessus de la rue de l'Ouest puis du passage des Chats
  P(-119.6, -98, -104.6, -98, { l: 1.4, garde: 1 }); P(-119.6, -30, -104.6, -28, { l: 1.4, garde: 1 }); P(-47.4, -88, -38.6, -88); P(-47.4, -56, -38.6, -56); P(-70, -43.4, -70, -34.6); P(-52, -43.4, -52, -34.6); P(47.4, -88, 38.6, -88); P(47.4, -56, 38.6, -56); P(70, -43.4, 70, -34.6); P(54, -43.4, 54, -34.6);
  P(-7.4, -90, 7.4, -90, { l: 1.4, garde: 1 }); P(-90, 34.6, -90, 43.4); P(-54, 34.6, -54, 43.4); P(90, 34.6, 90, 43.4); P(56, 34.6, 56, 43.4); P(-47.4, 90, -38.6, 90); P(47.4, 90, 38.6, 90); P(-47.4, 56, -38.6, 56); P(47.4, 56, 38.6, 56);
  P(103.6, 60, 122.2, 60, { l: 1.4, garde: 1, yb: 8 + T0 + 8.4 + .1 }); P(-119.4, 97, -104.6, 97, { l: 1.4, garde: 1 }); P(-100, -104.6, -100, -119.4); P(60, -104.6, 60, -119.4);
  // câbles tendus au-dessus des grandes voies : prises de grappin et guirlandes
  for (const [x0, y0, z0, x1, y1, z1] of [[-38, 22, 14, -38, 22, -14], [38, 22, 14, 38, 22, -14], [-106, 20, 30, -118, 20, 30], [-9, 20, 160, 9, 20, 160], [-9, 19, 185, 9, 19, 185], [105, 21, 80, 119, 17, 80], [-222, 24, 60, -206, 18, 60]]) { { const L = Math.hypot(x1 - x0, z1 - z0) / (Math.abs(x0) === 9 ? .3 : 0), u = (x1 - x0) / L, v = (z1 - z0) / L; cable(k, [x0 - u, y0, z0 - v], [x1 + u, y1, z1 + v], .5, .03, 10); } k.beam(null, [x0, y0 - .25, z0], [x1, y1 - .25, z1], .12, .4, { surf: 'metal' }); }
  // échafaudages contre les façades : montée vers les toits de la place
  const mont = (x, z, ry, et, col) => k.at(x, sol(z) + T0, z, ry, () => echafaudage(k, { L: 4, et, libre: 1, bache: 1, col })); mont(-98, -5.9, 0, 6, [.24, .36, .44]); mont(96, -5.9, 0, 6, [.44, .30, .12]); mont(-44.6, 101, -Math.PI / 2, 6, [.24, .36, .30]); mont(104.4 + 1.9, 92, Math.PI / 2, 6, [.30, .32, .36]);
  void cheminee; void rateau; void vitrage; void balustrade; void CHAUD;
}
