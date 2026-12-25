// Pièces réutilisables. Chaque fonction reçoit la trousse k (builder.js) et travaille dans son repère courant.
import { clamp, lerp, pol, RAD, TAU } from './builder.js';

export const C = { // teintes de sommet
  dark: [.32, .33, .34], black: [.13, .13, .14], light: [1.12, 1.1, 1.06], warm: [.98, .93, .86], olive: [.17, .19, .11], navy: [.075, .125, .18], red: [.33, .06, .04], ochre: [.45, .26, .075], grey: [.36, .37, .37], white: [.78, .77, .73], green: [.17, .25, .20],
};
export const WARM = [1, .74, .46], COLD = [.78, .92, 1], ICE = [.42, .84, 1], RED = [1, .16, .04], GREEN = [.35, 1, .55];

/** Garde-corps le long de points [x,y,z] : montants, lisse, deux sous-lisses. */
export function rail(k, pts, o = {}) {
  const h = o.h || 1.05, col = o.col || C.dark, broken = k.decay > .6 && !o.solid ? .12 : 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(L / 1.9)); if (L < .05) continue;
    const up = (p, y) => [p[0], p[1] + y, p[2]];
    if (k.r() < broken && L > 1.5) { k.tube('steel', [up(a, 0), up(a, h), [lerp(a[0], b[0], .3), a[1] + h * .7, lerp(a[2], b[2], .3)], [lerp(a[0], b[0], .42) + k.r.s(.3), a[1] + .25, lerp(a[2], b[2], .42) + k.r.s(.3)]], .025, 5, { col }); continue; }
    k.beam('steel', up(a, h), up(b, h), .06, .045, { col }); k.beam('steel', up(a, h * .62), up(b, h * .62), .025, .025, { col }); k.beam('steel', up(a, h * .3), up(b, h * .3), .025, .025, { col });
    k.beam('steel', up(a, .06), up(b, .06), .012, .12, { col });
    for (let j = i === 1 ? 0 : 1; j <= n; j++) { const t = j / n; k.box('steel', lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), .045, h, .045, { col }); }
    k.beam(null, up(a, h), up(b, h), .1, .09, { surf: 'metal' }); k.beam(null, up(a, h * .5), up(b, h * .5), .08, .08, { surf: 'metal' });
  }
}
/** Lampadaire de site : mât, crosse, tête plate. */
export function lampPost(k, x, y, z, ry = 0, o = {}) {
  const h = o.h || 5.4, dead = k.decay > .6 && k.r() < .35, flick = k.decay > .6 && k.r() < .5;
  k.at(x, y, z, ry, () => {
    k.box('concrete', 0, -.3, 0, .6, .55, .6, { c: .04, surf: 'concrete' }); k.cyl('steel', 0, .2, 0, .085, h, { r1: .06, seg: 8, col: C.dark }); k.cbox('metal', 0, 0, 0, .18, h, .18);
    k.beam('steel', [0, h + .16, .1], [0, h + .22, -1.5], .09, .07, { col: C.dark }); k.box('steel', 0, h + .12, -1.35, .42, .1, .9, { c: .02, col: C.dark }); k.box('steel', 0, 1, .08, .14, .3, .04, { col: C.dark });
    if (!dead) { k.light(0, h + .095, -1.35, .3, .03, .7, WARM, { flick }); k.lamp(0, h - .3, -1.35, { flick, range: 17, power: 1 }); } else k.box('dark', 0, h + .095, -1.35, .3, .03, .7);
  });
}
/** Hublot ou réglette murale. az : normale du mur. */
export function wallLight(k, x, y, z, az, o = {}) {
  const w = o.w || .9, flick = k.decay > .5 && k.r() < .45, dead = k.decay > .5 && k.r() < .3, col = o.col || WARM;
  k.at(x, y, z, Math.PI - az * RAD, () => { k.box('steel', 0, -.09, .05, w + .1, .18, .1, { c: .015, col: C.black }); if (dead) k.box('dark', 0, -.05, .11, w, .1, .03); else { k.light(0, -.05, .11, w, .1, .03, col, { flick }); if (o.real !== false) k.lamp(0, -.3, .7, { flick, range: o.range || 11, power: o.power || .6, color: col === COLD ? 0xcfe8ff : col === RED ? 0xff5a28 : 0xffc890 }); } });
}
/** Tuyau à brides sur points ; supports tous les `sup` mètres. */
export function pipe(k, pts, r, o = {}) {
  const mat = o.mat || 'paint', col = o.col || C.grey; k.tube(mat, pts, r, o.seg || (r > .5 ? 18 : 8), { col, surf: o.surf ?? (r > .12 ? 'metal' : 0), caps: true });
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(...a.map((v, q) => b[q] - v)), n = Math.floor(L / (o.fl || Math.max(2.5, r * 7))); for (let j = 0; j <= n; j++) { const t = n ? j / n : .5, e = .05 / L, p = q => a.map((v, i) => lerp(v, b[i], clamp(q))); k.tube(mat, [p(t - e), p(t + e)], r * 1.14 + .02, o.seg || (r > .5 ? 18 : 8), { col, caps: true }); } }
}
/** Câble qui pend entre deux points. */
export function cable(k, a, b, sag = .5, r = .018, n = 8, col = C.black) { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)]); } k.tube('dark', p, r, 4, { col: [1, 1, 1] }); }
/** Porte métallique contre un mur (normale az), pied à y. */
export function door(k, x, y, z, az, o = {}) {
  const w = o.w || 1.1, h = o.h || 2.2, col = o.col || C.green;
  k.at(x, y, z, Math.PI - az * RAD, () => {
    k.box('steel', -w / 2 - .06, 0, .05, .12, h + .1, .16, { col: C.dark }); k.box('steel', w / 2 + .06, 0, .05, .12, h + .1, .16, { col: C.dark }); k.box('steel', 0, h, .05, w + .24, .12, .16, { col: C.dark });
    k.box('panel', 0, 0, .02, w, h, .06, { col, uo: .1 }); k.box('steel', w * .36, 1, .08, .05, .16, .07); k.box('steel', 0, .05, .055, w * .86, .28, .012, { col: C.grey }); if (w > 1.6) k.box('dark', 0, 0, .055, .03, h, .01);
    k.box('steel', 0, h + .3, .1, .5, .16, .12, { col: C.black }); k.light(0, h + .32, .165, .42, .1, .02, o.red ? RED : GREEN, { mat: 'led' });
  });
}
/** Extincteur au mur. */
export function extinguisher(k, x, y, z, az) { k.at(x, y, z, Math.PI - az * RAD, () => { k.cyl('paint', 0, .55, .12, .085, .5, { seg: 10, col: [.62, .10, .06] }); k.cyl('dark', 0, 1.05, .12, .035, .1, { seg: 6 }); k.tube('dark', [[0, 1.12, .12], [.1, 1.08, .16], [.12, .8, .16]], .014, 4); }); k.decal('extincteur', x + pol(.012, az)[0], y + 1.65, z + pol(.012, az)[1], az, .3); }
/** Armoire électrique. */
export function cabinet(k, x, y, z, az, o = {}) { const w = o.w || .9, h = o.h || 1.9; k.at(x, y, z, Math.PI - az * RAD, () => { k.box('concrete', 0, -.1, .3, w + .12, .2, .62); k.box('paint', 0, .1, .3, w, h, .5, { c: .02, col: o.col || C.grey, surf: 'metal' }); k.box('dark', 0, .15, .552, .015, h - .1, .01); for (let i = 0; i < 4; i++) k.box('dark', 0, h - .1 - i * .05, .553, w * .7, .02, .01); k.box('steel', .08, h * .55, .57, .03, .14, .04); }); const p = pol(.565, az); k.decal('volt', x + p[0], y + h * .72, z + p[1], az, .28); }
export function bench(k, x, y, z, ry) { k.at(x, y, z, ry, () => { k.box('concrete', -.75, 0, 0, .35, .4, .5, { c: .03 }); k.box('concrete', .75, 0, 0, .35, .4, .5, { c: .03 }); for (let i = 0; i < 4; i++) k.box('wood', 0, .4, -.21 + i * .14, 2.1, .055, .115, { col: C.warm, uo: i * .31 }); k.cbox('wood', 0, 0, 0, 2.1, .455, .55); }); }
/** Jardinière de béton : bon abri bas. */
export function planter(k, x, y, z, sx, sz, ry = 0, h = .95) {
  k.at(x, y, z, ry, () => { k.box('concrete', 0, 0, 0, sx, h, sz, { c: .05, g: .72, surf: 'concrete' }); k.box('rubble', 0, h - .02, 0, sx - .3, .05, sz - .3, { col: [.42, .36, .3] });
    const n = Math.round(sx * sz * 5); for (let i = 0; i < n; i++) tuft(k, k.r.s(sx / 2 - .25), h + .02, k.r.s(sz / 2 - .25), k.decay > .6 ? .5 : .8); });
}
/** Touffe d'herbe sèche : brins triangulaires recto verso. */
export function tuft(k, x, y, z, s = .7) {
  const r = k.r, B = k.bucket('paint'), n = 7;
  for (let i = 0; i < n; i++) { const a = r() * TAU, h = s * r.r(.45, 1), l = r.r(.15, .5) * s, w = .012 + .014 * s, bx = x + r.s(.14 * s), bz = z + r.s(.14 * s), dx = Math.cos(a), dz = Math.sin(a), g = r.r(.7, 1.15), c = [.27 * g, .27 * g, .14 * g, .35], d = [.42 * g, .39 * g, .22 * g, .35];
    const v = [k.vert(B, bx - dz * w, y, bz + dx * w, 0, 1, 0, c), k.vert(B, bx + dz * w, y, bz - dx * w, 0, 1, 0, c), k.vert(B, bx + dx * l * .5, y + h * .65, bz + dz * l * .5, 0, 1, 0, d), k.vert(B, bx + dx * l, y + h * .9, bz + dz * l, 0, 1, 0, d)]; k.tri(B, v[0], v[1], v[2]); k.tri(B, v[1], v[0], v[2]); k.tri(B, v[2], v[1], v[3]); k.tri(B, v[1], v[2], v[3]); }
}
/** Lierre tombant contre un mur, seulement si le lieu est vieux. */
export function ivy(k, x, yTop, z, az, w, h) { if (k.decay < .4) return; const s = clamp(k.decay * 1.15); k.decal('lierre', x + pol(.05, az)[0], yTop - h * s / 2, z + pol(.05, az)[1], az, w, h * s, { col: k.decay > .9 ? [.62, .66, .55] : [1, .95, .8], off: .02 }); }
/** Bloc de gravats irrégulier. */
export function rock(k, x, y, z, s, o = {}) {
  const r = k.r, B = k.bucket(o.mat || 'rubble'), sx = s * r.r(.6, 1.2), sy = s * r.r(.4, .8), sz = s * r.r(.6, 1.2);
  k.at(x, y + sy * .35, z, r() * 6.3, () => { const P = []; for (let m = 0; m < 8; m++) P.push([(m & 1 ? .5 : -.5) * sx * r.r(.55, 1.1), (m & 2 ? .5 : -.5) * sy * r.r(.6, 1.1), (m & 4 ? .5 : -.5) * sz * r.r(.55, 1.1)]);
    const c = o.col || [.85, .84, .8]; for (const [a, b, d, e] of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) k.quad(o.mat || 'rubble', P[a], P[b], P[d], P[e], { col: c }); }, r.s(.5), r.s(.5));
}
/** Tas de gravats : morceaux, plaques, fers. */
export function rubble(k, x, y, z, R, n = 24, o = {}) {
  if (k.decay < .55 && !o.force) return; const r = k.r; n = Math.round(n * clamp(k.decay + .1));
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R, s = lerp(.55, .12, Math.min(1, d / R + r.r(-.2, .3))) * (o.s || 1); rock(k, x + Math.cos(a) * d, y + Math.max(0, (R - d) * .16 * (o.pile ?? 1)) * r(), z + Math.sin(a) * d, s, { mat: r() < .3 ? 'concrete' : 'rubble' }); }
  for (let i = 0; i < n / 7; i++) { const a = r() * TAU, d = r() * R * .6; rebar(k, [x + Math.cos(a) * d, y, z + Math.sin(a) * d], [r.s(.6), 1, r.s(.6)], r.r(.5, 1.4)); }
  k.decal('salete', x, y + .004, z, 'up', R * 2.4, R * 2.2, { a: .7, rot: r() * 360 });
  if (o.surf !== false && R > 1.2) k.cbox('concrete', x, y - .2, z, R * .7, .2 + R * .13, R * .7);
}
/** Fer à béton tordu. */
export function rebar(k, p, d, L, n = 1) { const r = k.r; for (let i = 0; i < n; i++) { const l = Math.hypot(...d) || 1, q = [p[0] + r.s(.12) * (n > 1), p[1] + r.s(.12) * (n > 1), p[2] + r.s(.12) * (n > 1)], P = [q]; let v = d.map(c => c / l); for (let j = 0; j < 3; j++) { const e = P[P.length - 1]; P.push(e.map((c, a) => c + v[a] * L / 3)); v = v.map(c => c + r.s(.45)); } k.tube('rust', P, .013, 4, { col: [.75, .6, .5] }); } }
/** Conteneur maritime (longueur 6 ou 12 m selon x). open : portes ouvertes, on passe dedans. */
export function container(k, x, y, z, ry, col, o = {}) {
  const L = o.L || 6.06, H = 2.6, W = 2.44, e = .06;
  k.at(x, y, z, ry, () => {
    k.uo = k.r(); const wall = (px, pz, sx, sz) => k.box('corrug', px, .12, pz, sx, H - .24, sz, { col });
    wall(0, -W / 2 + e, L - .2, .06); wall(0, W / 2 - e, L - .2, .06); if (!o.open) { wall(L / 2 - e, 0, .06, W - .2); } wall(-L / 2 + e, 0, .06, W - .2);
    k.box('corrug', 0, H - .1, 0, L - .1, .05, W - .1, { col }); k.box('wood', 0, .1, 0, L - .1, .06, W - .1, { col: C.dark }); k.uo = 0;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('paint', sx * (L / 2 - .08), 0, sz * (W / 2 - .08), .16, H, .16, { col, c: .015 });
    for (const sz of [-1, 1]) for (const yy of [0, H - .14]) k.box('paint', 0, yy, sz * (W / 2 - .06), L - .3, .14, .12, { col }); for (const sx of [-1, 1]) for (const yy of [0, H - .14]) k.box('paint', sx * (L / 2 - .06), yy, 0, .12, .14, W - .3, { col });
    if (!o.open) for (const q of [-.75, -.25, .25, .75]) { k.box('steel', L / 2 + .02, .15, q, .035, H - .3, .035); k.box('steel', L / 2 + .035, 1.05, q + .1, .02, .04, .22); }
    else for (const s of [-1, 1]) k.at(L / 2, 0, s * (W / 2 - .04), s * .35, () => { k.box('corrug', .58, .1, 0, 1.16, H - .2, .06, { col }); k.cbox('metal', .58, .1, 0, 1.16, H - .2, .06); });
    if (o.open) { k.cbox('metal', 0, 0, -W / 2 + .06, L, H, .12); k.cbox('metal', 0, 0, W / 2 - .06, L, H, .12); k.cbox('metal', 0, H - .12, 0, L, .12, W); k.cbox('metal', 0, 0, 0, L, .16, W); if (!o.through) k.cbox('metal', -L / 2 + .06, 0, 0, .12, H, W); } else k.cbox('metal', 0, 0, 0, L, H, W);
    if (o.logo !== false) { const p = [0, 1.45, W / 2 - .02]; k.decal(o.decal || 'institut', L * .12, 1.5, W / 2 - .025, 180, Math.min(3, L * .4)); k.decal('logo', -L * .3, 1.5, W / 2 - .025, 180, 1.1); k.decal('n' + k.r.i(0, 10), L * .3, 1.5, -W / 2 + .025, 0, .6); }
  });
}
/** Treillis carré entre deux points (mâts, grues). */
export function lattice(k, a, b, w, o = {}) {
  const L = Math.hypot(...a.map((v, i) => b[i] - v)), n = o.n || Math.max(2, Math.round(L / (w * 1.15))), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], mat = o.mat || 'paint', col = o.col || C.grey, t = o.t || .06, w1 = o.w1 ?? w;
  k.at(...a, Math.atan2(dx, dz), () => {
    const c = (s, i, z) => { const q = lerp(w, w1, z / L) / 2; return [s * q, i * q, z]; };
    for (const s of [-1, 1]) for (const i of [-1, 1]) k.beam(mat, c(s, i, 0), c(s, i, L), t * 1.5, t * 1.5, { col });
    for (let j = 0; j < n; j++) { const z0 = j / n * L, z1 = (j + 1) / n * L, f = j % 2 ? 1 : -1; for (const s of [-1, 1]) { k.beam(mat, c(s, -f, z0), c(s, f, z1), t, t, { col }); k.beam(mat, c(-f, s, z0), c(f, s, z1), t, t, { col }); k.beam(mat, c(s, -1, z1), c(s, 1, z1), t, t, { col }); k.beam(mat, c(-1, s, z1), c(1, s, z1), t, t, { col }); } }
  }, -Math.asin(clamp(dy / L, -1, 1)));
  if (o.surf) k.beam(null, a, b, w, w, { surf: o.surf });
}
/** Climatiseur de toiture. */
export function hvac(k, x, y, z, ry = 0, s = 1) { k.at(x, y, z, ry, () => { k.box('concrete', 0, 0, 0, 2.2 * s, .15, 1.5 * s); k.box('paint', 0, .15, 0, 2 * s, 1.25 * s, 1.3 * s, { c: .03, col: C.grey, surf: 'metal' }); for (const sx of [-.5, .5]) { k.cyl('dark', sx * s, .15 + 1.25 * s, 0, .42 * s, .09, { seg: 14 }); k.cyl('steel', sx * s, .24 + 1.25 * s, 0, .1, .02, { seg: 6 }); for (let i = 0; i < 4; i++) k.box('steel', sx * s, .245 + 1.25 * s, 0, .8 * s, .012, .03, { ry: i * Math.PI / 4 }); } for (let i = 0; i < 8; i++) k.box('dark', 0, .3 + i * .13 * s, .655 * s, 1.8 * s, .05, .02); }); }
export function crate(k, x, y, z, s, ry = 0, o = {}) { k.at(x, y, z, ry, () => { const h = o.h || s, W = 's' in o ? o.s : s; k.box('wood', 0, 0, 0, W, h, s, { col: o.col || C.warm, surf: 'wood' }); for (const a of [-1, 1]) for (const b of [-1, 1]) { k.box('wood', a * (W / 2), 0, b * (s / 2), .1, h, .1, { col: [.75, .68, .6] }); } for (const b of [-1, 1]) for (const yy of [0, h - .1]) { k.box('wood', 0, yy, b * (s / 2 + .01), W, .1, .04, { col: [.75, .68, .6] }); k.box('wood', b * (W / 2 + .01), yy, 0, .04, .1, s, { col: [.75, .68, .6] }); } }); }
export function barrel(k, x, y, z, col = C.navy) { k.cyl('paint', x, y, z, .29, .88, { seg: 14, col }); for (const h of [.27, .58, .85]) k.cyl('paint', x, y + h, z, .305, .03, { seg: 14, col, open: true }); k.cbox('metal', x, y, z, .5, .88, .5); }
/** Glissière en béton. */
export function jersey(k, x, y, z, ry) { k.at(x, y, z, ry, () => { const P = [[-.3, 0], [.3, 0], [.3, .12], [.12, .38], [.08, .92], [-.08, .92], [-.12, .38], [-.3, .12]], L = 1.5, n = P.length; for (let i = 0; i < n; i++) { const [a, b] = P[i], [c, d] = P[(i + 1) % n]; k.quad('concrete', [a, b, L], [a, b, -L], [c, d, -L], [c, d, L].map(v => v), { col: [1, 1, 1] }); } for (const s of [1, -1]) { const q = s > 0 ? P : [...P].reverse(); const f = (i, j, l, m) => k.quad('concrete', [...q[i], s * L], [...q[j], s * L], [...q[l], s * L], [...q[m], s * L]); if (s > 0) { f(0, 1, 2, 7); f(7, 2, 3, 6); f(6, 3, 4, 5); } else { f(6, 7, 0, 5); f(5, 0, 1, 4); f(4, 1, 2, 3); } } k.cbox('concrete', 0, 0, 0, .34, .92, 3); if (k.r() < .6) k.decal('bande', .1, .65, 0, 90, 2.6, .24); }); }
/** Dalle fracturée : dessus praticable, bords cassés, fers. Centre en (0, dessus à 0, 0) du repère courant. */
export function slab(k, sx, sz, th, o = {}) {
  const r = k.r, seg = 1.1, nx = Math.max(2, Math.round(sx / seg)), nz = Math.max(2, Math.round(sz / seg)), clean = o.clean || '', J = o.j ?? .45, P = [], mat = o.mat || 'concrete';
  const side = (n, f) => { for (let i = 0; i < n; i++) P.push(f(i / n)); };
  const j = (c) => clean.includes(c) ? 0 : r() * J; // cassures vers l'intérieur
  side(nx, t => [-sx / 2 + t * sx, -sz / 2 + j('n')]); side(nz, t => [sx / 2 - j('e'), -sz / 2 + t * sz]); side(nx, t => [sx / 2 - t * sx, sz / 2 - j('s')]); side(nz, t => [-sx / 2 + j('w'), sz / 2 - t * sz]);
  const n = P.length, low = P.map(([x, z]) => [x * r.r(.72, .97), -th * r.r(.75, 1.15), z * r.r(.72, .97)]), mid = P.map(([x, z]) => [x * r.r(.95, 1.02), -th * r.r(.25, .55), z * r.r(.95, 1.02)]), cC = o.col;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], A = [a[0], 0, a[1]], B = [b[0], 0, b[1]], m0 = mid[i], m1 = mid[(i + 1) % n], l0 = low[i], l1 = low[(i + 1) % n];
    k.quad(o.top || mat, [0, 0, 0], B, A, A, { col: cC }); k.quad(mat, B, A, A, B); k.quad('rubble', A, B, m1, m0, { col: [.95, .94, .9] }); k.quad('rubble', m0, m1, l1, l0, { col: [.78, .77, .74] }); k.quad(o.bot || mat, [0, -th, 0], l0, l1, l1, { col: [.7, .7, .7] });
    if (r() < (o.bars ?? .5)) { const d = [a[0] / sx, r.s(.12), a[1] / sz]; rebar(k, [m0[0] * .97, m0[1], m0[2] * .97], d, r.r(.5, 1.5)); } }
  if (o.surf !== 0) k.cbox(o.surf || 'concrete', 0, -th * .95, 0, sx - J * .7, th * .95, sz - J * .7);
}
export function flood(k, x, y, z, az, o = {}) { const dead = k.decay > .6 && k.r() < .3; k.at(x, y, z, Math.PI - az * RAD, () => { k.box('steel', 0, 0, 0, .5, .36, .16, { c: .02, col: C.black, rx: .5 }); if (!dead) { k.light(0, -.0, .09, .42, .28, .02, o.col || WARM, { rx: .5 }); k.lamp(0, -.4, 1.2, { range: 20, power: 1.3 }); } }); }
