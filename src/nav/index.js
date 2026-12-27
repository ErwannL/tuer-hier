// Fantômes violets : une trace dont le passé ne tient plus improvise un trajet jusqu'à un poste de tir et abat la cible à l'heure T.
// Tout le monde doit voir le même violet au même endroit : fonction pure de (gid, époque, t0, p). Les décisions se prennent sur des entiers ; + − × ÷ et sqrt seulement (exacts partout), aucun sinus, aucun hasard.
// Les fonctions trigonométriques ne servent qu'au cap, qui n'est que de l'image.
import { lis, voit, vol, dureeVol, MARCHE } from './graphe.js'; import { targetAt } from './cible.js';
const LIRE = { nuit: () => import('./donnees/nuit.js'), crepuscule: () => import('./donnees/crepuscule.js'), zenith: () => import('./donnees/zenith.js'), neige: () => import('./donnees/neige.js'), aube: () => import('./donnees/aube.js'), averse: () => import('./donnees/averse.js'), soir: () => import('./donnees/soir.js'), sables: () => import('./donnees/sables.js'), tempete: () => import('./donnees/tempete.js') };
const prets = new Map(), encours = new Map(), cache = new Map();
/** Lit le graphe d'une époque ; sans effet s'il est déjà là ou si l'époque est inconnue. Une panne de réseau se retente, puis rejette ; un nouvel appel recommence. */
export function chargeNav(era) {
  if (prets.has(era) || !Object.hasOwn(LIRE, era)) return Promise.resolve(); let p = encours.get(era);
  if (!p) encours.set(era, p = (async () => { for (let e = 0; ; e++) try { prets.set(era, lis(era, (await LIRE[era]()).default)); return; } catch (x) { if (e > 2) throw x; await new Promise(r => setTimeout(r, 500 * 2 ** e)); } })().finally(() => encours.delete(era)));
  return p;
}
export const navPrete = era => prets.has(era);
export const grapheDe = era => prets.get(era) ?? null; // outils et tests

// ---------- hasard à graine, entiers de 32 bits
const mele = h => { h = Math.imul(h ^ h >>> 16, 0x45d9f3b); h = Math.imul(h ^ h >>> 16, 0x45d9f3b); return (h ^ h >>> 16) >>> 0; }, graine = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return mele(h); };
const de = s => { let a = s | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

/** Plus courts chemins depuis `src` (ou vers `src` si `retour`). À coût égal, le plus petit indice sort d'abord. cout : coût entier de chaque arc. */
function chemins(g, cout, src, retour) {
  const D = new Float64Array(g.n).fill(Infinity), P = new Int32Array(g.n).fill(-1), fait = new Uint8Array(g.n), deb = retour ? g.prec : g.deb, H = [], avant = (a, b) => H[a] < H[b] || H[a] === H[b] && I[a] < I[b], I = [], troc = (a, b) => { let t = H[a]; H[a] = H[b]; H[b] = t; t = I[a]; I[a] = I[b]; I[b] = t; };
  const mets = (d, n) => { let i = H.length; H.push(d); I.push(n); while (i) { const p = i - 1 >> 1; if (!avant(i, p)) break; troc(i, p); i = p; } };
  D[src] = 0; mets(0, src); while (H.length) { const d = H[0], a = I[0], h = H.pop(), n = I.pop(); if (H.length) { H[0] = h; I[0] = n; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && avant(c + 1, c)) c++; if (!avant(c, i)) break; troc(c, i); i = c; } } if (fait[a]) continue; fait[a] = 1;
    for (let e = deb[a]; e < deb[a + 1]; e++) { const q = retour ? g.parVers[e] : e, b = retour ? g.de[q] : g.vers[q], c = d + cout[q]; if (c < D[b]) { D[b] = c; P[b] = q; mets(c, b); } } }
  return { D, P }; // P : arc par lequel on arrive (ou par lequel on repart, au retour)
}
const M = 90 * 100; // un mètre en coût, en moyenne (cm × poids moyen)

