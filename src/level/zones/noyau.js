// Le Noyau : enceinte circulaire, barre de bureaux au nord, terrasse à quatre escaliers, tour nervurée, anneau de la machine.
import { CORE } from '../../world/layout.js';
import { pol, RAD, lerp, clamp, TAU, rng } from '../builder.js';
import { C, WARM, COLD, ICE, RED, rail, lampPost, wallLight, pipe, cable, door, extinguisher, cabinet, bench, planter, ivy, rubble, rebar, jersey, hvac, crate, slab, flood, rock } from '../parts.js';
import { apart } from '../elan.js';
import { tambour, chambre } from '../secrets-lieux.js';
import { bloc, conduite, bride, boulon, tour, gaine, vers, selon } from '../props/fins.js';

const { plazaY: PY, terraceY: TY, terraceR: TR, towerR: WR, gantryY: GY, gantryR: GR } = CORE;
/** Ouvertures de l'enceinte : azimut, demi-largeur en degrés, hauteur du linteau (0 = ciel ouvert). */
export const GATES = [[5, 6, 4.2], [23, 6, 4.2], [90, 5.6, 4.6], [137, 6, 0], [180, 6.5, 5], [215, 5.5, 0], [260, 5.6, 4.6], [305, 6, 0]];
const R0 = 44.6, R1 = 46;
/** Azimut à la fraction t d'un pan qui commence en s et dont le milieu est m (degrés, tours compris). */
const e0 = (t, s, m) => s + 2 * t * (((m - s) % 360 + 540) % 360 - 180);

