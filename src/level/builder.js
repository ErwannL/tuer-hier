// Trousse de construction : empile la géométrie par (zone, matière) et les collisions par surface, puis fusionne.
// Repère : x est, y haut, z sud. Les hauteurs « y0 » désignent la base. Azimut az (degrés) : 0 nord, 90 est.
import * as THREE from 'three';
import { marque, peau } from './peau.js';
import { DECALS, DECAL_SIZE } from './decals.js'; import { IMPRIMES, TAILLE_IMPRIMES } from './imprimes.js';

export const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
/** Point au rayon r et à l'azimut az (degrés). */
export const pol = (r, az) => [Math.sin(az * RAD) * r, -Math.cos(az * RAD) * r];
export function rng(seed) { let a = seed | 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.r = (a, b) => a + (b - a) * f(); f.i = (a, b) => Math.floor(a + (b - a) * f()); f.s = a => (f() * 2 - 1) * a; f.p = l => l[Math.floor(f() * l.length)]; return f; }

// Mètres couverts par une répétition de texture
export const TILE = { concrete: 4, marche: 4, floor: 4, panel: 4, corrug: 2, grating: 1, asphalt: 4, wood: 1.6, steel: 1, rust: 1.4, rubble: 1.6, dark: 1, bark: 1.5 };

// Sous-zones regroupées : elles se voient toujours ensemble, autant les dessiner d'un coup.
const GROUPS = { esplanade: 'institut', enceinte: 'institut', terrasse: 'institut', passerelle: 'tour', 'barrage-voute': 'barrage', conduites: 'barrage', aqueduc: 'foret', 'sentier-ouest': 'foret', galerie: 'ravin', 'montee-ouest': 'ravin', 'montee-sud': 'quai', 'montee-est': 'hangar', 'descente-nord': 'crete', 'liaison-nord-ouest': 'labyrinthe', eclats: 'debris' };

