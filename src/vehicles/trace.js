// Trajets en véhicule dans un enregistrement : rec.veh = [{ i: id de l'engin, k: type, a: heure de montée, b: heure de descente, d: base64, x?: heure de l'explosion, c?: couleur }].
// 10 poses par seconde, 7 entiers de 16 bits par pose : position (1/60 m), orientation (trois plus petites composantes), volant, régime et feux. Tout est pur : le serveur relit ce fichier.
// Le trajet peut continuer après b : un engin abandonné en marche roule encore un peu.
import { TYPES, BORNES } from './types.js'; import { cleanActs } from '../game/causalite.js';
export const HZ = 10, N = 7, APRES = 5;
const RAC = Math.SQRT1_2, ID = /^[a-z0-9-]{1,24}$/, B64 = /^[A-Za-z0-9+/]*={0,2}$/, MAX = 40000;
const emballe = i16 => { const b = new Uint8Array(i16.buffer, i16.byteOffset, i16.byteLength); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const deballe = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer, 0, u.length >> 1); };

/** Orientation en trois entiers : 15 bits par composante, l'indice de la plus grande dans les bits bas. */
export function plie(q, out) { const v = [q.x, q.y, q.z, q.w]; let m = 0; for (let i = 1; i < 4; i++) if (Math.abs(v[i]) > Math.abs(v[m])) m = i; const sg = v[m] < 0 ? -1 : 1; let k = 0; for (let i = 0; i < 4; i++) if (i !== m) { const e = Math.max(-16383, Math.min(16383, Math.round(v[i] * sg / RAC * 16383))); out.push(e * 2 + (k === 0 ? m & 1 : k === 1 ? m >> 1 : 0)); k++; } }
export function deplie(d, o, q) { const m = (d[o] & 1) | (d[o + 1] & 1) << 1, a = (d[o] >> 1) / 16383 * RAC, b = (d[o + 1] >> 1) / 16383 * RAC, c = (d[o + 2] >> 1) / 16383 * RAC, w = Math.sqrt(Math.max(0, 1 - a * a - b * b - c * c)); if (m === 0) { q.x = w; q.y = a; q.z = b; q.w = c; } else if (m === 1) { q.x = a; q.y = w; q.z = b; q.w = c; } else if (m === 2) { q.x = a; q.y = b; q.z = w; q.w = c; } else { q.x = a; q.y = b; q.z = c; q.w = w; } return q; }
/** Volant (5 bits), régime (5), dérapage (3), frein, klaxon, phares. */
export const etat = s => (Math.round((Math.max(-1, Math.min(1, s.braque)) + 1) * 15.5) & 31 | (Math.round(Math.max(0, Math.min(1, s.regime)) * 31) & 31) << 5 | (Math.round(Math.max(0, Math.min(1, s.derape)) * 7) & 7) << 10 | (s.frein ? 1 << 13 : 0) | (s.klaxon ? 1 << 14 : 0)) << 16 >> 16;

export class Greffier {
  constructor() { this.L = []; this.cur = null; }
  /** Le joueur monte. */
  monte(id, type, t, couleur = 0) { this.finit(); this.cur = { i: id, k: type, a: arr(t), b: null, a16: [], next: t, c: couleur }; this.L.push(this.cur); }
  descend(t) { if (this.cur && this.cur.b == null) this.cur.b = arr(t); }
  finit() { if (this.cur && this.cur.b == null) this.cur.b = arr(this.dernier ?? this.cur.a); this.cur = null; }
  /** L'engin suivi explose à t. */
  explose(t) { if (this.cur) { this.descend(t); this.cur.x = arr(t); this.cur = null; } }
  /** s : { pos, quat, braque, regime, derape, frein, klaxon }. Rend false quand ce trajet n'a plus rien à dire. */
  note(t, s) {
    const c = this.cur; if (!c) return false; this.dernier = t; if (c.b != null && (t > c.b + APRES || s.dort)) { this.cur = null; return false; }
    for (; c.next <= t && c.a16.length < 3000 * N; c.next += 1 / HZ) { c.a16.push(borne(s.pos.x * 60), borne(s.pos.y * 60), borne(s.pos.z * 60)); plie(s.quat, c.a16); c.a16.push(etat(s)); } return true;
  }
  /** Compact, à ranger dans rec.veh ; null si l'on n'a rien conduit. */
  rend(t) { const L = []; for (const c of this.L) { if (c.a16.length < 2 * N) continue; L.push({ i: c.i, k: c.k, a: c.a, b: c.b ?? arr(t), d: emballe(Int16Array.from(c.a16)), ...(c.x != null ? { x: c.x } : null), ...(c.c ? { c: c.c } : null) }); } return L.length ? L.slice(0, 12) : null; }
}
const arr = t => Math.round(t * 1000) / 1000, borne = v => Math.max(-32000, Math.min(32000, Math.round(v)));

