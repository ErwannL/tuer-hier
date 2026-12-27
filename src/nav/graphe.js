// Lecture du graphe fabriqué par dev/level/bake-nav.mjs, et forme des sauts. Pur.
import { targetAt, jalons } from './cible.js'; import { TARGET_ROUTES } from '../world/layout.js';
/** Marche, chute (on se laisse tomber d'un rebord), saut. */
export const MARCHE = 0, CHUTE = 1, SAUT = 2;
/** Hauteur, au-dessus du départ, au point k (0 à 1) d'un vol de l m à plat et dy m de dénivelé ; le corps passe là où le calcul du graphe l'a vérifié. */
export function vol(genre, l, dy, k) { return (genre === SAUT ? 4 * k * (1 - k) * (.25 + l * .12 + (dy > 0 ? dy * .45 : 0)) : 0) + dy * (dy < 0 ? k * k : k); }
export const dureeVol = (l, dy) => { const c = Math.sqrt(Math.abs(dy) / 10) + (dy > 0 ? .25 : .1), h = l / 7.4; return c > h ? c : h; };
/** { n, x, y, z (cm entiers), arcs : [de deb[i] à deb[i+1][ -> vers, long, genre ; postes : [{ n, vus }] }. */
export function lis(era, b64) {
  const s = atob(b64); let p = 0; const v = () => { let x = 0, d = 0, b; do { b = s.charCodeAt(p++); x |= (b & 127) << d; d += 7; } while (b & 128); return x; }, z = () => { const x = v(); return x & 1 ? -(x + 1) / 2 : x / 2; };
  const n = v(), np = v(), nj = v(), x = new Int32Array(n), y = new Int32Array(n), zz = new Int32Array(n), L = []; for (let i = 0, a = 0, b = 0, c = 0; i < n; i++) { x[i] = (a += z()) * 100; zz[i] = (c += z()) * 100; y[i] = (b += z()); }
  for (let i = 0; i < n; i++) for (let e = v(), j = i; e > 0; e--) { const q = v(), g = q % 7; j += (q - g) / 7; if (g === 0) L.push([i, j, 0], [j, i, 0]); else if (g & 1) L.push([i, j, g >> 1]); else L.push([j, i, (g >> 1) - 1]); }
  const deb = new Int32Array(n + 1), m = L.length, vers = new Int32Array(m), long = new Int32Array(m), genre = new Uint8Array(m), prec = new Int32Array(n + 1), de = new Int32Array(m), parVers = new Int32Array(m); L.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  L.forEach(([a, b, g], i) => { const dx = x[a] - x[b], dy = y[a] - y[b], dz = zz[a] - zz[b]; deb[a + 1]++; prec[b + 1]++; de[i] = a; vers[i] = b; genre[i] = g; long[i] = Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz)) + (dy < 0 ? -dy : 0) + (g ? 250 : 0); }); // cm ; monter coûte double
  for (let i = 0; i < n; i++) { deb[i + 1] += deb[i]; prec[i + 1] += prec[i]; } const w = prec.slice(); for (let i = 0; i < m; i++) parVers[w[vers[i]]++] = i;
  const postes = [], no = (nj + 7) >> 3; for (let i = 0, a = 0; i < np; i++) { a += v(); const vus = new Uint8Array(no); for (let k = 0; k < no; k++) vus[k] = s.charCodeAt(p++); postes.push({ n: a, vus }); }
  // on ne frôle pas la cible sans tirer : passer à moins de 10 m de sa ronde coûte cher
  const gene = new Uint8Array(n).fill(1), R = TARGET_ROUTES[era]; for (let i = 0; i < R.length; i++) { const a = R[i].p, b = R[(i + 1) % R.length].p; for (let k = 0; k < 8; k++) for (let q = 0; q < n; q++) { const dx = x[q] / 100 - a[0] - (b[0] - a[0]) * k / 8, dz = zz[q] / 100 - a[2] - (b[2] - a[2]) * k / 8; if (dx * dx + dz * dz < 100) gene[q] = 2; } }
  return { era, n, x, y, z: zz, deb, vers, long, genre, de, prec, parVers, postes, jalons: jalons(era), nj, gene };
}
const O = {}; /** Ce poste voit-il la cible à l'instant t ? */
export function voit(g, poste, t) { targetAt(g.era, t, O); const j = g.jalons[O.i], k = Math.floor(O.k * j.n), i = j.o + (k < j.n ? k < 0 ? 0 : k : j.n - 1); return !!(poste.vus[i >> 3] >> (i & 7) & 1); }
