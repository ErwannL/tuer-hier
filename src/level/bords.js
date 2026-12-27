// Bords de routes et pleine nature : ce que l'Institut a laissé entre deux bâtiments. Balises, regards, caniveaux, ligne de service, traces d'usage, stations de mesure.
// Aucun tirage dans la suite commune : tout passe par apart.
import { RAD, cassant } from './builder.js';
import { apart } from './elan.js';
import { C, cable, tuft } from './parts.js';
import { malle } from './props/objets.js';
import { KAKI, ORANGE, led } from './props/outils.js';
import { bloc, sac, tour, graine } from './props/fins.js';

const BLANC = [.78, .78, .74];
/** Ce que les zones ont déjà bâti, au demi-mètre : rien ne se pose dans un mur, un pilier ou une marche. */
function occupation(k, P) {
  const pres = new Set(), G = new Map(), K = (x, z) => (Math.floor(x * 2) + 600) * 1300 + Math.floor(z * 2) + 600; for (const [x, z] of P) for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) pres.add(K(x + i * .5, z + j * .5));
  for (const { out: a } of [...k.coll.values(), ...k.collC.values()]) for (let i = 0; i < a.length; i += 9) { const ux = a[i + 3] - a[i], uy = a[i + 4] - a[i + 1], uz = a[i + 5] - a[i + 2], vx = a[i + 6] - a[i], vy = a[i + 7] - a[i + 1], vz = a[i + 8] - a[i + 2], n = Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)) / .45));
    for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) { const s = p / n, t = q / n, c = K(a[i] + ux * s + vx * t, a[i + 2] + uz * s + vz * t); if (!pres.has(c)) continue; let l = G.get(c); if (!l) G.set(c, l = []); l.push(a[i + 1] + uy * s + vy * t); } }
  return (x, z, r, y0, y1) => { for (let u = -r; u <= r + .01; u += Math.min(.5, r)) for (let v = -r; v <= r + .01; v += Math.min(.5, r)) for (const y of G.get(K(x + u, z + v)) ?? []) if (y > y0 && y < y1) return true; return false; };
}
/** Balise de rive ; perche à neige l'hiver. */
const balise = cassant('potelet', baliseNu, { tenue: 90, masse: 6 });
function baliseNu(k, s) {
  const casse = k.decay > .55 && k.r() < .3, rz = casse ? s * (.25 + k.r() * .5) : k.r.s(.02);
  if (k.era === 'neige') { k.at(0, 0, 0, 0, () => { k.cyl('paint', 0, 0, 0, .024, 2.3, { seg: 6, col: [.52, .07, .04], surf: 'metal' }); for (const y of [1.5, 1.95]) k.cyl('paint', 0, y, 0, .027, .16, { seg: 6, col: BLANC, open: true }); }, 0, rz); return; }
  k.at(0, 0, 0, 0, () => { k.box('paint', 0, -.02, 0, .1, .94, .05, { c: .012, col: BLANC, surf: 'metal' }); k.box('dark', 0, .66, 0, .114, .17, .064); for (const e of [-1, 1]) k.box('paint', 0, .7, e * .034, .05, .09, .008, { col: e > 0 ? [.9, .16, .05] : [.95, .9, .7] }); }, 0, rz);
}
/** Grille d'eau contre la bordure, plaque de regard dans la chaussée. */
function grille(k) { k.box('dark', 0, -.03, 0, .42, .042, .72); for (let i = 0; i < 7; i++) k.box('steel', 0, -.02, -.3 + i * .1, .42, .046, .035, { col: C.grey }); for (const s of [-1, 1]) k.box('steel', s * .23, -.02, 0, .04, .046, .76, { col: C.grey }); }
function regard(k) { k.lathe('steel', 0, 0, [[.4, -.02], [.4, .012], [.36, .016], [0, .016]], 20, { col: C.dark }); for (let i = -2; i <= 2; i++) k.box('steel', i * .12, .012, 0, .04, .01, Math.sqrt(.1 - i * i * .0144) * 1.8, { col: C.grey }); }
/** Poteau de la ligne de service : bois, traverse, deux isolateurs. */
const poteau = cassant('poteau', poteauNu, (g, h) => ({ haut: h - g }));
function poteauNu(k, g, h) { k.cyl('wood', 0, g - .6, 0, .13, h - g + .6, { r1: .09, seg: 9, col: [.62, .52, .42] }); k.cbox('wood', 0, g, 0, .24, h - g, .24); k.box('wood', 0, h - .5, 0, 1.3, .1, .1, { col: [.6, .5, .4] }); for (const s of [-1, 1]) { k.box('steel', s * .3, h - .72, 0, .03, .3, .03, { col: C.dark }); k.lathe('paint', s * .55, 0, [[.03, h - .4], [.055, h - .36], [.03, h - .31], [.05, h - .27], [0, h - .23]], 8, { col: [.66, .72, .70] }); } k.box('steel', 0, 1.7, .13, .16, .22, .02, { col: C.grey }); }

