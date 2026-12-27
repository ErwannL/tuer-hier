// Microrelief des matières : un tableau de tuiles calculé au chargement (rien à télécharger). Une couche par famille de matière ; le côté d'une tuile dépend de la famille (DETAIL.parMetre), pour des fils et des pores à leur vraie taille.
// rg = pente, b = teinte (128 = neutre), a = rugosité (128 = neutre). La famille est cuite dans l'alpha de la texture _orm : 255 - 16 × couche.
import * as THREE from 'three';
import { souffle } from '../core/souffle.js';
const N = 256, L = 10, TAU = Math.PI * 2;
/** Famille : 0 peinture, 1 sergé, 2 sangle, 3 cuir, 4 polymère, 5 métal, 6 verre, 7 drap du manteau ; 8 = salissures à grande échelle, 9 = plâtre (famille 8 des matières). */
let S = 7; const rnd = () => (S = (S * 16807) % 2147483647) / 2147483647;
const mod = (a, n) => ((a % n) + n) % n;
function lattice(n) { const g = Float32Array.from({ length: n * n }, rnd); return (x, y) => { x *= n; y *= n; const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => g[mod(b, n) * n + mod(a, n)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; }
const fbm = (n, o) => { const f = Array.from({ length: o }, (_, i) => lattice(n << i)); return (x, y) => { let s = 0, a = .5, t = 0; for (const g of f) { s += g(x, y) * a; t += a; a *= .55; } return s / t; }; };
/** Cellules : renvoie [distance à la frontière, tirage de la cellule]. */
function cells(n) { const p = Array.from({ length: n * n }, () => [rnd(), rnd(), rnd()]); return (x, y) => { x *= n; y *= n; const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const q = p[mod(j + v, n) * n + mod(i + u, n)], d = Math.hypot(i + u + q[0] - x, j + v + q[1] - y); if (d < a) { b = a; a = d; id = q[2]; } else if (d < b) b = d; } return [b - a, id, a]; }; }
/** Traits fins : tampon raccordable. */
function strokes(count, len, dir, spread, w = .7) { const o = new Float32Array(N * N); for (let k = 0; k < count; k++) { let x = rnd() * N, y = rnd() * N; const a = dir + (rnd() - .5) * spread, l = len * (.3 + rnd()) * N, g = .3 + .7 * rnd(), c = (rnd() - .5) * .012; let t = a; for (let s = 0; s < l; s += .5) { t += c; x += Math.cos(t) * .5; y += Math.sin(t) * .5; const f = Math.min(1, s / 12, (l - s) / 12) * g; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const i = Math.floor(x) + u, j = Math.floor(y) + v, d = Math.hypot(i + .5 - x, j + .5 - y), q = f * Math.max(0, 1 - d / (w + .5)), z = mod(j, N) * N + mod(i, N); if (q > o[z]) o[z] = q; } } } return o; }
/** Armure tissée : over(i, j) dit si la chaîne passe dessus ; lie : longueur du flotté (1 toile, 2 sergé). Chaque fil a son arrondi, son plongeon sous le voisin et sa torsion. */
const etoffe = (n, lie, irr) => (x, y) => { const e = irr(x, y) * .5, u = x * n + e, v = y * n + e, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = mod(i + j, lie * 2), dessus = s < lie, t = dessus ? a : b, l = dessus ? (s + b) / lie : (s - lie + a) / lie, r = Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)), brin = Math.sin((t * 1.4 + l * lie * 1.1) * 9.4), g = irr((dessus ? i : j) / n * 1.0, dessus ? .31 : .77);
  return [r * (.34 + .66 * Math.sin(Math.PI * Math.min(.98, Math.max(.02, l)))) + brin * .10 * r, dessus ? 1 : 0, r, g]; };