/** Relit un trajet : at(t, out) remplit out = { x, y, z, q: {x,y,z,w}, vx, vy, vz, braque, regime, derape, frein, klaxon }. Courbe de Catmull-Rom sur les positions. */
export class Trajet {
  constructor(e) { Object.assign(this, { i: e.i, k: e.k, a: e.a, b: e.b, x: e.x ?? null, c: e.c ?? 0 }); this.d = deballe(e.d); this.n = Math.floor(this.d.length / N); this.fin = this.a + (this.n - 1) / HZ; }
  at(t, o) {
    const d = this.d, f = Math.max(0, Math.min((t - this.a) * HZ, this.n - 1)), i = Math.min(this.n - 1, Math.floor(f)), j = Math.min(i + 1, this.n - 1), h = Math.max(0, i - 1), l = Math.min(j + 1, this.n - 1), k = f - i, a = i * N, b = j * N, H = h * N, L = l * N;
    const C = q => { const p0 = d[H + q], p1 = d[a + q], p2 = d[b + q], p3 = d[L + q]; if (Math.abs(p2 - p1) > 480) return k < .5 ? p1 : p2; return p1 + .5 * k * (p2 - p0 + k * (2 * p0 - 5 * p1 + 4 * p2 - p3 + k * (3 * (p1 - p2) + p3 - p0))); };
    o.x = C(0) / 60; o.y = C(1) / 60; o.z = C(2) / 60; const v = i === j ? 0 : HZ / 60; o.vx = (d[b] - d[a]) * v; o.vy = (d[b + 1] - d[a + 1]) * v; o.vz = (d[b + 2] - d[a + 2]) * v;
    deplie(d, a + 3, A); deplie(d, b + 3, B); const s = A.x * B.x + A.y * B.y + A.z * B.z + A.w * B.w < 0 ? -1 : 1, q = o.q; let m = 0; for (const c of ['x', 'y', 'z', 'w']) { q[c] = A[c] + (B[c] * s - A[c]) * k; m += q[c] * q[c]; } m = 1 / Math.sqrt(m || 1); q.x *= m; q.y *= m; q.z *= m; q.w *= m;
    const e = d[a + 6], g = d[b + 6]; lisEtat(e, o); o.braque += (((g & 31) / 15.5 - 1) - o.braque) * k; o.regime += ((g >> 5 & 31) / 31 - o.regime) * k; return o;
  }
}
const A = { x: 0, y: 0, z: 0, w: 1 }, B = { x: 0, y: 0, z: 0, w: 1 };
export function lisEtat(e, o) { o.braque = (e & 31) / 15.5 - 1; o.regime = (e >> 5 & 31) / 31; o.derape = (e >> 10 & 7) / 7; o.frein = !!(e & 1 << 13); o.klaxon = !!(e & 1 << 14); return o; }