function route(k, { R, width, zone }, n, plein) {
  /** Pose f à la distance d et au décalage o si la place est libre sur le rayon r, de .2 à haut m. */
  const pose = (d, o, r, haut, f) => { const p = R.at(d), x = p.x + Math.cos(p.ry) * o, z = p.z - Math.sin(p.ry) * o; if (plein(x, z, r, p.y + .2, p.y + haut)) return false; R.put(d, o, f); return true; };
  const h = width / 2, r = k.r, vieux = k.decay > .55, L = R.length; k.zone(zone); const cote = n % 2 ? 1 : -1;
  for (let d = 6; d < L - 5; d += 11) for (const s of [-1, 1]) if (!(vieux && r() < .25)) pose(d, s * (h + .11), .3, 1.2, () => k.at(0, .1, 0, 0, () => balise(k, s)));
  for (let d = 15; d < L - 8; d += 32) { pose(d, cote * (h - .24), .3, 1, () => grille(k)); pose(d + 14, -cote * h * .3, .4, 1, () => regard(k)); }
  // caniveau technique, contre la bordure opposée aux balises de rive : dalles qui suivent la route, quelques-unes levées sur leurs câbles
  for (let d = 5; d < L - 5; d += 1.04) { const p = R.at(d), leve = r() < (vieux ? .16 : k.era === 'zenith' ? .08 : .02); pose(d, cote * (h + .56), .3, 1.6, (_, g) => { const f = Math.min(-.6, g - .8); k.box('concrete', 0, f, 0, .56, -f - Math.abs(p.slope) * .25, 1.05, { col: [.8, .8, .8], surf: 'concrete' }); k.at(0, -Math.abs(p.slope) * .2 - .01, 0, 0, () => { if (!leve) k.box('concrete', 0, .012, 0, .5, .06, .98, { c: .012, rz: r.s(vieux ? .05 : .012) }); else k.dur(() => { bloc(k, cote * .3, .08, 0, .5, .06, .98, { c: .012, rz: -cote * .5, ry: r.s(.2) }); for (const x of [-.13, 0, .12]) k.tube('dark', [[x, .02, -.5], [x + .02, .035, 0], [x, .02, .5]], .03, 5, { col: x ? C.black : [.5, .2, .08] }); }, { bas: .1 }); }, Math.atan(p.slope)); }); }
  // ligne de service : poteaux et deux fils
  const libre = (a, b) => { for (let i = 2; i < 19; i++) { const t = i / 20, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t - 2.8 * t * (1 - t); if (y - k.H(x, z) < 3.4 || plein(x, z, .4, y - 3.2, y + .2)) return false; } return true; }; // pas de fil à hauteur d'homme au-dessus d'une bosse ou d'un toit
  let prec = null; for (let d = 9, i = 0; d < L - 6; d += 24, i++) { const q = R.at(d), off = -cote * (h + 2.1), c = Math.cos(q.ry), s = Math.sin(q.ry), x = q.x + c * off, z = q.z - s * off, g = k.H(x, z) - q.y; if (g < -3.4 || g > 1.6 || plein(x, z, .6, q.y + Math.min(g, 0) - .5, q.y + 9)) { prec = null; continue; } const H = 7.1 + Math.max(0, g) * .5, tombe = vieux && i % 3 === 1; k.at(x, q.y, z, q.ry, () => poteau(k, g, H)); const P = [-1, 1].map(e => [x + c * e * .55, q.y + H - .23, z - s * e * .55]);
    if (prec) for (const e of [0, 1]) { if (prec.tombe && e || tombe && !e) { const [u, v, w] = prec.P[e]; k.tube('dark', [[u, v, w], [u + .15, v - 2.6, w + .1], [u - .1, v - 5.2, w + .25], [u + .3, v - 6.6 - Math.max(0, -g), w + .5]], .014, 4, { col: C.black, surf: 'metal' }); } else if (libre(prec.P[e], P[e])) cable(k, prec.P[e], P[e], .55 + (i % 2) * .15, .014, 10); } prec = { P, tombe }; }
  // traces d'usage : pneus, boue des bas-côtés, et ce que chaque époque y laisse
  for (let d = 8; d < L - 8; d += 9) { const u = r(), a = r(); if (u < .7) pose(d, (a < .5 ? -1 : 1) * (h * .42), .5, 1, () => k.decal('salete', 0, .013, 0, 'up', 3.6, .5, { rot: 90, a: .35 + .3 * k.decay })); if (u > .55) pose(d + 3, (a < .5 ? 1 : -1) * (h - .35), .5, 1, () => k.decal('tache', 0, .0135, 0, 'up', 1.3, 1.3, { rot: a * 360, a: .55 })); }
  for (let d = 12; d < L - 8; d += 13) { const u = r(), e = u < .5 ? 1 : -1, o = e === cote ? h + 1.4 : h + .8, v = r(); pose(d, e * o, .8, 1.6, (_, g) => { if (g < -1.6 || g > 1) return; k.at(0, g, 0, v * 6, () => {
    if (k.era === 'crepuscule' && v < .5) { malle(k, 0, -.03, 0, .7, .4, .46, 0, v < .25 ? KAKI : [.24, .17, .12]); if (v < .3) malle(k, .62, -.03, .2, .42, .5, .22, .4, [.30, .10, .07]); }
    else if (k.era === 'zenith' && v < .7) { k.box('wood', 0, -.3, 0, .045, 1.35, .045, { col: C.warm, surf: 'wood' }); k.box('paint', 0, .86, 0, .057, .2, .057, { col: ORANGE }); if (v < .35) k.tube('steel', [[0, .8, 0], [.5, .5, .3], [1, .8, .6]], .006, 4, { col: ORANGE, surf: 'metal' }), k.box('wood', 1, -.3, .6, .045, 1.35, .045, { col: C.warm, surf: 'wood' }); }
    else if (vieux) { for (let i = 0; i < 3; i++) tuft(k, r.s(.5), -.03, r.s(.5), .4 + r() * .3); if (v < .4) k.cyl('rust', .2, .05, 0, .06, .5, { seg: 7, surf: 'metal' }); }
  }); }); }
}
export function bords(k) { const L = k.routes ?? [], plein = occupation(k, L.flatMap(o => o.R.P)); L.forEach((o, i) => apart(k, 7000 + i * 17, k => route(k, o, i, plein))); }

