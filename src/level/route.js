// Routes en remblai, toujours au-dessus du terrain, et outils « le long d'un tracé ».
import { lerp, RAD } from './builder.js';
import { C, WARM, RED, lampPost, wallLight, ivy, rubble } from './parts.js';
import { bloc } from './props/fins.js';

/** Tracé échantillonné : at(d) -> { x, y, z, ry } ; put(d, off, f) place un repère local (−z vers l'avant, x à droite). */
export function track(k, pts, width, o = {}) {
  const P = [], step = 1.5, H = k.H, h = width / 2; let D = 0; // arrondi des angles (Chaikin)
  let q = pts; for (let n = 0; n < 2; n++) { const r = [q[0]]; for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1]; r.push([lerp(a[0], b[0], .22), lerp(a[1], b[1], .22)], [lerp(a[0], b[0], .78), lerp(a[1], b[1], .78)]); } r.push(q[q.length - 1]); q = r; }
  for (let i = 1, rest = 0; i < q.length; i++) { const a = q[i - 1], b = q[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = rest; for (; d < L; d += step) P.push([lerp(a[0], b[0], d / L), lerp(a[1], b[1], d / L)]); rest = d - L; } P.push(q[q.length - 1]);
  const N = P.length, dir = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const base = P.map(([x, z], i) => { let m = -1e9; for (const s of [-1, -.5, 0, .5, 1]) for (const e of [-.7, .7]) m = Math.max(m, H(x - dir[i][1] * s * h + dir[i][0] * e, z + dir[i][0] * s * h + dir[i][1] * e)); return m + .06; });
  let y = base.slice(); for (let n = 0; n < 24; n++) { y = y.map((v, i) => i === 0 && o.y0 !== undefined ? o.y0 : i === N - 1 && o.y1 !== undefined ? o.y1 : Math.max(base[i], (v * 2 + y[Math.max(0, i - 1)] + y[Math.min(N - 1, i + 1)]) / 4)); }
  if (o.y0 !== undefined) y[0] = o.y0; if (o.y1 !== undefined) y[N - 1] = o.y1;
  const ds = [0]; for (let i = 1; i < N; i++) ds.push(D += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = d => { let i = 1; while (i < N - 1 && ds[i] < d) i++; const t = Math.max(0, Math.min(1, (d - ds[i - 1]) / (ds[i] - ds[i - 1] || 1))), u = lerp(dir[i - 1][0], dir[i][0], t), v = lerp(dir[i - 1][1], dir[i][1], t); return { x: lerp(P[i - 1][0], P[i][0], t), y: lerp(y[i - 1], y[i], t), z: lerp(P[i - 1][1], P[i][1], t), ry: Math.atan2(-u, -v), slope: (y[i] - y[i - 1]) / (ds[i] - ds[i - 1] || 1) }; };
  return { P, y, dir, N, length: D, at, put(d, off, f) { const p = at(d), c = Math.cos(p.ry), s = Math.sin(p.ry), x = p.x + c * off, z = p.z - s * off; k.at(x, p.y, z, p.ry, () => f(k, H(x, z) - p.y)); } };
}
/** Pose la chaussée : bande, bordures, talus de béton, marquage. */
export function road(k, pts, width, o = {}) {
  const T = track(k, pts, width, o), { P, y, dir, N } = T, h = width / 2, mat = o.mat || 'asphalt', e = .22, col = o.col; let u = 0;
  const L = (i, s, dy = 0) => [P[i][0] - dir[i][1] * s, y[i] + dy, P[i][1] + dir[i][0] * s];
  for (let i = 1; i < N; i++) {
    const j = i - 1, ex = k.exposure; if (o.under && i * 1.5 > o.under[0] && i * 1.5 < o.under[1]) k.exposure = 0; k.quad(mat, L(j, -h), L(j, h), L(i, h), L(i, -h), { col, surf: 'concrete' }); k.exposure = ex;
    for (const s of [-1, 1]) { // bordure et talus
      const a = h * s, b = (h + e) * s, f = (p, q, r, t, sh) => s > 0 ? k.quad('concrete', p, q, r, t, { surf: 'concrete', col: [.95, .95, .95], shade: sh }) : k.quad('concrete', t, r, q, p, { surf: 'concrete', col: [.95, .95, .95], shade: sh && [...sh].reverse() });
      if (o.curb !== false) { f(L(i, a, 0), L(j, a, 0), L(j, a, .1), L(i, a, .1)); f(L(j, a, .1), L(j, b, .1), L(i, b, .1), L(i, a, .1).map(v => v)); }
      f(L(i, b, .1), L(j, b, .1), L(j, b * 1.02, -2.2), L(i, b * 1.02, -2.2), [1, 1, .45, .45]);
      if (o.curb !== false) k.r; 
    }
    u += 1.5;
  }
  if (o.line !== false) for (let d = 2; d < T.length - 2; d += 4.5) T.put(d, 0, () => k.decal('ligne', 0, .012, 0, 'up', .12, 1.7, { a: .7 * (1 - k.decay * .4), rot: 0 }));
  if (k.decay > .3) for (let d = 4; d < T.length; d += 7) if (k.r() < k.decay) { const s = k.r.s(h * .6); T.put(d + k.r() * 4, s, () => k.decal(k.r() < .6 ? 'fissure' : 'tache', 0, .012, 0, 'up', 2.6, 2.6, { rot: k.r() * 360, a: .7 })); }
  if (o.lamps) for (let d = o.lampFrom ?? 9, i = 0; d < T.length - 4; d += o.lamps, i++) { const s = i % 2 ? 1 : -1; T.put(d, s * (h + .75), (_, g) => lampPost(k, 0, 0, 0, s > 0 ? -Math.PI / 2 * -1 : -Math.PI / 2, { sol: g })); }
  (k.routes ??= []).push({ R: T, width, zone: k.z }); // pour les bords (bords.js)
  return T;
}
/** Barrage de contrôle en travers d'une route : portail fermé au milieu, passages décalés à ±side, mur de 6,3 m calé sur le terrain.
 *  Il s'abaisse au droit des toits et tabliers praticables (k.roofs) : la voie haute le franchit. */
export function checkpoint(k, R, d, o = {}) {
  const half = o.half ?? 34, side = o.side ?? 19, W = o.width ?? 5.6, w = 4, r = k.r, old = k.decay > .55;
  R.put(d, 0, (k) => {
    const n = Math.ceil((half - W / 2) / w);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = W / 2 + i * w, x = s * (a + w / 2), p = k.world(x, 0, 0), g = k.H(p[0], p[2]) - p[1], q = o.only && Math.sign(o.only) !== s ? 1e9 : side, open = Math.abs(a + w / 2 - q) < w / 2 + .01; let top = g + 6.3; for (const t of k.roofs) if (Math.hypot(t[0] - p[0], t[2] - p[2]) < t[3]) top = Math.min(top, t[1] - p[1] + .45);
      let lo = g; for (const e of [-1, 1]) { const q = k.world(x + e * w / 2, 0, 0); lo = Math.min(lo, k.H(q[0], q[2]) - p[1]); }
      if (open) { bloc(k, x, g + 3.3, 0, w, top - g - 3.3, .8, { c: .05, surf: 'concrete' }); bloc(k, x, lo - 1.5, 0, w, g - lo + 1.54, 2.2, { surf: 'concrete', top: 'floor' }); for (const e of [-1, 1]) bloc(k, x + e * (w / 2), lo - 1.5, 0, .7, top - lo + 1.7, 1.5, { c: .06, g: .7, surf: 'concrete' }); k.light(x, g + 3.27, 0, 1.6, .05, .18, WARM); k.lamp(x, g + 2.8, 0, { range: 13 }); for (const e of [-1, 1]) k.decal('bande', x, g + 3.62, e * .41, e > 0 ? 180 : 0, w - .8, .36); }
      else { k.uo = (i % 3) * .33; bloc(k, x, lo - 1.5, 0, w - .04, top - lo + 1.5, .7, { c: .04, g: .66 }); k.cbox('concrete', x, lo - 1.5, 0, w, top - lo + 1.5, .7); /* joints de 4 cm visibles, mais pleins */ k.uo = 0; bloc(k, x, top, 0, w, .16, .95, { c: .03, col: [.85, .85, .85], surf: 'concrete' }); if (i % 2) bloc(k, x + s * w / 2, lo - 1.5, 0, .5, top - lo + 1.3, 1.3, { c: .05, g: .68, surf: 'concrete' }); if (i % 3 === 1) for (const e of [-1, 1]) wallLight(k, x, Math.min(g + 3.7, top - .5), e * .35, e > 0 ? 180 : 0, { w: 1.1 }); if (r() < k.decay * .5) ivy(k, x, top, .36, 180, 3.2, 5); if (r() < k.decay * .5) ivy(k, x, top, -.36, 0, 3.2, 5); }
    }
    // portail coulissant fermé, 4,3 m : se franchit depuis le bloc voisin
    const b = o.fente?.includes(k.era) ? 1.22 : .1; /* fente : portail resté levé, on glisse dessous */
    k.casse('portail', { tenue: 26000, masse: 650 }, () => { k.box('corrug', 0, b + .02, 0, W + .28, 4.24 - b, .16, { col: [.30, .32, .32], surf: 'metal' }); if (b > 1) for (const s of [-1, 1]) k.light(s * (W / 2 - .4), .012, 0, .08, .02, 1.6, [.42, .84, 1], { mat: 'led' }); for (const y of [b - .02, 2.1, 4.12]) k.box('steel', 0, y, 0, W + .3, .2, .3, { col: C.dark }); for (const s of [-1, 1]) { k.decal('bande', 0, b + .65, s * .1, s > 0 ? 180 : 0, W - .6, .5); k.decal(s > 0 ? 'institut' : 'sortie', s > 0 ? 0 : 0, 3, s * .1, s > 0 ? 180 : 0, s > 0 ? 3.6 : 1.4); } });
    for (const s of [-1, 1]) { bloc(k, s * (W / 2 + .1), -1.5, 0, .9, 8.2, 1.4, { c: .07, g: .7, surf: 'concrete' }); k.decal('fleche', s * (W / 2 + .1), 2.3, .71, 180, .7, .7, { col: [1, .8, .5] }); wallLight(k, s * (W / 2 + .1), 5.2, .7, 180, { w: .6, col: s > 0 ? RED : WARM }); }
    bloc(k, W / 2 - .6, -1.2, 2.1, 1.5, 3.1, 1.5, { c: .05, g: .7, surf: 'concrete' }); if (old) rubble(k, -1.4, .03, 1.8, 1, 14, { surf: false, pente: R.at(d).slope });
    k.at(-W / 2 - 3.4 - (o.recul ?? 0), 0, 2.6, 0, (k) => { const p = k.world(0, 0, 0), g = Math.max(k.H(p[0], p[2]) - p[1], -1); k.casse('kiosque', { tenue: 26000, masse: 2400, mat: 'concrete' }, () => { /* guérite */ bloc(k, 0, g - 1, 0, 2.8, 1.9, 2.6, { c: .04, surf: 'concrete' }); k.box('paint', 0, g + .9, 0, 2.6, .5, 2.4, { col: C.grey }); k.box('window', 0, g + 1.4, 0, 2.5, .95, 2.3, { col: [1, 1, 1, .85] }); k.box('steel', 0, g + 2.3, 0, 3.1, .22, 2.9, { col: C.dark, c: .03 }); k.cbox('metal', 0, g + .8, 0, 2.6, 1.7, 2.4); }); });
  });
}
/** Mur entre deux points (repère courant) avec percements [centre, largeur, y0, y1]. */
export function wall(k, x0, z0, x1, z1, y, h, t, o = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), op = (o.open || []).slice().sort((a, b) => a[0] - b[0]), m = o.mat || 'concrete', b = { surf: 'concrete', g: .68, c: o.c ?? .04, col: o.col, ...o.box };
  k.at((x0 + x1) / 2, y, (z0 + z1) / 2, ry, () => {
    let x = -L / 2; const seg = (a, c, y0, y1) => { if (c - a > .02 && y1 - y0 > .02) k.box(m, (a + c) / 2, y0, 0, c - a, y1 - y0, t, { ...b, g: y0 > .1 ? 1 : b.g }); };
    for (const [c, w, y0, y1] of op) { const cc = c - L / 2; seg(x, cc - w / 2, -(o.sink ?? .5), h); seg(cc - w / 2, cc + w / 2, -(o.sink ?? .5), y0 || -.012); /* seuil sous le sol fini */ seg(cc - w / 2, cc + w / 2, y1, h); if (o.frame) for (const s of [-1, 1]) { k.box('steel', cc + s * w / 2, y0, 0, .06, y1 - y0, t + .06, { col: C.dark }); k.box('steel', cc, s < 0 ? y0 : y1 - .05, 0, w, .05, t + .06, { col: C.dark }); } x = cc + w / 2; }
    seg(x, L / 2, -(o.sink ?? .5), h);
    if (o.cap) bloc(k, 0, h, 0, L + .04, .14, t + .16, { c: .03, col: [.84, .84, .84], surf: 'concrete' });
    o.dress?.(k, L);
  });
}