export function noyau(k) {
  const old = k.decay > .55, ruin = k.decay > .9, r = k.r;
  // ---- Esplanade
  k.zone('esplanade');
  k.ring('floor', 0, 0, TR - .5, R1 + .3, PY - 2.4, PY + .02, 0, 360, 72, { surf: 'concrete', skip: 'ib', flat: true, col: [1, 1, 1] });
  for (const q of [30, 39]) k.ring('steel', 0, 0, q, q + .28, PY, PY + .03, 0, 360, 90, { skip: 'iob', col: C.dark });
  for (let a = 0; a < 360; a += 15) { const [x, z] = pol(35, a); bloc(k, x, PY - .1, z, .16, .135, 21, { ry: -a * RAD, col: [.72, .72, .72] }); }
  k.decal('logo', 0, PY + .035, 37.2, 'up', 5.4, 5.4, { a: .75 });
  for (const [a, , ] of GATES) { const [x, z] = pol(42.3, a); k.decal('zebra', x, PY + .03, z, 'up', 4, 2.6, { rot: a, a: .7 }); }
  // ---- Enceinte : pans courbes de hauteurs variées, contreforts, couronnement
  k.zone('enceinte');
  const tall = a => (a > 60 && a < 122) ? 9.6 : (a > 236 && a < 284) ? 9.4 : (a > 160 && a < 200) ? 7.4 : 4.6 + 1.5 * (Math.round(a / 15) % 2);
  const G = [...GATES].sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < G.length; i++) {
    const [g0, w0] = G[i], [g1, w1] = G[(i + 1) % G.length], a0 = g0 + w0, a1 = (i === G.length - 1 ? g1 + 360 : g1) - w1; if (a1 - a0 < 2) { continue; }
    const n = Math.max(1, Math.round((a1 - a0) / 7.5));
    for (let j = 0; j < n; j++) {
      const s = lerp(a0, a1, j / n), e = lerp(a0, a1, (j + 1) / n), m = (s + e) / 2 % 360, h = m > 322 || m < 60 ? 3.4 : tall(m), hit = ruin && m > 78 && m < 100;
      const jag = ruin && !(m > 60 && m < 122) && !(m > 236 && m < 284) && r() < .3 ? r.r(.8, 1.8) : 0;
      k.uo = r() * 3 | 0; k.ring('concrete', 0, 0, R0, R1, PY - 2, PY + h - jag, s, e, 3, { surf: 'concrete', g: .66 }); k.uo = 0;
      if (!jag) k.ring('concrete', 0, 0, R0 - .14, R1 + .14, PY + h, PY + h + .28, s, e, 3, { surf: 'concrete', col: [.86, .86, .86] });
      else for (let q = 0; q < 8; q++) { const [x, z] = pol(r.r(R0 + .2, R1 - .2), r.r(s, e)); rebar(k, [x, PY + h - jag, z], [r.s(.4), 1, r.s(.4)], r.r(.5, 1.2)); if (q < 4) rock(k, x, PY + h - jag - .1, z, .5); }
      const [bx, bz] = pol(R1 + .55, s); bloc(k, bx, PY - 3, bz, .7, h + 2.2, 1.5, { ry: -s * RAD, c: .05, g: .7, surf: 'concrete' });
      const [lx, lz] = pol(R0 - .01, m); if (j % 2 === 0 && h > 4) wallLight(k, lx, PY + 3.1, lz, m + 180, { w: 1.2, range: 12 });
      if (r() < .5 * k.decay) ivy(k, lx, PY + h - jag, lz, m + 180, 3, Math.min(4.5, h));
      if (r() < k.decay * .7) k.decal('coulure', ...(([x, z]) => [x, PY + h * .55, z])(pol(R0 - .01, lerp(s, e, .3))), m + 180, .9, h * .8, { a: .55 });
      k.decal('salete', lx, PY + .75, lz, m + 180, 5.6, 1.5, { a: .5 + k.decay * .4 });
      { const q = rng(Math.round(s * 13) + 7), H = h - jag, cr = [.90, .90, .89]; const [px, pz] = pol(R0 - .045, s); if (!jag || H > 3) k.box('concrete', px, PY - .05, pz, .62, H - .12, .13, { ry: -s * RAD, c: .02, g: .72, col: cr }); // pilastre à chaque reprise de banche
        for (const e of [.27, .73]) { const az = e0(e, s, m), [wx, wz] = pol(R0 - .012, az); k.at(wx, PY + 1.62, wz, az * -RAD, () => { k.box('dark', 0, -.045, 0, .1, .09, .03); k.box('steel', 0, -.05, .05, .11, .012, .13, { rx: .16, col: C.dark }); }); k.decal('coulure', wx, PY + 1.02, wz, az + 180, .34, 1.2, { a: .35 + .4 * k.decay }); }
        if (!jag) for (let u = 0; u < 3; u++) { const az = lerp(s, e, .1 + q() * .8), l = (.7 + q() * 1.6) * (.6 + .6 * k.decay), [wx, wz] = pol(R0 - .012, az); k.decal('coulure', wx, PY + h - l / 2 + .02, wz, az + 180, .35 + q() * .7, l, { a: .3 + .45 * k.decay }); }
        if (h > 4) for (const y of h > 7 ? [2.45, 4.9, 7.35] : [2.45]) if (y < H - .4) k.ring('dark', 0, 0, R0 - .004, R0 + .02, PY + y, PY + y + .024, s, e, 3, { skip: 'tboe' }); // joints creux des levées
        if (j % 2 && h > 4) k.decal('n' + (Math.round(m / 7.5) % 10), lx, PY + 3.15, lz, m + 180, .62, .87, { a: .8 - .4 * k.decay }); }
      // conduites au pied du mur
      if (j < n) for (const [rr, y, rad, col] of [[R0 - .28, .5, .11, C.grey], [R0 - .22, .85, .07, C.red]]) { const P = [0, .5, 1].map(t => { const [x, z] = pol(rr, lerp(s, e, t)); return [x, PY + y, z]; }); for (let u = 1; u < 3; u++) k.beam(null, P[u - 1], P[u], rad * 2, rad * 2, { surf: 'metal' }); conduite(k, P, rad, { col, bride: rad > .1, mur: p => { const l = Math.hypot(p[0], p[2]); return [p[0] * R0 / l, p[1], p[2] * R0 / l]; } }); }
    }
  }
  for (const [a, w, h] of GATES) { // jambages et linteaux
    if (a < 60) continue;
    for (const s of [-1, 1]) { const [x, z] = pol(45.3, a + s * (w + .3)); const H = h ? h + 5 : 6.4; bloc(k, x, PY - 2, z, 1.3, H + 2, 2.6, { ry: -a * RAD, c: .07, g: .7, surf: 'concrete' }); const [dx, dz] = pol(43.99, a + s * (w + .3)); k.decal('bande', dx, PY + 1.1, dz, a + 180, 1.25, .22); const [lx, lz] = pol(43.96, a + s * (w + .3)); wallLight(k, lx, PY + 3.4, lz, a + 180, { w: .5, range: 14, power: .8 }); }
    if (h) { const W = 2 * 45.3 * Math.sin(w * RAD) + 1.4, [x, z] = pol(45.3, a); bloc(k, x, PY + h, z, W, 5, 2.2, { ry: -a * RAD, c: .08, surf: 'concrete', g: .8 }); const [ox, oz] = pol(46.42, a); k.decal(a === 180 ? 'institut' : 'noyau', ox, PY + h + 2.6, oz, a, 6.6); const [ix, iz] = pol(44.18, a); if (a !== 180) k.decal('sortie', ix, PY + h + .9, iz, a + 180, 1.4); for (const s of [-.3, .3]) { const [qx, qz] = pol(45.3, a + s * w); k.light(qx, PY + h - .03, qz, 1.6, .04, .2, WARM, { ry: -a * RAD }); } k.lamp(...pol(45.3, a).toSpliced(1, 0, PY + h - .6), { range: 14 }); }
  }
  for (const [a, W] of [[90, 10], [260, 9]]) { const [x, z] = pol(41.4, a); bloc(k, x, PY - .3, z, W, 5.2, .7, { ry: -a * RAD, c: .06, g: .7, surf: 'concrete' }); bloc(k, x, PY + 4.9, z, W + .2, .18, .9, { ry: -a * RAD, c: .03, surf: 'concrete' }); const p = pol(41.76, a), q = pol(41.04, a); k.decal('temps', p[0], PY + 2.6, p[1], a, 1.5); k.decal('logo', q[0], PY + 2.6, q[1], a + 180, 2.6); wallLight(k, p[0], PY + 4, p[1], a, { w: 1.4 }); wallLight(k, q[0], PY + 4.3, q[1], a + 180, { w: 1.4 }); } // écrans : on ne voit pas la place depuis les portes
  // ---- Terrasse
  k.zone('terrasse');
  const stairW = 5.6, half = Math.asin(stairW / 2 / TR) / RAD;
  tambour(k); // percé de deux portes : salle de contrôle (secrets-lieux.js)
  k.ring('floor', 0, 0, WR - .5, TR + .35, TY - .55, TY, 0, 360, 72, { skip: 'i', surf: 'concrete', col: [1.02, 1.01, 1] });
  for (let a = 0; a < 360; a += 6) { const q = Math.min(...[0, 90, 180, 270, 360].map(g => Math.abs(a - g))); if (q < 8) continue; const [x, z] = pol(TR + .12, a); bloc(k, x, PY, z, .55, TY - PY - .5, .8, { ry: -a * RAD, c: .05, g: .66, surf: 'concrete' }); if (a % 12 === 0) { const [sx, sz] = pol(TR + .03, a + 3); k.box('dark', sx, PY + 1.3, sz, 1.1, 2.8, .1, { ry: -(a + 3) * RAD }); ventelles(k, a + 3); if (!old || r() < .45) k.light(...[sx * 1.002, PY + 2.92, sz * 1.002], .96, .075, .06, ICE.map(v => v * .7), { ry: -(a + 3) * RAD, mat: 'led', flick: old && r() < .4 }); } }
  for (let a = 0; a < 360; a += 30) { const [x, z] = pol(17, a); k.box('steel', x, TY - .1, z, .1, .112, 12.3, { ry: -a * RAD, col: C.dark }); }
  k.ring('steel', 0, 0, 11.35, 11.6, TY, TY + .012, 0, 360, 72, { skip: 'iob', col: C.dark });
  for (let q = 0; q < 4; q++) { // garde-corps maçonné + lisse
    const a0 = q * 90 + half + .4, a1 = q * 90 + 90 - half - .4; const gap = ruin && q === 0 ? [58, 66] : null;
    for (const [s, e] of gap ? [[a0, gap[0]], [gap[1], a1]] : [[a0, a1]]) { for (let j = 0; j < 9; j++) k.casse('muret', { tenue: 15000, masse: 1300 }, () => k.ring('concrete', 0, 0, TR - .15, TR + .3, TY - .1, TY + .72, lerp(s, e, j / 9), lerp(s, e, (j + 1) / 9), 2, { surf: 'concrete', skip: 'b', col: [.95, .95, .95] })); /* par travées de 3 m */ rail(k, Array.from({ length: 13 }, (_, i) => { const [x, z] = pol(TR + .08, lerp(s, e, i / 12)); return [x, TY + .72, z]; }), { h: .42 }); }
  }
  // Escaliers N E S O : palier à r 22,5, pied à r 32,2 (hors de la ronde au sol)
  for (let q = 0; q < 4; q++) { const a = q * 90; k.at(0, PY, 0, -a * RAD, () => {
    k.stairs('concrete', 0, .02, -32.2, Math.PI, stairW, TY - PY - .028, 32.2 - TR - .3, { step: .2, col: [1, 1, 1] });
    for (const s of [-1, 1]) { const x = s * (stairW / 2 + .22), pts = [[x, .02, -31], [x, .72, -31], [x, TY - PY + .8, -TR - .2], [x, TY - PY + .8, -TR + .3]]; // joues
      const P = [[-31, -.4], [-31, .85], [-TR - .4, 6.75], [-TR + .3, 6.75], [-TR + .3, -.4]]; for (const [sd, fl] of [[-.2, s < 0], [.2, s > 0]]) { const X = x + (s > 0 ? sd : sd), f = P.map(([z, y]) => [X, y, z]); const out = sd > 0; const T = (a, b, c, d) => out ? k.quad('concrete', a, d, c, b, { surf: 'concrete' }) : k.quad('concrete', a, b, c, d, { surf: 'concrete' }); T(f[4], f[3], f[2], [X, -.4, -TR - .4]); T([X, -.4, -TR - .4], f[2], f[1], f[0]); }
      k.quad('concrete', [x - .2, 6.75, -TR - .4], [x + .2, 6.75, -TR - .4], [x + .2, .85, -31], [x - .2, .85, -31], { surf: 'concrete' }); k.quad('concrete', [x - .2, 6.75, -TR + .3], [x + .2, 6.75, -TR + .3], [x + .2, 6.75, -TR - .4], [x - .2, 6.75, -TR - .4], { surf: 'concrete' }); k.quad('concrete', [x - .2, .85, -31], [x + .2, .85, -31], [x + .2, -.4, -31], [x - .2, -.4, -31], { surf: 'concrete' });
      for (let i = 0; i < 4; i++) { const t = (i + .5) / 4; k.light(x - s * .205, lerp(.35, 6, t), lerp(-30.6, -TR - .8, t), .02, .07, .5, WARM, { mat: 'led', flick: old && r() < .3 }); } }
      }); }
  k.lamp(0, PY + 2.4, 33, { range: 13, power: .6 }); k.lamp(33, PY + 2.4, 0, { range: 13, power: .6 });
  // Mobilier de terrasse : hors de l'anneau r 11,5 à 19,5 où marche la cible
  for (const a of [22, 47, 68, 112, 135, 158, 202, 225, 248, 292, 316, 338]) { const [x, z] = pol(21.9, a); if (a % 2 === 0 || a === 225) planter(k, x, TY, z, 3, 1.1, -a * RAD, .95); else bloc(k, x, TY, z, 1.6, 1.5, 1.1, { ry: -a * RAD, c: .06, g: .75, surf: 'concrete' }); k.cover.push({ pos: [x, TY, z], h: 1 }); }
  // blocs contre le tambour : raccourci double saut + rétablissement
  for (const a of [40, 128, 238, 322]) { const [x, z] = pol(TR + 1.75, a); bloc(k, x, PY, z, 3, 2.2, 2.6, { ry: -a * RAD, c: .07, g: .7, surf: 'concrete' }); const [x2, z2] = pol(TR + 1.2, a + 7); bloc(k, x2, PY, z2, 2.4, 4, 1.7, { ry: -(a + 7) * RAD, c: .07, g: .7, surf: 'concrete' }); }
  for (const a of [45, 135, 225, 315]) { const [x, z] = pol(20.6, a + 9); lampPost(k, x, TY, z, Math.PI - (a + 9) * RAD, { h: 4.6 }); }
  tower(k, old, ruin); offices(k, old, ruin); gantry(k, old, ruin); plaza(k, old, ruin);
}

