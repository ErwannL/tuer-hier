// Crête des antennes et barrage, avec leurs descentes vers le Noyau.
import { lerp, pol, RAD, TAU } from '../builder.js';
import { C, WARM, COLD, RED, ICE, rail, lampPost, wallLight, pipe, cable, door, extinguisher, cabinet, bench, ivy, rubble, rebar, rock, container, lattice, hvac, crate, barrel, jersey, tuft, flood, planter } from '../parts.js';
import { road, wall, checkpoint } from '../route.js';
import { franchir } from '../elan.js';
import { voute } from '../secrets-lieux.js';
import { bloc } from '../props/fins.js';

/** Parabole : réflecteur de révolution, arceaux, cornet, fût. */
function dish(k, x, y, z, R, az, tilt, o = {}) {
  const h = o.h || R * .95; k.lathe('concrete', x, z, [[R * .36, y - 1], [R * .3, y + h * .55], [R * .34, y + h * .6], [0, y + h * .6]], 18, { surf: 'concrete' }); k.box('steel', x, y + h * .6, z, R * .34, h * .4, R * .3, { ry: -az * RAD, c: .04, col: C.grey });
  k.at(x, y + h, z, -az * RAD, () => { const P = [], n = 9; for (let i = 0; i <= n; i++) { const r = i / n * R; P.push([r, r * r / (R * 2.1)]); }
    k.lathe('paint', 0, 0, P.slice().reverse().map(p => p), 32, { col: C.white }); k.lathe('panel', 0, 0, P.map(([r, y]) => [r, y - .06]), 32, { col: [.8, .8, .8] }); k.lathe('steel', 0, 0, [[R, P[n][1] - .1], [R + .06, P[n][1] - .02], [R, P[n][1] + .04], [R - .04, P[n][1] + .02], [R, P[n][1] - .1]], 32, { col: C.dark });
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12, c = Math.cos(a), s = Math.sin(a); k.beam('steel', [c * R * .25, -.35, s * R * .25], [c * R * .97, P[n][1] - .12, s * R * .97], .07, .16, { col: C.grey }); }
    const f = R * .92; for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5; k.beam('steel', [Math.cos(a) * R * .8, .3 * R, Math.sin(a) * R * .8], [0, f, 0], .06, .06, { col: C.grey }); } k.cyl('steel', 0, f - .3, 0, .16 * R * .5, .5, { seg: 10, col: C.dark }); k.light(0, f + .22, 0, .1, .1, .1, RED, { mat: 'led' }); }, -tilt * RAD);
}
function mast(k, x, y, z, h, w = 1.4) {
  bloc(k, x, y - 1.5, z, w + 1.2, 2, w + 1.2, { c: .06, surf: 'concrete' }); lattice(k, [x, y + .4, z], [x, y + h, z], w, { w1: w * .4, col: [.8, .78, .74], t: .055, surf: 'metal' });
  for (const [q, n] of [[.55, 3], [.75, 3], [.9, 2]]) for (let i = 0; i < n; i++) { const a = i * TAU / n + q * 9; k.box('paint', x + Math.cos(a) * .7, y + h * q, z + Math.sin(a) * .7, .26, 1.8, .14, { ry: -a + Math.PI / 2, col: C.white, c: .02 }); for (const u of [.4, 1.4]) k.beam('steel', [x + Math.cos(a) * w * .12, y + h * q + u, z + Math.sin(a) * w * .12], [x + Math.cos(a) * .66, y + h * q + u, z + Math.sin(a) * .66], .05, .05, { col: C.dark }); }
  k.box('steel', x, y + h - .24, z, .7, .1, .7, { col: C.dark }); k.cyl('steel', x, y + h - .2, z, .04, 3.2, { seg: 5 }); for (const q of [.5, 1]) k.light(x + w * (1 - .6 * q) / 2, y + h * q, z, .18, .26, .18, RED, { mat: 'led' }); k.lamp(x, y + h * .5, z, { color: 0xff4020, range: 14, power: .4 });
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .4, d = h * .42, gx = x + Math.cos(a) * d, gz = z + Math.sin(a) * d, gy = k.H(gx, gz); k.beam('steel', [x, y + h * .85, z], [gx, gy, gz], .03, .03, { col: C.dark, surf: 'metal' }); bloc(k, gx, gy - .5, gz, .7, .8, .7, { c: .04, surf: 'concrete' }); }
}
/** Bâtiment bas dont le toit sert d'appui : murs, bandeau vitré, acrotère partiel, édicules. */
export function bunker(k, x, z, top, sx, sz, ry, o = {}) {
  const r = k.r; let g = 1e9; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const c = Math.cos(ry), s = Math.sin(ry), px = a * sx / 2, pz = b * sz / 2; g = Math.min(g, k.H(x + px * c + pz * s, z - px * s + pz * c)); }
  const h = top - g; k.roofs.push([x, top, z, Math.max(sx, sz) / 2 + 2.4]); k.at(x, top, z, ry, () => {
    bloc(k, 0, -h - 1.5, 0, sx - .5, h + 1.2, sz - .5, { c: .05, g: .6, surf: 'concrete' }); bloc(k, 0, -.42, 0, sx, .42, sz, { c: .05, surf: 'concrete', top: 'floor' }); k.quad('floor', [-sx / 2 + .06, .008, sz / 2 - .06], [sx / 2 - .06, .008, sz / 2 - .06], [sx / 2 - .06, .008, -sz / 2 + .06], [-sx / 2 + .06, .008, -sz / 2 + .06]);
    if (h > 2.6) { for (const [az, w, d] of [[0, sx, sz], [180, sx, sz], [90, sz, sx], [270, sz, sx]]) { const [nx, nz] = pol(d / 2 - .24, az); if (r() < .25) continue; const n = Math.floor(w / 2.4); for (let i = 0; i < n; i++) { if (r() < .25) continue; const t = (i - (n - 1) / 2) * 2.3, q = pol(1, az + 90); k.at(nx + q[0] * t, -1.7, nz + q[1] * t, Math.PI - az * RAD, () => { k.box('steel', 0, 0, 0, 1.75, 1, .1, { col: C.dark }); k.quad(k.decay > .6 && r() < .4 ? 'dark' : 'window', [-.8, .08, .06], [.8, .08, .06], [.8, .92, .06], [-.8, .92, .06], { uv: [[i * 7 + .1, .5], [i * 7 + .6, .5], [i * 7 + .6, .78], [i * 7 + .1, .78]], col: [1, 1, 1, 1] }); }); } } }
    if (o.lip) for (const s of o.lip) { const [nx, nz] = pol(1, s), e = Math.abs(nx) > .5; bloc(k, nx * (sx / 2 - .14), 0, nz * (sz / 2 - .14), e ? .28 : sx, .55, e ? sz : .28, { c: .04, surf: 'concrete' }); }
    o.dress?.(k, h);
  }); return g;
}
export function hauteurs(k) {
  const r = k.r, old = k.decay > .55, H = k.H, Y = 50; k.zone('crete');
  // ---- Station de la crête
  k.box('floor', 40, Y - 1.4, -166, 50, 1.45, 24, { surf: 'concrete', c: .03 });
  dish(k, 21, Y, -170, 6.2, 200, 38); dish(k, 60, Y, -161, 4.2, 150, 30); mast(k, 57, Y, -174, 27, 1.7); mast(k, 24, Y, -158.5, 17, 1.2);
  { // salle des relais : écran devant le point de départ, traversable de part en part à l'est
    const z = -158.6; for (const [x, sx] of [[36.4, 11.6], [49.4, 7.2]]) { bloc(k, x, Y - 1, z, sx, 5.4, 6, { c: .06, g: .72, surf: 'concrete' }); } bloc(k, 41.8, Y + 4.1, z, 23, .5, 7, { c: .06, surf: 'concrete' }); bloc(k, 41.8, Y + 4.6, z + 3.3, 23, .7, .3, { c: .04, surf: 'concrete' }); k.quad('floor', [30.4, Y + 4.61, z + 3.1], [53.2, Y + 4.61, z + 3.1], [53.2, Y + 4.61, z - 3.4], [30.4, Y + 4.61, z - 3.4]);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = 32.4 + i * 2.7; k.box('steel', x, Y + 1.5, z + s * 3, 2, 1.5, .12, { col: C.dark }); k.at(x, Y + 1.55, z + s * 3.07, s > 0 ? 0 : Math.PI, () => k.quad(old && r() < .4 ? 'dark' : 'window', [-.9, 0, 0], [.9, 0, 0], [.9, 1.4, 0], [-.9, 1.4, 0], { uv: [[i + .1, .3], [i + .65, .3], [i + .65, .72], [i + .1, .72]], col: [1, 1, 1, .85] })); }
    wallLight(k, 42.21, Y + 3, z, 90, { col: COLD }); door(k, 49, Y + .05, z - 3, 0, { w: 1.2 }); extinguisher(k, 47, Y, z - 3, 0); cabinet(k, 51.4, Y + .05, z - 3, 0); cabinet(k, 52.4, Y + .05, z - 3, 0); bloc(k, 53.9, Y, z - 1, 1.6, 2.1, 3, { c: .05, surf: 'concrete' }); hvac(k, 34, Y + 4.62, z - 1); hvac(k, 48, Y + 4.62, z - .6, 0, 1.2); dish(k, 39.4, Y + 4.6, z - .4, 1.9, 175, 45, { h: 2 }); wallLight(k, 34, Y + 3.4, z + 3, 180); wallLight(k, 45.79, Y + 3, z + 1, 270, { col: COLD }); }
  rail(k, [[15.4, Y + .05, -154.4], [15.4, Y + .05, -177.6], [64.6, Y + .05, -177.6], [64.6, Y + .05, -154.4], [58, Y + .05, -154.4]]); for (const [x, z, a] of [[30, -174, 0], [50, -169, 0], [47, -155, Math.PI]]) lampPost(k, x, Y + .05, z, a); for (const [x, z] of [[33, -171.4], [45, -174]]) crate(k, x, Y + .05, z, 1.2, r()); cabinet(k, 52, Y + .05, -176.6, 180); bench(k, 38, Y + .05, -176, 0); if (old) { rubble(k, 28, Y + .05, -163, 2, 26); rubble(k, 54, Y + .05, -166, 1.6, 18); }
  for (const [a, b] of [[[57, Y + 14, -174], [47, Y + 5, -160]], [[24, Y + 9, -158.5], [32, Y + 5, -160]], [[21, Y + 3.6, -170], [24, Y + 4, -159]]]) cable(k, a, b, 1.2, .03);
  // Route en lacet
  k.zone('descente-nord'); const R = road(k, [[39, -154], [38, -146], [31, -122], [12, -92], [4, -60], [4, -47]], 4.4, { lamps: 24, y0: Y + .07, y1: 20.04 });
  // Toits en escalier : ligne rapide à l'est de la route
  const steps = [[46, -147, 9, 8, .15], [44.4, -134.6, 8, 9, .2], [42, -122.4, 9, 8, .3], [37.6, -110.6, 9, 8, .35], [33, -99.2, 9, 8, .38], [28.6, -88, 8.4, 8, .38], [24.4, -77, 8.4, 8, .38], [19.4, -66, 8.4, 8, .4]]; let t0 = 53.4;
  steps.forEach(([x, z, sx, sz, ry], i) => { let m = 0; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) m = Math.max(m, H(x + a * sx / 2, z + b * sz / 2)); const top = Math.min(t0 - 1.2, Math.max(m + (i < 7 ? 2.1 : 2.8), t0 - 4.4)); t0 = Math.max(top, m + .8);
    bunker(k, x, z, t0, sx, sz, ry, { lip: i % 3 === 1 ? [90] : i % 3 === 2 ? [270] : [], dress: (k, h) => { if (i % 2) hvac(k, sx / 2 - 1.6, 0, -sz / 2 + 1.2, 0, .8); else k.casse('potelet', { tenue: 1800, masse: 70 }, () => { k.cyl('steel', sx / 2 - .9, 0, sz / 2 - .8, .28, 1.3, { seg: 10, col: C.grey }); k.cyl('steel', sx / 2 - .9, 1.29, sz / 2 - .8, .42, .18, { seg: 10, col: C.dark, bottom: true }); k.cbox('metal', sx / 2 - .9, 0, sz / 2 - .8, .6, 1.5, .6); }); k.decal('n' + (i + 1), -sx / 2 + 1.6, .02, 0, 'up', 1.2, 1.7, { a: .7 }); if (old) k.decal('fissure', 1, .02, 1, 'up', 4, 4, { rot: i * 50 }); wallLight(k, 0, -.55, sz / 2 - .24, 180, { w: 1.1 }); } }); });
  // marche d'accès au premier toit, mur à courir
  bloc(k, 41.2, 49, -147.4, 2, 2.4, 2.4, { ry: .15, c: .05, surf: 'concrete' });
  R.put(30, -4.6, (k, g) => { bloc(k, 0, g - 1.5, 0, .6, 5.4 - g + 1.5, 15, { c: .05, g: .68, surf: 'concrete' }); bloc(k, 0, 5.4, 0, .8, .16, 15.1, { c: .03, col: [.85, .85, .85], surf: 'concrete' }); k.decal('fleche', .305, 2.6, 2, 90, 1.2, 1.2, { a: .5, }); ivy(k, .3, 5.4, -4, 90, 3, 4); for (const q of [-5, 5]) wallLight(k, .3, 3.2, q, 90); });
  R.put(66, 4.6, (k, g) => { bloc(k, 0, g - 1.5, 0, .6, 4.8 - g + 1.5, 13, { c: .05, g: .68, surf: 'concrete' }); k.decal('danger', -.305, 1.9, 0, 270, 1.3); wallLight(k, -.3, 3.2, 3, 270); });
  for (const [d, o] of [[12, 1.2], [54, -1.3], [76, 1.2], [97, -1.2]]) R.put(d, o, k => jersey(k, 0, .02, 0, Math.PI / 2 + .3));
  checkpoint(k, R, 46, { side: 26.8, half: 50, only: 1 }); checkpoint(k, R, 84, { side: 26.8, half: 48, only: -1 }); franchir(k, R, 46, 'crete', { libre: true }); franchir(k, R, 84, 'crete', { libre: true });
  // Télécabine : câble porteur du mât de la crête au toit des bureaux, cabine arrêtée
  { const a = [24, Y + 15, -158.5], m = [16, 57, -104], b = [8, 38.6, -42.6]; for (const s of [-.35, .35]) for (const [p, q, g] of [[a, m, 2.2], [m, b, 1.1]]) cable(k, [p[0] + s, p[1], p[2]], [q[0] + s, q[1], q[2]], g, .035, 14); const gy = H(16, -104); lattice(k, [16, gy - 1, -104], [16, 57.4, -104], 1.6, { w1: .9, col: C.grey, surf: 'metal' }); k.box('steel', 16, 57, -104, 1.8, .3, .5, { col: C.dark });
    k.at(12.4, 41.6, -76, .13, () => { k.box('paint', 0, 0, 0, 2.2, 2.3, 3.2, { c: .22, col: C.red, surf: 'metal' }); for (const s of [-1, 1]) { k.box('window', s * 1.1, 1, 0, .03, .9, 2.5, { col: [1, 1, 1, .2] }); k.box('window', 0, 1, s * 1.6, 1.6, .9, .03, { col: [1, 1, 1, .2] }); } k.beam('steel', [0, 2.3, 0], [.5, 5.4, 0], .14, .14, { col: C.dark }); k.box('steel', .4, 5.3, 0, .3, .3, 1.4, { col: C.dark }); k.decal('logo', 1.13, .5, 0, 90, .8); }); }

  // ================= BARRAGE
  k.zone('barrage'); const B = 38; k.box('floor', 125, B - 1.4, -138, 38, 1.45, 26, { surf: 'concrete', c: .03 });
  { // station de vannes, transformateurs
    bloc(k, 113, B, -146.5, 10, 7, 7, { c: .07, g: .72, surf: 'concrete' }); bloc(k, 113, B + 7, -146.5, 11, .6, 8, { c: .06, surf: 'concrete' }); k.decal('barrage', 113, B + 5.4, -142.98, 180, 5.4); door(k, 111, B + .05, -143, 180, { w: 2.4, h: 2.8 }); wallLight(k, 115, B + 3.6, -143, 180, { w: 1.2 }); for (let i = 0; i < 3; i++) k.box('dark', 109.2 + i * 1.7 + 3.6, B + 1.4, -143, 1.1, 1.6, .1);
    for (const x of [122, 128, 134]) k.at(x, B + .05, -147.6, 0, () => { k.box('paint', 0, .3, 0, 2.6, 2.2, 1.8, { c: .05, col: C.grey, surf: 'metal' }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.box('paint', -1.1 + i * .27, .5, s * 1.1, .05, 1.7, .5, { col: C.grey }); bloc(k, 0, 0, 0, 3.4, .3, 3, { surf: 'concrete' }); k.cbox('metal', 0, .5, 0, 2.3, 1.7, 2.7); for (const q of [-.8, 0, .8]) { for (let j = 0; j < 6; j++) k.cyl('paint', q, 2.5 + j * .16, 0, j % 2 ? .1 : .16, .16, { seg: 8, col: [.42, .22, .16], bottom: !(j % 2) }); } k.cyl('paint', .7, 2.5, .5, .35, .5, { seg: 10, col: C.grey }); k.decal('volt', 0, 1.6, 1.36, 180, .6); });
    rail(k, [[119.4, B + .05, -145.4], [137, B + .05, -145.4]], { h: 1.9 }); // portique électrique : chaque pied avec sa moitié de poutre et ses fils
    for (const [x, L] of [[118, [122, 128]], [138, [134]]]) k.casse('mat', { tenue: 22000, masse: 900 }, () => { lattice(k, [x, B + 7.4, -149.4], [128, B + 7.4, -149.4], .9, { col: C.grey }); lattice(k, [x, B, -149.4], [x, B + 9.6, -149.4], 1, { col: C.grey, surf: 'metal' }); for (const u of L) for (const q of [-.8, 0, .8]) k.tube('steel', [[u + q, B + 3.55, -147.6], [u + q, B + 4.85, -148.2], [u + q, B + 7.25, -149]], .02, 4); });
    for (const [x, z, a] of [[132, -132, 0], [118, -134, 0], [141, -143, -1.5]]) lampPost(k, x, B + .05, z, a); container(k, 137, B + .05, -131.6, .1, C.ochre); container(k, 136.6, B + 2.65, -131.4, .25, C.navy); crate(k, 131, B + .05, -129, 1.4, .4); jersey(k, 122, B + .05, -127.4, 1.4); jersey(k, 116.6, B + .05, -136, .4); barrel(k, 124, B + .05, -144.6); barrel(k, 124.7, B + .05, -144.2, C.ochre); if (old) rubble(k, 120, B + .05, -140, 1.8, 24); extinguisher(k, 116.6, B, -142.98, 180);
    wall(k, 124, -133.4, 133, -133.4, B, 4.6, .5, { cap: true, open: [[4.5, 2.2, 1.3, 1.9]] }); wallLight(k, 126, B + 3.2, -133.65, 0); }
  // Mur-voûte face au gouffre
  const cx = 112, cz = -8, D0 = 58, D1 = 62.4, TOP = 41.4, A0 = -37, A1 = 37; k.zone('barrage-voute');
  voute(k, D0, D1, A0, A1); k.ring('concrete', cx, cz, D0 - .9, D0 + .3, TOP - 1.1, TOP + .02, A0, A1, 30, { surf: 'concrete', top: 'floor' });
  for (let i = 0; i <= 12; i++) { const a = lerp(A0 + 2, A1 - 2, i / 12), [x, z] = pol(D0 - .4, a); bloc(k, cx + x, -10, cz + z, 1.3, TOP + 8.8, 1.5, { ry: -a * RAD, c: .08, g: .5, surf: 'concrete' }); if (i % 2) { const [u, v] = pol(D0 - .02, a + 2.9); k.box('dark', cx + u, 22, cz + v, 2.4, 3.4, .2, { ry: -(a + 2.9) * RAD }); k.decal('coulure', ...(([p, q]) => [cx + p, 13, cz + q])(pol(D0 - .03, a + 2.9)), a + 182.9, 3, 17, { a: .5 + .4 * k.decay }); } }
  for (const y of [8, 26]) { const pts = Array.from({ length: 21 }, (_, i) => { const [x, z] = pol(D0 - 1.6, lerp(A0 + 1, A1 - 1, i / 20)); return [cx + x, y, cz + z]; }); for (let i = 1; i < 21; i++) k.beam('grating', pts[i - 1], pts[i], 1.3, .05); rail(k, pts.map(p => [p[0] * .994 + cx * .006, p[1], p[2] * .994 + cz * .006]), { solid: true }); }
  const arc = (R, y, a, b, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const [x, z] = pol(R, lerp(a, b, i / n)); return [cx + x, y, cz + z]; }); rail(k, arc(D0 - .75, TOP + .02, A0, A1, 22)); rail(k, arc(D1 - .15, TOP + .02, A0 + 1, -6, 9)); rail(k, arc(D1 - .15, TOP + .02, 6, A1, 9));
  for (const a of [-28, -12, 12, 28]) { const [x, z] = pol(D1 - .5, a); lampPost(k, cx + x, TOP, cz + z, Math.PI - a * RAD, { h: 4.4 }); } { const [x, z] = pol(D0 - .05, 0); k.decal('logo', cx + x, 33, cz + z, 180, 9, 9, { a: .8 }); }
  { const [x, z] = pol(60.4, 16); k.at(cx + x, TOP, cz + z, -16 * RAD, () => { for (const s of [-1, 1]) for (const q of [-1, 1]) k.box('paint', s * 3, 0, q * 1.7, .35, 5.6, .35, { col: C.ochre, surf: 'metal' }); for (const q of [-1, 1]) k.box('paint', 0, 5.6, q * 1.7, 7, .6, .4, { col: C.ochre }); k.box('paint', .6, 5.5, 0, 1.6, 1.1, 3, { col: C.dark }); k.box('dark', .6, 2.2, 0, .05, 3.4, .05); }); }
  { const [x, z] = pol(65, 0); road(k, [[118, -126], [115, -100], [cx + x, cz + z + 1.2]], 4, { y0: B + .07, y1: TOP + .02, lamps: 22 }); }
  // Conduites forcées : du bout ouest de la voûte jusqu'au mur-pignon des bureaux. On court dessus.
  k.zone('conduites'); { const [x, z] = pol(60.2, A0 + 1.5), s = [cx + x, TOP - 1.7, cz + z], e = pol(42.6, 60.6), E = [e[0] + 1.2, 30.4, e[1] - .4]; const dx = E[0] - s[0], dz = E[2] - s[2], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l;
    k.at(s[0], TOP - 3.4, s[2], -A0 * RAD * 1, () => bloc(k, -1, 0, 0, 4, 3.385, 5, { c: .06, surf: 'concrete' }));
    for (const q of [-1.55, 1.55]) pipe(k, [[s[0] + nx * q, s[1], s[2] + nz * q], [E[0] + nx * q, E[1], E[2] + nz * q]], 1.35, { mat: 'panel', col: q < 0 ? [.95, 1.05, 1.02] : [1.15, 1.12, 1.05], fl: 7 });
    for (const t of [.22, .45, .68, .88]) { const x = lerp(s[0], E[0], t), y = lerp(s[1], E[1], t), z = lerp(s[2], E[2], t), g = Math.min(H(x, z), H(x + nx * 2, z + nz * 2), H(x - nx * 2, z - nz * 2)); if (Math.hypot(x, z) < 47) continue; bloc(k, x, g - 2, z, 5.8, y - g + 1.2, 1.4, { ry: Math.atan2(-nz, nx), c: .07, g: .6, surf: 'concrete' }); }
    k.at(lerp(s[0], E[0], .02), 0, 0, 0, () => {}); }
  // Route du barrage
  k.zone('descente-nord'); const Q = road(k, [[118, -126], [108, -124], [84, -108], [52, -90], [28, -62], [18, -47]], 4.6, { lamps: 26, y0: B + .07, y1: 20.04, lampFrom: 14 });
  for (const [d, o, L, h] of [[36, -4.8, 14, 5], [58, 4.8, 13, 5.6], [82, -4.8, 12, 4.6]]) Q.put(d, o, (k, g) => { const s = Math.sign(o); bloc(k, 0, g - 2, 0, .6, h - g + 2, L, { c: .05, g: .68, surf: 'concrete' }); bloc(k, 0, h, 0, .8, .16, L + .1, { c: .03, surf: 'concrete' }); wallLight(k, -s * .3, 3.1, 0, s > 0 ? 270 : 90); ivy(k, -s * .3, h, 4, s > 0 ? 270 : 90, 3, 4); k.decal('bande', -s * .305, .9, -L / 2 + 2, s > 0 ? 270 : 90, 3.4, .3); });
  checkpoint(k, Q, 41, { side: 26.8, half: 46, only: 1 }); checkpoint(k, Q, 94, { side: 22.8, half: 38, only: -1, fente: ['nuit', 'zenith', 'neige'] });
  for (const [d, o] of [[24, 1.3], [70, -1.2], [98, 1.2]]) Q.put(d, o, k => jersey(k, 0, .02, 0, Math.PI / 2 - .3)); Q.put(47, 3.6, (k, g) => container(k, 1.6, g, 0, Math.PI / 2 + .1, C.grey)); Q.put(47, 1.7, (k, g) => bloc(k, 1, g - .5, 4.6, 1.8, 1.8 - g, 1.6, { c: .05, surf: 'concrete' }));
}
