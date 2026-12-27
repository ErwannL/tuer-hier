// Trois lieux intérieurs cachés : la salle de contrôle sous la tour, la chambre de l'agent 0 sous les bureaux, la galerie dans la voûte du barrage.
// Une porte ouverte à une époque montre où passer dans une autre (PORTES). Tout se tire dans des suites à part : le reste du site ne bouge pas.
import { CORE } from '../world/layout.js';
import { pol, RAD, lerp } from './builder.js';
import { C, WARM, COLD, ICE, RED, GREEN, rail, pipe, cabinet, rubble, rock, rebar, extinguisher, crate } from './parts.js';
import { apart } from './elan.js';
import * as O from './props/objets.js';
import { ecran, BLEU, VERT } from './props/outils.js';

const { plazaY: PY, terraceY: TY, terraceR: TR } = CORE, Y = PY + .02;
/** Époques où chaque passage est ouvert. */
export const PORTES = {
  nord: ['nuit', 'zenith', 'neige'], sud: ['crepuscule', 'zenith', 'neige', 'aube'], // salle de contrôle, de part en part quand les deux le sont
  chambre: ['zenith', 'neige', 'aube'], breche: ['nuit', 'crepuscule'],               // chambre : la porte, puis le trou du mur (caché derrière une tôle au crépuscule)
};
const ouvert = (k, p) => PORTES[p].includes(k.era);