/** Cadre, lames et appui d'une baie du tambour : l'air chaud de la salle sort là. */
function ventelles(k, a) { const [x, z] = pol(TR + .08, a), q = rng(Math.round(a) * 71); k.at(x, PY + 1.3, z, Math.PI - a * RAD, () => {
  for (const s of [-1, 1]) k.box('laque', s * .575, -.06, .02, .09, 2.92, .15, { c: .008, col: [.24, .26, .27] }); k.box('laque', 0, 2.78, .02, 1.24, .1, .17, { c: .008, col: [.24, .26, .27] }); k.box('concrete', 0, -.19, .05, 1.46, .13, .27, { c: .02, g: .8 });
  k.box('laque', 0, -.02, .05, .075, 2.82, .1, { c: .008, col: [.24, .26, .27] }); for (let i = 0; i < 13; i++) { const tordue = k.decay > .55 && q() < .22; for (const s of [-1, 1]) if (!(tordue && s > 0)) k.box('laque', s * .3, .06 + i * .21, .045, .47, .012, .1, { rx: .62, rz: tordue ? -.12 - q() * .2 : 0, col: [.30, .33, .34] }); }
  for (const s of [-1, 1]) for (const y of [.1, 1.4, 2.6]) boulon(k, s * .575, y, .1, .012, 'z'); k.decal('coulure', q() - .5, -.62, -.06, 180, .55, .95, { a: .28 + .5 * k.decay }); }); }