/** rec.veh lisible ? (absent : oui). */
export function validVeh(v) {
  if (v == null) return true; if (!Array.isArray(v) || !v.length || v.length > 12) return false; let tot = 0, fin = -1;
  for (const e of v) {
    if (!e || typeof e !== 'object' || typeof e.i !== 'string' || !ID.test(e.i) || !Object.hasOwn(TYPES, e.k) || !nb(e.a) || !nb(e.b) || e.b < e.a || e.a < fin - .01 || typeof e.d !== 'string' || !B64.test(e.d) || e.d.length % 4 || e.x != null && !nb(e.x) || e.c != null && !(Number.isInteger(e.c) && e.c >= 0 && e.c < 16)) return false;
    tot += e.d.length; const o = Math.floor(e.d.length * 3 / 4) - (e.d.endsWith('==') ? 2 : e.d.endsWith('=') ? 1 : 0); if (o % (2 * N) || o < 4 * N) return false; const n = o / (2 * N) / HZ; if (n > e.b - e.a + APRES + 1 || n < (e.b - e.a) * .6 - 1) return false; fin = e.b;
  } return tot <= MAX;
}
const nb = x => Number.isFinite(x) && x >= 0 && x < 600;

/** Le trajet colle-t-il au parcours ? pose(k) → [x, y, z] du joueur au k-ième échantillon de 15 Hz ; departs : engins du site { id, type, pos }. Rend '' ou une raison. */
export function checkVeh(veh, pose, n, departs) {
  if (!validVeh(veh)) return 'véhicule illisible'; const vus = new Map();
  for (const e of veh ?? []) {
    const T = new Trajet(e), src = departs.find(v => v.id === e.i), o = { q: {} }; if (!src || src.type !== e.k) return 'véhicule inconnu'; const d = T.d, de = vus.get(e.i) ?? src.pos; if (Math.hypot(d[0] / 60 - de[0], d[2] / 60 - de[2]) > (vus.has(e.i) ? 40 : 14)) return 'véhicule déplacé';
    for (let i = N; i < d.length; i += N) if (Math.hypot(d[i] - d[i - N], d[i + 1] - d[i + 1 - N], d[i + 2] - d[i + 2 - N]) / 60 > BORNES.pas) return 'véhicule trop vite';
    for (let t = e.a + .3; t < Math.min(e.b, n / 15) - .3; t += .4) { const p = pose(Math.min(n - 1, Math.round(t * 15))); T.at(t, o); if (Math.hypot(p[0] - o.x, p[1] - o.y, p[2] - o.z) > 9) return 'conducteur absent'; }
    const z = d.length - N; vus.set(e.i, [d[z] / 60, d[z + 1] / 60, d[z + 2] / 60]);
  } return '';
}
/** À bord à la seconde t ? Large avant la montée : le grappin tire vers un engin déjà lancé. */
export const aBord = (veh, t) => { for (const e of veh ?? []) if (t >= e.a - 2.8 && t <= e.b + 1.2) return true; return false; };

// ---------- texte pour le réseau : « données*id:type:a:b:x:c:base64*…*.base64 » (le parcours à pied ne finit jamais par « = ») ; le dernier morceau, s'il y en a un, porte les actes : explosions, bris, gardes abattus
export const coud = (data, veh, acts) => data + (veh ?? []).map(e => `*${e.i}:${e.k}:${e.a}:${e.b}:${e.x ?? ''}:${e.c ?? ''}:${e.d}`).join('') + (acts?.length ? '*.' + btoa(JSON.stringify(acts.slice(0, MAX_NET).map(e => [e.a, e.k, e.t, e.c ?? 0]))) : '');
const MAX_NET = 80; // actes gardés pour le réseau : 5 Ko au plus
const lisActes = s => { try { const L = JSON.parse(atob(s)); return Array.isArray(L) ? cleanActs(L.slice(0, MAX_NET).map(e => Array.isArray(e) ? { a: e[0], k: e[1], t: e[2], c: e[3] } : null)) : []; } catch { return []; } };
export function decoud(s) { if (typeof s !== 'string') return { data: '', veh: null }; const P = s.split('*'), fin = P.length > 1 && P.at(-1)[0] === '.' ? lisActes(P.pop().slice(1)) : null, acts = fin?.length ? { acts: fin } : null; if (P.length === 1) return { data: P[0], veh: null, ...acts }; const veh = P.slice(1, 14).map(x => { const [i, k, a, b, X, c, d] = x.split(':'); return { i, k, a: a === '' ? NaN : +a, b: b === '' ? NaN : +b, d, ...(X ? { x: +X } : null), ...(c ? { c: +c } : null) }; }); return { data: P[0], veh, ...acts }; }
