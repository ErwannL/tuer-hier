// Petite bibliothèque de sculpture par champs de distances (hors ligne, node).
export const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(...a), norm: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] };
// ---- bruit
const P = new Uint8Array(512); { let s = 1234567; const a = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { s = (s * 1103515245 + 12345) & 0x7fffffff; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) P[i] = a[i & 255]; }
const gr = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
export function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; const a0 = X & 255, b0 = Y & 255, c0 = Z & 255;
  const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
  const A = P[a0] + b0, AA = P[A] + c0, AB = P[A + 1] + c0, B = P[a0 + 1] + b0, BA = P[B] + c0, BB = P[B + 1] + c0, L = (a, b, t) => a + (b - a) * t;
  return L(L(L(gr(P[AA], x, y, z), gr(P[BA], x - 1, y, z), u), L(gr(P[AB], x, y - 1, z), gr(P[BB], x - 1, y - 1, z), u), v), L(L(gr(P[AA + 1], x, y, z - 1), gr(P[BA + 1], x - 1, y, z - 1), u), L(gr(P[AB + 1], x, y - 1, z - 1), gr(P[BB + 1], x - 1, y - 1, z - 1), u), v), w);
}
export const fbm = (x, y, z, o = 4) => { let s = 0, a = 1, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); n += a; a *= 0.5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; } return s / n; };
// ---- primitives : { f(x,y,z), b:[x0,y0,z0,x1,y1,z1] }
const box = (hx, hy, hz) => [-hx, -hy, -hz, hx, hy, hz];
export const rbox = (hx, hy, hz, r = 0.004) => ({ b: box(hx, hy, hz), f: (x, y, z) => { const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r; const p = a > 0 ? a : 0, q = b > 0 ? b : 0, s = c > 0 ? c : 0; return Math.sqrt(p * p + q * q + s * s) + Math.min(Math.max(a, b, c), 0) - r; } });
/** Boîte aux arêtes coupées à 45° (chanfrein c) puis adoucies r. */
export const cbox = (hx, hy, hz, c = 0.006, r = 0.0015) => { const B = rbox(hx, hy, hz, r); return { b: box(hx, hy, hz), f: (x, y, z) => { const a = Math.abs(x), b = Math.abs(y), d = Math.abs(z), k = Math.SQRT1_2; return Math.max(B.f(x, y, z), (a + b - hx - hy + c) * k, (b + d - hy - hz + c) * k, (a + d - hx - hz + c) * k); } }; };
export const sphere = r => ({ b: box(r, r, r), f: (x, y, z) => Math.sqrt(x * x + y * y + z * z) - r });
export const ell = (a, b, c) => ({ b: box(a, b, c), f: (x, y, z) => { const k0 = Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2), k1 = Math.sqrt((x / a / a) ** 2 + (y / b / b) ** 2 + (z / c / c) ** 2); return k0 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; } });
/** Superellipsoïde (n>2 : plus carré). */
export const sell = (a, b, c, n = 2.6) => ({ b: box(a, b, c), f: (x, y, z) => { const q = (Math.abs(x / a) ** n + Math.abs(y / b) ** n + Math.abs(z / c) ** n); const k = q ** (1 / n); const g = q < 1e-9 ? 1 / Math.min(a, b, c) : Math.hypot(Math.abs(x / a) ** (n - 1) / a, Math.abs(y / b) ** (n - 1) / b, Math.abs(z / c) ** (n - 1) / c) * k ** (1 - n); return (k - 1) / Math.max(g, 0.5 / Math.max(a, b, c)); } });
export const cyl = (r, h, e = 0.002) => ({ b: box(r, h, r), f: (x, y, z) => { const a = Math.sqrt(x * x + z * z) - r + e, b = Math.abs(y) - h + e; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - e; } });
/** Bague : cylindre percé, épaisseur t (l'intérieur est noyé dans le membre). */
export const ring = (r, h, e = 0.002, t = .012) => { const c = cyl(r, h, e); return { b: c.b, f: (x, y, z) => Math.max(c.f(x, y, z), r - t - Math.sqrt(x * x + z * z)) }; };
export const torus = (R, r) => ({ b: box(R + r, r, R + r), f: (x, y, z) => Math.hypot(Math.sqrt(x * x + z * z) - R, y) - r });
/** Cône arrondi entre deux points, rayons r1, r2, section aplatie facultative le long de fl (facteur). */
export function cap(a, b, r1, r2 = r1) {
  const ba = V.sub(b, a), l2 = V.dot(ba, ba), R = Math.max(r1, r2);
  return { b: [Math.min(a[0], b[0]) - R, Math.min(a[1], b[1]) - R, Math.min(a[2], b[2]) - R, Math.max(a[0], b[0]) + R, Math.max(a[1], b[1]) + R, Math.max(a[2], b[2]) + R], f: (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2]; let h = (px * ba[0] + py * ba[1] + pz * ba[2]) / l2; h = h < 0 ? 0 : h > 1 ? 1 : h; return Math.sqrt((px - ba[0] * h) ** 2 + (py - ba[1] * h) ** 2 + (pz - ba[2] * h) ** 2) - (r1 + (r2 - r1) * h); } };
}
/** Loft vertical : sections [y, demi-largeur x, demi-profondeur z, décalage z, décalage x, exposant]. */
export function loft(secs, n = 2.3) {
  const y0 = secs[0][0], y1 = secs.at(-1)[0], S = [0, 0, 0, 0, 0]; let X = 0, Z0 = 0, Z1 = 0; for (const s of secs) { X = Math.max(X, s[1] + Math.abs(s[4] || 0)); Z0 = Math.min(Z0, -s[2] + s[3]); Z1 = Math.max(Z1, s[2] + s[3]); }
  const g = (i, k) => secs[clamp(i, 0, secs.length - 1)][k] ?? (k === 5 ? n : 0);
  return { b: [-X, y0, Z0, X, y1, Z1], f: (x, y, z) => {
    const Y = clamp(y, y0, y1); let i = 0; while (i < secs.length - 2 && Y > secs[i + 1][0]) i++;
    const t = (Y - secs[i][0]) / (secs[i + 1][0] - secs[i][0]);
    for (let k = 1; k <= 5; k++) { const p0 = g(i - 1, k), p1 = g(i, k), p2 = g(i + 1, k), p3 = g(i + 2, k); const m1 = (p2 - p0) * 0.5, m2 = (p3 - p1) * 0.5, t2 = t * t, t3 = t2 * t; S[k - 1] = (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2; }
    const e = S[4], a = Math.abs((x - S[3]) / S[0]), c = Math.abs((z - S[2]) / S[1]), q = Math.pow(a, e) + Math.pow(c, e), k = Math.pow(q, 1 / e);
    const gg = q < 1e-9 ? 1 / Math.min(S[0], S[1]) : Math.hypot(Math.pow(a, e - 1) / S[0], Math.pow(c, e - 1) / S[1]) * Math.pow(k, 1 - e);
    const d = (k - 1) / Math.max(gg, 0.4 / Math.max(S[0], S[1])), dy = Math.max(y0 - y, y - y1);
    return dy > 0 ? (d > 0 ? Math.hypot(d, dy) : dy) : Math.max(d, dy); } };
}
/** Place une primitive : pos, euler [rx,ry,rz] (ordre YXZ) ou base { x, y, z }. */
export function at(p, pos, e = [0, 0, 0]) {
  let X, Y, Z;
  if (Array.isArray(e)) { const [rx, ry, rz] = e, a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), f = Math.cos(rz), g = Math.sin(rz); X = [a * f + b * d * g, c * g, a * d * g - b * f]; Y = [b * d * f - a * g, c * f, b * g + a * d * f]; Z = [b * c, -d, a * c]; } else ({ x: X, y: Y, z: Z } = e);
  const [px, py, pz] = pos, B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i < 8; i++) { const u = p.b[i & 1 ? 3 : 0], v = p.b[i & 2 ? 4 : 1], w = p.b[i & 4 ? 5 : 2]; for (let k = 0; k < 3; k++) { const q = pos[k] + X[k] * u + Y[k] * v + Z[k] * w; B[k] = Math.min(B[k], q); B[k + 3] = Math.max(B[k + 3], q); } }
  const f = p.f; return { b: B, f: (x, y, z) => { x -= px; y -= py; z -= pz; return f(x * X[0] + y * X[1] + z * X[2], x * Y[0] + y * Y[1] + z * Y[2], x * Z[0] + y * Z[1] + z * Z[2]); } };
}
/** Repère local d'un os : y de a vers b, z proche de fwd. */
export function frame(a, b, fwd = [0, 0, 1]) { const y = V.norm(V.sub(b, a)), x = V.norm(V.cross(y, fwd)), z = V.cross(x, y); return { x, y, z }; }
export const mirror = p => ({ b: [-p.b[3], p.b[1], p.b[2], -p.b[0], p.b[4], p.b[5]], f: (x, y, z) => p.f(-x, y, z) });
export const sym = p => { const X = Math.max(Math.abs(p.b[0]), Math.abs(p.b[3])); return { b: [-X, p.b[1], p.b[2], X, p.b[4], p.b[5]], f: (x, y, z) => p.f(x < 0 ? -x : x, y, z) }; };
export const grow = (p, r) => ({ b: p.b.map((v, i) => v + (i < 3 ? -r : r)), f: (x, y, z) => p.f(x, y, z) - r });
export const inter = (...ps) => ({ b: ps[0].b, f: (x, y, z) => { let d = -1e9; for (const p of ps) d = Math.max(d, p.f(x, y, z)); return d; } });
/** Coque : épaisseur t autour de la surface de p. */
export const shell = (p, t) => ({ b: p.b.map((v, i) => v + (i < 3 ? -t : t)), f: (x, y, z) => Math.abs(p.f(x, y, z)) - t });
const ALL = [-9, -9, -9, 9, 9, 9], MARGIN = 0.036, CS = 0.02;
/** Modèle : suite d'opérations, accélérée par une grille de cellules. */
export class Model {
  ops = []; cells = new Map(); m = 0; geo = false; // geo : forme seule, sans gravures ni petits reliefs (ils ne vont que dans la carte de normales)
  add(p, mat = 0, k = 0) { this.ops.push({ t: 0, f: p.f, b: p.b, mat, k }); return this; }
  cut(p, mat = -1, k = 0.001) { this.ops.push({ t: 1, f: p.f, b: p.b, mat, k }); return this; }
  /** Gravure (depth>0 creuse, <0 relief) le long de g=0, largeur w. */
  line(g, w, depth, { b = ALL, mat = -1, only = -1 } = {}) { w = Math.max(w, Model.fin ?? 0); this.ops.push({ t: 2, f: g.f || g, b: g.b || b, w, depth, mat, k: w, only }); return this; }
  /** Zone g<0 : change de matière et de niveau, bord net sur soft. */
  zone(g, depth, mat, { b = ALL, soft = 0.0015, only = -1 } = {}) { this.ops.push({ t: 3, f: g.f || g, b: g.b || b, depth, mat, soft, k: soft, only }); return this; }
  disp(f, b = ALL, fine = false) { this.ops.push({ t: 4, f, b, k: 0, fine }); return this; }
  /** Rentre la surface sous des pièces rigides (paires { model, mirror }) pour que le tissu ne les perce pas. */
  under(parts, k = .011) { const all = parts.flatMap(p => p.mirror ? [p.model, mirror({ b: ALL, f: (x, y, z) => p.model.eval(x, y, z) })] : [p.model]), f = all.map(m => m.eval ? (x, y, z) => m.eval(x, y, z) : m.f); return this.disp((x, y, z) => { let v = 1; for (const g of f) v = Math.min(v, g(x, y, z)); return k * sm(.008, -.006, v); }); }
  #cell(x, y, z) {
    const i = Math.floor(x / CS), j = Math.floor(y / CS), k = Math.floor(z / CS), key = (i + 512) * 1048576 + (j + 512) * 1024 + k + 512; let c = this.cells.get(key); if (c) return c;
    const X = i * CS, Y = j * CS, Z = k * CS, q = MARGIN; c = this.ops.filter(o => { const g = q + o.k, b = o.b; return X + CS > b[0] - g && X < b[3] + g && Y + CS > b[1] - g && Y < b[4] + g && Z + CS > b[2] - g && Z < b[5] + g; }); this.cells.set(key, c); return c;
  }
  eval(x, y, z) {
    const c = this.#cell(x, y, z); let d = MARGIN, m = 0;
    for (let i = 0; i < c.length; i++) { const o = c[i]; if (this.geo && (o.t === 2 || o.fine || (o.t === 3 && Math.abs(o.depth) < .0036))) continue;
      if (o.t === 0) { const e = o.f(x, y, z), k = o.k; if (k > 0) { const h = k - Math.abs(d - e); if (e < d) { m = o.mat; d = e; } if (h > 0) d -= h * h / (4 * k); } else if (e < d) { d = e; m = o.mat; } }
      else if (o.t === 1) { const e = -o.f(x, y, z), k = o.k, h = k - Math.abs(d - e); if (e > d) { d = e; if (o.mat >= 0) m = o.mat; } if (h > 0) d += h * h / (4 * k); }
      else if (d > 0.03) continue;
      else if (o.t === 2) { if (o.only >= 0 && m !== o.only) continue; const e = Math.abs(o.f(x, y, z)); if (e < o.w) { const t = 1 - (e / o.w) ** 2; d += o.depth * t * t; if (o.mat >= 0 && t > 0.35) m = o.mat; } }
      else if (o.t === 3) { if (o.only >= 0 && m !== o.only) continue; const e = o.f(x, y, z); if (e < o.soft) { d -= o.depth * (1 - sm(-o.soft, o.soft, e)); if (e < 0 && o.mat >= 0) m = o.mat; } }
      else d += o.f(x, y, z, d);
    }
    this.m = m; return d;
  }
  bounds() { const B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const o of this.ops) if (o.t === 0) for (let i = 0; i < 3; i++) { B[i] = Math.min(B[i], o.b[i] - 0.02); B[i + 3] = Math.max(B[i + 3], o.b[i + 3] + 0.02); } return B; }
  grad(x, y, z, e = 0.0006) { const a = this.eval(x + e, y - e, z - e), b = this.eval(x - e, y - e, z + e), c = this.eval(x - e, y + e, z - e), d = this.eval(x + e, y + e, z + e); return [a - b - c + d, -a - b + c + d, -a + b - c + d]; }
}