/** Fût de la tour en collision : 16 nervures pleines à flancs inclinés (on glisse dessus au lieu de buter), entre elles le mur en retrait. */
function futCol(k, top) {
  const P = []; for (let i = 0; i < 16; i++) for (const [o, R] of [[-1.3, WR - .6], [-.575, WR + .6], [.575, WR + .6], [1.3, WR - .6]]) { const t = i * 22.5 * RAD, s = Math.sin(t), c = Math.cos(t); P.push([s * R + c * o, -c * R + s * o]); }
  for (let i = 0; i < P.length; i++) { const [x, z] = P[i], [X, Z] = P[(i + 1) % P.length]; k.cquad('concrete', [x, TY, z], [x, top, z], [X, top, Z], [X, TY, Z]); }
}
/** Portes au pied de la tour ; celle du nord-ouest reste à l'écart du départ de l'escalier hélicoïdal, qui la barrait. */
export const PORTES_TOUR = [168.75, 326.25, 78.75, 258.75];
function tower(k, old, ruin) {
  const r = k.r; k.zone('tour'); const top = 49;
  for (let q = 0; q < 4; q++) { const P = [78.75, 168.75, 258.75, 326.25], a = P[q], b = q < 3 ? P[q + 1] : P[0] + 360, d = 8.4; k.lathe('concrete', 0, 0, [[WR + .9, TY], [WR + .9, TY + .7], [WR + .55, TY + 1]], Math.round((b - a) / 12), { surf: 'concrete', a0: a + d, a1: b - d }); for (const s of [-1, 1]) { const [x, z] = pol(WR + .76, a + s * d); bloc(k, x, TY - .02, z, .16, 1.04, .36, { ry: -(a + s * d) * RAD, c: .02, g: .8, surf: 'concrete' }); } } /* le socle s'ouvre aux portes : il en mangeait le bas */
  k.ring('concrete', 0, 0, 0, WR - .9, TY - 1, top, 0, 360, 32, { skip: 'bt', g: .8 }); futCol(k, top);
  for (let i = 0; i < 16; i++) { // nervures, fentes vitrées entre elles
    const a = i * 22.5, [x, z] = pol(WR - .35, a), cut = ruin && (a > 45 && a < 115) ? r.r(5, 9) : 0;
    bloc(k, x, TY, z, 1.15, top - TY - cut, 1.9, { ry: -a * RAD, c: .09, g: .74, uo: i * .37 }); const [x3, z3] = pol(WR + .75, a); if (a > 105 && a < 335) bloc(k, x3, TY, z3, .7, 5.5 + (i % 2) * 2.4, .6, { ry: -a * RAD, c: .07, g: .7, surf: 'concrete' }); // pas sur l'escalier hélicoïdal : ils en mangeaient la moitié
    if (cut) for (let q = 0; q < 6; q++) rebar(k, [x + r.s(.4), top - cut, z + r.s(.4)], [r.s(.6) + x * .06, 1, r.s(.6) + z * .06], r.r(.8, 2));
    const b = a + 11.25, [gx, gz] = pol(WR - .86, b);
    if (i % 2) k.at(gx, 0, gz, -b * RAD + Math.PI, () => { const y0 = 36.5, y1 = 47; const broken = ruin && b > 40 && b < 120; k.box('steel', 0, y0 - .1, 0, 1.25, y1 - y0 + .2, .06, { col: C.dark }); k.quad(broken ? 'dark' : 'window', [-.52, y0, .05], [.52, y0, .05], [.52, y1, .05], [-.52, y1, .05], { uv: [[i * 3 + .3, 0], [i * 3 + .62, 0], [i * 3 + .62, 3.1], [i * 3 + .3, 3.1]], col: [1, 1, 1, ruin ? .85 : 1] }); for (let q = 1; q < 6; q++) k.box('steel', 0, y0 + q * (y1 - y0) / 6, .06, 1.05, .07, .05, { col: C.dark }); });
    else { for (const y of [38, 41.6, 45.2]) { const [sx, sz] = pol(WR - .87, b); k.box('dark', sx, y, sz, .9, .5, .1, { ry: -b * RAD }); } pipe(k, [[...pol(WR - .72, b - 2)].toSpliced(1, 0, TY + .3), [...pol(WR - .72, b - 2)].toSpliced(1, 0, top - 2)], .09, { col: C.dark, surf: 0, fl: 4 }); }
  }
  for (const y of [32.4, 43.4]) k.lathe('concrete', 0, 0, [[WR - 1, y], [WR + .1, y], [WR + .1, y + .55], [WR - 1, y + .55]], 32, { col: [.9, .9, .9], surf: 'concrete' });
  // portes au pied, sigle
  for (const a of PORTES_TOUR) { const [x, z] = pol(WR - .1, a); k.at(x, TY, z, Math.PI - a * RAD, () => { bloc(k, 0, 0, -.2, 3.2, 3.7, 1.9, { c: .08, surf: 'concrete' }); }); const [dx, dz] = pol(WR + .66, a); door(k, dx, TY, dz, a, { w: 2.1, h: 2.5, red: true }); const [qx, qz] = pol(WR + .67, a); k.decal('noyau', qx, TY + 3.22, qz, a, 2.3); }
  // couronne
  k.ring('concrete', 0, 0, 0, 11.4, top, top + 1.5, 0, 360, 32, { surf: 'concrete', g: .85, top: 'floor' }); k.ring('concrete', 0, 0, WR - 1, 10.6, top - 1, top, 0, 360, 32, { skip: 't', col: [.85, .85, .85] });
  for (let i = 0; i < 32; i++) { const [x, z] = pol(11.35, i * 11.25 + 5.6); bloc(k, x, top - .5, z, .5, 1.6, .5, { ry: -(i * 11.25 + 5.6) * RAD, c: .04 }); }
  // griffes : quatre bras de béton et d'acier qui portent l'anneau
  const Y = top + 1.5;
  for (let q = 0; q < 4; q++) { const a = q * 90 + 45, brk = ruin && q === 0; k.at(0, Y, 0, -a * RAD, () => {
    const P = [[-8.6, -1], [-12.5, 4.5], [-15.6, 10.5], [-15.8, 17], [-13.2, 22]], N = brk ? 2 : 4; for (let i = 0; i < N; i++) { const w = 2.5 - i * .28; k.beam('concrete', [0, P[i][1], P[i][0]], [0, P[i + 1][1] + (i < N - 1 ? .5 : 0), P[i + 1][0]], w, w * 1.15, { c: .12, surf: 'concrete' }); for (const s of [-1, 1]) k.beam('panel', [s * (w / 2 + .06), P[i][1] + .3, P[i][0]], [s * (w / 2 + .06), P[i + 1][1], P[i + 1][0]], .12, w * .5, { col: C.dark }); k.beam('lamp', [0, P[i][1] + .5, P[i][0] + w * .6 + .12], [0, P[i + 1][1], P[i + 1][0] + w * .55 + .1], .1, .05, { col: [...ICE.map(v => v * .8), old ? .4 : 1] }); }
    if (brk) for (let i = 0; i < 16; i++) rebar(k, [r.s(.8), 10.35, -15.6 + r.s(.8)], [r.s(.5), 1, r.s(.5) - .2], r.r(1, 3)); else { k.box('steel', 0, 20.8, -13, 1.5, 2, 2, { c: .1, col: C.dark }); k.at(0, 14.5, -14.6, 0, () => { k.lathe('steel', 0, 0, [[0, -1.3], [.9, -1.3], [.9, 1.3], [0, 1.3]], 12, { col: C.grey }); }, Math.PI / 2); }
  }); }
  // socle du cœur, bobines
  k.lathe('concrete', 0, 0, [[5.5, Y], [4.6, Y + 1.6], [3.4, Y + 1.6], [3, Y + .8], [0, Y + .8]], 24); k.lathe('steel', 0, 0, [[2.4, Y + .8], [1.6, Y + 3.4], [.6, Y + 4.4], [0, Y + 4.5]], 20, { col: C.dark });
  for (let i = 0; i < 12; i++) { const [x, z] = pol(4.2, i * 30); k.at(x, Y + 1.6, z, 0, () => { tour(k, 'steel', [[.34, 0, .6], [.34, .04], [.3, .06], [.3, .44], [.26, .5], [0, .5]], 18, { col: C.dark }); for (let j = 0; j < 6; j++) boulon(k, Math.sin(j * TAU / 6) * .32, .04, Math.cos(j * TAU / 6) * .32, .018, 'y'); for (let j = 0; j < 5; j++) tour(k, 'laque', [[.08, .5 + j * .22, .5], [.2, .53 + j * .22, .75], [.21, .56 + j * .22], [.19, .59 + j * .22], [.1, .63 + j * .22], [.08, .72 + j * .22, .8]], 18, { col: C.white, vif: .3 }); k.cyl('steel', 0, .4, 0, .07, 1.2, { seg: 6, col: C.dark }); k.light(0, 1.6, 0, .16, .12, .16, ICE, { mat: 'led' }); }); }
  for (let i = 0; i < 5; i++) { const a = 20 + i * 71, p = pol(9.5, a), q = pol(3, a + 30); cable(k, [p[0], Y + .07, p[1]], [q[0], Y + 2.4, q[1]], -.6, .07, 8); }
  k.dyn.push({ type: 'machine', y: Y + 14.2 });
  k.glows.push({ type: 'core', pos: [0, Y + 14.2, 0] });
}

