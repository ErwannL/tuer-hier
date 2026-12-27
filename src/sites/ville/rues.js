// Ce qui vit dans les rues : réverbères, arbres d'alignement, voitures garées, bancs, abris de tram, fils et poteaux, tramways en service, carte des lumières.
import * as THREE from 'three';
import { Kit, TAU, C, cable, rng, planter } from './trousse.js';
import { RUES, SERVICE } from './trame.js';
import { TROUS } from './sols.js';
import { VILLE } from './plan.js';
import { ARBRES } from './place.js';
import { futRouge, vif } from '../../level/props/outils.js';
import { barriere, cone } from '../../level/props/objets.js';
import { platane, tronc, voiture, PEINTURES, bancPublic, corbeille, abri, boiteLettres, colonne, velo, tram, CAISSE, TRAM, fil } from './mobilier.js';
import { candelabre, grilleArbre, sansOmbre, matRoutier, signal, enseigne, applique, SODIUM, FONTE, NOIR, GRIS, T0, sol, lerp } from './outils.js';

const Hz = RUES.filter(v => v.axe === 'x'), Vt = RUES.filter(v => v.axe === 'z');
/** Loin d'un carrefour, d'une bouche de métro, d'un porche, d'un point d'insertion ou d'un véhicule conduisible ? */
function libre(v, u, w, m = 5) {
  const [x, z] = v.axe === 'z' ? [w, u] : [u, w]; for (const o of v.axe === 'z' ? Hz : Vt) if (v.c > o.a - 2 && v.c < o.b + 2 && Math.abs(u - o.c) < o.l / 2 + m) return false; if (Math.max(Math.abs(x), Math.abs(z)) < 40 + m * .4) return false; for (const t of TROUS) if (x > t[0] - 3 && x < t[2] + 3 && Math.abs(z - (t[1] + t[3]) / 2) < 5) return false; for (const p of [...VILLE.vehicules, ...Object.values(VILLE.spawns)]) if (Math.hypot(p.pos[0] - x, p.pos[2] - z) < 7) return false; return true;
}
const PORCHES = [[-76, 42], [-76, 110], [76, 42], [76, 110], [-162, 84], [-162, 110], [-162, 10], [-162, 78], [-150, 134], [-150, 204], [-40, 134], [-40, 204], [50, 134], [50, 204], [160, 134], [160, 204], [-160, -118], [-160, -198], [56, -118], [56, -198], [134, -118], [-60, -198], [149, 110], [177, 110], [0, 110], [134, -16], [182, -8], [-162, -7], [-72, 7], [72, 7], [-112, -7], [-204, 44], [-120, 44], [-158, -112], [141, 8], [183, 8], [204, 87]], pres = (x, z) => PORCHES.some(p => Math.hypot(p[0] - x, p[1] - z) < 6);
export function rues(k) {
  const r = k.r, garees = [];
  for (const v of RUES) {
    k.zone('rue:' + v.id); const P = (u, w) => v.axe === 'z' ? [w, u] : [u, w], cap = v.axe === 'z' ? 0 : Math.PI / 2, large = v.l >= 15 && v.id !== 'quai', bt = (v.l - v.ch) / 2; let n = 0;
    if (!v.ch) { for (let u = v.a + 9; u < v.b - 4; u += 17) { const s = n++ % 2 ? 1 : -1, [x, z] = P(u, v.c + s * (v.l / 2 - .02)); if (!libre(v, u, v.c, 1)) continue; applique(k, x, sol(z) + T0 + 3.5, z, v.axe === 'z' ? -s * Math.PI / 2 : s > 0 ? Math.PI : 0, { p: .8 }); if (r() < .35 && !v.pas) { const [a, b] = P(u + 4, v.c - s * (v.l / 2 - .55)); if (!pres(a, b)) planter(k, a, sol(b) + T0, b, .8, 1.6, cap, .6); } }
      if (k.era === 'soir' && !v.pas) for (let u = v.a + 14; u < v.b - 8; u += 19) { const y = sol(P(u, v.c)[1]) + 7.6, A = P(u, v.c - v.l / 2), B = P(u + 1, v.c + v.l / 2); fil(k, [A[0], y, A[1]], [B[0], y + .3, B[1]], .25, .008); for (let i = 0; i < 4; i++) { const t = .16 + i * .19, x = lerp(A[0], B[0], t), z = lerp(A[1], B[1], t); if (r() < .85) k.at(x, y + .3 * t - t * (1 - t) - .02, z, v.axe === 'z' ? 0 : Math.PI / 2, () => vif(k, 'voile', 0, 0, 0, 0, { w: .9, h: 1.1, col: r.p([[.84, .82, .78], [.42, .52, .64], [.62, .22, .18], [.78, .72, .52], [.30, .40, .34]]), mode: 'rideau' })); } } continue; }
    // réverbères : candélabres dans le vieux centre, mâts routiers sur les grandes voies
    for (let u = v.a + 12; u < v.b - 6; u += large ? 28 : 23) { const s = n++ % 2 ? 1 : -1, w = v.c + s * (v.ch / 2 + .65), [x, z] = P(u, w); if (!libre(v, u, w, 1.5) || v.id === 'quai' && s > 0) continue; const ry = v.axe === 'z' ? (s > 0 ? Math.PI / 2 : -Math.PI / 2) : s > 0 ? 0 : Math.PI; large || v.id === 'cimes' || v.id === 'quai' ? matRoutier(k, x, sol(z) + T0, z, ry, { h: 7.6, e: 2, p: 1.7 }) : candelabre(k, x, sol(z) + T0, z, { h: 4.3, p: 1.35 }); }
    // arbres d'alignement
    if (['av-halles', 'av-depot', 'av-lac', 'boulevard'].includes(v.id)) for (let u = v.a + 7; u < v.b - 5; u += 13) for (const s of [-1, 1]) { const w = v.c + s * (v.ch / 2 + 1.5), [x, z] = P(u, w); if (!libre(v, u, w, 2) || pres(x, z) || Math.abs(u - 150) < 9 && v.id === 'boulevard' || Math.abs(u + 30) < 9 && v.id === 'boulevard') continue; const y = sol(z) + T0, t = r.r(.95, 1.12); tronc(k, x, y, z, t); ARBRES.push([x, y, z, t, r.i(0, 3)]); sansOmbre(k, () => grilleArbre(k, x, y, z, .82), 'steel dark'); }
    // voitures garées, d'un seul côté dans les rues étroites
    if (v.id !== 'boulevard') for (let u = v.a + 10; u < v.b - 8; u += r.r(9, 24)) for (const s of v.ch > 8 ? [-1, 1] : [v.c > 0 ? 1 : -1]) { if (r() < (k.era === 'soir' ? .45 : .5)) continue; const w = v.c + s * (v.ch / 2 - .95), [x, z] = P(u, w); if (!libre(v, u, w, 6) || pres(x, z)) continue; const ry = cap + (s > 0 ? Math.PI : 0) + r.s(.03), g = v.axe === 'z' ? Math.atan2(sol(z - 1.3) - sol(z + 1.3), 2.6) * (s > 0 ? -1 : 1) : 0; garees.push([x, z]); voiture(k, x, sol(z) + .005, z, ry, r.p(PEINTURES), r() < .6 ? 0 : r() < .6 ? 1 : 2, { rx: g, nom: r.p(['boulanger', 'fleurs', 'epicerie']) }); }
    // menu mobilier
    for (let u = v.a + 16; u < v.b - 6; u += 21) { const s = r() < .5 ? 1 : -1, w = v.c + s * (v.l / 2 - .7), [x, z] = P(u, w); if (!libre(v, u, w, 2) || pres(x, z) || bt < 2.4) continue; const y = sol(z) + T0, f = r(), dos = v.axe === 'z' ? -s * Math.PI / 2 : s > 0 ? Math.PI : 0; if (f < .3 && bt > 2.8) bancPublic(k, x, y, z, dos); else if (f < .5) corbeille(k, x, y, z); else if (f < .6) boiteLettres(k, x, y, z, dos); else if (f < .8) velo(k, x, y, z, cap + r.s(.1), r.p([[.10, .20, .16], [.36, .05, .04], [.08, .14, .24]])); else if (f < .9 && bt > 3) { const [a, b] = P(u, v.c + s * (v.ch / 2 + 1.1)); if (libre(v, u, w, 6)) colonne(k, a, sol(b) + T0, b); } else futRouge(k, x, z, y, { gaz: 1 }); }
  }
  // signalisation aux carrefours
  k.zone('signaux'); for (const v of Vt.filter(v => v.ch)) for (const h of Hz.filter(h => h.ch)) { if (v.c < h.a || v.c > h.b || h.c < v.a - 2 || h.c > v.b + 2) continue; const x = v.c + v.l / 2 - 1, z = h.c + h.l / 2 + .9; if (Math.max(Math.abs(x), Math.abs(z)) < 42 || z > 222) continue; signal(k, r.p(['stat', 'trente', 'passagep', 'interdit']), x, z, 0); if (h.id === 'boulevard' || h.id === 'cimes') signal(k, r.p(['dir1', 'dir2', 'dir3']), v.c - v.l / 2 + 1, h.c - h.l / 2 - .8, Math.PI, { w: 1.7, hh: .42, h: 3 }); }
}
/** Ligne de tramway : poteaux, fils de contact, abris, deux motrices en service. */
const ARRETS = [[340, 0], [150, 19], [150, 27], [-30, 46], [-30, 54], [-336, 78], [-336, 84]], TOUR = 84, doux = v => v * v * (3 - 2 * v);
export const position = t => { t = (t % TOUR + TOUR) % TOUR; for (let i = 1; i < ARRETS.length; i++) if (t <= ARRETS[i][1]) { const [a, s] = ARRETS[i - 1], [b, e] = ARRETS[i]; return a + (b - a) * doux((t - s) / (e - s)); } return ARRETS[0][0]; };
export function tramway(k) {
  k.zone('tramway'); const Yr = sol(122) + .012, hf = 5.9; for (let x = -270; x < 285; x += 27) for (const s of [-1, 1]) { const X = x + (s > 0 ? 6 : 0), z = 122 + s * 8.6; if (Vt.some(v => v.ch && Math.abs(X - v.c) < v.l / 2 + 1.5) || TROUS.some(t => X > t[0] - 1 && X < t[2] + 1 && s < 0)) continue; const y = sol(z) + T0; k.casse('mat', { tenue: 14000, masse: 420, peau: { haut: Infinity } }, () => { k.lathe('paint', X, z, [[.2, y], [.2, y + .4], [.12, y + .6], [.09, y + 7], [.13, y + 7.1], [0, y + 7.5]], 9, { col: FONTE }); k.cbox('metal', X, y, z, .24, 7.4, .24); k.beam('paint', [X, y + 6.9, z], [X, Yr + hf + .35, 122 - s * -1.2], .06, .06, { col: FONTE }); k.beam('paint', [X, y + 5.6, z], [X, Yr + hf + .4, 122 + s * 5.4], .035, .035, { col: FONTE }); k.beam('dark', [X, Yr + hf + .3, 122 + s * 1.2], [X, Yr + hf + .3, 122 - s * 2.4], .03, .03); }); }
  for (const s of [-1.75, 1.75]) { k.beam('dark', [-288, Yr + hf, 122 + s], [291, Yr + hf, 122 + s], .022, .03); for (let x = -270; x < 280; x += 27) cable(k, [x, Yr + hf + .3, 122 + s], [x + 27, Yr + hf + .3, 122 + s], .22, .012, 4); }
  for (const [x, s] of [[150, -1], [150, 1], [-30, -1], [-30, 1]]) { const z = 122 + s * 9.2; abri(k, x, z, s > 0 ? Math.PI : 0); for (let i = 0; i < 6; i++) k.box('paint', x - 7.5 + i * 3, sol(z) + T0, 122 + s * 7.75, 2.6, .012, .14, { col: [.78, .6, .1] }); }
  for (const [sens, z, dec] of [[1, -1.75, 20], [-1, 1.75, 61]]) { // l'une va vers l'ouest, l'autre vers l'est
    const y0 = Yr; const M = (c, size, surface, kit) => k.movers.push({ kit: kit ?? { buckets: new Map() }, size, surface, at: (t, p, q) => { p.set(sens * position(t + dec) + c[0] * 1, y0 + c[1] - (SERVICE.roule ? 0 : 80), 122 + z + c[2]); q.set(0, 0, 0, 1); } }); const kit = new Kit({ era: k.era, decay: k.decay, seed: 31 + sens, H: k.H }); kit.zone('tram'); const f = CAISSE[0]; kit.at(-f[0], -f[1], -f[2], 0, () => tram(kit)); kit.lamps.length = 0; CAISSE.forEach((c, i) => M(c, [c[3], c[4], c[5]], c[6], i ? null : kit));
  }
}
/** Houppiers : trois formes instanciées, par grandes cases pour le tri à l'image. */
export function feuillage(k) {
  const L = new Map(), r = rng(77), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), S = new THREE.Vector3(), geo = [3, 8, 14].map(s => platane(s)); for (const [x, y, z, s, v] of ARBRES) { const c = v + ':' + Math.floor(x / 150) + ':' + Math.floor(z / 150); let l = L.get(c); if (!l) L.set(c, l = { geometry: geo[v], M: [], C: [] }); l.M.push(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, r() * TAU, 0)), S.set(s * r.r(.92, 1.1), s, s * r.r(.92, 1.1))).clone()); { const B = k.cassables.find(B => B.genre === 'arbre' && Math.abs(B.boite.x - x) < .3 && Math.abs(B.boite.z - z) < .3); if (B) B.instance = { def: l, i: l.M.length - 1 }; } l.C.push(new THREE.Color(r.r(.85, 1.15), r.r(.9, 1.1), r.r(.7, 1))); }
  for (const l of L.values()) k.dyn.push(l.dyn = { type: 'instances', name: 'platanes', geometry: l.geometry, mat: 'feuille', matrices: l.M, colors: l.C, cast: true }); ARBRES.length = 0;
}
/** Carte des lumières vues de loin : chaque réverbère, vitrine ou enseigne éclaire le sol et le pied des murs ; les immeubles font écran. */
export function lumieres(k) {
  const N = 512, S = 640, c = S / N, A = new Float32Array(N * N * 3), G = new Uint8Array(N * N), E = k.emprise ?? []; for (const [x0, z0, x1, z1] of E) for (let j = Math.max(0, Math.ceil((z0 + S / 2) / c)); j < Math.min(N, (z1 + S / 2) / c); j++) for (let i = Math.max(0, Math.ceil((x0 + S / 2) / c)); i < Math.min(N, (x1 + S / 2) / c); i++) G[j * N + i] = 1;
  for (const [x, z, col, p, h] of k.feux ?? []) { if (!p) continue; const u = (x + S / 2) / c - .5, v = (z + S / 2) / c - .5, R = Math.min(26, h * 4.6), n = Math.ceil(R / c); for (let j = Math.max(0, Math.round(v) - n); j <= Math.min(N - 1, Math.round(v) + n); j++) for (let i = Math.max(0, Math.round(u) - n); i <= Math.min(N - 1, Math.round(u) + n); i++) { const dx = (i - u) * c, dz = (j - v) * c, d2 = dx * dx + dz * dz; if (d2 > R * R) continue; const pas = Math.ceil(Math.sqrt(d2) / c); let murs = 0; for (let q = 1; q < pas; q++) if (G[Math.round(v + (j - v) * q / pas) * N + Math.round(u + (i - u) * q / pas)]) murs++; if (murs > 1) continue; const f = 1 - d2 / (R * R), I = 5.6 * p * f * f / Math.pow(1 + d2 / (h * h), 1.5), o = (j * N + i) * 3; A[o] += col[0] * I; A[o + 1] += col[1] * I; A[o + 2] += col[2] * I; } }
  const D = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { for (let q = 0; q < 3; q++) D[i * 4 + q] = Math.min(255, Math.sqrt(A[i * 3 + q] / 4) * 255); D[i * 4 + 3] = 255; } const t = new THREE.DataTexture(D, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; k.lueurs = t;
}
void NOIR; void SODIUM; void enseigne; void barriere; void cone; void GRIS; void TRAM;
