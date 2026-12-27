// Relief du Site 12 (node tools/desert/cuire.mjs, puis python3 tools/desert/cuire.py) : dessin, érosion hydraulique par gouttes, éboulement des pentes,
// routes posées sur le relief érodé, contours de falaises. Sorties : src/sites/desert/relief-donnees.js (grille 481², contours), public/assets/world/far-desert.bin,
// et /tmp/{near,far}-desert.ppm (normales + occlusion) que cuire.py range en webp.
import { writeFileSync } from 'node:fs'; import { deflateSync } from 'node:zlib';
import { noise2 } from '../../src/world/heightmap.js';
import { PLATS, ROUTES, ENTAILLES, OUED, BUTTES, BORDS, CHAMPS, MINES, ss, courbe, index, distPlat } from '../../src/sites/desert/trace.js';
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1) + ' s', ...a), H2 = 400;
const fbm = (x, z, o, g = .5) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise2(x, z); a *= g; const t = x * 1.62 - z * 1.18; z = x * 1.18 + z * 1.62; x = t + 17.3; } return s; };
const mix = (a, b, t) => a + (b - a) * t;

// ---------- entailles, oued
const ent = ENTAILLES.map(e => { const P = courbe(e.p, 2); return { P, f: index(P, 40) }; }), oued = index(courbe(OUED.p, 3), 40), rampe = (() => { const P = courbe(ROUTES.find(r => r.id === 'lacet').p, 3); return index(P, 40); })();
/** Champ des entailles : négatif dans le vide, distance (m) au pied de la paroi. Rend aussi le fond. */
let fond = 0; const champA = (x, z) => { let m = 60, w = fbm(x * .035, z * .035, 3) * 9 + noise2(x * .13, z * .13) * 1.8; fond = 0; for (const e of ent) { const q = e.f(x, z); if (q.d > 40) continue; const i = Math.min(e.P.length - 2, q.t | 0), t = q.t - i, a = e.P[i], b = e.P[i + 1], hw = mix(a[2], b[2], t), s = q.d - hw + w * Math.min(1, hw / 9); if (s < m) { m = s; fond = mix(a[3], b[3], t); } } return m; };
/** Champ des reliefs dressés : positif sur la hauteur. haut : hauteur visée. */
let haut = 0; const champB = (x, z) => {
  let m = -60; haut = 0; const w = fbm(x * .03 + 7, z * .03, 3) * 11 + noise2(x * .11, z * .11 + 5) * 2;
  for (const b of BUTTES) { const d = Math.hypot(x - b.x, z - b.z); if (d > b.r + 60) continue; const a = Math.atan2(z - b.z, x - b.x), s = b.r * (1 + .16 * Math.sin(a * 2 + b.x) + .1 * Math.sin(a * 3 + b.z)) - d + w * Math.min(1, b.r / 26); if (s > m) { m = s; haut = b.h; } }
  { const q = rampe(x, z); if (q.d < 40) m = Math.min(m, q.d - 7); }
  const L = BORDS.ligne, hors = (r, v) => 90 * (ss(r[0] + 40, r[0] - 50, v) + ss(r[1] - 40, r[1] + 50, v)); for (const [s, r, v] of [[-x - L, BORDS.O, z], [z - L, BORDS.S, x], [x - L, BORDS.E, z]]) { const q = s - hors(r, v) + w * 1.25; if (q > m) { m = q; haut = 50 + 14 * noise2(x * .008, z * .008) + Math.max(0, q - 4) * 1.35; } }
  return m; };