function offices(k, old, ruin) { // barre courbe sur pilotis, az -38 à 62
  const r = k.r, A0 = -38, A1 = 62, RI = 36.2, RO = 44.6, F0 = PY + 4.4, FH = 3.6, N = 3, seg = 20, top = F0 + FH * N; k.zone('bureaux');
  const st = (A1 - A0) / seg;
  for (let f = 0; f <= N; f++) k.ring('concrete', 0, 0, RI - .55, RO + .55, F0 + f * FH - .32, F0 + f * FH + .12, A0 - .6, A1 + .6, 34, { g: .9, top: f === N ? 'floor' : 'concrete' });
  k.ring(null, 0, 0, RI, RO, F0 - .32, top + .12, A0, A1, 34, { surf: 'concrete' });
  const hole = (i, f) => ruin && i > 15 && f > 0 && r() < .75; // angle est soufflé
  for (const [R, sgn] of [[RI, -1], [RO, 1]]) for (let f = 0; f < N; f++) for (let i = 0; i < seg; i++) {
    const a = A0 + i * st, b = a + st, m = (a + b) / 2, y0 = F0 + f * FH + .12, y1 = F0 + (f + 1) * FH - .32, sill = .75, W = 2 * R * Math.sin(st / 2 * RAD), [x, z] = pol(R * Math.cos(st / 2 * RAD), m), h = hole(i, f);
    k.at(x, 0, z, sgn > 0 ? Math.PI - m * RAD : -m * RAD, () => {
      bloc(k, 0, y0, -.12, W, sill, .3, { uo: i * .27 }); const wy = y0 + sill, wh = y1 - wy, n = 2;
      for (let q = 0; q < n; q++) { const w = W / n, cx = -W / 2 + w * (q + .5), smash = h || (old && r() < .22 * k.decay); k.quad(smash ? 'dark' : 'window', [cx - w / 2, wy, 0], [cx + w / 2, wy, 0], [cx + w / 2, y1, 0], [cx - w / 2, y1, 0], { uv: [[i * n + q + .04 + f * 50, f + .22], [i * n + q + .96 + f * 50, f + .22], [i * n + q + .96 + f * 50, f + .98], [i * n + q + .04 + f * 50, f + .98]], col: [1, 1, 1, old && r() < .3 ? .85 : 1] }); k.box('steel', cx - w / 2, wy, .03, .07, wh, .12, { col: C.dark }); if (smash) for (let s = 0; s < 3; s++) { const sx = cx + r.s(w * .4), e = r() < .5 ? wy : y1, l = r.r(.3, .9) * (e === wy ? 1 : -1); k.quad('glass', [sx - .25, e, .02], [sx + .25, e, .02], [sx + r.s(.2), e + l, .02], [sx + r.s(.2), e + l, .02]); } }
      k.box('steel', 0, wy, .03, W, .06, .12, { col: C.dark }); k.box('steel', 0, wy + wh * .7, .02, W, .05, .08, { col: C.dark });
      if (!h) habite(k, i, f, sgn, W, wy, y1, y0, old, ruin);
      bloc(k, -W / 2, y0 - .1, .3, .34, FH - .1, .75, { c: .04, uo: i * .19 + f * .41 }); bloc(k, 0, y0 - .1, .28, .14, FH - .1, .5, { c: .02 });
    });
  }
  for (const [a, s] of [[A0, 1], [A1, -1]]) { const [x, z] = pol((RI + RO) / 2, a + s * .5); bloc(k, x, PY - 1.5, z, .8, top - PY + 1.7, RO - RI + 1, { ry: -a * RAD, c: .07, surf: 'concrete', g: .7 }); const q = pol((RI + RO) / 2, a - s * .1); k.decal('logo', q[0], top - 3.4, q[1], a - s * 90, 4.6); }
  k.inside(k => { for (const [s, e, h, n] of [[A0, -30.2, .04, 2], [-30.2, -17.8, .024, 3], [-17.8, A1, .04, 19]]) k.ring('floor', 0, 0, RI - .5, RO + .4, PY, PY + h, s, e, n, { skip: 'iobe', flat: true }); }); /* plus bas dans la chambre : le sol y recouvrait les feuilles */
  // pilotis et noyaux porteurs, sous-face éclairée
  for (let a = A0 + 6; a < A1 - 2; a += 7.6) for (const R of [RI + 1, RO - 1]) { if (GATES.some(g => Math.abs(g[0] - a) < 4.2)) continue; const [x, z] = pol(R, a); bloc(k, x, PY - .5, z, .7, 4.7, 1.5, { ry: -a * RAD, c: .08, g: .68, surf: 'concrete' }); }
  for (const a of [-24, 41]) { if (a < 0) { chambre(k); continue; } const [x, z] = pol(41, a); bloc(k, x, PY - .5, z, 8, 4.7, 5, { ry: -a * RAD, c: .05, g: .7, surf: 'concrete' }); const [dx, dz] = pol(38.48, a); door(k, dx, PY + .02, dz, a + 180, { w: 1.9, h: 2.3 }); extinguisher(k, ...((q) => [q[0], PY, q[1]])(pol(38.49, a + 2.6)), a + 180); }
  for (let a = A0 + 5; a < A1; a += 10) { const [x, z] = pol(40.4, a); const fl = old && r() < .4, dead = old && r() < .35; k.box('steel', x, F0 - .42, z, 1.7, .1, .3, { ry: -a * RAD, col: C.black }); if (!dead) { k.light(x, F0 - .45, z, 1.5, .03, .18, COLD, { ry: -a * RAD, flick: fl }); k.lamp(x, F0 - .8, z, { color: 0xd4ecff, range: 13, power: .8, flick: fl }); } }
  // toit : acrotère, édicules, machines, antenne ; accès par la passerelle ou l'escalier est
  k.ring('concrete', 0, 0, RO + .2, RO + .55, top + .1, top + 1.1, A0, A1, 34, { surf: 'concrete', skip: 'b' });
  for (const [s, e] of [[A0, 36], [46, A1]]) k.ring('concrete', 0, 0, RI - .55, RI - .2, top + .1, top + .7, s, e, 14, { surf: 'concrete', skip: 'b' });
  for (const a of [-30, -22, -8, 12, 28, 52]) { const [x, z] = pol(41.8, a); hvac(k, x, top + .12, z, -a * RAD, r.r(.9, 1.4)); }
  { const [x, z] = pol(40.5, 2); bloc(k, x, top, z, 5, 2.9, 4, { ry: -2 * RAD, c: .06, surf: 'concrete' }); const [dx, dz] = pol(38.49, 2); door(k, dx, top + .12, dz, 182); }
  for (const [a, w] of [[-14, .22], [20, .3]]) pipe(k, [0, 1, 2, 3, 4].map(i => { const [x, z] = pol(39, a + i * 4 - 4); return [x, top + .55, z]; }), w, { col: C.grey }), [-4, 0, 4, 8, 12].forEach(d => { const [x, z] = pol(39, a + d); k.box('steel', x, top + .1, z, .1, .45, .5, { ry: -(a + d) * RAD, col: C.dark }); });
  { const [x, z] = pol(43, 58); k.at(x, top, z, 0, () => { k.cyl('steel', 0, 0, 0, .1, 9, { r1: .03, seg: 6, surf: 'metal' }); for (let i = 0; i < 4; i++) k.box('steel', 0, 3 + i * 1.6, 0, 1.4 - i * .2, .04, .04, { ry: i }); k.light(0, 9, 0, .14, .2, .14, RED, { mat: 'led' }); }); }
  if (old) { const [x, z] = pol(33, 55); rubble(k, x, PY, z, 3, 40); const [x2, z2] = pol(35.6, 50); rubble(k, x2, PY, z2, 2, 24); }
  for (const a of [-30, -12, 33]) ivy(k, ...((p) => [p[0], top + .3, p[1]])(pol(RI - .6, a)), a + 180, 3.4, 5.5);
  for (const s of [-34, 15, 57]) { const [x, z] = pol(RI - .62, s); pipe(k, [[x, PY + .2, z], [x, top + .2, z]], .07, { col: C.dark, surf: 'metal', fl: 3.6 }); }
}

