// Raccourcis de plateforme : risqués, plus rapides que la marche, tracés notés dans k.raccourcis. Une même langue partout :
// dalle au dessus clair, balise bleu glace au coin, flèche au sol au point d'appel. Récent : morceaux figés en l'air ; ancien : tabliers neufs sur pile.
import { rng } from './builder.js';
import { C, ICE, slab, rock } from './parts.js';

/** Ajout au tirage indépendant : ne décale pas le hasard (donc la géométrie) du reste du niveau. */
export const apart = (k, seed, f) => { const r = k.r; k.r = rng(seed); f(k); k.r = r; };

/** Dalle d'appui, dessus à y. o.sol : hauteur du sol dessous (pile aux époques anciennes, absente si non donnée) ; o.avance : pile décalée vers l'avant (laisse passer une ronde). */
export function dalle(k, x, y, z, ry, sx, sz, o = {}) {
  const broken = k.decay > .55, r = k.r;
  k.at(x, y, z, ry, () => {
    if (broken) { slab(k, sx + .3, sz + .3, .8, { top: 'floor', bars: .8 }); for (let i = 0; i < 6; i++) rock(k, r.s(sx * .5), -1 - r() * 1.3, r.s(sz * .5), r.r(.2, .6), { surf: 'rock' }); }
    else { k.box('concrete', 0, -.5, 0, sx, .5, sz, { c: .05, surf: 'concrete', g: .85 }); if (o.sol !== undefined) { const h = y - .5 - o.sol, pz = -(o.avance ?? 0); k.box('concrete', 0, -.5 - h, pz, .8, h, .8, { c: .06, g: .6, surf: 'concrete' }); k.box('concrete', 0, -.85, pz, 1.6, .35, 1.6, { c: .05 }); } }
    k.quad('floor', [-sx / 2 + .3, .014, sz / 2 - .3], [sx / 2 - .3, .014, sz / 2 - .3], [sx / 2 - .3, .014, -sz / 2 + .3], [-sx / 2 + .3, .014, -sz / 2 + .3], { col: [1.12, 1.1, 1.06] }); k.decal('bande', 0, .022, -sz / 2 + .45, 'up', sx - .7, .3); k.decal('fleche', 0, .022, .2, 'up', 1.3, 1.3, { a: .75 });
    const bx = -sx / 2 + .4, bz = sz / 2 - .4; k.cyl('steel', bx, 0, bz, .035, .5, { seg: 6, col: C.dark }); k.light(bx, .5, bz, .13, .24, .13, ICE); k.box('steel', bx, .74, bz, .18, .04, .18, { col: C.dark }); k.lamp(bx + .4, 1.6, bz - .4, { color: 0x9fd8e6, range: 10, power: .4 });
  });
}
/** Note le tracé d'un raccourci pour le robot (dev/jeu/robot.mjs) : [x, y, z, geste], geste 1 saut, 2 course murale, 3 saut mural. */
const trace = (k, id, pts) => (k.raccourcis ??= []).push({ id, pts: pts.map(([x, y, z, g]) => [...k.world(x, y, z), g]) });
/** Franchit d'un trait le portail fermé d'un barrage de contrôle (route R, distance d) au lieu du détour de 27 m. */
export function franchir(k, R, d, id, o = {}) {
  const q = R.at(d), sol = (x, z, y) => Math.max(k.H(x, z), y);
  if (o.mur) return apart(k, d * 10 + 1, () => R.put(d, 0, k => { // pan où courir, à gauche : on saute dessus, il porte jusqu'au-dessus du portail
    const g = z => { const p = k.world(0, 0, z); return sol(p[0], p[2], R.at(d - z).y) - q.y; }, L = 12, x = -3.3, lo = Math.min(g(3), g(15)) - 1.5;
    k.box('concrete', x, lo, 3 + L / 2, .5, 7 - lo, L, { c: .05, g: .7, surf: 'concrete' }); k.box('concrete', x, 7, 3 + L / 2, .7, .16, L + .1, { c: .03, col: [.85, .85, .85], surf: 'concrete' });
    for (let i = 0; i < 3; i++) { const z = 13 - i * 4, y = g(z) + 2 + i * .35; k.decal('fleche', x + .262, y, z, 90, 1.7, 1.7, { a: 1 }); k.light(x + .27, y - .9, z, .03, .08, 1.6, ICE); } k.lamp(x + 1.2, g(9) + 3, 9, { color: 0x9fd8e6, range: 12, power: .5 });
    trace(k, id, [[-1.2, g(19), 19, 0], [-2.45, g(15.5), 15.5, 0], [-2.55, 4, 4, 2], [0, g(-9), -9, 3]]);
  }));
  // aucune, une ou deux dalles posées dans l'axe de la route : deux doubles sauts sans lever le pied
  apart(k, d * 10 + 1, () => {
    const pt = z => { const p = R.at(d - z), w = z > 0 && z < 20 && !o.libre ? -1 : 0, x = p.x + Math.cos(p.ry) * w, a = p.z - Math.sin(p.ry) * w; return [x, sol(x, a, p.y), a]; } /* dalles un peu à gauche : on passe à pied à droite */, S = [], put = (z, y) => { const p = pt(z), n = S[0]?.p ?? [q.x, 0, q.z]; S.unshift({ p: [p[0], y, p[2]], sol: p[1], ry: Math.atan2(p[0] - n[0], p[2] - n[2]) }); };
    put(7.6, q.y + 2.4); if (S[0].p[1] - S[0].sol > 2.6) put(17, pt(22)[1] + 2.9); if (o.libre) S.length = 0; // la pente suffit : une flèche au point d'appel
    for (const s of S) dalle(k, ...s.p, s.ry, 3, 4, { sol: s.sol - .4 });
    const z = [7.5, 16, 25][S.length], a = pt(z), b = pt(z + 3), ry = Math.atan2(a[0] - q.x, a[2] - q.z); k.at(a[0], a[1] + .03, a[2], ry, () => k.decal('fleche', 0, 0, 0, 'up', 1.6, 1.6, { a: .8 }));
    trace(k, id, [[...b, 0], ...S.map(s => [...s.p, 1]), [...pt(-7), 1]]);
  });
}
/** Points de la corniche : du départ du labyrinthe au Noyau, par-dessus les murs. [x, dessus, z, ry, sx, sz, sol de la pile, avance de la pile] ; « toit » = dalle de couverture déjà là. */
const DIAG = -Math.PI * .75; // vers le sud-est
export const CORNICHE = [[-127.6, 16.3, -112.4, 0, 2.6, 2.6, 14], [-127.6, 18.6, -107, 0, 3, 3, 14], 'toit', [-106, 20.95, -94, DIAG, 3.4, 4], [-102, 20.95, -86, DIAG, 3.4, 4], [-97, 20.95, -77.6, DIAG, 3.4, 4, 14, 1.2], [-90, 20.95, -70, DIAG, 3.4, 4], 'toit', [-63.2, 21.95, -52.8, DIAG, 3.4, 4], [-56.8, 21.9, -44.6, DIAG, 3.2, 4, 13.6], [-50.4, 21.4, -36.8, DIAG, 3.2, 4, 13.6]];
export function corniche(k) {
  apart(k, 77, () => { for (const c of CORNICHE) if (c !== 'toit') dalle(k, c[0], c[1], c[2], c[3], c[4], c[5], { sol: c[6], avance: c[7] }); });
  trace(k, 'labyrinthe', [[-131, 14.04, -112.2, 0], [-127.6, 16.3, -112.4, 1], [-127.6, 18.6, -107, 1], [-121.4, 20.58, -103, 1], [-111, 20.58, -102.6, 0], ...CORNICHE.slice(3, 7).map(c => [c[0], c[1], c[2], 1]), [-85.6, 20.58, -65.8, 1], [-78, 20.58, -62, 0], [-70.2, 20.58, -58.2, 0], ...CORNICHE.slice(8).map(c => [c[0], c[1], c[2], 1]), [-41, 20.04, -29.6, 1]]);
}