// ---------- dunes : crête vive au vent, face d'avalanche sous le vent (vent dominant vers l'est)
const dune = (x, z, L = 46) => { const u = (x * .94 + z * .34 + fbm(x * .011, z * .011 + 3, 3) * 58) / L, f = u - Math.floor(u), k = .74, p = f < k ? .5 - .5 * Math.cos(Math.PI * f / k) : .5 + .5 * Math.cos(Math.PI * (f - k) / (1 - k)), c = .55 + .9 * fbm(x * .013 + 30, z * .02, 2); return Math.max(0, p) * Math.max(.15, c); };
function base(x, z) {
  const r = Math.hypot(x, z); let h = 2.6 * fbm(x * .0085 + 4, z * .0085, 4) * 2 + 1.6 * ss(120, 330, r);
  h += 1.1 * fbm(x * .045, z * .045 + 9, 3); const aff = ss(.02, .22, fbm(x * .02 + 40, z * .02, 2)); h += aff * Math.abs(noise2(x * .06, z * .06)) * 2.4; // affleurements bas
  for (const c of CHAMPS) { const d = Math.hypot(x - c.x, z - c.z); if (d < c.r) { const k = ss(c.r, c.r * .45, d); h += k * c.a * dune(x, z) + k * .5; } }
  return h; }
const plat = (h, x, z, k = 1) => { for (const p of PLATS) { let d = distPlat(p, x, z); if (d >= p.f) continue; if (d > 0 && p.id !== 'radar') d = Math.max(0, d + 9 * fbm(x * .045, z * .045, 3) * ss(0, 5, d)); h = mix(h, p.y, (1 - ss(0, p.f, d)) * k); } return h; };
function dessin(x, z) {
  let h = plat(base(x, z), x, z); const o = oued(x, z); if (o.d < 24) { const w = o.d + fbm(x * .06, z * .06, 2) * 4; h -= OUED.prof * (1 - ss(OUED.l * .55, OUED.l * 1.5, w)); }
  const b = champB(x, z), hb = haut; if (b > -16) { h += Math.min(5, hb * .22) * ss(-15, 1, b) ** 1.6 + hb * .78 * ss(1.6, 4.4, b); { const d = Math.hypot(x - 160, z + 230); if (d < 40) h = Math.min(h, 23.4 + .7 * noise2(x * .1, z * .1)); } } // butte du radar : table franche
  // talus d'éboulis, puis paroi, puis table
  const e = Math.max(Math.abs(x), Math.abs(z)); if (b < 0) h += 5 * ss(350, 398, e) * ss(0, -30, b) * (1 + noise2(x * .02, z * .02));
  const a = champA(x, z); if (a < 6 && b < 3) { const f = fond + (h - fond) * .24 * ss(-6.5, 1, a) ** 1.5 + .7 * fbm(x * .07, z * .07, 2); h = mix(f, h, ss(1.6, 4.4, a)); }
  return h; }
let rs = 777; const rnd = () => { rs = rs + 0x6D2B79F5 | 0; let t = Math.imul(rs ^ rs >>> 15, 1 | rs); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** Érosion par gouttes sur une grille carrée. liberte(k) : part du mouvement permise. */
function eroder(h, n, gouttes, L, cell, R = 2, pas = 80) {
  const br = []; let bw = 0; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const w = Math.max(0, R + .5 - Math.hypot(x, y)); if (w) { br.push([y * n + x, w]); bw += w; } } br.forEach(b => b[1] /= bw);
  for (let d = 0; d < gouttes; d++) { let x = 4 + rnd() * (n - 9), y = 4 + rnd() * (n - 9), dx = 0, dy = 0, sp = 1, wa = 1, sed = 0;
    for (let s = 0; s < pas; s++) { const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * n + i, a = h[k], b = h[k + 1], c = h[k + n], e = h[k + n + 1], gx = ((b - a) * (1 - v) + (e - c) * v) / cell, gy = ((c - a) * (1 - u) + (e - b) * u) / cell, h0 = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + e * u * v;
      dx = dx * .12 - gx * .88; dy = dy * .12 - gy * .88; const l = Math.hypot(dx, dy); if (l < 1e-5) break; dx /= l; dy /= l; x += dx; y += dy; if (x < 4 || y < 4 || x > n - 5 || y > n - 5) break;
      const I = x | 0, J = y | 0, U = x - I, V = y - J, K = J * n + I, h1 = h[K] * (1 - U) * (1 - V) + h[K + 1] * U * (1 - V) + h[K + n] * (1 - U) * V + h[K + n + 1] * U * V, dh = (h1 - h0) / cell, cap = Math.max(-dh, .012) * sp * wa * 2.8, m = L[k];
      if (sed > cap || dh > 0) { const q = dh > 0 ? Math.min(dh * cell, sed) : (sed - cap) * .22; sed -= q; const w = q * m; h[k] += w * (1 - u) * (1 - v); h[k + 1] += w * u * (1 - v); h[k + n] += w * (1 - u) * v; h[k + n + 1] += w * u * v; }
      else { const q = Math.min((cap - sed) * .3, -dh * cell); for (const [o, w] of br) h[k + o] -= q * w * m; sed += q; }
      sp = Math.sqrt(Math.max(0, sp * sp - dh * 5)); wa *= .98; } } }