/** Une fenêtre où quelqu'un travaille : store à lames, climatiseur sous l'allège, plante. Tirage local. */
function habite(k, i, f, sgn, W, wy, y1, y0, old, ruin) {
  const q = rng(i * 131 + f * 977 + (sgn > 0 ? 7 : 0)), wh = y1 - wy; for (const n of [0, 1]) { const w = W / 2, cx = -W / 2 + w * (n + .5), u = q(), bas = q(), v = q(); if (u < .46) { const p = u < .12 ? 1 : .22 + bas * .55, nl = Math.round(wh * p / .105), pend = old && v < (ruin ? .55 : .25) ? (v < .12 ? -1 : 1) * (.2 + bas * .5) : 0, col = [[.62, .60, .53], [.50, .53, .52], [.66, .62, .50]][i % 3]; k.box('laque', cx, y1 - .07, .035, w - .12, .06, .045, { col: C.grey });
      for (let l = 0; l < nl; l++) { const y = y1 - .08 - l * .105, t = l / nl, dy = pend * t * t * .5, L = w / 2 - .08; k.quad('laque', [cx - L, y - .088 + dy, .03], [cx + L, y - .088 - dy, .03], [cx + L, y - dy, .012], [cx - L, y + dy, .012], { col, shade: [1, 1, .72, .72] }); } } }
  if (q() < .17) { const x = (q() < .5 ? -1 : 1) * W * .25, y = y0 + .16; k.box('laque', x, y, .2, .78, .5, .3, { c: .012, col: [.60, .60, .55], g: .8 }); k.at(x - .12, y + .25, .352, 0, () => { k.at(0, 0, 0, 0, () => { k.lathe('dark', 0, 0, [[.19, 0], [0, .002]], 20); for (const R of [.06, .11, .155]) k.lathe('laque', 0, 0, [[R, .004], [R + .008, .008], [R + .016, .004]], 20, { col: [.42, .42, .4] }); }, Math.PI / 2); for (const a of [0, 1.05, 2.1]) k.box('laque', 0, -.19, .006, .012, .38, .008, { rz: a, col: [.42, .42, .4] }); }); for (let l = 0; l < 6; l++) k.box('dark', x + .26, y + .1 + l * .05, .351, .16, .014, .004); for (const s of [-1, 1]) k.beam('steel', [x + s * .3, y - .02, .04], [x + s * .3, y - .02, .38], .03, .04, { col: C.dark }); k.decal('coulure', x + .3, y0 - .32, .16, 180, .4, 1.1, { a: .4 + .4 * k.decay }); }
  if (k.decay > .1 && q() < .5) k.decal('coulure', -W / 2 + W * q(), wy - .4, .034, 180, .45, .8, { a: .3 + .5 * k.decay });
}
function gantry(k, old, ruin) {
  const r = k.r; k.zone('passerelle'); const lost = ruin ? [104, 128] : null, hs = 62, he = 104; // trémie de l'escalier : 62..104
  // escalier hélicoïdal r 9,7 à 11,3 : pied az -20, arrivée az 100
  const a0 = -20, a1 = 100, n = 44; k.ring(null, 0, 0, WR + .1, 11.3, t => lerp(TY, GY, t) - .35, t => lerp(TY, GY, t) + .02, a0, a1, 30, { surf: 'metal' });
  for (let i = 0; i < n; i++) { const a = lerp(a0, a1, (i + .5) / n), y = lerp(TY, GY, (i + 1) / n) - .006, w = (a1 - a0) / n; k.ring('grating', 0, 0, WR + .1, 11.3, y - .04, y, a - w * .55, a + w * .55, 1, { skip: 'bioe' }); k.ring('steel', 0, 0, 11.22, 11.3, y - .28, y + .05, a - w * .55, a + w * .55, 1, { col: C.dark }); }
  rail(k, Array.from({ length: 15 }, (_, i) => { const [x, z] = pol(11.28, lerp(a0, a1, i / 14)); return [x, lerp(TY, GY, i / 14), z]; }), { solid: true });
  const part = (s, e, R0) => { k.ring('concrete', 0, 0, R0, GR, GY - .35, GY, s, e, Math.max(2, Math.round((e - s) / 7.5)), { surf: 'concrete', top: 'floor', g: .8, col: [.95, .95, .95] }); };
  part(lost ? lost[1] : he, 360 + hs, WR - .4); part(hs, lost ? 96 : he, 11.5); if (lost) { part(96, he, WR - .4); /* palier d'arrivée de l'escalier : il tient encore */ apart(k, 961, k => rail(k, [96, 100, 104].map(a => { const [x, z] = pol(GR - .12, a); return [x, GY, z]; }))); }
  for (let i = 0; i < 16; i++) { const a = i * 22.5; if (lost && a > lost[0] - 4 && a < lost[1] + 4) { const [x, z] = pol(GR - 2, a); for (let q = 0; q < 8; q++) rebar(k, [x * .66, GY - .5, z * .66], [x * .05, r.s(.4), z * .05], 1.8); continue; } if (a > 40 && a < 104) continue; /* trémie : elles coupaient l'escalier à hauteur de tête */ k.at(0, GY - .35, 0, -a * RAD, () => { k.beam('concrete', [0, -.25, -GR + .3], [0, -1.9, -WR + .2], .5, .6, { c: .05, surf: 'concrete' }); bloc(k, 0, -.35, -(GR + WR) / 2, .5, .36, GR - WR); }); }
  if (lost) for (const a of lost) { const s = a === lost[0] ? -1 : 1; for (let q = 0; q < 14; q++) { const R = r.r(WR + .4, GR - .2), [x, z] = pol(R, a - s * .2), t = pol(1, a + s * 90 * -1); rebar(k, [x, GY - .18, z], [t[0], r.s(.5), t[1]], r.r(.4, 1.6)); if (q % 2) rock(k, x, GY - .3, z, .5); } }
  // passerelles : NE vers le toit des bureaux, SE et O vers deux tours d'escalier
  const spans = [[41, 35.9, F_TOP], [150, 37, GY], [285, 37, GY]], open = spans.map(s => [s[0] - 5.4, s[0] + 5.4]);
  const lip = (s, e) => { const m = Math.max(2, Math.round((e - s) / 6)); rail(k, Array.from({ length: m + 1 }, (_, i) => { const [x, z] = pol(GR - .12, lerp(s, e, i / m)); return [x, GY, z]; })); };
  const cuts = [...open, ...(lost ? [[96, lost[1]]] : [])].sort((a, b) => a[0] - b[0]); for (let i = 0; i < cuts.length; i++) { const s = cuts[i][1], e = i === cuts.length - 1 ? cuts[0][0] + 360 : cuts[i + 1][0]; if (e - s > 1) lip(s, e); }
  for (const [a, R, y1] of spans) k.at(0, 0, 0, -a * RAD, () => {
    const L = R - GR + .3, w = 2.6, y = z => lerp(GY, y1, (-z - GR + .3) / L); const A = [0, GY - .168, -GR + .3], B = [0, y1 - .168, -R];
    k.beam('concrete', A, B, w, .32, { surf: 'concrete', top: 'floor' }); for (const s of [-1, 1]) { k.beam('steel', [s * w / 2, GY - .35, -GR], [s * w / 2, y1 - .35, -R], .16, .62, { col: C.dark }); rail(k, Array.from({ length: 6 }, (_, i) => { const z = lerp(-GR - .1, -R, i / 5); return [s * (w / 2 - .05), y(z), z]; }), { solid: ruin ? 0 : 1 }); }
    for (let i = 1; i < 5; i++) { const z = lerp(-GR, -R, i / 5); k.light(0, y(z) - .37, z, 1, .03, .1, COLD, { mat: 'led' }); }
    if (a > 60) for (const s of [-1, 1]) { k.beam('steel', [s * 1.35, GY + 9, -WR + .4], [s * 1.35, GY - .1, -GR - 9], .07, .07, { col: C.black }); k.beam('steel', [s * 1.35, GY + 9.4, -WR + .4], [s * 1.35, GY - .1, -GR - 15], .07, .07, { col: C.black }); }
  });
  // tours d'escalier (rampes en chicane), pied au sol de l'esplanade
  for (const a of [150, 285]) { const [cx, cz] = pol(39.3, a); k.at(cx, PY, cz, -a * RAD, () => {
    const W = 5.2, D = 4.6, H = GY - PY, fl = 4, rise = H / fl; // volées selon x, paliers aux bouts
    for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]]) bloc(k, x, -.3, z, .5, H + 3.6, .5, { c: .05, g: .75, surf: 'concrete' });
    bloc(k, 0, 0, -D / 2 - .05, W, H + 3.2, .28, { surf: 'concrete', g: .7 }); bloc(k, 0, H + 3.2, 0, W + .7, .4, D + .7, { c: .06, surf: 'concrete' });
    const ln = 3.1, lw = 1.95; for (let f = 0; f < fl; f++) { const s = f % 2 ? 1 : -1, z = s * -1.05, y = f * rise; k.at(0, y, z, 0, () => k.stairs('concrete', s * ln / 2, .02, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, lw, rise - .02, ln, { solid: false, step: .19 })); bloc(k, -s * (ln / 2 + .55) * -1 * -1, y + rise - .22, 0, 1.15, .24, D - .3, { surf: 'concrete', top: 'floor' }); }
    bloc(k, 0, H - .22, D / 2 - .1 + .5, 2.8, .24, 1.4, { surf: 'concrete' });
    for (let f = 0; f < 4; f++) wallLight(k, 0, 2 + f * rise, -D / 2 + .1, 180, { w: .8, range: 8, power: .5 }); k.decal('n' + (a === 150 ? 2 : 3), 0, H + 1, -D / 2 - .2, 0, 1.9, 2.7); k.decal('logo', 0, 8, -D / 2 - .2, 0, 3.4);
  }); }
}
const F_TOP = PY + 4.4 + 3.6 * 3 + .12;

