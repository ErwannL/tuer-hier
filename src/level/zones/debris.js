// Débris figés. Trois voies du belvédère est (y 30) au quai du Noyau (y 20,6). Mêmes appuis à toutes les époques :
// récentes, morceaux de bâtiment suspendus ; anciennes, viaduc d'essai (piles et tabliers neufs) et charges de grue.
import * as THREE from 'three';
import { Kit, lerp, pol, RAD, TAU, rng } from '../builder.js';
import { C, WARM, COLD, RED, ICE, slab, rail, rebar, rock, container, lattice, crate, barrel, jersey, hvac, lampPost, cable, door, wallLight, tuft, bench, rubble, pipe } from '../parts.js';
import { wall } from '../route.js';
import { apart } from '../elan.js';
import { bloc } from '../props/fins.js';

// [voie, x, z, dessus, sx, sz, épaisseur, habillage]
export const STONES = [
  ['A', 153, -30, 29.2, 8, 8, 1.6, 'bureau'], ['A', 141, -26, 28.4, 9, 7, 1.4, 'dalle'], ['A', 128.6, -31, 29.5, 8, 7.4, 2.2, 'jersey'], ['A', 116.6, -27, 28, 12.2, 2.44, 0, 'conteneur'], ['A', 100.6, -24, 26.6, 13, 10, 1.8, 'etage'], ['A', 86.6, -18, 25.2, 8, 7, 1.7, 'dalle'], ['A', 74.6, -13, 23.6, 8, 6, 1.5, 'marches'], ['A', 63.6, -7.5, 22, 7.4, 7.4, 2, 'dalle'],
  ['B', 152.4, -20.2, 27.8, 6, 5.4, 1.4, 'dalle'], ['B', 131, -12.4, 27.2, 7.4, 6.4, 1.6, 'cabine'], ['B', 109.5, -7, 26.2, 8, 6.4, 1.7, 'dalle'], ['B', 90.6, -5.4, 24.7, 7, 6.4, 1.5, 'bureau'], ['B', 78, -1.6, 23.7, 13.6, 1.5, 1.1, 'poutre'],
  ['C', 152.6, -41, 30.9, 6.4, 6, 1.5, 'dalle'], ['C', 134.6, -40.6, 33.4, 4.6, 4.6, 1.3, 'dalle'], ['C', 126.4, -45, 35, 7, 6.4, 1.6, 'cage'], ['C', 111.6, -43, 34.6, 15.4, 1.6, 1.2, 'poutre'], ['C', 97.4, -40.6, 33.2, 8, 7, 1.6, 'dalle'], ['C', 77.6, -33.4, 31.3, 7.4, 6.4, 1.5, 'jersey'], ['C', 66.4, -27, 30.4, 7, 6, 1.6, 'dalle'], ['C', 55.6, -21.4, 29.9, 6, 6, 1.5, 'dalle'], ['C', 48.6, -19, 30, 4.4, 5, 1.3, 'dalle'],
];
// pans de mur où courir : [x0, x1, z, bas, haut]
const RUNWALLS = [[136.4, 146.6, -12.2, 26.2, 32.6], [95.6, 104.6, -2.2, 24.4, 31], [132, 141, -47.8, 31.4, 38]];
// mobiles : fonction pure du chrono
export const MOVERS = [
  { size: [5, .9, 5], c: [120.4, 26.7, -12], d: [2.6, .1, 1.5], w: .55, p: 0 },
  { size: [5.4, 1, 5], c: [143, 32.3, -42.4], d: [0, 1.7, 0], w: .5, p: 1 },
  { size: [5.2, .9, 5], c: [87.6, 32.2, -37.4], d: [2, .3, 1.2], w: .5, p: 2 },
  { size: [4.6, .9, 4.6], c: [100, 25.6, -12.6], d: [.6, .35, 1.4], w: .42, p: .6 },
  { size: [4.2, .9, 4.2], c: [108, 31.2, -33.8], d: [0, 1.6, .4], w: .6, p: 3 },
];
export function debris(k) {
  const r = k.r, broken = k.decay > .55, ruin = k.decay > .9; k.zone('debris');
  // ---- Belvédère est et quai d'arrivée
  bloc(k, 168, 28.4, -30, 16, 1.66, 13, { c: .08, surf: 'concrete', top: 'floor', g: .8 }); k.quad('floor', [160, 30.075, -23.5], [176, 30.075, -23.5], [176, 30.075, -36.5], [160, 30.075, -36.5]);
  for (const z of [-34.5, -25.5]) for (const x of [162, 168]) bloc(k, x, 6, z, 1.3, 22.6, 1.3, { c: .08, g: .6, surf: 'concrete' });
  rail(k, [[160.2, 30.06, -36.3], [176, 30.06, -36.3]]); rail(k, [[176, 30.06, -23.7], [160.2, 30.06, -23.7]]); k.decal('bande', 160.6, 30.08, -30, 'up', 11, .6, { rot: 90 }); k.decal('danger', 170, 31.6, -36.42, 0, .1, .1);
  wall(k, 174.5, -36.5, 186, -36.5, 30, 4.2, .6, { cap: true, sink: 3 }); wall(k, 174.5, -23.5, 186, -23.5, 30, 3.2, .6, { cap: true, sink: 3 }); wallLight(k, 180, 32.6, -36.19, 180, { range: 14 }); wallLight(k, 180, 32.2, -23.81, 0, { range: 12 }); lampPost(k, 172, 30.06, -35.4, Math.PI); lampPost(k, 172, 30.06, -24.6, 0); k.decal('temps', 177, 32, -36.19, 180, 1.1); k.decal('danger', 175.4, 31.9, -36.19, 180, 1.2); crate(k, 183, 30, -34.6, 1.2, .3); barrel(k, 183.4, 30, -26); barrel(k, 182.6, 30, -25.4, C.red);
  bloc(k, 53, 18.4, -6, 13, 2.3, 17, { c: .08, surf: 'concrete', g: .8 }); k.quad('floor', [46.4, 20.715, 2.5], [59.5, 20.715, 2.5], [59.5, 20.715, -14.5], [46.4, 20.715, -14.5]); for (const z of [-12, 0]) bloc(k, 57.5, -9, z, 2, 27.5, 2, { c: .1, g: .5, surf: 'concrete' }); k.at(46.6, 19.9, 0, Math.PI / 2, () => k.stairs('concrete', 0, 0, .6, 0, 8, .8, 1.2, { step: .2, sink: 1 })); k.at(0, 0, 0, 0, () => k.cbox('concrete', 46.2, 18.6, 0, 1.6, 1.45, 8));
  rail(k, [[59.3, 20.7, 2.3], [56.7, 20.7, 2.3]]); apart(k, 31, k => rail(k, [[54.1, 20.7, 2.3], [47, 20.7, 2.3]])); /* ouvert au droit de la passerelle de service */ rail(k, [[47, 20.7, -14.3], [59.3, 20.7, -14.3], [59.3, 20.7, -11.6]]); k.decal('bande', 59, 20.73, -4.4, 'up', 14, .6, { rot: 90 }); lampPost(k, 51, 20.7, -13.4, Math.PI); lampPost(k, 51, 20.7, 1.4, 0);
  // Escalier de service : on remonte du fond du gouffre
  k.at(70, -8, 9, Math.PI / 2, () => { const fl = 8, rise = 28.7 / fl, ln = 5, lw = 1.7; for (let f = 0; f < fl; f++) { const s = f % 2 ? 1 : -1, y = f * rise; k.at(0, y, s * -.95, 0, () => k.stairs('grating', s * ln / 2, .02, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, lw, rise - .02, ln, { solid: false, step: .2, surf: 'metal' })); k.box('panel', -s * (ln / 2 + .75), y + rise - .14, 0, 1.55, .16, 3.8, { surf: 'metal', col: C.dark }); rail(k, [[-s * (ln / 2 + 1.5), y + rise, -1.9], [-s * (ln / 2 + 1.5), y + rise, 1.9]]); } for (const x of [-4.1, 4.1]) for (const z of [-2, 2]) k.box('steel', x, -1, z, .24, 31.6, .24, { col: C.dark, surf: 'metal' }); for (let f = 0; f < fl; f++) for (const z of [-2, 2]) { k.beam('steel', [-4.1, f * rise, z], [4.1, (f + 1) * rise, z], .09, .09, { col: C.dark, surf: 'metal' }); k.box('steel', 0, f * rise, z, 8.2, .16, .12, { col: C.dark, surf: 'metal' }); } k.light(0, 29.6, 0, 1, .06, .2, WARM); });
  k.at(0, 0, 0, 0, () => { k.box('grating', 62.4, 20.62, 12.6, 13, .08, 2.6, { surf: 'metal' }); k.box('grating', 55.4, 20.62, 7.6, 2.6, .08, 11.4, { surf: 'metal' }); for (const z of [11.4, 13.8]) k.beam('steel', [55, 20.45, z], [70, 20.45, z], .14, .34, { col: C.dark }); rail(k, [[68.6, 20.7, 13.8], [54.2, 20.7, 13.8], [54.2, 20.7, 2.6]]); rail(k, [[66.4, 20.7, 11.4], [56.6, 20.7, 11.4], [56.6, 20.7, 2.6]]); });
  // ---- Appuis
  for (const [lane, x, z, y, sx, sz, th, kind] of STONES) k.at(x, y, z, 0, () => broken ? ruinStone(k, lane, sx, sz, th, kind) : newStone(k, y, sx, sz, th, kind, lane));
  for (const [x0, x1, z, y0, y1] of RUNWALLS) { const L = x1 - x0, h = y1 - y0; k.at((x0 + x1) / 2, y0, z, 0, () => {
    if (broken) { bloc(k, 0, 0, 0, L, h, .5, { c: .05, surf: 'concrete', g: .8 }); for (const s of [-1, 1]) for (let q = 0; q < 9; q++) { const yy = r() * h; rock(k, s * L / 2, yy, 0, r.r(.3, .75)); if (q % 2) rebar(k, [s * L / 2, yy, 0], [s, r.s(.4), r.s(.3)], r.r(.5, 1.6)); } for (let q = 0; q < 8; q++) { rock(k, r.s(L / 2), -.25, 0, r.r(.3, .7)); } k.decal('temps', 1, h * .62, .26, 180, 1.4, 1.4, { a: .8 }); k.decal('fleche', -2, h * .6, .26, 180, 1.2, 1.2, { a: .5 }); if (r() < .6) k.box('dark', -L * .3, h * .5, 0, 1.2, 1.2, .56); }
    else { k.box('panel', 0, 0, 0, L, h, .4, { surf: 'metal', col: C.light }); for (const s of [-1, 0, 1]) { k.box('steel', s * (L / 2 - .3), -y0 - 9, 0, .4, y0 + 9, .36, { col: C.dark, surf: 'metal' }); /* sous le pan, pas devant : on y court */ } k.decal('bande', 0, .5, .21, 180, L - 1, .4); k.decal('institut', 0, h * .6, .21, 180, 5); }
  }); }
  // ---- Mobiles
  for (const [i, m] of MOVERS.entries()) {
    const kit = new Kit({ era: k.era, decay: k.decay, seed: 50 + i, H: k.H }), [sx, sy, sz] = m.size; kit.zone('mobile');
    kit.at(0, sy / 2, 0, 0, () => { if (broken) { slab(kit, sx, sz, sy * 1.5, { surf: 0, top: 'floor', j: .35, bars: .8 }); for (let q = 0; q < 5; q++) rock(kit, kit.r.s(sx * .3), 0, kit.r.s(sz * .3), .2); }
      else { kit.box('panel', 0, -sy, 0, sx, sy, sz, { c: .04, col: C.ochre }); kit.quad('grating', [-sx / 2, .01, sz / 2], [sx / 2, .01, sz / 2], [sx / 2, .01, -sz / 2], [-sx / 2, .01, -sz / 2]); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.beam('steel', [a * sx * .47, 0, b * sz * .47], [0, 6, 0], .05, .05, { col: C.dark }); kit.box('steel', 0, 5.7, 0, .5, .9, .4, { col: C.ochre }); kit.beam('steel', [0, 6.4, 0], [0, 26, 0], .05, .05, { col: C.black }); kit.box('steel', 0, 25.6, 0, 1.6, .7, 1.6, { col: C.dark }); for (const s of [-1, 1]) { kit.decal('bande', 0, -sy / 2, s * (sz / 2), s > 0 ? 180 : 0, sx - .2, .3); } } });
    const [cx, cy, cz] = m.c, [dx, dy, dz] = m.d;
    k.movers.push({ kit, size: m.size, surface: broken ? 'concrete' : 'metal', at(t, p, q) { const a = t * m.w + m.p, s = Math.sin(a), c = Math.cos(a); p.set(cx + dx * s, cy + dy * s, cz + dz * c); q.set(0, 0, 0, 1); } });
    if (!broken) { const y = cy + 26; lattice(k, [cx - 7, y, cz], [cx + 7, y, cz], 1.1, { col: C.ochre, t: .07 }); }
  }
  if (!broken) site(k); else frozen(k, ruin);
}
function ruinStone(k, lane, sx, sz, th, kind) {
  const r = k.r;
  if (kind === 'conteneur') { k.at(0, -2.6, 0, 0, () => container(k, 0, 0, 0, 0, C.navy, { L: 12.2 })); for (const s of [-1, 1]) cable(k, [s * 4, -2.6, .8], [s * 5.5, -6, 1.4], -.5, .03); return; }
  if (kind === 'poutre') { bloc(k, 0, -th, 0, sx, th, sz, { c: .06, surf: 'concrete', g: .75 }); bloc(k, 0, -th - .5, 0, sx * .96, .5, sz * .45, { c: .04 }); for (const s of [-1, 1]) for (let q = 0; q < 12; q++) { rebar(k, [s * sx / 2, -r() * th, r.s(sz * .45)], [s, r.s(.5), r.s(.4)], r.r(.8, 2.4)); if (q < 6) rock(k, s * sx / 2, -r() * th - .2, r.s(sz * .4), r.r(.3, .7)); } return; }
  slab(k, sx, sz, th, { top: 'floor', bars: .7 });
  const e = sz / 2 - .6, f = sx / 2 - .8;
  if (kind === 'bureau') { bloc(k, f - .4, 0, -e + .1, 2.4, 2.6, .3, { c: .04, surf: 'concrete', g: .8 }); k.quad('window', [f - 1.6, .9, -e + .27], [f + .7, .9, -e + .27], [f + .7, 2.3, -e + .27], [f - 1.6, 2.3, -e + .27], { uv: [[.1, .2], [.9, .2], [.9, .9], [.1, .9]], col: [1, 1, 1, .5] }); k.box('steel', f - .6, .7, -e + 1.2, 1.5, .05, .75, { col: C.grey }); for (const q of [-1, 1]) k.box('steel', f - .6 + q * .7, 0, -e + 1.2, .05, .7, .7, { col: C.dark }); k.cbox('metal', f - .6, 0, -e + 1.2, 1.5, .75, .75); k.box('dark', f - .5, .75, -e + 1.1, .6, .4, .06, { ry: .3 }); }
  if (kind === 'jersey') { k.at(0, 0, 0, .2, () => jersey(k, -f * .4, 0, e - .3, Math.PI / 2)); rebar(k, [f, 0, e], [.4, 1, .2], 2, 3); }
  if (kind === 'etage') { for (const [x, z, h] of [[-f, -e, 3.6], [f, -e, 2.2], [f, e, 3.2]]) { bloc(k, x, 0, z, .7, h, .7, { c: .05, surf: 'concrete', g: .8 }); for (let q = 0; q < 6; q++) rebar(k, [x + r.s(.25), h, z + r.s(.25)], [r.s(.5), 1, r.s(.5)], r.r(.5, 1.5)); } bloc(k, 0, 0, -e + .2, sx - 3, 2.7, .28, { c: .03, surf: 'concrete', g: .8 }); wallLight(k, 1.5, 2, -e + .35, 180); door(k, -2, 0, -e + .35, 180); k.at(-3, 0, 2.6, .4, () => hvac(k, 0, 0, 0, 0, .8)); k.decal('noyau', 3.4, 1.5, -e + .35, 180, 2.6); }
  if (kind === 'marches') { k.at(0, 0, 0, 0, () => k.stairs('concrete', f + .2, -.02, -e + 1.1, Math.PI / 2 * -1 * -1, 1.8, 2, 3.4, { sink: .1 })); }
  if (kind === 'cabine') { k.box('corrug', f - .9, 0, -e + .7, 2, 2.4, 1.6, { c: .04, col: C.ochre, surf: 'metal' }); k.box('dark', f - .9, 1.1, -e + 1.52, 1.5, .9, .04); k.decal('volt', f - 1.95, 1.3, -e + .7, 270, .7); }
  if (kind === 'cage') { for (const [x, z] of [[-f, -e], [f, -e], [f, e], [-f, e]]) bloc(k, x, 0, z, .4, 3.4, .4, { c: .04, surf: 'concrete' }); bloc(k, 0, 3.4, 0, sx - .7, .4, sz - .6, { c: .06, surf: 'concrete' }); for (let q = 0; q < 14; q++) rebar(k, [r.s(sx / 2 - .4), 3.6, (r() < .5 ? -1 : 1) * (sz / 2 - .4)], [r.s(.6), r.s(.6), r.s(1)], 1); k.light(0, 3.36, 0, 1.2, .04, .16, COLD, { flick: 1 }); k.lamp(0, 2.8, 0, { color: 0xcfe6ff, flick: 1, range: 12 }); }
  if (kind === 'dalle' && r() < .7) { tuft(k, r.s(f), 0, r.s(e), .5); rock(k, r.s(f), 0, r.s(e), .4); }
  k.decal('fissure', 0, .012, 0, 'up', sx * .7, sz * .7, { rot: r() * 360, a: .8 });
  balise(k, -sx / 2 + .9, sz / 2 - .9, lane);
}
/** Balise de chantier posée au bord : elle rend la voie lisible de nuit. */
function balise(k, x, z, lane) { const w = lane === 'B', c = w ? WARM : ICE; k.box('steel', x, 0, z, .3, .06, .3, { col: C.dark }); k.cyl('steel', x, 0, z, .035, .62, { seg: 6, col: C.dark }); k.light(x, .62, z, .13, .24, .13, c); k.box('steel', x, .86, z, .18, .04, .18, { col: C.dark }); k.lamp(x + .5, 1.9, z - .5, { color: w ? 0xffc890 : 0x9fd8e6, range: 11, power: .4 }); }
function newStone(k, y, sx, sz, th, kind, lane) { // tablier neuf sur pile
  const H = y + 9; if (kind === 'conteneur' || kind === 'poutre') { const w = sz, t = kind === 'poutre' ? th : 1.2; bloc(k, 0, -t, 0, sx, t, w, { c: .06, surf: 'concrete', g: .85 }); for (const s of [-1, 1]) { bloc(k, s * sx * .33, -H, 0, 1.2, H - t, 1.2, { c: .1, g: .5, surf: 'concrete' }); bloc(k, s * sx * .33, -t - .7, 0, 1.6, .7, Math.max(w, 1.6), { c: .08 }); } k.quad('floor', [-sx / 2, .012, w / 2], [sx / 2, .012, w / 2], [sx / 2, .012, -w / 2], [-sx / 2, .012, -w / 2]); return; }
  bloc(k, 0, -.9, 0, sx, .9, sz, { c: .07, surf: 'concrete', g: .9 }); k.quad('floor', [-sx / 2 + .1, .012, sz / 2 - .1], [sx / 2 - .1, .012, sz / 2 - .1], [sx / 2 - .1, .012, -sz / 2 + .1], [-sx / 2 + .1, .012, -sz / 2 + .1]);
  k.lathe('concrete', 0, 0, [[1.15, -H], [1.15, -4], [Math.min(sx, sz) * .42, -.9]], 20, { surf: 'concrete' }); k.decal('bande', 0, .02, sz / 2 - .4, 'up', sx - .6, .35); k.decal('n' + k.r.i(1, 10), 0, .02, 0, 'up', 1.4, 2, { rot: 90, a: .8 });
  balise(k, -sx / 2 + .6, sz / 2 - .6, lane);
  if (kind === 'bureau' || kind === 'etage') { bloc(k, sx / 2 - 1.3, 0, -sz / 2 + .5, 2.4, 1.1, .5, { c: .05, surf: 'concrete' }); crate(k, -sx / 2 + 1, 0, -sz / 2 + 1, 1); }
  if (kind === 'cabine') k.box('corrug', sx / 2 - 1.5, 0, -sz / 2 + 1.1, 2, 2.4, 1.6, { c: .04, col: C.ochre, surf: 'metal' });
  if (kind === 'marches') k.stairs('concrete', sx / 2 - .6, -.02, -sz / 2 + 1.7, Math.PI / 2, 1.8, 2, 3.4, { sink: .1 });
}
function site(k) { // grue à tour et engins au fond du gouffre
  const b = [118, -8, -52]; bloc(k, b[0], -9, b[2], 6, 1.6, 6, { c: .08, surf: 'concrete' }); lattice(k, [b[0], -7.4, b[2]], [b[0], 58, b[2]], 2, { col: C.ochre, t: .1, surf: 'metal', n: 26 }); lattice(k, [b[0] - 14, 58, b[2] - 4], [b[0] - 1, 58.6, b[2]], 1.5, { col: C.ochre }); lattice(k, [b[0], 59, b[2]], [b[0] - 44, 59, b[2] + 34], 1.4, { col: C.ochre, w1: .8 }); k.beam('steel', [b[0], 66, b[2]], [b[0] - 30, 59.6, b[2] + 23], .06, .06, { col: C.dark }); lattice(k, [b[0], 58, b[2]], [b[0], 66, b[2]], 1, { col: C.ochre, w1: .4 }); k.box('paint', b[0] + 1.6, 56, b[2] + 1, 1.8, 2.2, 2, { c: .05, col: C.white }); bloc(k, b[0] + 8, 57, b[2] - 6, 3, 2.6, 2); k.light(b[0], 66.4, b[2], .2, .3, .2, RED, { mat: 'led' });
  for (let i = 0; i < 12; i++) { const x = 74 + k.r() * 70, z = -44 + k.r() * 52; k.r() < .5 ? container(k, x, -8, z, k.r() * 3, k.r.p([C.ochre, C.navy, C.grey])) : crate(k, x, -8, z, 2, k.r()); }
}
function frozen(k, ruin) { // éclats arrêtés en plein vol : gros blocs d'horizon + poussière de béton instanciée
  const r = rng(2323), big = ruin ? 44 : 26; k.zone('eclats');
  for (let i = 0; i < big; i++) { // hors du couloir des voies
    const x = r.r(28, 170), z = r.r(-66, 26), up = r() < .55, y = up ? r.r(38, 66) : r.r(0, 17); if (x < 62 && !up) continue; const s = r.r(1.4, up ? 5 : 6);
    k.at(x, y, z, r() * 6.3, () => { const t = r(); if (t < .4) slab(k, s * 1.5, s, s * .4, { surf: y < 20 || y > 45 ? 0 : 'concrete', bars: .4 }); else if (t < .6) bloc(k, 0, 0, 0, .5, .5, s * 1.8, { c: .05, col: [.9, .9, .9] }); else if (t < .75) k.box('panel', 0, 0, 0, s, .12, s * .7, { col: C.grey }); else if (t < .85) lattice(k, [0, 0, -s], [0, 0, s], .8, { col: C.dark }); else rock(k, 0, 0, 0, s * .8); }, r.s(1.2), r.s(1.2));
  }
  const n = ruin ? 1500 : 800, mats = [[], []], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < n; i++) { // cône depuis le cœur vers l'est, densité décroissante
    const f = Math.pow(r(), .7), d = 9 + f * 150, a = 90 + r.s(26 + f * 14), [x, z] = pol(d, a), hy = 52 - f * 24 + r.s(6 + f * 20); if (d < 60 && hy < 39 && d > 13) continue; p.set(x, hy, z); q.setFromEuler(e.set(r() * 6.3, r() * 6.3, r() * 6.3)); const w = .06 + Math.pow(r(), 5) * 1.1 * (d > 20 ? 1 : .6); s.set(w * r.r(.6, 1.6), w * r.r(.4, 1), w * r.r(.6, 1.6)); mats[i % 2].push(m.compose(p, q, s).clone()); }
  for (const j of [0, 1]) k.dyn.push({ type: 'instances', name: 'eclats', mat: 'shard', geometry: shardGeo(j), matrices: mats[j], cast: false });
}
export function shardGeo(j) { // caillou anguleux, 20 faces
  const g = new THREE.IcosahedronGeometry(.75, 0), p = g.attributes.position, r = rng(9 + j), seen = new Map(), c = new Float32Array(p.count * 4).fill(1); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); if (!seen.has(key)) seen.set(key, [r.r(.55, 1.15), r.r(.55, 1.15), r.r(.55, 1.15)]); const s = seen.get(key); p.setXYZ(i, p.getX(i) * s[0], p.getY(i) * s[1], p.getZ(i) * s[2]); g.attributes.uv.setXY(i, p.getX(i) * .5, p.getZ(i) * .5 + p.getY(i) * .3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.computeVertexNormals(); return g;
}