/** Suite d'arcs de `dep` au poste, avec un ou deux détours. aller : chemins depuis dep. Rend { arcs, haltes } ; haltes : rangs des nœuds où l'on s'arrête regarder. */
function trace(g, cout, dep, poste, aller, r, s) {
  const re = chemins(g, cout, poste, true), pas = [], haltes = [], cherche = (D, base, bas, haut, sel) => { // le lieu du détour : ni trop près des bouts, ni demi-tour sec
    const L = []; for (let i = 0; i < g.n; i++) { const x = D[i] + re.D[i] - base; if (x >= bas && x <= haut && D[i] > 5 * M && re.D[i] > 5 * M && g.gene[i] === 1) L.push([mele(s + sel ^ Math.imul(i, 0x9e3779b1)), i]); } L.sort((a, b) => a[0] - b[0] || a[1] - b[1]); return L; };
  const jusque = (P, a) => { const L = []; for (let e; (e = P[a]) >= 0; a = g.de[e]) L.push(e); return L.reverse(); }, depuis = a => { const L = []; for (let e; (e = re.P[a]) >= 0; a = g.vers[e]) L.push(e); return L; };
  const sec = (P, w) => { let a = P[w], b = re.P[w]; for (let k = 0; k < 4 && a >= 0 && b >= 0; k++) { if (g.de[a] === g.vers[b]) return true; if (k & 1) a = P[g.de[a]]; else b = re.P[g.vers[b]]; } return false; }, choisis = (P, L) => { for (let k = 0; k < L.length && k < 24; k++) if (!sec(P, L[k][1])) return L[k][1]; return L.length ? L[0][1] : -1; };
  const base = aller.D[poste], court = base < 35 * M; let w = choisis(aller.P, cherche(aller.D, base, 5 * M, court ? 34 * M : 22 * M, 1)), P = aller.P;
  if (w >= 0) { pas.push(...jusque(P, w)); haltes.push(pas.length); if (court || r() < .35) { const d = chemins(g, cout, w, false), x = choisis(d.P, cherche(d.D, re.D[w], 5 * M, 24 * M, 2)); if (x >= 0) { pas.push(...jusque(d.P, x)); haltes.push(pas.length); w = x; } } pas.push(...depuis(w)); } else pas.push(...depuis(dep));
  return { pas, haltes };
}

/** Des arcs aux points : coins arrondis (l'écart à la ligne reste sous 30 cm, la largeur vérifiée de chaque arête), vols, allure, haltes. Rend { X : [x, y, z, durée jusqu'au suivant, en l'air], H : rangs des haltes }. */
function deroule(g, dep, pas, haltes, r) {
  const N = [dep, ...pas.map(e => g.vers[e])], p = N.map(i => [g.x[i] / 100, g.y[i] / 100, g.z[i] / 100]), n = N.length, Q = [], H = [], halte = new Set(haltes), lg = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); }, mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  let suite = 0, allure = 7; const croise = d => { if ((suite -= d) <= 0) { suite = 9 + r() * 18; const k = r(); allure = k < .25 ? 6.1 + r() * .6 : k < .7 ? 6.8 + r() * .8 : 7.8 + r() * .6; } return allure; }; // accélère, se retient, sprinte
  // Q : [x, y, z, vitesse permise, durée imposée en vol, en l'air]
  const pose = (q, v, vol) => { const L = Q[Q.length - 1]; if (!vol && L && !L[5]) { const d = lg(L, q); if (d < .02) { if (v < L[3]) L[3] = v; return; } const m = Math.ceil(d / .6); for (let i = 1; i < m; i++) Q.push([...mix(L, q, i / m), croise(d / m), 0, 0]); } Q.push([q[0], q[1], q[2], v, 0, 0]); };
  pose(p[0], 0); H.push(0); for (let i = 1; i < n; i++) { const e = pas[i - 1], a = p[i - 1], b = p[i], air = g.genre[e] !== MARCHE;
    if (air) { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.sqrt(dx * dx + dz * dz), dy = b[1] - a[1], T = dureeVol(l, dy), v = l / T, m = 10; let L = Q[Q.length - 1]; L[3] = L[3] < v ? L[3] : v; L[4] = T / m; L[5] = 1; for (let k = 1; k <= m; k++) { const q = k / m; Q.push([a[0] + dx * q, a[1] + vol(g.genre[e], l, dy, q), a[2] + dz * q, v, k < m ? T / m : 0, k < m ? 1 : 0]); } if (halte.has(i) || i === n - 1) Q[Q.length - 1][3] = 0; if (halte.has(i)) H.push(Q.length - 1); continue; }
    if (i === n - 1) { pose(b, 0); continue; } const c = p[i + 1]; if (g.genre[pas[i]] !== MARCHE) { pose(b, 6); if (halte.has(i)) { Q[Q.length - 1][3] = 0; H.push(Q.length - 1); } continue; }
    const la = lg(a, b), lb = lg(b, c), pli = Math.abs((b[1] - a[1]) / la - (c[1] - b[1]) / lb) > .15 ? .5 : 1.2, /* sur une marche, on colle au tracé */ ra = Math.min(pli, la * .45), rb = Math.min(pli, lb * .45), A = mix(b, a, ra / la), B = mix(b, c, rb / lb), cos = ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) + (b[2] - a[2]) * (c[2] - b[2])) / (la * lb), v = cos > .9 ? 8.4 : cos > .5 ? 7.2 : cos > -.3 ? 6 : 3.5;
    for (let k = 0; k <= 4; k++) { const f = mix(A, b, k / 4), h = mix(b, B, k / 4); pose(mix(f, h, k / 4), halte.has(i) && k === 2 ? 0 : Math.min(v, croise(0))); if (halte.has(i) && k === 2) H.push(Q.length - 1); } }
  // allure : départs et freinages progressifs
  const m = Q.length, D = new Array(m).fill(0); for (let i = 1; i < m; i++) { D[i] = lg(Q[i - 1], Q[i]); if (!Q[i - 1][5]) { const v = Math.sqrt(Q[i - 1][3] * Q[i - 1][3] + 26 * D[i]); if (v < Q[i][3]) Q[i][3] = v; } } for (let i = m - 2; i >= 0; i--) if (!Q[i][5]) { const v = Math.sqrt(Q[i + 1][3] * Q[i + 1][3] + 32 * D[i + 1]); if (v < Q[i][3]) Q[i][3] = v; }
  return { X: Q.map((q, i) => { let d = 0; if (i < m - 1) { const s = q[3] + Q[i + 1][3]; d = q[5] ? q[4] : 2 * D[i + 1] / (s > 1 ? s : 1); } return [q[0], q[1], q[2], d, q[5]]; }), H };
}