// ---------- Salle de contrôle : tambour de la terrasse, sous la tour ----------
const AZ = { nord: 21, sud: 201 }, DEMI = 2.3, SALLE = 7.5, L = .95, HP = 2.5;
/** Paroi du tambour, percée de deux portes entre deux contreforts. Remplace l'anneau plein de noyau.js. */
export function tambour(k) {
  const o = { skip: 'bte', surf: 'concrete', g: .62 };
  for (const a of Object.values(AZ)) { k.ring('concrete', 0, 0, 0, TR, PY - .5, TY - .02, a + DEMI, a + 180 - DEMI, 35, o); k.ring('concrete', 0, 0, 0, TR, PY + HP, TY - .02, a - DEMI, a + DEMI, 1, { ...o, g: 1 }); k.ring('concrete', 0, 0, 0, TR, PY - .5, PY, a - DEMI, a + DEMI, 1, o); }
}
function controle(k) {
  const r = k.r, old = k.decay > .55, ruin = k.decay > .9, H = 4.4; k.zone('terrasse');
  k.inside(k => {
    k.ring('floor', 0, 0, 0, SALLE + .1, PY - .3, Y, 0, 360, 40, { skip: 'iob', surf: 'concrete', col: [.8, .82, .84] });
    k.ring('concrete', 0, 0, 0, SALLE + .1, PY + H, PY + H + .3, 0, 360, 40, { skip: 'iot', surf: 'concrete', col: [.7, .7, .7] });
    const w = Math.asin((L + .02) / SALLE) / RAD;
    for (const a of Object.values(AZ)) { k.ring('panel', 0, 0, SALLE, SALLE + .3, PY, PY + H, a + w, a + 180 - w, 20, { skip: 'bto', surf: 'concrete', col: [.62, .66, .66] }); k.ring('panel', 0, 0, SALLE, SALLE + .3, PY + HP, PY + H, a - w, a + w, 2, { skip: 'to', surf: 'concrete', col: [.62, .66, .66] }); }
    for (let i = 0; i < 16; i++) { const a = 9.75 + i * 22.5, [x, z] = pol(SALLE - .1, a); if (Math.min(...[21, 201, 381].map(g => Math.abs(a - g))) < 10) continue; k.box('steel', x, PY, z, .22, H, .3, { ry: -a * RAD, col: C.dark, surf: 'metal' }); }
    k.ring('steel', 0, 0, SALLE - .06, SALLE, PY + .02, PY + .2, 0, 360, 40, { skip: 'bo', col: C.dark }); for (const [q, y] of [[SALLE - .35, 3.75], [SALLE - .3, 3.4]]) k.tube('paint', Array.from({ length: 25 }, (_, i) => { const [x, z] = pol(q, i * 15); return [x, PY + y, z]; }), q > 7.17 ? .06 : .13, 8, { col: q > 7.17 ? C.red : C.grey });
    // couloirs radiaux
    for (const [nom, a] of Object.entries(AZ)) k.at(0, Y, 0, -a * RAD, () => {
      const l = TR - SALLE - .08, m = -(SALLE + l / 2 + .04); k.box('floor', 0, -.3, m, L * 2, .3, l + .2, { surf: 'concrete', col: [.8, .8, .8] }); k.box('concrete', 0, HP + .3, m, L * 2 + .6, .3, l, { surf: 'concrete' });
      for (const s of [-1, 1]) { k.box('concrete', s * (L + .15), 0, m, .3, HP + .3, l, { surf: 'concrete', g: .7 }); k.box('steel', s * (L - .015), .95, m, .03, .1, l, { col: C.dark }); k.decal('ligne', s * (L - .012), 1.35, m, s > 0 ? 270 : 90, l - .4, .2, { col: [.36, .50, .58], a: .8 }); }
      pipe(k, [[-L + .16, HP + .05, -SALLE - .1], [-L + .16, HP + .05, -TR + .2]], .09, { col: C.grey, surf: 0, fl: 4 }); k.tube('dark', [[L - .12, HP + .1, -SALLE - .1], [L - .14, HP + .04, m], [L - .12, HP + .1, -TR + .2]], .035, 5);
      for (let i = 0; i < 4; i++) { const z = -SALLE - 2 - i * 4.1, fl = old && r() < .5; k.box('steel', 0, HP + .22, z, .2, .08, 1.3, { col: C.black }); if (!(old && i === 2)) { k.light(0, HP + .19, z, .12, .03, 1.1, COLD, { flick: fl }); if (i % 2 === 0) k.lamp(0, HP - .3, z, { color: 0xd4ecff, range: 9, power: .45, flick: fl }); } }
      if (old) for (let i = 0; i < 5; i++) k.decal(r() < .5 ? 'tache' : 'fissure', r.s(.4), .01, -SALLE - 2 - i * 3, 'up', 1.5, 1.8, { a: .7, rot: r() * 360 });
      // le seuil : porte rabattue ou fermée
      const zp = -TR + .16; for (const s of [-1, 1]) k.box('steel', s * L, 0, zp, .12, HP, .26, { col: C.dark }); k.box('steel', 0, HP - .06, zp, L * 2, .12, .24, { col: C.dark });
      if (ouvert(k, nom)) { if (nom === 'nord' && ruin) { k.box('panel', .2, .05, -TR + 2.3, L * 1.7, .06, 2.3, { col: C.green, ry: .16, rx: .03 }); rubble(k, -.6, 0, -TR + 1.2, .5, 9, { surf: false }); } else { k.box('panel', L - .06, .03, -TR + 1.2, .06, HP - .1, 1.8, { col: C.green }); k.box('steel', L - .13, 1.05, -TR + 1.9, .06, .05, .3); } }
      else { k.box('panel', 0, 0, zp, L * 2, HP, .12, { col: C.green, surf: 'metal' }); for (const s of [-1, 1]) { k.box('steel', 0, .4 + (s > 0 ? 1.1 : 0), zp - .08, L * 1.8, .1, .05, { col: C.dark }); k.light(.55, 1.05, zp + s * .075, .1, .1, .03, RED, { mat: 'led' }); } if (ruin) k.at(0, .9, zp - .1, 0, () => { k.beam('steel', [-1, 0, 0], [1, .5, 0], .1, .1, { col: C.ochre }); }); }
    });
    // racine du Noyau : colonne de verre où descend la lumière
    k.lathe('concrete', 0, 0, [[1.75, PY], [1.75, PY + .35], [1.45, PY + .5], [0, PY + .5]], 24, { surf: 'concrete' }); k.lathe('steel', 0, 0, [[1.3, PY + .5], [1.3, PY + .8], [1.1, PY + .86], [0, PY + .86]], 24, { col: C.dark }); k.lathe('steel', 0, 0, [[0, PY + 3.5], [1.1, PY + 3.5], [1.35, PY + 3.7], [1.35, PY + H]], 24, { col: C.dark });
    k.cyl('glass', 0, PY + .8, 0, 1.05, 2.75, { seg: 24, open: true }); k.cbox('glass', 0, PY, 0, 2, H, 2); for (let i = 0; i < 6; i++) { const [x, z] = pol(1.16, i * 60); k.box('steel', x, PY + .8, z, .1, 2.8, .1, { ry: -i * 60 * RAD, col: C.dark }); }
    const feu = ruin ? .25 : old ? .6 : 1; for (let i = 0; i < 7; i++) k.lathe('led', 0, 0, [[.34 + .1 * Math.sin(i * 1.3), PY + 1.05 + i * .36], [.42 + .1 * Math.sin(i * 1.3), PY + 1.1 + i * .36], [.34 + .1 * Math.sin(i * 1.3), PY + 1.15 + i * .36]], 18, { col: [...ICE.map(v => v * feu * .55), ruin && i % 2 ? .4 : 1] }); k.lathe('steel', 0, 0, [[.16, PY + .8], [.16, PY + 3.6]], 10, { col: C.grey }); k.lamp(0, PY + 2.6, 2.2, { color: 0x9fd8e6, range: 13, power: ruin ? .5 : 1 }); k.lamp(0, PY + 2.6, -2.2, { color: 0x9fd8e6, range: 13, power: ruin ? .5 : 1 });
    // pupitres tournés vers la colonne, sièges, mur d'écrans
    for (const [i, a] of [66, 111, 156, 246, 291, 336].entries()) { const [x, z] = pol(4.1, a); k.at(x, Y, z, -a * RAD + Math.PI, () => { O.pupitre(k, { genres: [[0, 3, 1], [2, 1, 0], [1, 0, 3]][i % 3] }); O.chaise(k, r.s(.4), 1.05, r.r(2.6, 3.7), { tombe: ruin && i % 2 === 0 }); }); }
    for (const a of [99, 111, 123, 279, 291, 303]) { const [x, z] = pol(SALLE - .16, a); k.at(x, PY + 2.1, z, -a * RAD, () => ecran(k, 0, 0, .06, 0, 1.36, .85, [0, 1, 3][a % 5 % 3])); } for (const a of [111, 291]) { const [x, z] = pol(SALLE - .06, a); k.decal('temps', x, PY + 1.35, z, a + 180, .8); }
    for (const a of [54, 77, 145, 168, 234, 257, 325, 348]) { const [x, z] = pol(SALLE - .02, a); cabinet(k, x, Y, z, a + 180, { w: 1, h: 2.1, col: [.30, .34, .36] }); }
    for (const a of [76, 146, 256, 326]) { const [x, z] = pol(5, a); k.box('steel', x, PY + H - .16, z, 1.7, .17, .3, { ry: -a * RAD, col: C.black }); if (!(ruin && a > 200)) k.light(x, PY + H - .19, z, 1.5, .03, .18, COLD, { ry: -a * RAD, flick: old && a === 146 }); }
    for (let i = 0; i < 6; i++) { const a = 45 + i * 57, p = pol(1.7, a), q = pol(3.5, a + 14); k.tube('dark', [[p[0], Y + .3, p[1]], [p[0] * 1.3, Y + .04, p[1] * 1.3], [q[0], Y + .04, q[1]]], .04, 5); } { const [x, z] = pol(2.9, 21); k.decal('logo', x, Y + .012, z, 'up', 1.7, 1.7, { a: .7, rot: 21 }); }
    if (old) { for (const [a, R] of [[60, 6.2], [230, 6.1]]) { const [x, z] = pol(R, a); if (ruin) rubble(k, x, Y, z, 1, 16, { surf: false }); k.decal('suie', x, Y + .012, z, 'up', 3, 3, { a: .8 }); } }
    { const [x, z] = pol(5.9, 180); k.at(x, Y, z, Math.PI, () => { k.box('wood', 0, .72, 0, 1.5, .05, .7, { col: [.85, .74, .6] }); for (const s of [-1, 1]) k.box('steel', s * .68, 0, 0, .05, .72, .6, { col: C.dark }); k.cbox('wood', 0, 0, 0, 1.5, .77, .7); k.cyl('steel', -.55, .77, -.15, .02, .4, { seg: 6 }); k.light(-.55, 1.13, -.05, .2, .03, .12, WARM); }); k.lamp(x, Y + 1.5, z, { range: 6, power: .35 }); }
  });
}