/** Tuiles par mètre de chaque famille, dans l'ordre des couches. */
export const DETAIL = { parMetre: [13, 32, 27, 20, 24, 12, 7, 32, 14] };
let shared = null;
export function detailTexture() { const g = fabrique(); let r; do r = g.next(); while (!r.done); return r.value; }
/** Même texture, calculée par tranches derrière le menu. */
export async function detailTextureLente() { const g = fabrique(); for (;;) { const r = g.next(); if (r.done) return r.value; await souffle(); } }
function* fabrique() {
  if (shared) return shared; const jobs = [], put = (...a) => jobs.push(a); const D = new Uint8Array(N * N * 4 * L), H = new Float32Array(N * N);
  /** h : hauteur en texels ; t, r : teinte et rugosité dans [-1, 1]. */
  const poser = function* (l, f, k = 1) { const T = new Float32Array(N * N), R = new Float32Array(N * N); for (let y = 0; y < N; y++) { if ((y & 7) === 0) yield; for (let x = 0; x < N; x++) { const i = y * N + x, [h, t, r] = f((x + .5) / N, (y + .5) / N, i); H[i] = h * k; T[i] = t; R[i] = r; } } yield;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, o = (l * N * N + i) * 4, c = v => Math.max(0, Math.min(255, Math.round(v))); const dx = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], dy = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x]; D[o] = c(127.5 - dx * 63); D[o + 1] = c(127.5 - dy * 63); D[o + 2] = c(127.5 + T[i] * 127); D[o + 3] = c(127.5 + R[i] * 127); } };
  const f8 = fbm(8, 5), f4 = fbm(4, 5), f32 = fbm(32, 3), f3 = fbm(3, 6);
  yield; { const s = strokes(46, .3, .5, 5, .5), s2 = strokes(9, .55, 1.1, 5, 1); put(0, (x, y, i) => { const o = f32(x, y), c = Math.max(s[i] * .55, s2[i]); return [o * .5 - c * .8, c * .6 + (f8(x, y) - .5) * .25, (f8(y, x) - .5) * .9 + c * .5]; }); }
  yield; { const w = etoffe(44, 2, f4), s = strokes(300, .05, .8, 6.3, .3); put(1, (x, y, i) => { const [h, c, r, g] = w(x, y); return [h * 1.5 + s[i] * .5, (h - .62) * .75 + (c - .5) * .12 + (g - .5) * .35 + s[i] * .22, (f8(x, y) - .5) * .4 + (.6 - h) * .3]; }); }
  yield; { const w = etoffe(20, 1, f4); put(2, (x, y) => { const [h, c, r, g] = w(x, y), cote = Math.sin(x * TAU * 5) * .12; return [h * 3.0, (h - .62) * .8 + (g - .5) * .25 + cote, (.6 - h) * .5]; }); }
  yield; { const c1 = cells(30), c2 = cells(11); put(3, (x, y) => { const a = f8(x, y) * .035, [d, id] = c1(x + a, y + a * .6), [e] = c2(x, y + a), g = Math.min(1, d * 2.6), k = Math.min(1, e * 7); const po = Math.max(0, 1 - Math.hypot(mod(x * 58 + id * 3, 1) - .5, mod(y * 58 + id * 7, 1) - .5) * 5); return [g * 1.35 + id * .4 + k * 1.0 - po * .55 + f32(x, y) * .5, (g - .75) * .42 + (id - .5) * .14 - po * .18, (.7 - g) * .7 + (f8(y, x) - .5) * .6]; }); }
  yield; { const c = cells(60), s = strokes(26, .25, .2, 5, .5); put(4, (x, y, i) => { const [, id, a] = c(x, y), g = Math.max(0, 1 - a * 1.6); return [g * (.5 + id * .5) - s[i] * .5, s[i] * .5 + (f8(x, y) - .5) * .25, (f8(y, x) - .5) * .8 + (g - .4) * .25]; }); }
  yield; { const s = strokes(520, .4, 0, .12, .4), s2 = strokes(40, .25, 1, 5, .5); put(5, (x, y, i) => [-(s[i] * .35 + s2[i] * .6), s2[i] * .3 + (f8(x, y) - .5) * .3, (f4(x, y) - .5) * 1 + s[i] * .3]); }
  yield; { const s = strokes(90, .5, .25, .5, 2), c = cells(26); put(6, (x, y, i) => { const [, id, a] = c(x, y), dust = id > .72 ? Math.max(0, 1 - a * 7) : 0; return [0, dust * .7, Math.max(0, f3(x, y) - .52) * 1.6 + s[i] * .16 + dust * .8]; }); }
  yield; { const w = etoffe(34, 2, f4), s = strokes(1100, .06, .8, 2.4, .35), p = strokes(260, .09, 0, 6.3, .3); put(7, (x, y, i) => { const [h, c, r, g] = w(x, y); return [h * 1.15 + s[i] * .8 + p[i] * .9, (h - .6) * .42 + s[i] * .22 + p[i] * .5 - .08 + (g - .5) * .3, (f8(x, y) - .5) * .35 - s[i] * .1]; }); }
  yield; { const c = cells(5), s = strokes(70, .3, 1.57, .35, 2.5); put(8, (x, y, i) => { const a = f3(x, y), [, id, d] = c(x + a * .1, y), spl = Math.max(0, id - .45) * Math.max(0, 1 - d * 2.2 + (f8(x, y) - .5) * 1.6); return [f4(x, y) * 3.5, Math.max(-1, Math.min(1, (f3(y, x) - .5) * 1.8 - spl * 1.1 - s[i] * .12)), (a - .5) * 1.9 + spl * .8 + s[i] * .1]; }); }
  yield; { const c = cells(34), c2 = cells(13), k = cells(4); put(9, (x, y) => { const a = f8(x, y) * .06, [, id, d] = c(x, y), [, i2, d2] = c2(x, y), [e] = k(x + a, y + a * .7), po = id > .55 ? Math.max(0, 1 - d * (3.2 + id * 3)) : 0, p2 = i2 > .7 ? Math.max(0, 1 - d2 * 4.5) : 0, fa = Math.max(0, 1 - e * 34) * (f4(y, x) > .5 ? 1 : .25), v = f32(x, y); return [v * 1.6 + f8(y, x) * 2.6 - po * 1.5 - p2 * 2.6 - fa * 1.1, -po * .30 - p2 * .55 - fa * .42 + (f4(x, y) - .5) * .5 + (v - .5) * .25, (f4(y, x) - .5) * .9 + po * .3]; }); }
  for (const a of jobs) yield* poser(...a);
  const t = new THREE.DataArrayTexture(D, N, N, L); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return shared = t;
}