/** { gid, era, t0, p } -> { T, pts : Float32Array [t, x, y, z, …], tir : [x, y, z], arrivee, caps, vols } ; null si le graphe n'est pas prêt. caps et vols ne servent qu'à ouViolet. */
export function violet({ gid, era, t0, p }) {
  const g = prets.get(era); if (!g) return null; const t0ms = Math.max(0, Math.round(t0 * 1000)) || 0, px = Math.round(p[0] * 100) || 0, py = Math.round(p[1] * 100) || 0, pz = Math.round(p[2] * 100) || 0, cle = gid + '|' + era + '|' + t0ms + '|' + px + ',' + py + ',' + pz; let R = cache.get(cle); if (R) return R;
  const s = graine(cle), r = de(s), t1 = t0ms / 1000; let dep = 0, m = Infinity; for (let i = 0; i < g.n; i++) { const x = g.x[i] - px, y = g.y[i] - py, z = g.z[i] - pz, d = x * x + z * z + 4 * y * y; if (d < m) { m = d; dep = i; } }
  // chaque violet a ses préférences : un poids par carré de 10 m, qui l'écarte du plus court chemin sans l'égarer
  const cout = new Float64Array(g.vers.length); for (let e = 0; e < cout.length; e++) { const b = g.vers[e]; cout[e] = g.long[e] * g.gene[b] * (66 + mele(s ^ Math.imul(g.x[b] >> 10, 73856093) ^ Math.imul(g.z[b] >> 10, 19349663)) % 49); }
  const aller = chemins(g, cout, dep, false); let L = []; g.postes.forEach((q, i) => { const d = aller.D[q.n]; if (q.n !== dep && d < Infinity) L.push([d, i]); }); L.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const assez = L.filter(q => q[0] >= 14 * M); if (assez.length) L = assez; if (!L.length) return null; const loin = L[0][0] + 100 * M; L = L.filter(q => q[0] <= loin); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = L[i]; L[i] = L[j]; L[j] = t; }
  // d'abord les postes d'où la cible sera sans doute visible à l'heure où l'on y sera
  for (const q of L) { const a = t1 + q[0] / M / 6.2 + 4; let v = 0; for (let x = 2; x < 13; x++) if (voit(g, g.postes[q[1]], a + x)) v++; q.push(v > 2 ? 0 : v ? 1 : 2); } L = [0, 1, 2].flatMap(c => L.filter(q => q[2] === c));
  let best = null; for (let k = 0; k < L.length && k < 14; k++) {
    const poste = g.postes[L[k][1]], { pas, haltes } = trace(g, cout, dep, poste.n, aller, r, s + k | 0); if (pas.length > 50 && haltes.length < 2) { const h = Math.floor(pas.length * (.3 + r() * .4)); if (Math.abs(h - (haltes[0] ?? -9)) > 6) haltes.push(h); }
    const { X, H } = deroule(g, dep, pas, haltes, r), pause = H.map((_, i) => i ? .45 + r() * .75 : .3 + r() * .5); let d = 0; for (const q of X) d += q[3]; for (const q of pause) d += q; const vise = 3 + r() * 1.4;
    // heure du tir : 3 à 6 s après l'arrivée, la cible en vue ; s'il le faut, les haltes durent un peu plus
    let e = 0, T = 0; const large = H.length * 1.3, vue = t => voit(g, poste, t) && voit(g, poste, t - .3) && voit(g, poste, t + .3), sur = (lim, bon) => { for (const x0 of [vise, 3]) for (e = Math.max(0, 2.1 - d); e <= lim; e += .1) for (let x = Math.max(x0, 8 - d - e); x <= 5.95; x += .05) if (bon(t1 + d + e + x)) return T = t1 + d + e + x; return 0; };
    if (sur(Math.max(large, 2.1 - d), vue)) { best = { poste, X, H, pause, e, T }; break; } if (sur(150, t => voit(g, poste, t)) && (!best || e < best.e)) best = { poste, X, H, pause, e, T };
  }
  if (!best) return null; const { X, H, pause, e } = best, plus = e / H.length, P = [], cap = [], vols = []; let t = t1; const T = Math.round(best.T * 1000) / 1000, c = targetAt(era, T, {}), n = X.length;
  const dir = X.map((_, i) => { let a = i, b = i; const x = q => X[q][0], z = q => X[q][2]; for (let k = 0; k < 2; k++) { if (b < n - 1) b++; if (a > 0 && k < 1) a--; } return Math.atan2(x(a) - x(b), z(a) - z(b)); });
  for (let i = 1; i < n; i++) dir[i] = dir[i - 1] + tour(dir[i] - dir[i - 1]); const pt = (i, y) => { P.push(t, X[i][0], X[i][1], X[i][2]); cap.push(y); };
  for (let i = 0; i < n; i++) { const h = H.indexOf(i); if (h < 0) { vols.push(X[i][4]); pt(i, dir[i]); } else { const u = pause[h] + plus, c0 = i ? dir[i - 1] : dir[0], q = (r() < .5 ? -1 : 1) * (.5 + r() * .8); pt(i, c0); t += u * .3; pt(i, c0 + q); t += u * .35; pt(i, c0 - q * .6); t += u * .35; pt(i, dir[i]); vols.push(0, 0, 0, X[i][4]); } t += X[i][3]; }
  R = { T, pts: Float32Array.from(P), tir: [c.x, c.y + 1.25, c.z], arrivee: P[P.length - 4], caps: Float32Array.from(cap), vols: Uint8Array.from(vols) }; if (cache.size > 63) cache.delete(cache.keys().next().value); cache.set(cle, R); return R;
}
const tour = a => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
/** Position à l'instant t : { x, y, z, yaw, pitch, vx, vy, vz, vise, air }. Avant pts[0] : au départ ; après la fin : au poste, tourné vers traj.tir. */
export function ouViolet(traj, t, o = {}) {
  const P = traj.pts, n = P.length / 4; let a = 0, b = n - 1; o.pitch = 0;
  if (t >= P[b * 4]) { const i = b * 4, dx = traj.tir[0] - P[i + 1], dz = traj.tir[2] - P[i + 3], y = Math.atan2(-dx, -dz), c = traj.caps?.[b] ?? y, k = Math.min(1, (t - P[i]) / .5), s = k * k * (3 - 2 * k); o.x = P[i + 1]; o.y = P[i + 2]; o.z = P[i + 3]; o.vx = o.vy = o.vz = 0; o.yaw = c + tour(y - c) * s; o.pitch = Math.atan2(traj.tir[1] - P[i + 2] - 1.6, Math.sqrt(dx * dx + dz * dz)) * s; o.vise = true; o.air = false; return o; }
  while (b - a > 1) { const m = a + b >> 1; if (P[m * 4] <= t) a = m; else b = m; } const i = a * 4, j = b * 4, d = P[j] - P[i], k = d > 0 ? Math.max(0, Math.min(1, (t - P[i]) / d)) : 0, v = d > 0 && t >= P[0] ? 1 / d : 0;
  o.x = P[i + 1] + (P[j + 1] - P[i + 1]) * k; o.y = P[i + 2] + (P[j + 2] - P[i + 2]) * k; o.z = P[i + 3] + (P[j + 3] - P[i + 3]) * k; o.vx = (P[j + 1] - P[i + 1]) * v; o.vy = (P[j + 2] - P[i + 2]) * v; o.vz = (P[j + 3] - P[i + 3]) * v;
  const c = traj.caps[a]; o.yaw = tour(c + tour(traj.caps[b] - c) * k); o.vise = false; o.air = !!traj.vols[a]; return o;
}