// ---------- Chambre de l'agent 0 : bloc porteur ouest des bureaux ----------
export const CH = { a: -24, x: 2.3 };
/** Remplace le bloc plein de noyau.js : mêmes murs vus de dehors, une pièce dedans. Repère : +z vers la tour. */
export function chambre(k) {
  const [x, z] = pol(41, CH.a), old = k.decay > .55, ruin = k.decay > .9, neuf = k.decay < .05, porte = ouvert(k, 'chambre'), trou = ouvert(k, 'breche'), e = .3, W = 8, D = 5, B = -.52, T = 4.18, dx = CH.x, m = (mx, y0, mz, a, h, b) => k.box('concrete', mx, y0, mz, a, h, b, { c: .03, g: y0 < 0 ? .7 : 1, surf: 'concrete' });
  apart(k, 2400, k => k.at(x, Y, z, -CH.a * RAD, () => { const r = k.r;
    m(0, B, -D / 2 + e / 2, W, T - B, e); m(W / 2 - e / 2, B, 0, e, T - B, D - .02); const g = dx - .85, d = dx + .85; m((g - W / 2) / 2, B, D / 2 - e / 2, g + W / 2, T - B, e); m((d + W / 2) / 2, B, D / 2 - e / 2, W / 2 - d, T - B, e); m(dx, 2.2, D / 2 - e / 2, 1.7, T - 2.2, e); m(dx, B, D / 2 - e / 2, 1.7, -B, e);
    if (trou) { for (const s of [-1, 1]) m(-W / 2 + e / 2, B, s * (D / 4 + .32), e, T - B, D / 2 - .66); m(-W / 2 + e / 2, 2.15, 0, e, T - 2.15, 1.3); m(-W / 2 + e / 2, B, 0, e, -B, 1.3); for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1; rock(k, -W / 2 + .15 + r.s(.1), i * .115, s * .68, r.r(.18, .34)); if (i % 4 === 0) rebar(k, [-W / 2 + .15, .4 + i * .1, s * .62], [r.s(.6), r.s(.5), -s], .35); } for (let i = 0; i < 12; i++) rock(k, -W / 2 + r.s(1), 0, r.s(1.2), r.r(.08, .22)); }
    else m(-W / 2 + e / 2, B, 0, e, T - B, D - .02);
    if (k.era === 'crepuscule') k.casse('portail', { tenue: 900, masse: 70 }, () => k.at(-W / 2 - 1.05, 0, .2, Math.PI / 2, () => { k.box('corrug', 0, 0, 0, 2.6, 2.5, .08, { col: C.grey, surf: 'metal' }); for (const s of [-1, 1]) k.beam('steel', [s * 1.1, 0, -.6], [s * 1.1, 2, -.04], .07, .07, { col: C.dark }); k.decal('danger', 0, 1.6, .045, 180, .9); })); // la tôle qui cache le trou
    k.at(dx, 0, D / 2, 0, () => { for (const s of [-1, 1]) k.box('steel', s * .88, 0, .02, .1, 2.24, .12, { col: C.dark }); k.box('steel', 0, 2.2, .02, 1.86, .1, .12, { col: C.dark }); k.decal('n0', -1.2, 1.6, .012, 180, .32, .45); k.box('steel', 0, 2.42, .06, .5, .14, .1, { col: C.black }); k.light(0, 2.44, .115, .4, .09, .02, porte ? GREEN : RED, { mat: 'led' }); });
    if (porte) k.box('panel', dx + .82, .02, D / 2 - .85, .06, 2.16, 1.2, { col: C.green, surf: 'metal' }); else { k.box('panel', dx, 0, D / 2 - .12, 1.7, 2.2, .1, { col: C.green, surf: 'metal' }); for (const s of [-1, 1]) k.beam('paint', [dx - .9, 1.1 - s * .5, D / 2 + .03], [dx + .9, 1.1 + s * .5, D / 2 + .03], .02, .1, { col: [.9, .75, .1] }); }
    k.inside(k => {
      const H = 2.95, ix = W / 2 - e, iz = D / 2 - e; k.box('floor', 0, -.3, 0, W - .4, .305, D - .4, { surf: 'concrete', col: [.72, .70, .66] }); k.box('concrete', 0, H, 0, W - .4, .2, D - .4, { surf: 'concrete', col: [.8, .8, .78] });
      for (const s of [-1, 1]) { if (s > 0 || !trou) k.box('paint', s * (ix - .01), .005, 0, .02, 1.25, iz * 2, { col: [.34, .40, .36] }); k.box('steel', 0, 1.25, s * (iz - .01), s < 0 ? ix * 2 : 0, .03, .02, { col: C.dark }); } k.box('paint', 0, .005, -iz + .01, ix * 2, 1.24, .02, { col: [.34, .40, .36] });
      // un trait par jour, sur le mur du fond
      const n = { nuit: 365, crepuscule: 335, zenith: 185, neige: 65, aube: 1 }[k.era], cols = 15; for (let i = 0; i < n; i++) { const q = i / 5 | 0, j = i % 5, X = -.5 + (q % cols) * .24, Yy = 2.6 - (q / cols | 0) * .24, z = -iz + .008, a = r.s(.006); if (j < 4) k.quad('dark', [X + j * .04, Yy - .16, z], [X + j * .04 + .011, Yy - .16, z], [X + j * .04 + .011 + a, Yy, z], [X + j * .04 + a, Yy, z], { col: [.6, .6, .6] }); else k.quad('dark', [X - .02, Yy - .12, z + .002], [X + .15, Yy - .055, z + .002], [X + .15, Yy - .04, z + .002], [X - .02, Yy - .105, z + .002], { col: [.6, .6, .6] }); }
      // lit de fer, table, armoire, penderie, miroir retourné
      const lit = () => { for (const s of [-1, 1]) { k.box('steel', s * .98, 0, 0, .05, .85, .9, { col: C.dark }); k.box('steel', 0, .32, s * .43, 1.96, .06, .04, { col: C.dark }); } k.box('sack', 0, .37, 0, 1.9, .17, .84, { c: .05, col: [.62, .60, .54] }); k.box('sack', -.7, .53, 0, .42, .12, .6, { c: .05, col: [.74, .73, .68] }); k.box('sack', .35, .5, 0, 1.2, .07, .9, { c: .03, col: [.16, .20, .24], rz: neuf ? 0 : -.03 }); };
      k.casse('bureau', { mat: 'metal' }, () => k.at(ix - 1.15, 0, -iz + .5, 0, () => { if (ruin) k.at(0, .1, .2, .3, lit, .3); else lit(); k.cbox('metal', 0, 0, 0, 2, .56, .9); }));
      k.at(-.9, 0, -iz + .48, 0, () => O.bureau(k, { genre: old ? 5 : 2 })); O.chaise(k, -.8, -iz + 1.3, 2.7, { tombe: ruin });
      k.at(.25, 0, iz - .3, Math.PI, () => O.casiers(k, 3, { col: VERT })); extinguisher(k, -1.3, 0, iz, 0);
      if (!trou) k.at(-ix + .35, 0, .2, Math.PI / 2, () => O.vestiaire(k, 2)); else O.tenue(k, -2.2, -iz + .12);
      k.at(ix - .02, 1.15, .9, -Math.PI / 2, () => { k.box('wood', 0, 0, .02, .62, .9, .03, { col: [.7, .6, .48] }); for (const s of [-1, 1]) k.box('steel', s * .2, .1, .045, .03, .7, .02, { col: C.dark }); k.decal('temps', 0, .45, .036, 180, .3, .3, { a: .8 }); }); // le miroir, face au mur
      const P = [[-2.35, 1.75], [-2.05, 1.95], [-1.85, 1.62], [-2.55, 1.5], [-2.2, 1.42]]; for (const [i, [px, py]] of P.entries()) if (!neuf || i < 1) k.at(px, py, -iz + .012, 0, () => { k.imprime(['photoGrattee', 'photo', 'photoDos', 'postit', 'carnetNils'][i], 0, 0, 0, [.17, .17, .15, .08, .12][i], undefined, { debout: true, off: .003, n: 6, leve: .01 }); k.cyl('laque', 0, [.052, .052, .046, .034, .078][i], .009, .0045, .004, { seg: 10, col: [.55, .07, .04] }); }, 0, r.s(.15));
      k.box('steel', 0, H - .1, 0, .3, .1, 1.3, { col: C.black }); if (!ruin) k.light(0, H - .13, 0, .18, .03, 1.1, old ? WARM : [1, .9, .74], { flick: old }); k.lamp(0, H - .5, 0, { range: 9, power: old ? .55 : .8, flick: old }); k.lamp(-1.3, 1.6, -iz + .9, { range: 6, power: .4 });
      if (old) { for (let i = 0; i < 14; i++) k.at(r.s(3), .006 + i * .001, r.s(1.7), r() * 6, () => k.imprime(['formulaire', 'noteTechnique', 'presence', 'ficheSoins', 'lettre', 'formulaireSigne', 'planVol'][i % 7], 0, 0, 0, .2, undefined, { off: .001, n: 5, leve: .012, dos: [.8, .77, .68] })); k.decal('tache', 1, .01, .6, 'up', 2.4, 2.2, { a: .8 }); k.decal('coulure', 2.4, 1.6, -iz + .01, 180, .7, 2.4, { a: .7 }); }
      if (ruin) rubble(k, -2.6, 0, .9, .6, 12, { surf: false });
    });
  }));
}