/** Éboulement : au-delà de l'angle de repos, la matière glisse. */
function ebouler(h, n, cell, L, tours, tan) { for (let t = 0; t < tours; t++) for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; if (L[k] < .05) continue; for (const o of [1, -1, n, -n]) { const d = h[k] - h[k + o] - tan * cell; if (d > 0) { h[k] -= d * .2 * L[k]; h[k + o] += d * .2 * L[k]; } } } }
const occlusion = (h, n, cell, reach) => { const o = new Float32Array(n * n), dirs = Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6), Math.sin(i * Math.PI / 6)]); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; const h0 = h[j * n + i]; for (const [a, b] of dirs) { let m = 0; for (let r = 1.5; r < reach; r *= 1.6) { const x = Math.min(n - 1, Math.max(0, Math.round(i + a * r))), y = Math.min(n - 1, Math.max(0, Math.round(j + b * r))), t = (h[y * n + x] - h0) / (r * cell); if (t > m) m = t; } s += 1 - m / Math.sqrt(1 + m * m); } o[j * n + i] = s / 12; } return o; };
function ppm(nom, h, n, N, cell, ao) { const st = (n - 1) / N, b = Buffer.alloc(N * N * 3), g = (x, y) => { x = Math.min(n - 1.001, Math.max(0, x)); y = Math.min(n - 1.001, Math.max(0, y)); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * n + i; return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + n] * (1 - u) + h[k + n + 1] * u) * v; }; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) * st, y = (j + .5) * st, nx = g(x - 1, y) - g(x + 1, y), nz = g(x, y - 1) - g(x, y + 1), l = Math.hypot(nx, nz, 2 * cell), o = (j * N + i) * 3; b[o] = (nx / l * .5 + .5) * 255 + .5; b[o + 1] = (nz / l * .5 + .5) * 255 + .5; b[o + 2] = Math.min(255, ao[Math.round(y) * n + Math.round(x)] * 255); } writeFileSync(`/tmp/${nom}.ppm`, Buffer.concat([Buffer.from(`P6\n${N} ${N}\n255\n`), b])); }