// ---------- stations et dépôts isolés, posés par dev/level/placer.mjs ----------
/** Abri météo : caisse à persiennes sur pieds, girouette. */
export const abriMeteo = cassant('panneau', abriMeteoNu, { tenue: 700, masse: 50 });
function abriMeteoNu(k) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.beam('paint', [a * .34, -.3, b * .3], [a * .26, 1.25, b * .22], .06, .06, { col: BLANC });
  k.box('paint', 0, 1.22, 0, .74, .05, .62, { col: BLANC }); k.box('dark', 0, 1.27, 0, .56, .58, .44); for (const [x, z, w, ry] of [[0, .27, .62, 0], [0, -.27, .62, 0], [.33, 0, .5, 1.571], [-.33, 0, .5, 1.571]]) for (let i = 0; i < 7; i++) k.box('paint', x, 1.29 + i * .08, z, w, .085, .014, { ry, rx: ry ? 0 : (z > 0 ? .6 : -.6), rz: 0, col: BLANC }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('paint', a * .33, 1.24, b * .27, .05, .64, .05, { col: BLANC });
  k.box('paint', 0, 1.88, 0, .86, .05, .74, { c: .015, col: BLANC, rz: .06 }); k.cyl('steel', .5, -.2, .5, .03, 3.4, { seg: 7, col: C.grey }); bloc(k, .5, -.12, .5, .34, .2, .34, { c: .03 }); k.at(.5, 3.2, .5, k.r() * 6, () => { k.beam('steel', [0, 0, -.35], [0, 0, .35], .02, .02, { col: C.dark }); k.quad('paint', [.004, -.09, .2], [.004, -.09, .42], [.004, .11, .42], [.004, .07, .2], { col: ORANGE }); k.quad('paint', [-.004, .07, .2], [-.004, .11, .42], [-.004, -.09, .42], [-.004, -.09, .2], { col: ORANGE }); }); k.cbox('wood', 0, 0, 0, .8, 1.95, .7);
}
/** Station de mesure : dalle, coffret, panneau solaire, antenne, capteur au bout de son câble. */
export const station = cassant('panneau', stationNu, { tenue: 900, masse: 80 });
function stationNu(k) {
  const mort = k.decay > .9; bloc(k, 0, -.35, 0, 1.6, .45, 1.1, { c: .04, g: .75, surf: 'concrete' }); k.box('paint', -.3, .1, -.1, .62, .95, .42, { c: .02, col: KAKI }); k.box('dark', -.3, .3, .112, .5, .62, .012); k.box('paint', -.3, .32, .12, .47, .58, .014, { c: .004, col: KAKI }); k.decal('volt', -.3, .74, .128, 180, .2); k.box('steel', -.12, .55, .135, .03, .12, .03, { col: C.light }); if (!mort) led(k, -.48, .86, .13, [.3, 1, .45], .025, { flick: 1 });
  k.cyl('steel', .5, .1, 0, .035, 1.9, { seg: 8, col: C.grey, surf: 'metal' }); k.at(.5, 1.75, 0, 0, () => { k.box('dark', 0, 0, .05, .9, .03, .58, { col: [.35, .45, .8] }); k.box('steel', 0, -.03, .05, .94, .03, .62, { col: C.light }); for (let i = 1; i < 4; i++) k.box('steel', -.45 + i * .225, .031, .05, .008, .003, .57, { col: C.grey }); }, .7); k.cyl('steel', .5, 2, 0, .012, 1.1, { seg: 5, col: C.dark });
  k.tube('dark', [[-.3, .2, -.32], [-.5, .12, -.7], [-1, .02, -.9], [-1.5, .015, -.7]], .018, 5, { col: C.black }); k.cyl('steel', -1.55, -.1, -.7, .11, .28, { seg: 12, col: ORANGE }); k.cbox('metal', -.3, .1, -.1, .62, .95, .42); k.cbox('metal', .5, .1, 0, .1, 1.6, .1);
}
/** Grumes empilées entre quatre piquets. */
export const grumes = cassant('caisse', grumesNu, { tenue: 7000, masse: 900 });
function grumesNu(k) { const r = k.r; for (const [y, xs] of [[.18, [-.76, -.38, 0, .38, .76]], [.47, [-.57, -.19, .19, .57]], [.76, [-.38, 0, .38]]]) for (const x of xs) { const R = .178 + r() * .022, d = r.s(.12); k.at(x, y - .02, d, 0, () => { const q = graine(k, 4)() * 6; tour(k, 'bark', [[R * .98, -1.35], [R * 1.02, -.6], [R, 0], [R * .96, .7], [R * .95, 1.35]], 14, { vif: .3, bosse: (a, y) => R * (.05 * Math.sin(a * 2 + q) + .025 * Math.sin(a * 7 + y * 3 + q)) }); }, Math.PI / 2); for (const e of [-1, 1]) k.at(x, y - .02, d + e * 1.352, e > 0 ? 0 : Math.PI, () => { const F = R * (e > 0 ? .95 : .98), P = []; for (let i = 0; i <= 6; i++) { const t = i / 6; P.push([F * (1 - t), .001 + (i ? .003 : 0), i % 2 ? .68 : 1]); } tour(k, 'papier', P, 14, { col: [.62, .46, .28] }); }, Math.PI / 2); } for (const s of [-1, 1]) for (const z of [-.8, .8]) k.cyl('wood', s * 1.06, -.4, z, .05, 1.5, { seg: 6, col: C.warm }); k.cbox('wood', 0, 0, 0, 1.9, .66, 2.75); k.cbox('wood', 0, .66, 0, 1.15, .28, 2.75); }
/** Buses de béton en attente, l'une roulée à côté. */
export const buses = cassant('caisse', busesNu, { tenue: 9000, masse: 1100, mat: 'concrete' });
function busesNu(k) { const bus = (x, y, z, ry) => k.at(x, y, z, ry, () => k.lathe('concrete', 0, 0, [[.42, -.9], [.52, -.9], [.52, .9], [.42, .9], [.42, -.9]], 18, { col: [.9, .9, .9] }), Math.PI / 2); bus(-.54, .52, 0, 0); bus(.54, .52, 0, 0); bus(0, 1.42, 0, 0); for (const s of [-1, 1]) for (const z of [-.6, .6]) k.box('wood', s * 1.1, 0, z, .14, .14, .3, { rz: -s * .5, col: C.warm }); k.cbox('concrete', 0, 0, 0, 2.1, 1, 1.8); k.cbox('concrete', 0, 1, 0, .9, .9, 1.8); }
/** Muret de sacs de sable, en arc. */
export const sacs = cassant('sacs', sacsNu, { tenue: 3500, masse: 600 });
function sacsNu(k) { const r = k.r; for (let y = 0; y < 4; y++) for (let i = 0; i < 6 - (y > 2); i++) { const a = (-50 + i * 20 + (y % 2) * 10) * RAD, R = 1.7; k.at(Math.sin(a) * R, y * .185 + .0, -Math.cos(a) * R + 1.5, -a + r.s(.08), () => sac(k, 0, 0, 0, .6, .215, .34, { col: [.62 + r.s(.05), .55, .40], rz: r.s(.04) }, i * .4 + y)); } for (const i of [-1, 0, 1]) { const a = i * 36 * RAD; k.cbox('dirt', Math.sin(a) * 1.7, 0, -Math.cos(a) * 1.7 + 1.5, 1.1, .76, .36, { ry: -a }); } }