class Buf { // tampon croissant
  constructor(T, n) { this.a = new T(n); this.n = 0; }
  grow(k) { if (this.n + k > this.a.length) { const b = new this.a.constructor(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } }
  get out() { return this.a.slice(0, this.n); }
}
class Bucket {
  constructor(zone, mat) { this.zone = zone; this.mat = mat; this.p = new Buf(Float32Array, 3072); this.n = new Buf(Int8Array, 3072); this.u = new Buf(Float32Array, 2048); this.c = new Buf(Uint8Array, 4096); this.i = new Buf(Uint32Array, 3072); this.v = 0; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p.out, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n.out, 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(this.u.out, 2)); g.setAttribute('color', new THREE.BufferAttribute(this.c.out, 4, true));
    g.setIndex(new THREE.BufferAttribute(this.v < 65536 ? Uint16Array.from(this.i.out) : this.i.out, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

// Gabarit de la boîte : 24 sommets (4 par face) ; les chanfreins réutilisent ces sommets, donc arêtes adoucies sans surcoût.
const BV = [], BF = [], BE = []; // sommet : [axe, sx, sy, sz]
{
  const id = {};
  for (let a = 0; a < 3; a++) for (let m = 0; m < 8; m++) { const s = [m & 1 ? 1 : -1, m & 2 ? 1 : -1, m & 4 ? 1 : -1]; id[a + '' + s] = BV.length; BV.push([a, ...s]); }
  const P = i => { const [a, ...s] = BV[i]; return s.map((v, k) => k === a ? v : v * .8); };
  const tri = (out, i, j, k) => { const [A, B, C] = [P(i), P(j), P(k)], u = B.map((v, q) => v - A[q]), w = C.map((v, q) => v - A[q]); const d = (u[1] * w[2] - u[2] * w[1]) * (A[0] + B[0] + C[0]) + (u[2] * w[0] - u[0] * w[2]) * (A[1] + B[1] + C[1]) + (u[0] * w[1] - u[1] * w[0]) * (A[2] + B[2] + C[2]); d > 0 ? out.push(i, j, k) : out.push(i, k, j); };
  const at = (a, o) => id[a + '' + [o[0], o[1], o[2]]];
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const [b, c] = [(a + 1) % 3, (a + 2) % 3], q = (x, y) => { const o = []; o[a] = s; o[b] = x; o[c] = y; return at(a, o); }; const f = []; tri(f, q(-1, -1), q(1, -1), q(1, 1)); tri(f, q(-1, -1), q(1, 1), q(-1, 1)); BF.push({ a, s, f }); }
  for (let c = 0; c < 3; c++) { const [a, b] = [(c + 1) % 3, (c + 2) % 3]; for (const sa of [-1, 1]) for (const sb of [-1, 1]) { const q = (f, z) => { const o = []; o[a] = sa; o[b] = sb; o[c] = z; return at(f, o); }; tri(BE, q(a, -1), q(a, 1), q(b, 1)); tri(BE, q(a, -1), q(b, 1), q(b, -1)); } }
  for (let m = 0; m < 8; m++) { const s = [m & 1 ? 1 : -1, m & 2 ? 1 : -1, m & 4 ? 1 : -1]; tri(BE, at(0, s), at(1, s), at(2, s)); }
}
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(1, 1, 1), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** Zone à part pour les objets cassables : leurs sommets restent modifiables. */
export const CASSABLE = 'cassable';
/** Fabrique d'objets cassables : banc = cassant('banc', (k, x, y, z) => {…}). o : réglages, ou fonction des arguments. */
export const cassant = (genre, f, o) => (k, ...a) => { let r; k.casse(genre, typeof o === 'function' ? o(...a) : o ?? {}, () => { r = f(k, ...a); }); return r; };
/** Plus petite boîte posée au sol autour de l'objet : { x, z, y0, y1, hx, hz, yaw }, d'après ses collisions (à défaut, ses sommets). */
function boiteDe(k, B) {
  const P = [], prend = (a, s, n) => { for (let i = s; i < s + n; i++) P.push(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]); }; if (B.cols.length) for (const c of B.cols) prend(k.collC.get(c.surf).a, c.s, c.n); else for (const l of B.lots) prend(k.buckets.get(CASSABLE + '|' + l.mat).p.a, l.s, l.n);
  if (!P.length) for (const v of B.vifs) { const l = v.r ?? v.w / 2, e = v.r ?? .03, c = v.r ? 0 : -v.h / 2; for (const [x, y, z] of [[-l, c, -e], [l, c, -e], [l, c + v.h, e], [-l, c + v.h, e]]) if (l) { _v.set(x, y, z).applyMatrix4(v.m); P.push(_v.x, _v.y, _v.z); } }
  const angles = [0]; for (let i = 0; i + 5 < P.length && angles.length < 13; i += 9) { const dx = P[i + 3] - P[i], dz = P[i + 5] - P[i + 2]; if (Math.abs(dx) + Math.abs(dz) < .02) continue; const a = Math.atan2(-dz, dx); if (!angles.some(b => Math.abs(Math.sin(2 * (a - b))) < .02)) angles.push(a); }
  let best = null, y0 = 1e9, y1 = -1e9; for (let i = 1; i < P.length; i += 3) { if (P[i] < y0) y0 = P[i]; if (P[i] > y1) y1 = P[i]; }
  for (const a of angles) { const c = Math.cos(a), s = Math.sin(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < P.length; i += 3) { const u = P[i] * c - P[i + 2] * s, v = P[i] * s + P[i + 2] * c; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; } const A = (u1 - u0 + .01) * (v1 - v0 + .01); if (!best || A < best.A - 1e-4) { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; best = { A, x: u * c + v * s, z: -u * s + v * c, y0, y1, hx: (u1 - u0) / 2, hz: (v1 - v0) / 2, yaw: a }; } }
  return best;
}

/** Matières posées sur des formes bombées : déroulées depuis l'objet, sinon la normale qui tourne tire la trame en étoile loin du centre du monde. */
const SOUPLE = new Set(['sack', 'papier', 'gomme', 'laque', 'plastique', 'verni', 'chrome']);
/** Teinte bornée à un octet. */
const plafond = v => v < 0 ? 0 : v > 255 ? 255 : v;
/** Genres dont les boîtes suivent déjà la forme : pas de peau. */
const PLEINS = new Set(['gardecorps', 'grillage', 'voiture', 'glissiere', 'lampadaire', 'velo']);
export class Kit {
  constructor({ era, decay, seed = 7, H }) {
    this.era = era; this.decay = decay; this.H = H; this.r = rng(seed); this.buckets = new Map(); this.coll = new Map(); this.stack = []; this.M = new THREE.Matrix4(); this.id = true;
    this.lamps = []; this.cover = []; this.movers = []; this.dyn = []; this.roofs = []; this.glows = []; this.z = 'x'; this.exposure = 1; this.collC = new Map(); this.cassables = []; this.brisable = null; this.boites = [];
  }
  zone(z) { this.z = GROUPS[z] || z; return this; }
  /** Repère local pour la fonction f. */
  at(x, y, z, ry, f, rx = 0, rz = 0) { this.stack.push(this.M); this.M = this.M.clone().multiply(new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s)); f(this); this.M = this.stack.pop(); return this; }
  inside(f) { const e = this.exposure; this.exposure = 0; f(this); this.exposure = e; return this; }
  world(x, y, z) { const v = new THREE.Vector3(x, y, z).applyMatrix4(this.M); return [v.x, v.y, v.z]; }
  bucket(mat) { const z = this.brisable ? CASSABLE : this.z, k = z + '|' + mat; let b = this.buckets.get(k); if (!b) this.buckets.set(k, b = new Bucket(z, mat)); return b; }
  /**
   * Tout ce que f construit forme un objet qui cède sous un véhicule ou une explosion (voir src/level/casse.js et casse-genres.js).
   * genre : clé de GENRES ; o : réglages qui remplacent ceux du genre. Un appel par objet indépendant : une clôture se découpe en travées. Un appel imbriqué ne compte pas.
   */
  casse(genre, o, f) {
    if (typeof o === 'function') { f = o; o = {}; } if (this.brisable) { f(this); return this; }
    const B = this.brisable = { genre, o, lots: [], cols: [], lamps: [], vifs: [], feux: [], mobiles: [] }, av = new Map(), cv = new Map(), m0 = marque(this), n0 = [this.lamps.length, this.vifs?.length ?? 0, this.feux?.length ?? 0, this.movers.length];
    for (const b of this.buckets.values()) if (b.zone === CASSABLE) av.set(b.mat, [b.v, b.i.n]); for (const [k, b] of this.collC) cv.set(k, b.n); try { f(this); } finally { this.brisable = null; }
    for (const b of this.buckets.values()) if (b.zone === CASSABLE) { const [s, i] = av.get(b.mat) ?? [0, 0]; if (b.v > s) B.lots.push({ mat: b.mat, s, n: b.v - s, i, ni: b.i.n - i }); }
    for (const [k, b] of this.collC) { const s = cv.get(k) ?? 0; if (b.n > s) B.cols.push({ surf: k, s: s / 3, n: (b.n - s) / 3 }); }
    B.lamps = this.lamps.slice(n0[0]); B.vifs = (this.vifs ?? []).slice(n0[1]); B.feux = (this.feux ?? []).slice(n0[2]); B.mobiles = this.movers.slice(n0[3]); for (const v of B.vifs) v.cas = B;
    if (B.lots.length || B.cols.length || B.vifs.some(v => v.r || v.w)) { B.boite = boiteDe(this, B); this.cassables.push(B); if (o.peau !== false && !PLEINS.has(genre)) this.finition(B, m0); } return this;
  }
  /** La peau d'un objet cassable cède avec lui ; ses boîtes n'agrandissent ni l'objet ni ses morceaux. */
  finition(B, m0) { const cv = new Map(); for (const [s, b] of this.collC) cv.set(s, b.n); this.brisable = B; try { peau(this, m0, B.o.peau); } finally { this.brisable = null; } for (const [s, b] of this.collC) { const n = cv.get(s) ?? 0; if (b.n > n) B.cols.push({ surf: s, s: n / 3, n: (b.n - n) / 3, peau: true }); } }
  /** Tout ce que f construit et qu'aucune boîte ne couvre devient solide (voir peau.js). Dans un objet cassable, c'est déjà fait. */
  dur(f, o) { if (this.brisable) { f(this); return this; } const m = marque(this); f(this); peau(this, m, o); return this; }
  /** Sommet (repère local). uv calculées par projection monde si absentes. */
  vert(b, x, y, z, nx, ny, nz, col, shade = 1, u, v) {
    const e = this.M.elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
    let NX = e[0] * nx + e[4] * ny + e[8] * nz, NY = e[1] * nx + e[5] * ny + e[9] * nz, NZ = e[2] * nx + e[6] * ny + e[10] * nz; const l = 127 / (Math.sqrt(NX * NX + NY * NY + NZ * NZ) || 1); NX *= l; NY *= l; NZ *= l;
    const p = b.p, q = b.n, w = b.u, c = b.c; p.grow(3); q.grow(3); let i = p.n, P = p.a, N = q.a; P[i] = X; P[i + 1] = Y; P[i + 2] = Z; N[i] = NX; N[i + 1] = NY; N[i + 2] = NZ; p.n = q.n = i + 3;
    if (u === undefined) { const t = TILE[b.mat] || 1; if (Math.abs(NY) > 90) { u = X / t; v = -Z / t; } else { const h = 1 / Math.sqrt(NX * NX + NZ * NZ), l = SOUPLE.has(b.mat); u = (l ? (X - e[12]) * NZ - (Z - e[14]) * NX : X * NZ - Z * NX) * h / t; v = Y / t; } u += this.uo || 0; v += this.vo || 0; }
    w.grow(2); w.a[w.n++] = u; w.a[w.n++] = v; c.grow(4); i = c.n; P = c.a; const C = col, S = shade * 255; if (C) { P[i] = plafond(C[0] * S); P[i + 1] = plafond(C[1] * S); P[i + 2] = plafond(C[2] * S); } else P[i] = P[i + 1] = P[i + 2] = plafond(S); P[i + 3] = plafond((C && C.length > 3 ? C[3] : this.exposure) * 255); c.n = i + 4;
    return b.v++;
  }
  tri(b, i, j, k) { const I = b.i, n = I.n; I.grow(3); const A = I.a; A[n] = i; A[n + 1] = j; A[n + 2] = k; I.n = n + 3; }
  /** Triangle de collision (repère local), points [x,y,z]. */
  ctri(surf, a, b, c) { const L = this.brisable ? this.collC : this.coll; let B = L.get(surf); if (!B) L.set(surf, B = new Buf(Float32Array, 4096)); B.grow(9); for (const p of [a, b, c]) { _v.set(p[0], p[1], p[2]).applyMatrix4(this.M); B.a[B.n++] = _v.x; B.a[B.n++] = _v.y; B.a[B.n++] = _v.z; } }
  cquad(s, a, b, c, d) { this.ctri(s, a, b, c); this.ctri(s, a, c, d); }
  /** Quadrilatère a b c d (sens direct vu de face). o : { col, uv:[[u,v]x4], shade:[4], surf } */
  quad(mat, a, b, c, d, o = {}) {
    _a.fromArray(b).sub(_b.fromArray(a)); _c.fromArray(d).sub(_b); _n.crossVectors(_a, _c); if (_n.lengthSq() < 1e-10) { _d.fromArray(c).sub(_b); _n.crossVectors(_a, _d); if (_n.lengthSq() < 1e-10) _n.crossVectors(_d, _c); if (_n.lengthSq() < 1e-12) _n.set(0, 1, 0); } _n.normalize(); const nx = _n.x, ny = _n.y, nz = _n.z;
    if (mat) { const B = this.bucket(mat), i = [a, b, c, d].map((p, k) => { const N = o.n ? o.n[k] : [nx, ny, nz]; return this.vert(B, p[0], p[1], p[2], N[0], N[1], N[2], o.col, o.shade ? o.shade[k] : 1, o.uv?.[k][0], o.uv?.[k][1]); }); this.tri(B, i[0], i[1], i[2]); this.tri(B, i[0], i[2], i[3]); }
    if (o.surf) this.cquad(o.surf, a, b, c, d);
  }
  /** Boîte : centre x,z ; base y0. o : { ry, rx, rz, c (chanfrein), col, g (teinte du bas, 1 = uniforme), surf, no: 'b' sans dessous } */
  box(mat, x, y0, z, sx, sy, sz, o = {}) {
    const go = () => {
      const X = o.ry || o.rx || o.rz ? 0 : x, Y = o.ry || o.rx || o.rz ? 0 : y0 + sy / 2, Z = o.ry || o.rx || o.rz ? 0 : z, h = [sx / 2, sy / 2, sz / 2];
      if (mat) {
        const B = this.bucket(mat), c = Math.min(o.c ?? 0, h[0] * .9, h[1] * .9, h[2] * .9), g = o.g ?? 1, base = B.v; const uo = this.uo, vo = this.vo; if (o.uo !== undefined) { this.uo = o.uo; this.vo = o.vo || 0; }
        for (let i = 0; i < 24; i++) { const [a, s0, s1, s2] = BV[i]; this.vert(B, X + s0 * (h[0] - (a === 0 ? 0 : c)), Y + s1 * (h[1] - (a === 1 ? 0 : c)), Z + s2 * (h[2] - (a === 2 ? 0 : c)), a === 0 ? s0 : 0, a === 1 ? s1 : 0, a === 2 ? s2 : 0, o.col, s1 < 0 ? g : 1); }
        this.uo = uo; this.vo = vo;
        for (const f of BF) { if (o.no === 'b' && f.a === 1 && f.s < 0) continue; for (let i = 0; i < 6; i += 3) this.tri(B, base + f.f[i], base + f.f[i + 1], base + f.f[i + 2]); }
        if (c > 0) for (let i = 0; i < BE.length; i += 3) this.tri(B, base + BE[i], base + BE[i + 1], base + BE[i + 2]);
      }
      if (o.surf) { this.boites.push({ m: this.M, c: [X, Y, Z], h }); const p = (a, b, c) => [X + a * h[0], Y + b * h[1], Z + c * h[2]]; for (const f of BF) for (let i = 0; i < 6; i += 3) this.ctri(o.surf, ...[0, 1, 2].map(q => { const v = BV[f.f[i + q]]; return p(v[1], v[2], v[3]); })); }
    };
    if (o.ry || o.rx || o.rz) this.at(x, y0 + sy / 2, z, o.ry || 0, go, o.rx || 0, o.rz || 0); else go();
    return this;
  }
  /** Collision seule. */
  cbox(surf, x, y0, z, sx, sy, sz, o = {}) { return this.box(null, x, y0, z, sx, sy, sz, { ...o, surf }); }
  /** Poutre rectangulaire de p à q (section w horizontale, h verticale), centrée sur l'axe. */
  beam(mat, p, q, w, h, o = {}) {
    const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dy, dz); if (L < 1e-4) return this;
    return this.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, Math.atan2(dx, dz), () => this.box(mat, 0, -h / 2, 0, w, h, L, o), -Math.asin(clamp(dy / L, -1, 1)));
  }
  /** Tube le long d'une ligne brisée. */
  tube(mat, pts, r, seg = 6, o = {}) {
    const B = mat && this.bucket(mat), T = TILE[mat] || 1; let L = 0, prev; const P = pts.map(p => new THREE.Vector3(...p)); const side = new THREE.Vector3(), up = new THREE.Vector3(), t = new THREE.Vector3();
    for (let i = 0; i < P.length; i++) {
      t.set(0, 0, 0); if (i) t.add(_a.subVectors(P[i], P[i - 1]).normalize()); if (i < P.length - 1) t.add(_a.subVectors(P[i + 1], P[i]).normalize()); t.normalize();
      side.crossVectors(Math.abs(t.y) > .95 ? _b.set(1, 0, 0) : UP, t).normalize(); up.crossVectors(t, side); if (i) L += P[i].distanceTo(P[i - 1]);
      const R = typeof r === 'function' ? r(i / (P.length - 1)) : r, row = [];
      if (B) for (let k = 0; k <= seg; k++) { const a = k / seg * TAU, c = Math.cos(a), s = Math.sin(a); _n.set(0, 0, 0).addScaledVector(side, c).addScaledVector(up, s); row.push(this.vert(B, P[i].x + _n.x * R, P[i].y + _n.y * R, P[i].z + _n.z * R, _n.x, _n.y, _n.z, o.col, 1, k / seg * Math.max(1, Math.round(TAU * R / T)), L / T)); }
      if (B && prev) for (let k = 0; k < seg; k++) { this.tri(B, prev[k], prev[k + 1], row[k + 1]); this.tri(B, prev[k], row[k + 1], row[k]); }
      if (B && o.caps && (i === 0 || i === P.length - 1)) { const s = i ? 1 : -1, c = this.vert(B, P[i].x, P[i].y, P[i].z, t.x * s, t.y * s, t.z * s, o.col), e = []; for (let k = 0; k <= seg; k++) { const a = k / seg * TAU; _n.set(0, 0, 0).addScaledVector(side, Math.cos(a) * R).addScaledVector(up, Math.sin(a) * R); e.push(this.vert(B, P[i].x + _n.x, P[i].y + _n.y, P[i].z + _n.z, t.x * s, t.y * s, t.z * s, o.col)); } for (let k = 0; k < seg; k++) s > 0 ? this.tri(B, c, e[k], e[k + 1]) : this.tri(B, c, e[k + 1], e[k]); }
      prev = row;
    }
    if (o.surf) for (let i = 1; i < P.length; i++) { const R = typeof r === 'function' ? r(i / P.length) : r; this.beamC(o.surf, P[i - 1], P[i], R); }
    return this;
  }
  /** Collision octogonale d'un tuyau. */
  beamC(surf, a, b, R) {
    const t = new THREE.Vector3().subVectors(b, a).normalize(), s = new THREE.Vector3().crossVectors(Math.abs(t.y) > .95 ? _b.set(1, 0, 0) : UP, t).normalize(), u = new THREE.Vector3().crossVectors(t, s), n = R > .5 ? 10 : 6;
    const ring = p => Array.from({ length: n }, (_, k) => { const a = (k + .5) / n * TAU, q = R / Math.cos(Math.PI / n); return [p.x + (s.x * Math.cos(a) + u.x * Math.sin(a)) * q, p.y + (s.y * Math.cos(a) + u.y * Math.sin(a)) * q, p.z + (s.z * Math.cos(a) + u.z * Math.sin(a)) * q]; }), A = ring(a), B = ring(b);
    for (let k = 0; k < n; k++) { const j = (k + 1) % n; this.cquad(surf, A[k], A[j], B[j], B[k]); if (k > 1) { this.ctri(surf, A[0], A[k], A[k - 1]); this.ctri(surf, B[0], B[k - 1], B[k]); } }
  }
  /** Surface de révolution autour de y ; profil [[r, y], ...] du bas vers le haut (extérieur). */
  lathe(mat, x, z, prof, seg = 24, o = {}) {
    const B = mat && this.bucket(mat), T = TILE[mat] || 1, a0 = (o.a0 ?? 0) * RAD, a1 = (o.a1 ?? 360) * RAD, R = Math.max(...prof.map(p => p[0])), full = Math.max(1, Math.round((a1 - a0) * R / T)); let V = 0;
    for (let j = 0; j < prof.length - 1; j++) {
      const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], dl = Math.hypot(r1 - r0, y1 - y0); if (dl < 1e-6) continue; const nr = (y1 - y0) / dl, ny = (r0 - r1) / dl; let pr;
      for (let k = 0; k <= seg; k++) {
        const a = a0 + (a1 - a0) * k / seg, s = Math.sin(a), c = -Math.cos(a);
        if (B) { const u = k / seg * full, i = this.vert(B, x + s * r0, y0, z + c * r0, s * nr, ny, c * nr, o.col, 1, ...(Math.abs(ny) > .9 ? [undefined] : [u, y0 / T])), q = this.vert(B, x + s * r1, y1, z + c * r1, s * nr, ny, c * nr, o.col, 1, ...(Math.abs(ny) > .9 ? [undefined] : [u, y0 / T + dl / T])); if (pr) { this.tri(B, pr[0], pr[1], q); this.tri(B, pr[0], q, i); } pr = [i, q]; }
        if (o.surf && k) { const b = a0 + (a1 - a0) * (k - 1) / seg, S = Math.sin(b), C = -Math.cos(b); this.cquad(o.surf, [x + S * r0, y0, z + C * r0], [x + S * r1, y1, z + C * r1], [x + s * r1, y1, z + c * r1], [x + s * r0, y0, z + c * r0]); }
      }
      V += dl;
    }
    return this;
  }
  cyl(mat, x, y0, z, r, h, o = {}) { const r1 = o.r1 ?? r; return this.lathe(mat, x, z, [...(o.bottom ? [[0, y0]] : []), [r, y0], [r1, y0 + h], ...(o.open ? [] : [[0, y0 + h]])], o.seg || 12, o); }
  /** Secteur d'anneau plein (r0..r1, azimuts a0..a1 en degrés). yb/yt nombres ou fonctions de t (0..1). o.skip : faces omises parmi 'b' 't' 'i' 'o' 'e' ; o.top : matière du dessus */
  ring(mat, cx, cz, r0, r1, yb, yt, a0 = 0, a1 = 360, seg = 48, o = {}) {
    const fy = f => typeof f === 'function' ? f : () => f, B = fy(yb), Tt = fy(yt), sk = o.skip || '', col = o.col, g = o.g ?? 1, T = TILE[mat] || 1, full = a1 - a0 >= 359.9, uk = Math.max(1, Math.round((a1 - a0) * RAD * r1 / T)) / seg;
    for (let k = 0; k < seg; k++) {
      const t0 = k / seg, t1 = (k + 1) / seg, A = lerp(a0, a1, t0), C = lerp(a0, a1, t1), [ix0, iz0] = pol(r0, A), [ix1, iz1] = pol(r0, C), [ox0, oz0] = pol(r1, A), [ox1, oz1] = pol(r1, C), b0 = B(t0), b1 = B(t1), h0 = Tt(t0), h1 = Tt(t1);
      const p = (x, y, z) => [cx + x, y, cz + z], N = (az, s) => { const [x, z] = pol(s, az); return [x, 0, z]; }, s = o.surf;
      if (!sk.includes('t')) this.quad(o.top || mat, p(ix0, h0, iz0), p(ix1, h1, iz1), p(ox1, h1, oz1), p(ox0, h0, oz0), { col: o.topCol || col, surf: s });
      if (!sk.includes('b')) this.quad(mat, p(ix0, b0, iz0), p(ox0, b0, oz0), p(ox1, b1, oz1), p(ix1, b1, iz1), { col, surf: s });
      if (!sk.includes('o')) this.quad(mat, p(ox1, b1, oz1), p(ox0, b0, oz0), p(ox0, h0, oz0), p(ox1, h1, oz1), { col, surf: s, n: o.flat ? null : [N(C, 1), N(A, 1), N(A, 1), N(C, 1)], uv: [[(k + 1) * uk, b1 / T], [k * uk, b0 / T], [k * uk, h0 / T], [(k + 1) * uk, h1 / T]], shade: [g, g, 1, 1] });
      if (!sk.includes('i') && r0 > 0) this.quad(mat, p(ix0, b0, iz0), p(ix1, b1, iz1), p(ix1, h1, iz1), p(ix0, h0, iz0), { col, surf: s, n: o.flat ? null : [N(A, -1), N(C, -1), N(C, -1), N(A, -1)], uv: [[-k * uk, b0 / T], [-(k + 1) * uk, b1 / T], [-(k + 1) * uk, h1 / T], [-k * uk, h0 / T]], shade: [g, g, 1, 1] });
    }
    if (!full && !sk.includes('e')) for (const [t, q] of [[0, a0], [1, a1]]) { const [ix, iz] = pol(r0, q), [ox, oz] = pol(r1, q), b = B(t), h = Tt(t), P = [[cx + ix, b, cz + iz], [cx + ox, b, cz + oz], [cx + ox, h, cz + oz], [cx + ix, h, cz + iz]]; if (t) P.reverse(); this.quad(mat, P[1], P[0], P[3], P[2], { col, surf: o.surf }); }
    return this;
  }
  /** Prisme : polygone convexe [[x,z],...] (vu d'en haut, sens horaire indifférent) de y0 à y1. */
  prism(mat, poly, y0, y1, o = {}) {
    let A = 0; for (let i = 0; i < poly.length; i++) { const [x, z] = poly[i], [X, Z] = poly[(i + 1) % poly.length]; A += x * Z - X * z; } const P = A > 0 ? [...poly].reverse() : poly, n = P.length;
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; this.quad(mat, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], { ...o, shade: [o.g ?? 1, o.g ?? 1, 1, 1] }); if (i > 1) { this.quad(o.top || mat, [P[0][0], y1, P[0][1]], [P[i - 1][0], y1, P[i - 1][1]], [P[i][0], y1, P[i][1]], [P[i][0], y1, P[i][1]], o); this.quad(mat, [P[0][0], y0, P[0][1]], [P[i][0], y0, P[i][1]], [P[i - 1][0], y0, P[i - 1][1]], [P[i - 1][0], y0, P[i - 1][1]], o); } }
    return this;
  }
  /** Volée droite : départ (x,y0,z) au pied, monte de `rise` sur `run` dans la direction ry (0 = vers -z). Marches visibles, rampe lisse en collision. */
  stairs(mat, x, y0, z, ry, width, rise, run, o = {}) {
    const n = Math.max(2, Math.round(rise / (o.step || .18))), w = width / 2, h = rise / n, d = run / n, th = o.solid === false ? .28 : null, S = o.surf || 'concrete', nez = mat === 'concrete' ? 'marche' : mat; // marches en béton lissé : le veinage des banches s'y étirait
    return this.at(x, y0, z, ry, () => {
      const bot = zz => th === null ? -(o.sink || .4) : Math.max(-(o.sink || 0), zz * rise / run - th - h);
      for (let i = 0; i < n; i++) {
        const z0 = -i * d, z1 = z0 - d, y = i * h, Y = y + h, c = o.col;
        this.quad(nez, [-w, y, z0], [w, y, z0], [w, Y, z0], [-w, Y, z0], { col: c, shade: [.58, .58, .92, .92] });
        this.quad(nez, [-w, Y, z0], [w, Y, z0], [w, Y, z1], [-w, Y, z1], { col: c, shade: [1, 1, .7, .7] });
        const b0 = bot(-z0), b1 = bot(-z1);
        if (!o.noSide) { this.quad(mat, [-w, b1, z1], [-w, b0, z0], [-w, Y, z0], [-w, Y, z1], { col: c }); this.quad(mat, [w, b0, z0], [w, b1, z1], [w, Y, z1], [w, Y, z0], { col: c }); }
        if (th !== null) this.quad(mat, [-w, b1, z1], [w, b1, z1], [w, b0, z0], [-w, b0, z0], { col: c });
      }
      const br = th === null ? bot(0) : bot(run); this.quad(mat, [w, br, -run], [-w, br, -run], [-w, rise, -run], [w, rise, -run], { col: o.col }); // dos : sans lui, une volée suspendue montrait ses marches par l'envers
      const lo = th === null ? -(o.sink || .4) : -th, e = d / 2, A = [-w, 0, e], B = [w, 0, e], C = [w, rise, -run + e], D = [-w, rise, -run + e], C1 = [w, rise, -run], D1 = [-w, rise, -run], A2 = [-w, lo, e], B2 = [w, lo, e], C2 = [w, th === null ? lo : rise - th - .2, -run], D2 = [-w, C2[1], -run];
      this.cquad(S, A, B, C, D); this.cquad(S, D, C, C1, D1); this.cquad(S, A2, D2, C2, B2); this.cquad(S, A2, A, D, D2); this.ctri(S, D2, D, D1); this.cquad(S, B2, C2, C, B); this.ctri(S, C2, C1, C); this.cquad(S, D2, D1, C1, C2); this.cquad(S, A2, B2, B, A);
    });
  }
  /** Autocollant posé contre une face : centre, normale (azimut az en degrés, ou 'up'), taille en mètres. */
  decal(name, x, y, z, az, w, h, o = {}) {
    const [px, py, pw, ph] = DECALS[name], u0 = px / DECAL_SIZE, u1 = (px + pw) / DECAL_SIZE, v0 = 1 - (py + ph) / DECAL_SIZE, v1 = 1 - py / DECAL_SIZE, e = o.off ?? .012; h ??= w * ph / pw;
    const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], col = [...(o.col || [1, 1, 1]), o.a ?? 1];
    this.at(x, y, z, az === 'up' ? -(o.rot || 0) * RAD : -az * RAD + Math.PI, () => { az === 'up' ? this.quad('decal', [-w / 2, e, h / 2], [w / 2, e, h / 2], [w / 2, e, -h / 2], [-w / 2, e, -h / 2], { uv, col }) : this.quad('decal', [-w / 2, -h / 2, e], [w / 2, -h / 2, e], [w / 2, h / 2, e], [-w / 2, h / 2, e], { uv, col }); });
    return this;
  }
  /**
   * Imprimé net de près (planche de src/level/imprimes.js, liste dans IMPRIMES.md) : photo, feuille, étiquette, cadran, affiche…
   * À plat : (x, y, z) centre de la feuille, y hauteur du support, haut de l'image vers -z. debout : face vers +z, (x, y, z) reste le centre. larg, prof en mètres (défaut : taille réelle, proportions de l'image).
   * o : { ry, rx, rz (radians), debout, rayon : enroulé autour d'un cylindre vertical d'axe (x, z) (rayon2 : rayon au bord haut, pour un cône), leve : coins relevés (m), bombe : milieu soulevé (m), dos : image ou teinte du verso, col, off : décollement (m), ep : épaisseur visible (tranche), relief : (u, v) => m en plus, n : finesse, mat : autre matière }. Les ronds se découpent seuls.
   */
  imprime(nom, x, y, z, larg, prof, o = {}) {
    const q = IMPRIMES[nom]; if (!q) { console.warn('imprimé inconnu :', nom); return this; } const [px, py, pw, ph, m, forme] = q, T = TAILLE_IMPRIMES; larg ??= m; prof ??= larg * ph / pw; const e = o.off ?? .0007, R = o.rayon, rond = forme === 'c' && !R, lev = o.leve ?? 0, bom = o.bombe ?? 0, nu = o.n ?? (o.relief ? 28 : R ? Math.max(3, Math.ceil(larg / R / .2)) : lev || bom ? 12 : 1), nv = o.n ?? (o.relief ? 20 : R ? 1 : lev || bom ? 10 : 1);
    const rel = (u, v) => { const a = Math.abs(u - .5) * 2, b = Math.abs(v - .5) * 2, s = (a * b) ** 2; return lev * s * s * (.55 + .45 * Math.sin(3 * u + 5 * v + pw)) + lev * .3 * a ** 6 * (u > .5 ? 1 : .4) + bom * (1 - a * a) * (1 - b * b) + (o.relief?.(u, v) ?? 0); };
    const P = (u, v, d) => { if (R) { const t = (u - .5) * larg / R; const Q = R + d + ((o.rayon2 ?? R) - R) * (.5 - v) * 2; return [Math.sin(t) * Q, (.5 - v) * prof, Math.cos(t) * Q]; } const h = d + rel(u, v), X = (u - .5) * larg, V = (v - .5) * prof; return o.debout ? [X, -V, h] : [X, h, V]; };
    const ep = o.ep ?? 0, face = (uv0, s, col) => { const e1 = s > 0 ? e : e - ep, B = this.bucket(o.mat || 'imprime'), [ax, ay, aw, ah] = uv0, pose = (u, v) => { const p = P(u, v, e1), a = P(u + .01, v, e1), b = P(u, v + .01, e1), g = [a[0] - p[0], a[1] - p[1], a[2] - p[2]], h = [b[0] - p[0], b[1] - p[1], b[2] - p[2]], U = s > 0 ? u : 1 - u; return this.vert(B, ...p, (h[1] * g[2] - h[2] * g[1]) * s, (h[2] * g[0] - h[0] * g[2]) * s, (h[0] * g[1] - h[1] * g[0]) * s, col, 1, (ax + .5 + U * (aw - 1)) / T, 1 - (ay + .5 + v * (ah - 1)) / T); };
      if (rond) { const c = pose(.5, .5), n = 40; let a = pose(1, .5); for (let i = 1; i <= n; i++) { const t = i / n * TAU, b = pose(.5 + Math.cos(t) / 2, .5 - Math.sin(t) / 2); s > 0 ? this.tri(B, c, a, b) : this.tri(B, c, b, a); a = b; } return; }
      let L = null; for (let j = 0; j <= nv; j++) { const l = []; for (let i = 0; i <= nu; i++) l.push(pose(i / nu, j / nv)); if (L) for (let i = 0; i < nu; i++) if (s > 0) { this.tri(B, L[i], l[i], l[i + 1]); this.tri(B, L[i], l[i + 1], L[i + 1]); } else { this.tri(B, L[i], l[i + 1], l[i]); this.tri(B, L[i], L[i + 1], l[i + 1]); } L = l; } };
    return this.at(x, y, z, o.ry || 0, () => { face(q, 1, o.col); if (o.dos) typeof o.dos === 'string' ? face(IMPRIMES[o.dos], -1, o.col) : face([px + 3, py + 3, 1, 1], -1, o.dos);
      if (ep && !rond) { const B = this.bucket(o.mat || 'imprime'), U = (px + 3) / T, V = 1 - (py + 3) / T, c = (o.col ?? [1, 1, 1]).map(v => v * .82), n = Math.max(nu, nv), bord = [[t => [t, 1], [0, 1]], [t => [1, 1 - t], [1, 0]], [t => [1 - t, 0], [0, -1]], [t => [0, t], [-1, 0]]]; for (const [f, [nx, nz]] of bord) { let a = null; for (let i = 0; i <= n; i++) { const q = f(i / n), N = o.debout ? [nx, -nz, 0] : [nx, 0, nz], h = this.vert(B, ...P(q[0], q[1], e), ...N, c, 1, U, V), l = this.vert(B, ...P(q[0], q[1], e - ep), ...N, c, 1, U, V); if (a) { this.tri(B, a[1], l, h); this.tri(B, a[1], h, a[0]); } a = [h, l]; } } } }, o.rx || 0, o.rz || 0);
  }
  /** Source lumineuse candidate pour la réserve de vraies lumières. */
  lamp(x, y, z, o = {}) { const p = this.world(x, y, z); this.lamps.push({ x: p[0], y: p[1], z: p[2], color: o.color ?? 0xffd9a8, power: o.power ?? 1, range: o.range ?? 16, flick: o.flick ? this.r() * 100 + 1 : 0 }); return this; }
  /** Pavé émissif. flick : clignote (néon abîmé). */
  light(x, y0, z, sx, sy, sz, col = [1, .82, .6], o = {}) { return this.box(o.mat || 'lamp', x, y0, z, sx, sy, sz, { ...o, col: [...col, o.flick ? .2 + this.r() * .75 : 1] }); }
}