// ---------- 1. dessin à 0,83 m, puis érosion
const n = 961, C = 800 / (n - 1), h = new Float32Array(n * n), A = new Float32Array(n * n), B = new Float32Array(n * n), L = new Float32Array(n * n), P = i => i * C - H2;
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = P(i), z = P(j), k = j * n + i; h[k] = dessin(x, z); A[k] = champA(x, z); B[k] = champB(x, z); let d = 1e9; for (const p of PLATS) d = Math.min(d, distPlat(p, x, z)); L[k] = ss(0, 9, d) * (B[k] > 1 && B[k] < 5 || A[k] > 1 && A[k] < 5 ? .05 : A[k] < 1 ? .35 : 1); }
log('dessin'); eroder(h, n, 420000, L, C); ebouler(h, n, C, L, 6, .72); log('érosion');
// ---------- 2. routes : profil lissé, relief ramené sous la chaussée
const lire = (F, x, z) => { const u = Math.min(n - 1.001, Math.max(0, (x + H2) / C)), v = Math.min(n - 1.001, Math.max(0, (z + H2) / C)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i; return (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + n] * (1 - a) + F[k + n + 1] * a) * b; };
const profils = {};
for (const r of ROUTES) {
  const Q = courbe(r.p.map(p => [p[0], p[1], p[2] ?? 0]), 2, r.ferme), m = Q.length, imp = r.p[0].length > 2, vide = Q.map(([x, z]) => r.id !== 'canyon' && lire(A, x, z) < 7), Y = Q.map(([x, z, y]) => imp ? y : lire(h, x, z));
  if (!imp) { for (let i = 0; i < m; i++) if (vide[i]) { let a = i, b = i; while (a > 0 && vide[a]) a--; while (b < m - 1 && vide[b]) b++; Y[i] = mix(Y[a], Y[b], (i - a) / (b - a)); }
    let S = Y.slice(); const K = 9; for (let t = 0; t < 3; t++) S = S.map((_, i) => { let s = 0, w = 0; for (let q = -K; q <= K; q++) { const e = r.ferme ? (i + q + m - 1) % (m - 1) : i + q; if (e < 0 || e >= m) continue; s += S[e]; w++; } return s / w; }); const bout = i => r.ferme ? 1 : ss(0, 14, Math.min(i, m - 1 - i)); for (let i = 0; i < m; i++) Y[i] = mix(Y[i], S[i], bout(i)); }
  profils[r.id] = Q.map(([x, z], i) => [x, z, Y[i], vide[i] ? 1 : 0]);
}
for (const r of ROUTES) { const Q = profils[r.id], f = index(Q, 34), w = r.w / 2 + 1.6; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = f(P(i), P(j)); if (q.d > 30) continue; const s = Math.min(Q.length - 2, q.t | 0), t = q.t - s, y = mix(Q[s][2], Q[s + 1][2], t), k = j * n + i; if (r.id !== 'canyon' && (A[k] < 5)) continue; const dh = Math.abs(h[k] - y), g = Math.max(4, dh * 1.5); if (q.d < w + g) h[k] = mix(h[k], y - (q.d < r.w / 2 + .4 ? .06 : 0), 1 - ss(w, w + g, q.d)); } }
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = P(i), z = P(j), k = j * n + i; for (const p of PLATS) { const d = distPlat(p, x, z); if (d < 1.5 && p.id !== 'cimetiere') h[k] = mix(h[k], p.y, 1 - ss(0, 1.5, d)); } }
log('routes');
// ---------- 3. grille du jeu : 481 nœuds, pas de 5 cm, prédiction gauche + haut
const G = 481, q = new Int16Array(G * G); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) q[j * G + i] = Math.round(h[j * 2 * n + i * 2] * 20);
const d = new Int16Array(G * G); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const k = j * G + i, a = i ? q[k - 1] : 0, b = j ? q[k - G] : 0, c = i && j ? q[k - G - 1] : 0; d[k] = q[k] - (i && j ? a + b - c : i ? a : b); }
const oct = Buffer.alloc(G * G * 2); for (let k = 0; k < d.length; k++) { const v = d[k] << 1 ^ d[k] >> 15; oct[k] = v & 255; oct[k + G * G] = v >> 8 & 255; } // zigzag, octets séparés
// ---------- 4. contours des parois : [x, z, vers le haut (angle), pied, sommet]
function contours(F, sens) {
  const m = 481, c = 800 / 480, at = (i, j) => F[j * 2 * n + i * 2], seg = new Map(), key = (i, j, v) => i * 2 + (v ? 1 : 0) + j * 2 * m, pt = new Map();
  const E = (i, j, v) => { const a = at(i, j), b = v ? at(i, j + 1) : at(i + 1, j), t = a / (a - b), k = key(i, j, v); pt.set(k, v ? [i * c - H2, (j + t) * c - H2] : [(i + t) * c - H2, j * c - H2]); return k; };
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const a = at(i, j) > 0, b = at(i + 1, j) > 0, e = at(i + 1, j + 1) > 0, f = at(i, j + 1) > 0, k = a | b << 1 | e << 2 | f << 3; if (!k || k === 15) continue; const N = () => E(i, j, 0), S = () => E(i, j + 1, 0), O = () => E(i, j, 1), D = () => E(i + 1, j, 1); const T = { 1: [[O, N]], 2: [[N, D]], 3: [[O, D]], 4: [[D, S]], 5: [[O, N], [D, S]], 6: [[N, S]], 7: [[O, S]], 8: [[S, O]], 9: [[S, N]], 10: [[N, D], [S, O]], 11: [[S, D]], 12: [[D, O]], 13: [[D, N]], 14: [[N, O]] }[k]; for (const [p, q] of T) seg.set(p(), q()); }
  const L = [], vus = new Set(), arr = new Set(seg.values()); const suivre = k => { const l = []; while (k !== undefined && !vus.has(k)) { vus.add(k); l.push(pt.get(k)); k = seg.get(k); } if (k !== undefined && l.length > 3 && pt.get(k) === l[0]) l.push(l[0]); return l; };
  for (const k of seg.keys()) if (!arr.has(k)) L.push(suivre(k)); for (const k of seg.keys()) if (!vus.has(k)) L.push(suivre(k));
  const out = []; for (const l of L) { let S = l; for (let t = 0; t < 2; t++) S = S.map((p, i) => i && i < S.length - 1 ? [(S[i - 1][0] + 2 * p[0] + S[i + 1][0]) / 4, (S[i - 1][1] + 2 * p[1] + S[i + 1][1]) / 4] : p); const R = [S[0]]; let acc = 0; for (let i = 1; i < S.length; i++) { let a = S[i - 1], b = S[i], D = Math.hypot(b[0] - a[0], b[1] - a[1]); while (acc + D >= 1.3) { const t = (1.3 - acc) / D; a = [mix(a[0], b[0], t), mix(a[1], b[1], t)]; R.push(a); D = Math.hypot(b[0] - a[0], b[1] - a[1]); acc = 0; } acc += D; } if (l.length > 3 && l.at(-1) === l[0]) R.push(S[0]); if (R.length < 8) continue;
    const V = R.map(([x, z]) => { const g = 1.5; let gx = lire(F, x + g, z) - lire(F, x - g, z), gz = lire(F, x, z + g) - lire(F, x, z - g); const w = Math.hypot(gx, gz) || 1; gx /= w; gz /= w; return [x, z, Math.atan2(gz, gx), lire(h, x - gx * 1.2, z - gz * 1.2), lire(h, x + gx * 5, z + gz * 5)]; });
    let run = []; const poser = () => { if (run.length > 6) out.push(run); run = []; }; for (const v of V) { if (v[4] - v[3] > 1.6 && Math.max(Math.abs(v[0]), Math.abs(v[1])) < 399) run.push(v); else poser(); } poser(); }
  return out; }