// ---------- Galerie de visite dans la voûte du barrage, bout est ----------
export const GAL = { cx: 112, cz: -8, r0: 58.4, r1: 62.02, a0: 14.6, a1: 35.6, y: 36.2, top: 41.4, trou: [20.9, 25.3], t0: 59.95, t1: 62.02, baies: [[20.42, 1.55], [26.25, 1.55], [32.08, 1.4]] };
/** Voûte : même enveloppe que l'anneau d'origine, avec une trémie dans le couronnement et trois baies au-dessus du gouffre. */
export function voute(k, D0, D1, A0, A1) {
  const { cx, cz, top: T, trou: [h0, h1], t0, t1, baies } = GAL, o = { surf: 'concrete', g: .5, top: 'floor' }, st = (A1 - A0) / 30, n = (a, b) => Math.max(1, Math.round((b - a) / st)), Y0 = 37.2, Y1 = 38.75;
  k.ring('concrete', cx, cz, D0, D1, -12, T, A0, A1, 30, { ...o, skip: 'ti' }); for (const [a, b] of [[A0, h0], [h1, A1]]) k.ring('concrete', cx, cz, D0, D1, T - .5, T, a, b, n(a, b), { ...o, skip: 'bioe' });
  k.ring('concrete', cx, cz, D0, t0, T - .5, T, h0, h1, 2, { ...o, skip: 'bie' }); k.ring('concrete', cx, cz, t1, D1, T - .5, T, h0, h1, 2, { ...o, skip: 'boe' });
  for (const a of [h0, h1]) k.at(cx, 0, cz, -a * RAD, () => { const s = a === h0 ? 1 : -1, P = [[0, T - .5, -t0], [0, T - .5, -t1], [0, T, -t1], [0, T, -t0]]; k.quad('concrete', ...(s > 0 ? P : P.reverse()), { surf: 'concrete' }); });
  const f = (a, b, y0, y1, m) => k.ring('concrete', cx, cz, D0, D0 + .4, y0, y1, a, b, m ?? n(a, b), { surf: 'concrete', g: y0 < 0 ? .5 : 1, skip: 'bte' });
  f(A0, A1, -12, Y0, 30); f(A0, A1, Y1, T, 30); let a = A0; for (const [c, l] of baies) { f(a, c - l, Y0, Y1); a = c + l; } f(a, A1, Y0, Y1);
  for (const [c, l] of baies) { k.ring('concrete', cx, cz, D0, D0 + .4, Y0 - .2, Y0, c - l, c + l, 2, { surf: 'concrete', skip: 'bioe' }); k.ring('concrete', cx, cz, D0, D0 + .4, Y1, Y1 + .2, c - l, c + l, 2, { surf: 'concrete', skip: 'tioe' }); for (const s of [-1, 1]) k.at(cx, 0, cz, -(c + s * l) * RAD, () => { const P = [[0, Y0, -D0 - .4], [0, Y0, -D0], [0, Y1, -D0], [0, Y1, -D0 - .4]]; k.quad('concrete', ...(s < 0 ? P.reverse() : P), { surf: 'concrete' }); });
    k.casse('vitrine', { tenue: 700, masse: 90 }, () => { k.ring('glass', cx, cz, D0 + .12, D0 + .15, Y0, Y1, c - l, c + l, 2, { surf: 'glass', skip: 'btoe' }); for (const t of [-.5, 0, .5]) { const [x, z] = pol(D0 + .14, c + t * l * 1.33); k.box('steel', cx + x, Y0, cz + z, .06, Y1 - Y0, .1, { ry: -(c + t * l * 1.33) * RAD, col: C.dark }); } }); }
}
function galerie(k) {
  const { cx, cz, r0, r1, a0, a1, y, top: T, trou: [h0, h1], t0, t1, baies } = GAL, r = k.r, old = k.decay > .55, ruin = k.decay > .9, n = 9, P = (R, a, h = 0) => { const [x, z] = pol(R, a); return [cx + x, y + h, cz + z]; }, arc = (R, h, a, b, m = 10) => Array.from({ length: m + 1 }, (_, i) => P(R, lerp(a, b, i / m), h)), pose = (R, a, f, h = 0) => k.at(...P(R, a, h), -a * RAD, f); k.zone('barrage-voute');
  k.inside(k => {
    k.ring('floor', cx, cz, r0 - .05, r1 + .05, y - .3, y, a0 - .3, a1 + .3, n, { surf: 'concrete', skip: 'bioe', col: [.72, .74, .74] }); k.ring('concrete', cx, cz, r1, r1 + .2, y - .3, T - .45, a0 - .3, a1 + .3, n, { surf: 'concrete', skip: 'bto', g: .7 });
    for (const [q, w] of [[r0, t0], [t0, r1]]) for (const [a, b] of q === r0 ? [[a0 - .3, a1 + .3]] : [[a0 - .3, h0], [h1, a1 + .3]]) k.ring('concrete', cx, cz, q, w, T - .5, T - .45, a, b, Math.max(2, Math.round((b - a) / 2.4)), { surf: 'concrete', skip: 'tioe' });
    for (const a of [a0, a1]) pose((r0 + r1) / 2, a, () => k.box('concrete', (a === a0 ? -1 : 1) * .15, -.3, 0, .3, T - y, r1 - r0 + .2, { surf: 'concrete', g: .7 }));
    // escalier : du couronnement à la galerie, contre le mur amont
    { const mid = h1 - 3.75, run = 8, [x, , z] = P((t0 + t1) / 2, mid); k.at(x, y, z, -mid * RAD, () => { k.stairs('concrete', -run / 2, 0, 0, -Math.PI / 2, 1.98, T - y - .005, run, { solid: false, step: .2 }); rail(k, [[-run / 2, 0, 1], [run / 2, T - y, 1]], { solid: true }); }); }
    rail(k, arc(t0 - .06, T - y, h0 - .15, h1, 3), { solid: true }); rail(k, [P(t0 - .06, h0 - .15, T - y), P(t1, h0 - .15, T - y)], { solid: true });
    k.ring('steel', cx, cz, t0 - .02, t0 + .06, T, T + .02, h0, h1, 2, { skip: 'be', col: C.ochre }); { const [x, , z] = P((t0 + t1) / 2, h1 + .5); k.decal('zebra', x, T + .015, z, 'up', 1.4, .9, { rot: h1, a: .8 }); }
    // conduites, vannes, chemins de câbles
    pipe(k, arc(r1 - .34, 3.9, a0, h0 - 1, 5), .24, { col: VERT, surf: 0, fl: 3 }); pipe(k, arc(r1 - .34, 3.9, h1 + .5, a1, 5), .24, { col: VERT, surf: 0, fl: 3 }); pipe(k, arc(r1 - .2, .3, h1 + 1, a1, 5), .13, { col: C.grey, surf: 0, fl: 3 }); O.cheminCables(k, arc(r0 + .5, 4.1, a0, a1, 8), { w: .4 });
    for (const a of [15.6, 29, 34]) pose(r1 - .32, a, () => { k.cyl('paint', 0, 0, 0, .2, 3.7, { seg: 12, col: VERT }); for (const h of [.02, 1.2, 2.6]) k.cyl('paint', 0, h, 0, .29, .1, { seg: 12, col: VERT }); k.at(0, 1.55, .28, 0, () => { O.volant(k, 0, 0, 0, .26); k.beam('steel', [0, 0, -.2], [0, 0, 0], .05, .05); }); k.cyl('paint', .32, 1.9, .16, .1, .05, { seg: 14, col: C.white }); k.cbox('metal', 0, 0, .05, .5, 2.2, .6); });
    // poste du veilleur, bout est
    pose(r1 - .45, 31.6, () => { O.pupitre(k, { genres: [1, 0, 2] }); }); pose(60.1, 31.6, () => O.chaise(k, 0, 0, .3, { tombe: ruin })); k.casse('bureau', { mat: 'metal' }, () => pose(r0 + .55, 34.4, () => { k.box('steel', 0, .4, 0, 1.6, .05, .72, { col: C.dark }); for (const s of [-1, 1]) k.box('steel', s * .76, 0, 0, .05, .44, .7, { col: C.dark }); k.box('sack', 0, .45, 0, 1.55, .12, .68, { c: .04, col: [.24, .24, .15] }); k.box('sack', .5, .56, 0, .4, .1, .5, { c: .04, col: [.6, .58, .52] }); k.cbox('metal', 0, 0, 0, 1.6, .58, .72); }));
    k.casse('bureau', {}, () => pose(r0 + .5, 16.4, () => { k.box('wood', 0, .74, 0, 1.3, .05, .6, { col: C.warm }); for (const s of [-1, 1]) k.box('wood', s * .58, 0, 0, .06, .74, .54, { col: C.warm }); k.cbox('wood', 0, 0, 0, 1.3, .79, .6); })); pose(59.4, 15.05, () => k.at(0, 0, 0, Math.PI / 2, () => O.casiers(k, 3, { col: BLEU }))); pose(61.2, 27.9, () => crate(k, 0, 0, 0, .7, .3));
    // niveau d'eau peint, taches d'infiltration
    for (const [q, b] of [[18.5, 20.8], [28, 34]].entries()) { const m = (b[0] + b[1]) / 2, [x, , z] = P(r1 - .012, m); k.decal('ligne', x, y + 1.7, z, m + 180, (b[1] - b[0]) * 1.05, .14, { col: [.3, .55, .7], a: .8, off: .05 + q * .01 }); } for (const a of [16.2, 21, 29.6, 33]) { const [x, , z] = P(r1 - .03, a); k.decal('coulure', x, y + 1.7, z, a + 180, 1, 3.2, { a: .45 + k.decay * .4 }); } for (const a of [18, 24, 30]) { const [x, , z] = P(59.6, a); k.decal('tache', x, y + .012, z, 'up', 1.8, 2, { a: .5 + k.decay * .4, rot: a * 9 }); }
    { const [x, , z] = P(r1 - .02, 24.6); k.decal('barrage', x, y + 1.6, z, 204.6, 1.5); } { const [x, , z] = P(r1 - .02, 27.2); k.decal('sortie', x, y + 2.6, z, 207.2, .9); }
    for (const [i, a] of [17.4, 23.3, 29.2, 34].entries()) pose(60, a, () => { const fl = old && i === 1; k.box('steel', 0, T - y - .62, 0, 1.4, .13, .2, { col: C.black }); if (!(ruin && i === 3)) { k.light(0, T - y - .65, 0, 1.2, .03, .12, i % 2 ? COLD : WARM, { flick: fl }); k.lamp(0, T - y - 1.4, 0, { range: 9, power: .7, color: i % 2 ? 0xd4ecff : 0xffd9a8, flick: fl }); } });
    if (old) for (const a of [19, 28.4]) { const p = P(60, a); rubble(k, ...p, .7, 10, { surf: false }); }
    for (const [c, l] of baies) k.ring('steel', cx, cz, r0 - .04, r0 + .1, y + .97, y + 1.02, c - l, c + l, 2, { skip: 'e', col: C.dark });
  });
}

/** Zone « secrets » : après toutes les autres. */
export function lieux(k) { apart(k, 2101, controle); apart(k, 6035, galerie); }
