// Relief du Site 12 : grille érodée au précalcul (tools/desert/cuire.mjs), décodée une fois. height() suit exactement le maillage du jeu (même diagonale).
import { unzlibSync } from 'three/addons/libs/fflate.module.js';
import { GRILLE, PAROIS, PROFILS } from './relief-donnees.js';
import { PLATS, ROUTES, index, distPlat } from './trace.js'; import { EMPRISES } from './emprises.js';
export const NOEUDS = 481; const N = NOEUDS, G = N - 1, D = 400, PAS = 800 / G;
const lire = s => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); return unzlibSync(b); };
let H = null; function grille() { const b = lire(GRILLE), q = new Int32Array(N * N); H = new Float32Array(N * N); for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const v = b[k] | b[k + N * N] << 8, d = v >> 1 ^ -(v & 1); q[k] = d + (i && j ? q[k - 1] + q[k - N] - q[k - N - 1] : i ? q[k - 1] : j ? q[k - N] : 0); H[k] = q[k] / 20; } return H; }
/** Altitude du sol (m), identique au maillage. */
export function height(x, z) { const h = H ?? grille(), u = Math.min(G - 1e-4, Math.max(0, (x + D) / PAS)), v = Math.min(G - 1e-4, Math.max(0, (z + D) / PAS)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i, a = h[k], b = h[k + 1], c = h[k + N], d = h[k + N + 1]; return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g); }
/** Contours des parois : [{ type: 0 entaille | 1 butte, pts: [[x, z, angle vers le haut, pied, sommet]] }]. */
export function parois() { const b = lire(PAROIS), v = new DataView(b.buffer, b.byteOffset), n = v.getUint16(0, true), out = []; let o = 2; for (let i = 0; i < n; i++, o += 4) out.push({ n: v.getUint16(o, true), type: v.getUint16(o + 2, true), pts: [] }); for (const l of out) for (let i = 0; i < l.n; i++, o += 9) l.pts.push([v.getInt16(o, true) / 40, v.getInt16(o + 2, true) / 40, v.getInt8(o + 4) / 127 * Math.PI, v.getInt16(o + 5, true) / 40, v.getInt16(o + 7, true) / 40]); return out; }
let prof = null; /** Axe des routes : { id: [[x, z, y, vide 0|1]] } ; vide : la chaussée passe au-dessus d'une entaille (pont). */
export function profils() { if (prof) return prof; const o = JSON.parse(new TextDecoder().decode(lire(PROFILS))); prof = {}; for (const [k, l] of Object.entries(o)) { const p = prof[k] = []; for (let i = 0; i < l.length; i += 4) p.push(l.slice(i, i + 4)); } return prof; }
let routes = null; const axes = () => routes ??= ROUTES.map(r => ({ w: r.w / 2, f: index(profils()[r.id], 30), terre: r.sol === 'terre' }));
/** Distance (m) au bord roulable de la route ou de la piste la plus proche (négative dessus), plafonnée à 30. */
export function route(x, z, terre) { let m = 30; for (const r of axes()) { if (terre !== undefined && r.terre !== terre) continue; const d = r.f(x, z).d - r.w; if (d < m) m = d; } return m; }
/** Distance (m) à la route ou au sentier le plus proche. */
export const pathDistance = (x, z) => Math.max(0, route(x, z) + 1.5);
/** Vrai si le bâti se trouve à moins de r mètres (r ≤ 7 ; distances au demi-mètre, calculées une fois). */
let vide = null; const LIBRES = [[0, 0, 42], [0, 27, 16]]; function distances() {
  const b = lire(EMPRISES), n = 800, F = vide = new Uint8Array(n * n).fill(28); for (let i = 0; i < n * n; i++) if (b[i >> 3] >> (i & 7) & 1) F[i] = 0; const m = (k, q, c) => { if (F[q] + c < F[k]) F[k] = F[q] + c; }; // chanfrein 4-6, au quart de mètre
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; m(k, k - 1, 4); m(k, k - n, 4); m(k, k - n - 1, 6); m(k, k - n + 1, 6); } for (let j = n - 2; j > 0; j--) for (let i = n - 2; i > 0; i--) { const k = j * n + i; m(k, k + 1, 4); m(k, k + n, 4); m(k, k + n + 1, 6); m(k, k + n - 1, 6); } return F; }
export function occupied(x, z, r = 0) { for (const [a, b, R] of LIBRES) if (Math.hypot(x - a, z - b) < R + r) return true; const i = Math.floor(x + D), j = Math.floor(z + D); return i >= 0 && j >= 0 && i < 800 && j < 800 && (vide ?? distances())[j * 800 + i] / 4 <= r; }
/** Distance signée à la zone plate la plus proche. */
export const platDistance = (x, z) => { let m = 1e9; for (const p of PLATS) m = Math.min(m, distPlat(p, x, z)); return m; };