const con = [...contours(A).map(l => [0, l]), ...contours(B).map(l => [1, l])], pts = con.reduce((s, [, l]) => s + l.length, 0), bc = Buffer.alloc(2 + con.length * 4 + pts * 9); let o = bc.writeUInt16LE(con.length, 0);
for (const [t, l] of con) { o = bc.writeUInt16LE(l.length, o); o = bc.writeUInt16LE(t, o); } for (const [, l] of con) for (const v of l) { o = bc.writeInt16LE(Math.round(v[0] * 40), o); o = bc.writeInt16LE(Math.round(v[1] * 40), o); o = bc.writeInt8(Math.round(v[2] / Math.PI * 127), o); o = bc.writeInt16LE(Math.round(v[3] * 40), o); o = bc.writeInt16LE(Math.round(v[4] * 40), o); } log('contours', con.length, 'points', pts);
// profils de route : y et vide, pour la chaussée
const pr = Object.fromEntries(Object.entries(profils).map(([k, Q]) => [k, Q.map(v => [+v[0].toFixed(2), +v[1].toFixed(2), +v[2].toFixed(2), v[3]]).flat()]));
const b64 = b => deflateSync(b, { level: 9 }).toString('base64'), js = `// Fabriqué par tools/desert/cuire.mjs : relief érodé (grille 481², pas de 5 cm), contours des parois, profils des routes. Ne pas modifier à la main.\nexport const GRILLE = '${b64(oct)}';\nexport const PAROIS = '${b64(bc)}';\nexport const PROFILS = '${b64(Buffer.from(JSON.stringify(pr)))}';\n`;
writeFileSync('src/sites/desert/relief-donnees.js', js); log('données', js.length >> 10, 'Ko');
// ---------- 5. normales proches : la grille du jeu interpolée + le relief fin que la maille ne porte pas
{ const N = 1921, c = 800 / (N - 1), f = new Float32Array(N * N), Lf = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * c - H2, z = j * c - H2, k = j * N + i, l = lire(L, x, z); f[k] = lire(h, x, z) + l * (noise2(x * .5, z * .5) * .10 + noise2(x * 1.1 + 9, z * 1.1) * .045); let rd = 1; for (const id of ['boucle', 'sud', 'est', 'taxi', 'nord']) { /* chaussées lisses */ } Lf[k] = .22 * l * rd; }
  eroder(f, N, 700000, Lf, c, 1, 60); const ao = occlusion(f, N, c, 70); ppm('near-desert', f, N, 1536, c, ao); log('proche'); }
