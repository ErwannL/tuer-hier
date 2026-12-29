// Chaussées, trottoirs, cours : un seul maillage régulier calé sur les bords de rues et les ruptures de pente ; bordures de granit, passages piétons, rails.
import { poser as vrai } from '../../level/objets-ph.js';
import { RUES } from './trame.js';
import { sol, RUPTURES, OUEST, EST, NORD, QUAI } from './relief.js';
import { T0, GRIS, regard, avaloir, sansOmbre } from './outils.js';
/** Trous dans le sol : bouches de métro, fosses. [x0, z0, x1, z1] */
export const TROUS = [[-186, 110.8, -173, 113.6], [-77, 110.8, -64, 113.6]];
const uniq = l => [...new Set(l.map(v => +v.toFixed(3)))].sort((a, b) => a - b), dans = (v, a, b) => v > a && v < b;
export function classe(x, z) { // 'r' chaussée, 'p' piéton pavé, 't' trottoir, 'c' cour, 'o' trou ; + matière
  for (const t of TROUS) if (dans(x, t[0], t[2]) && dans(z, t[1], t[3])) return ['o'];
  const q = Math.max(Math.abs(x), Math.abs(z)); if (q < 26) return ['p', 'pave', 1]; if (q < 33) return ['r', 'pave'];
  let r = null; for (const v of RUES) { const [w, l] = v.axe === 'z' ? [x, z] : [z, x]; if (!dans(l, v.a, v.b)) continue; const d = Math.abs(w - v.c); if (v.ch && d < v.ch / 2) { if (v.id === 'boulevard' && d < 3.4 || r?.[1] === 'pave' && v.sol !== 'pave') r = ['r', v.id === 'boulevard' && d < 3.4 ? 'pave' : v.sol]; else r ??= ['r', v.sol]; } }
  if (r) return r; if (q < 38) return ['t', 'dalle']; for (const v of RUES) { const [w, l] = v.axe === 'z' ? [x, z] : [z, x]; if (!dans(l, v.a, v.b)) continue; const d = Math.abs(w - v.c); if (d < v.l / 2) return v.ch ? ['t', 'dalle'] : ['p', 'pave', v.pas ? 2 : 0]; }
  if (z > 224) return ['t', 'dalle']; return ['c', 'pave'];
}
export function sols(k) {
  k.zone('sol'); const X = [OUEST, EST], Z = [NORD, QUAI - 1.2, 224, ...RUPTURES.filter(z => z > NORD && z < QUAI - 1.2)];
  for (const v of RUES) { const E = v.axe === 'z' ? X : Z, F = v.axe === 'z' ? Z : X; for (const s of [-1, 1]) { E.push(v.c + s * v.l / 2); if (v.ch) E.push(v.c + s * v.ch / 2); } F.push(v.a, v.b); } Z.push(122 - 3.4, 122 + 3.4); for (const s of [-1, 1]) for (const q of [26, 33, 38]) { X.push(s * q); Z.push(s * q); } for (const t of TROUS) { X.push(t[0], t[2]); Z.push(t[1], t[3]); }
  const couper = (l, a, b) => { l = uniq(l).filter(v => v >= a && v <= b); const o = [l[0]]; for (let i = 1; i < l.length; i++) { const n = Math.ceil((l[i] - l[i - 1]) / 22); for (let j = 1; j <= n; j++) o.push(l[i - 1] + (l[i] - l[i - 1]) * j / n); } return o; }, xs = couper(X, OUEST, EST), zs = couper(Z, NORD, QUAI - 1.2), nx = xs.length - 1, nz = zs.length - 1, G = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) G.push(classe((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)); const at = (i, j) => i < 0 || j < 0 || i >= nx || j >= nz ? ['c'] : G[j * nx + i];
  const bas = c => c[0] === 'r' ? 0 : T0, teinte = { dalle: [.96, .94, .89], pave: [.98, .97, .95], bitume: [.92, .92, .93] };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const c = at(i, j); if (c[0] === 'o') continue; if (c[1] === 'asphalt') c[1] = 'bitume'; const x0 = xs[i], x1 = xs[i + 1], z0 = zs[j], z1 = zs[j + 1], y0 = sol(z0) + bas(c), y1 = sol(z1) + bas(c), col = c[2] === 1 ? [1.08, 1.06, 1.02] : c[0] === 'c' ? [.86, .85, .82] : teinte[c[1]];
    if (c[2] === 2 && y0 - y1 > .1) { // pas-d'âne : longues marches basses, rampe lisse dessous
      const n = Math.max(1, Math.round((z1 - z0) / 1.5)); for (let q = 0; q < n; q++) { const a = z1 - (z1 - z0) * q / n, b = z1 - (z1 - z0) * (q + 1) / n, h = y1 + (y0 - y1) * (q + 1) / n, p = y1 + (y0 - y1) * q / n; k.quad('pierre', [x0, p, a], [x1, p, a], [x1, h, a], [x0, h, a], { col: GRIS, shade: [.6, .6, 1, 1] }); k.quad('pierre', [x0, h + .002, a], [x1, h + .002, a], [x1, h + .002, a - .32], [x0, h + .002, a - .32], { col: GRIS }); k.quad('pave', [x0, h, a - .32], [x1, h, a - .32], [x1, h, b], [x0, h, b], { col }); }
      k.cquad('concrete', [x0, y1 + .05, z1], [x1, y1 + .05, z1], [x1, y0 + .05, z0], [x0, y0 + .05, z0]); continue;
    }
    k.quad(c[1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0], { col, surf: 'concrete' });
    if (c[0] !== 'r') { // bordure de granit côté chaussée
      const B = (ax, az, bx, bz, nx, nz) => { const ya = sol(az), yb = sol(bz), d = .28; k.quad('pierre', [ax, ya - .02, az], [bx, yb - .02, bz], [bx, yb + T0 + .012, bz], [ax, ya + T0 + .012, az], { col: GRIS, shade: [.62, .62, 1, 1], surf: 'concrete' }); k.quad('pierre', [ax, ya + T0 + .012, az], [bx, yb + T0 + .012, bz], [bx - nx * d, sol(bz - nz * d) + T0 + .012, bz - nz * d], [ax - nx * d, sol(az - nz * d) + T0 + .012, az - nz * d], { col: GRIS }); const e = .34; k.quad('caniveau', [ax + nx * .02, ya + .008, az + nz * .02], [ax + nx * e, sol(az + nz * e) + .006, az + nz * e], [bx + nx * e, sol(bz + nz * e) + .006, bz + nz * e], [bx + nx * .02, yb + .008, bz + nz * .02], { col: [.80, .79, .77] }); };
      if (at(i, j + 1)[0] === 'r') B(x0, z1, x1, z1, 0, 1); if (at(i, j - 1)[0] === 'r') B(x1, z0, x0, z0, 0, -1); if (at(i + 1, j)[0] === 'r') B(x1, z1, x1, z0, 1, 0); if (at(i - 1, j)[0] === 'r') B(x0, z0, x0, z1, -1, 0);
    }
  }
  // place : anneaux de pierre dans le pavage
  for (const [a, b] of [[25.2, 26], [15.2, 15.8], [8.4, 9]]) k.ring('pierre', 0, 0, a * (a > 20 ? .99 : 1), b * (a > 20 ? .99 : 1), sol(0) + T0 - .05, sol(0) + T0 + .006, 0, 360, 48, { skip: 'bio', col: [.9, .88, .82] });
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, s = Math.sin(a), c = Math.cos(a); k.quad('pierre', [s * 9 - c * .3, sol(0) + T0 + .005, c * 9 + s * .3], [s * 9 + c * .3, sol(0) + T0 + .005, c * 9 - s * .3], [s * 25 + c * .3, sol(0) + T0 + .005, c * 25 - s * .3], [s * 25 - c * .3, sol(0) + T0 + .005, c * 25 + s * .3], { col: [.9, .88, .82] }); }
  // passages piétons et lignes
  const blanc = [.62, .61, .58], trait = (x, z, w, l) => { const y = z => sol(z) + .014; k.quad('paint', [x - w / 2, y(z + l / 2), z + l / 2], [x + w / 2, y(z + l / 2), z + l / 2], [x + w / 2, y(z - l / 2), z - l / 2], [x - w / 2, y(z - l / 2), z - l / 2], { col: blanc }); };
  const V = RUES.filter(v => v.ch && v.axe === 'z'), Hh = RUES.filter(v => v.ch && v.axe === 'x');
  for (const v of V) for (const h of Hh) for (const s of [-1, 1]) { const z = h.c + s * (h.l / 2 + 2); if (z > v.a + 2 && z < v.b - 2 && Math.max(Math.abs(v.c), Math.abs(z)) > 40) for (let u = -v.ch / 2 + .5; u < v.ch / 2 - .2; u += 1) trait(v.c + u + .1, z, .5, 2.8); const x = v.c + s * (v.l / 2 + 2); if (x > h.a + 2 && x < h.b - 2 && Math.max(Math.abs(x), Math.abs(h.c)) > 40 && h.c < 222) for (let u = -h.ch / 2 + .5; u < h.ch / 2 - .2; u += 1) if (h.id !== 'boulevard' || Math.abs(u) > 3.6) trait(x, h.c + u + .1, 2.8, .5); }
  for (const v of [...V, ...Hh]) if (v.sol === 'asphalt') for (let u = v.a + 3; u < v.b - 3; u += 6) { const croise = (v.axe === 'z' ? Hh : V).some(h => Math.abs(u + 1.5 - h.c) < h.l / 2 + 5 && v.c > h.a && v.c < h.b); if (croise || v.id === 'boulevard') continue; v.axe === 'z' ? trait(v.c, u + 1.5, .13, 2.6) : trait(u + 1.5, v.c, 2.6, .13); }
  // voies du tramway : deux rails par voie, noyés dans les pavés
  const y = sol(122); for (const c of [-1.75, 1.75]) for (const s of [-.5, .5]) for (let x = OUEST; x < EST; x += 20) { const L = Math.min(20, EST - x); k.quad('steel', [x, y + .012, 122 + c + s + .035], [x + L, y + .012, 122 + c + s + .035], [x + L, y + .012, 122 + c + s - .035], [x, y + .012, 122 + c + s - .035], { col: [.9, .9, .92] }); k.quad('dark', [x, y + .009, 122 + c + s + .035 + (s < 0 ? .06 : 0)], [x + L, y + .009, 122 + c + s + .035 + (s < 0 ? .06 : 0)], [x + L, y + .009, 122 + c + s - .035 - (s > 0 ? .06 : 0)], [x, y + .009, 122 + c + s - .035 - (s > 0 ? .06 : 0)]); }
  // plaques d'égout et avaloirs
  for (let i = 0; i < 70; i++) { const v = k.r.p(RUES.filter(v => v.ch)), u = k.r.r(v.a + 8, v.b - 8), e = k.r.s(v.ch * .28), [x, z] = v.axe === 'z' ? [v.c + e, u] : [u, v.c + e]; if (Math.abs(z - 122) < 5 || classe(x, z)[0] !== 'r') continue; const p = sol(z), g = Math.atan2(sol(z - .5) - sol(z + .5), 1); k.at(x, p + .004, z, 0, () => sansOmbre(k, () => regard(k), 'steel dark'), g); }
  // avaloirs au pied des bordures, tous les trente mètres, en quinconce
  for (const v of RUES) if (v.ch) for (const c of [-1, 1]) for (let u = v.a + (c > 0 ? 11 : 26); u < v.b - 6; u += 31) { const w = v.c + c * v.ch / 2, P = e => v.axe === 'z' ? [w + c * e, u] : [u, w + c * e], q = P(-.3), t = P(.5); if (classe(...q)[0] !== 'r' || classe(...t)[0] !== 't') continue; const [x, z] = P(0), g = v.axe === 'z' ? Math.atan2(sol(z + .5) - sol(z - .5), 1) : 0; k.at(x, sol(z), z, v.axe === 'z' ? -c * Math.PI / 2 : c > 0 ? Math.PI : 0, () => sansOmbre(k, () => avaloir(k), 'steel dark'), 0, c * g); if (Math.round(u / 31) % 2 === 0) { const [a, b] = v.axe === 'z' ? [w + c * .45, u + 1.3] : [u + 1.3, w + c * .45]; if (classe(a, b)[0] === 't') k.casse('borne', { mode: 'eclate', masse: 120, tenue: 1500 }, () => { if (vrai(k, 'borne2', a, sol(b) + T0, b, v.axe === 'z' ? -c * Math.PI / 2 : c > 0 ? Math.PI : 0)) k.cbox('metal', a, sol(b) + T0, b, .27, .8, .27); }); } }
}