function plaza(k, old, ruin) {
  const r = k.r; k.zone('esplanade');
  for (const a of [14, 60, 74, 106, 152, 166, 195, 232, 246, 274, 292, 322, 345]) { if (a > 325 || a < 58) continue; const [x, z] = pol(41.8, a); lampPost(k, x, PY + .02, z, -a * RAD + Math.PI, {}); }
  // monolithes et bancs : abris, jamais sur la ronde (0,34)-(24,24)-(34,0)
  const M = [[52, 29.5, 4, 2.1, 1.6], [66, 37, 2.4, 2.9, 2.4], [108, 40, 5, 1.4, 1.2], [118, 29, 2.2, 3.4, 2.2], [160, 29, 3.4, 1.4, 1.4], [200, 31, 5, 2.1, 1.5], [222, 36, 2.6, 3.2, 2.6], [240, 28.4, 3, 1.3, 1.3], [252, 38.5, 4.4, 1.6, 1.4], [283, 29.5, 2.4, 2.7, 2.4], [298, 35, 5.4, 1.3, 1.3], [318, 29.5, 3, 2.2, 1.6], [340, 31, 5, 1.2, 1.2], [20, 31, 4, 1.3, 1.2]];
  for (const [a, R, sx, h, sz] of M) { const [x, z] = pol(R, a), ry = -a * RAD + r.s(.12); bloc(k, x, PY, z, sx, h, sz, { ry, c: .07, g: .68, surf: 'concrete', uo: r() }); k.box('steel', x, PY, z, sx + .06, .1, sz + .06, { ry, col: C.dark }); k.cover.push({ pos: [x, PY, z], h }); if (k.decay > .4 && r() < .6) k.decal('tache', x, PY + h, z, 'up', 1.2, 1.1, { a: .8, off: .004, rot: r() * 360 }); }
  for (const [a, R, w] of [[57, 41, 5], [70, 30, 3.4], [172, 40.5, 4], [188, 40.5, 4], [233, 41, 5], [274, 41, 4], [312, 40, 4], [328, 30, 4]]) { const [x, z] = pol(R, a); planter(k, x, PY, z, w, 1.5, -a * RAD, .8); k.cover.push({ pos: [x, PY, z], h: .8 }); }
  for (const a of [64, 112, 160, 206, 244, 290, 335]) { const [x, z] = pol(39.8, a); bench(k, x, PY + .02, z, -a * RAD); }
  for (const a of [70, 116, 166, 232, 294]) { const [x, z] = pol(R0 - .05, a); cabinet(k, x, PY + .02, z, a + 180); }
  for (const [a, s] of [[82, .5], [99, -.3], [252, .1]]) { const [x, z] = pol(36.5, a); jersey(k, x, PY + .02, z, -a * RAD + Math.PI / 2 + s); }
  if (old) { for (const [a, R, S] of [[80, 38, 3.4], [97, 42, 2.6], [101, 33, 2], [140, 26.6, 1.6], [246, 27, 2], [330, 27, 1.8]]) { const [x, z] = pol(R, a); rubble(k, x, PY, z, S, 34); } for (const [a, R, s] of [[86, 40, 7], [105, 37, 5], [30, 28, 5], [190, 36, 4]]) { const [x, z] = pol(R, a); k.decal('suie', x, PY + .03, z, 'up', s, s, { a: .7, rot: r() * 360 }); } }
  for (let i = 0; i < 16; i++) { const [x, z] = pol(r.r(27, 43), r() * 360); k.decal(r() < .5 * k.decay ? 'fissure' : 'tache', x, PY + .025, z, 'up', 3, 3, { a: .3 + .5 * k.decay, rot: r() * 360 }); }
  // câbles tendus entre l'enceinte et la terrasse
  for (const [a, b] of [[74, 60], [232, 246], [292, 310]]) { const p = pol(41.8, a), q = pol(TR + .2, b); cable(k, [p[0], PY + 5.4, p[1]], [q[0], TY + .6, q[1]], 1.3, .025, 10); }
}