// ---------- 6. lointain : plaine, mesas en marches, buttes ; 1024² à 3 m, rendu en 512²
{ const N = 1024, c = 3, f = new Float32Array(N * N), M = new Float32Array(N * N).fill(1); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) * c - 1536, z = (j + .5) * c - 1536, r = Math.hypot(x, z), e = Math.max(Math.abs(x), Math.abs(z)); let y = 3 + 9 * fbm(x * .003, z * .003, 4) + 26 * ss(700, 1500, r) * (1 + fbm(x * .002, z * .002, 2));
    for (const [L0, amp, f0, sx] of [[.10, 74, .0021, 3], [.17, 96, .0016, 40], [.22, 60, .0034, 90]]) { const v = fbm(x * f0 + sx, z * f0, 5) + .05 * ss(500, 1100, r) - .3 * ss(560, 420, r), t = ss(L0, L0 + .012, v) * .62 + ss(L0 + .035, L0 + .045, v) * .38; y += amp * t + amp * .28 * ss(L0 - .07, L0, v); } // talus, paroi, table, deuxième marche
    champB(x, z); const b = champB(Math.max(-399, Math.min(399, x)), Math.max(-399, Math.min(399, z))), bh = haut, ds = e - 400, fin = ss(250, 150, ds + 160 * fbm(x * .006, z * .006, 3)); if (b > 8 && bh > 30) y = mix(y, Math.max(y, 62 + 26 * fbm(x * .01, z * .01, 3) + ds * .05), fin); else if (ds < 200) y = mix(3 + 7 * dune(x, z, 60) + 4 * ss(0, 60, ds), y, ss(60, 260, ds));
    f[j * N + i] = y; M[j * N + i] = ss(400, 440, e); }
  eroder(f, N, 500000, M, c, 2, 70); ebouler(f, N, c, M, 4, 1.6); const o = new Int16Array(512 * 512); for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) { const k = 2 * j * N + 2 * i; o[j * 512 + i] = Math.round((f[k] + f[k + 1] + f[k + N] + f[k + N + 1]) / 4 / .4) * 4; } const bin = Buffer.from(o.buffer); writeFileSync('public/assets/world/far-desert.bin', bin); log('lointain', deflateSync(bin, { level: 9 }).length >> 10, 'Ko compressé'); ppm('far-desert', f, N, 1024, c, occlusion(f, N, c, 90)); }
// aperçu 16 bits pour cuire.py
writeFileSync('/tmp/desert-h.bin', Buffer.from(h.buffer));
