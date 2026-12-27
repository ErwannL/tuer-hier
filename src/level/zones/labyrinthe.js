// Labyrinthe : 18 x 18 cellules de 4 m, plusieurs solutions, cour centrale au cadran solaire, sortie à l'est vers le Noyau.
import { rng, pol, RAD, clamp, TAU } from '../builder.js';
import { C, COLD, WARM, wallLight, ivy, crate, rubble, rebar, rock, cable, pipe, barrel, planter, bench, tuft, flood } from '../parts.js';
import { wall } from '../route.js';
import { corniche } from '../elan.js';
import { bloc } from '../props/fins.js';

/** Dalles de couverture [i, j, largeur, hauteur] en cellules. */
export const COVERED = [[3, 1, 3, 2], [12, 2, 2, 4], [2, 11, 2, 3], [12, 12, 4, 2], [6, 13, 3, 2]];
export const MAZE = { x0: -134, z0: -114, n: 18, c: 4, y: 14.04, exitRow: 15 };
/** Tracé pur, identique à toutes les époques : E[i][j] mur à l'est de la cellule, S[i][j] mur au sud. */
export function mazeLayout() {
  for (let seed = 11; seed < 900; seed++) {
    const { n, exitRow } = MAZE, r = rng(seed), E = Array.from({ length: n }, () => Array(n).fill(1)), S = E.map(a => a.slice()), seen = E.map(() => Array(n).fill(0));
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1]], get = (i, j, d) => d === 0 ? E[i][j] : d === 1 ? E[i - 1]?.[j] ?? 1 : d === 2 ? S[i][j] : S[i]?.[j - 1] ?? 1, set = (i, j, d, v) => { if (d === 0) E[i][j] = v; else if (d === 1) E[i - 1][j] = v; else if (d === 2) S[i][j] = v; else S[i][j - 1] = v; };
    const inn = (i, j) => i >= 0 && j >= 0 && i < n && j < n, st = [[0, 0, -1]]; seen[0][0] = 1;
    while (st.length) { const [i, j, last] = st[st.length - 1], o = [0, 1, 2, 3].filter(d => inn(i + D[d][0], j + D[d][1]) && !seen[i + D[d][0]][j + D[d][1]]); if (!o.length) { st.pop(); continue; } const d = o.includes(last) && r() < .55 ? last : r.p(o); set(i, j, d, 0); seen[i + D[d][0]][j + D[d][1]] = 1; st.push([i + D[d][0], j + D[d][1], d]); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const w = [0, 1, 2, 3].filter(d => get(i, j, d)); if (w.length === 3 && r() < .72) { const o = w.filter(d => inn(i + D[d][0], j + D[d][1])); if (o.length) set(i, j, r.p(o), 0); } }
    for (let i = 7; i < 10; i++) for (let j = 7; j < 10; j++) { if (i < 9) E[i][j] = 0; if (j < 9) S[i][j] = 0; } E[6][8] = 0; E[9][8] = 0; S[8][6] = 0; // cour
    E[0][0] = E[0][1] = S[0][0] = S[1][0] = 0; // salle de départ
    const dist = seen.map(a => a.map(() => 1e9)), prev = {}, q = [[0, 0]]; dist[0][0] = 0; while (q.length) { const [i, j] = q.shift(); for (let d = 0; d < 4; d++) { const a = i + D[d][0], b = j + D[d][1]; if (!inn(a, b) || get(i, j, d) || dist[a][b] < 1e9) continue; dist[a][b] = dist[i][j] + 1; prev[a + ',' + b] = [i, j]; q.push([a, b]); } }
    const L = dist[n - 1][exitRow]; if (L < 42 || L > 48 || seen.flat().includes(0)) continue;
    const path = []; for (let c = [n - 1, exitRow]; c; c = prev[c.join()]) path.unshift(c);
    return { seed, E, S, dist, path, get, D };
  }
}
export function labyrinthe(k) { dedale(k); corniche(k); }
function dedale(k) {
  const { x0, z0, n, c, y, exitRow } = MAZE, { E, S, path, dist, get } = mazeLayout(), r = k.r, fix = rng(4417), W = n * c, old = k.decay > .55, T = .5; k.zone('labyrinthe');
  const X = i => x0 + i * c, Z = j => z0 + j * c, cx = i => X(i) + c / 2, cz = j => Z(j) + c / 2;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) k.quad('floor', [X(i * 3), y, Z(j * 3 + 3)], [X(i * 3 + 3), y, Z(j * 3 + 3)], [X(i * 3 + 3), y, Z(j * 3)], [X(i * 3), y, Z(j * 3)], { col: [.86, .86, .85] });
  k.cbox('concrete', x0 + W / 2, y - 1, z0 + W / 2, W + 1, 1, W + 1); for (const [x, z, a, b] of [[x0 + W / 2, z0 - .4, W + 1.6, .5], [x0 + W / 2, z0 + W + .4, W + 1.6, .5], [x0 - .4, z0 + W / 2, .5, W], [x0 + W + .4, z0 + W / 2, .5, W]]) bloc(k, x, y - 1.6, z, a, 1.6, b);
  // Regroupe les murs alignés : longs pans lisses où courir
  const runs = []; const scan = (vert) => { for (let a = 0; a < n - 1; a++) { let s = -1; for (let b = 0; b <= n; b++) { const on = b < n && (vert ? E[a][b] : S[b][a]); if (on && s < 0) s = b; if (!on && s >= 0) { runs.push({ vert, a, s, e: b }); s = -1; } } } }; scan(true); scan(false);
  const onPath = new Set(path.map(p => p.join())), breaches = [];
  if (old) { // brèches : là où l'effondrement raccourcit vraiment
    const cand = []; for (let i = 1; i < n - 2; i++) for (let j = 1; j < n - 2; j++) for (const d of [0, 2]) { const a = d ? i : i + 1, b = d ? j + 1 : j; if (get(i, j, d)) cand.push([Math.abs(dist[i][j] - dist[a][b]), i, j, d]); }
    cand.sort((a, b) => b[0] - a[0]); for (const q of cand) { if (breaches.length >= 5) break; if (q[0] > 14 && q[0] < 30 && breaches.every(b => Math.hypot(b[1] - q[1], b[2] - q[2]) > 4)) breaches.push(q); }
  }
  for (const w of runs) {
    const L = (w.e - w.s) * c, o = [], cells = w.e - w.s, h = cells === 1 && fix() < .4 ? 4.5 : fix() < .3 ? 5.2 : 6; w.h = h;
    for (const b of breaches) if (b[3] === (w.vert ? 0 : 2) && (w.vert ? b[1] === w.a && b[2] >= w.s && b[2] < w.e : b[2] === w.a && b[1] >= w.s && b[1] < w.e)) { const q = (w.vert ? b[2] : b[1]) - w.s; o.push([q * c + 2, 2.1, .7, 3.6]); w.breach = q * c + 2; }
    const fen = fix() < .3; for (let q = 0; q < cells; q++) if (fix() < .5 && fen && w.breach === undefined) o.push([q * c + 2, 1.7, 1.35, 1.95]);
    const [ax, az, bx, bz] = w.vert ? [X(w.a + 1), Z(w.s) - T / 2, X(w.a + 1), Z(w.e) + T / 2] : [X(w.s) - T / 2, Z(w.a + 1), X(w.e) + T / 2, Z(w.a + 1)];
    for (const q of o) q[0] += T / 2;
    k.uo = r.i(0, 4) * .25; wall(k, ax, az, bx, bz, y, h, T, { open: o, cap: h > 5, sink: .1 }); k.uo = 0;
    const nz = w.vert ? 90 : 0, mx = (ax + bx) / 2, mz = (az + bz) / 2, side = r() < .5 ? 1 : -1, az2 = side > 0 ? nz : nz + 180, off = pol(T / 2, az2), along = t => w.vert ? [ax, az + t * (bz - az)] : [ax + t * (bx - ax), az];
    if (cells >= 2 && r() < .8) { const p = along(r.r(.3, .7)); wallLight(k, p[0] + off[0], y + 3.3, p[1] + off[1], az2, { col: r() < .5 ? COLD : WARM, range: 13, power: .9 }); }
    if (r() < .5) { const p = along(r.r(.2, .8)); ivy(k, p[0] - off[0], y + h, p[1] - off[1], az2 + 180, 3, Math.min(5, h)); }
    for (const s of [1, -1]) { const o2 = pol(T / 2, nz + (s < 0 ? 180 : 0)); for (let q = 0; q < cells; q += 2) if (r() < .6) { const p = along((q + 1) / Math.max(2, cells)); k.decal('salete', p[0] + o2[0], y + .8, p[1] + o2[1], nz + (s < 0 ? 180 : 0), 5, 1.6, { a: .35 + k.decay * .5 }); } if (r() < k.decay * .7) { const p = along(r.r(.1, .9)); k.decal('coulure', p[0] + o2[0], y + h * .6, p[1] + o2[1], nz + (s < 0 ? 180 : 0), .8, h * .75, { a: .6 }); } }
    const qi = (w.vert ? w.a > 8 : (w.s + w.e) / 2 > 9) + 2 * (w.vert ? (w.s + w.e) / 2 > 9 : w.a > 8), band = [[.80, .62, .34], [.36, .50, .58], [.60, .28, .19], [.42, .52, .42]][qi]; // un liseré peint par quartier
    if (!o.length) for (const s of [1, -1]) { const o2 = pol(T / 2, nz + (s < 0 ? 180 : 0)), L2 = L + T; for (let q = 0; q < cells; q++) { const p = along((q + .5) / cells); k.decal('ligne', p[0] + o2[0], y + 1.32, p[1] + o2[1], nz + (s < 0 ? 180 : 0), L2 / cells, .26, { col: band, a: .85 - .35 * k.decay }); } }
    if (cells >= 3 && r() < .55) { const q = pol(T / 2 + .14, az2 + 180), a = along(.03), b = along(.97); pipe(k, [[a[0] + q[0], y + h - .7, a[1] + q[1]], [b[0] + q[0], y + h - .7, b[1] + q[1]]], .1, { col: r.p([C.grey, C.red, C.dark]), surf: 0, fl: 4 }); }
    if (w.breach !== undefined) k.at(mx, y, mz, Math.atan2(-(bz - az), bx - ax), () => { const bx0 = w.breach + T / 2 - (L + T) / 2; k.dur(() => { for (let q = 0; q < 26; q++) { const s = q % 2 ? 1 : -1; rock(k, bx0 + s * r.r(1.0, 1.2), r.r(.5, 3.7), r.s(.16), r.r(.16, .38)); if (q % 3 === 0) rebar(k, [bx0 + s * 1.05, r.r(1, 3.4), r.s(.15)], [-s, r.s(.6), r.s(.8)], r.r(.4, .9), 1, 0); } }, { bas: .2 }); for (let q = 0; q < 22; q++) rock(k, bx0 + r.s(1.6), 0, r.s(1.8), r.r(.15, .5)); });
  }
  // Enceinte
  const H = 7.2, t = .8, ex = Z(exitRow) + c / 2; for (const [ax, az, bx, bz, o] of [[x0 - .9, z0 - .4, x0 + W + .8, z0 - .4], [x0 - .9, z0 + W + .4, x0 + W + .8, z0 + W + .4], [x0 - .4, z0, x0 - .4, z0 + W], [x0 + W + .4, z0, x0 + W + .4, z0 + W, [[ex - z0, 3.4, 0, 3.6]]]]) wall(k, ax, az, bx, bz, y, H, t, { cap: true, sink: 1.5, open: o });
  for (let i = 0; i <= 9; i++) for (const [x, z, sx, sz] of [[X(i * 2), z0 - 1.05, .6, .9], [X(i * 2), z0 + W + 1.05, .6, .9], [x0 - 1.05, Z(i * 2), .9, .6], [x0 + W + 1.05, Z(i * 2), .9, .6]]) bloc(k, x, y - 1.5, z, sx, H + 1, sz, { c: .05, g: .7, surf: 'concrete' });
  // Sortie est : portique, enseigne
  { const x = x0 + W + .8; for (const s of [-1, 1]) bloc(k, x + 1, y - 1, ex + s * 2.5, 3.4, 6.2, 1, { c: .06, g: .7, surf: 'concrete' }); bloc(k, x + 1.1, y + 5, ex, 3.8, 1.2, 6.4, { c: .06, surf: 'concrete' }); k.decal('labyrinthe', x + 3.02, y + 5.6, ex, 90, 4.6); k.decal('sortie', x0 + W - .02, y + 4.1, ex, 270, 1.1); k.light(x + 1, y + 4.96, ex, 2.4, .04, .2, COLD); k.lamp(x + 1, y + 4.4, ex, { color: 0xd4ecff, range: 14 }); k.box('floor', x + 1.4, y - 1, ex, 4, 1.005, 4.4, { surf: 'concrete' }); }
  // Zones couvertes : dalles à 6 m, néons froids, poutres
  for (const [i, j, a, b] of COVERED) {
    const w = a * c, d = b * c, x = X(i) + w / 2, z = Z(j) + d / 2; bloc(k, x, y + 6.14, z, w + .5, .4, d + .5, { c: .05, surf: 'concrete', g: .8 }); for (let q = 0; q <= a; q++) bloc(k, X(i) + q * c, y + 5.75, z, .3, .4, d, { col: [.85, .85, .85] });
    k.inside(k => k.quad('floor', [x - w / 2, y + .006, z + d / 2], [x + w / 2, y + .006, z + d / 2], [x + w / 2, y + .006, z - d / 2], [x - w / 2, y + .006, z - d / 2], { col: [.86, .86, .85] }));
    for (let q = 0; q < a; q++) for (let s = 0; s < b; s++) { const lx = X(i) + (q + .5) * c, lz = Z(j) + (s + .5) * c, dead = old && r() < .45, fl = old && r() < .5; k.box('steel', lx, y + 6.04, lz, 1.9, .1, .24, { col: C.black }); if (!dead) { k.light(lx, y + 6.01, lz, 1.7, .03, .14, COLD, { flick: fl }); if ((q + s) % 2 === 0) k.lamp(lx, y + 5, lz, { color: 0xcfe6ff, range: 13, power: 1.1, flick: fl }); } }
  }
  // Cour : cadran solaire brisé, arbre mort, jardinières
  { const x = cx(8), z = cz(8); k.ring('concrete', x, z, 0, 3.2, y - .1, y + .35, 0, 360, 28, { skip: 'b', surf: 'concrete', top: 'floor' }); k.ring('steel', x, z, 2.7, 2.8, y + .35, y + .37, 0, 360, 40, { col: C.ochre }); for (let i = 0; i < 12; i++) { const [a, b] = pol(2.35, i * 30); k.box('steel', x + a, y + .35, z + b, .09, .03, .5, { ry: -i * 30 * RAD, col: C.ochre }); }
    k.at(x, y + .35, z, .4, () => { k.beam('concrete', [0, 0, 1], [0, old ? 2.6 : 4.2, -1.2], .5, .9, { c: .06, surf: 'concrete' }); if (old) for (let q = 0; q < 6; q++) rebar(k, [r.s(.2), 2.6, -1.2], [r.s(.5), 1, -.6], 1); }); if (old) { k.casse('separateur', { tenue: 16000, masse: 2000 }, () => bloc(k, x + 1.2, y + .5, z + 1.5, .5, .9, 1.9, { rx: .3, ry: 1.2, rz: .2, c: .05, surf: 'concrete' })); rubble(k, x + 1.2, y + .35, z + 1.4, 1.2, 14, { surf: false }); }
    for (const [a, b] of [[-4.4, -4.4], [4.4, -4.4], [-4.4, 4.4], [4.4, 4.4]]) planter(k, x + a, y, z + b, 2, 2, 0, .7); k.decal('logo', x, y + .012, z + 4.6, 'up', 2, 2, { a: .6 }); }
  // Repères : flèches usées sur la solution courte, numéros de quartier, caisses et tremplins vers les murs bas
  for (let i = 5; i < path.length - 1; i += 6) { const [a, b] = path[i], [d, e] = path[i + 1]; k.decal('fleche', cx(a), y + .012, cz(b), 'up', 1, 1, { a: .45, rot: d > a ? 90 : d < a ? 270 : e > b ? 180 : 0 }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const w = [0, 1, 2, 3].filter(d => get(i, j, d)); if (w.length !== 3 || i + j < 3) continue; const x = cx(i), z = cz(j); fix() < .5 ? (crate(k, x + r.s(.5), y, z + r.s(.5), 1.2, r()), crate(k, x + 1, y, z - .9, .8, r())) : (barrel(k, x + .9, y, z + .8), barrel(k, x + .2, y, z + 1.1, C.red), bloc(k, x - .8, y, z - .8, 1.4, 2, 1.4, { c: .05, g: .7, surf: 'concrete' })); }
  for (const w of runs) if (w.h < 5 && fix() < .7) { const x = w.vert ? X(w.a + 1) + 1.05 : cx(w.s), z = w.vert ? cz(w.s) : Z(w.a + 1) + 1.05; if (Math.hypot(x - cx(0), z - cz(0)) < 6) continue; k.casse('separateur', { tenue: 26000, masse: 3600 }, () => bloc(k, x, y, z, 1.1, 1.25, 1.1, { c: .05, g: .7, surf: 'concrete' })); }
  for (let i = 0; i < 14; i++) { const a = r.i(1, n - 1), b = r.i(1, n - 1); const dz = r.s(1.5), mur = q => runs.some(w => w.vert && w.a === q && b >= w.s && b < w.e && w.h > 5.9); if (mur(a - 1) && mur(a)) cable(k, [X(a), y + 5.9, cz(b)], [X(a + 1), y + 5.9, cz(b) + dz], .35, .025, 6); } // d'un mur à l'autre, jamais dans le vide
  for (let i = 0; i < 22; i++) { const x = cx(r.i(0, n)), z = cz(r.i(0, n)); k.decal(r() < .5 ? 'tache' : 'fissure', x, y + .012, z, 'up', 3, 3, { a: .25 + .6 * k.decay, rot: r() * 360 }); if (k.decay > .3) { tuft(k, x + 1.65, y, z + r.s(1.5), .5); tuft(k, x + r.s(1.5), y, z - 1.65, .6); } }
  for (const [i, j, a] of [[0, 0, 180], [0, 0, 90]]) k.decal('n' + (a === 90 ? 1 : 4), a === 90 ? X(0) + .02 : cx(1), y + 3, a === 90 ? cz(0) : Z(0) + .02, a, 1.7, 2.4);
}
