// Relief déterministe. terrainHeight(x, z) est pure ; le maillage visuel, le maillage de collision et la texture
// de normales (dev/world/bake.mjs) en découlent. Toute modification impose de relancer `node dev/world/bake.mjs`.
import { MAP, PADS, LAKE } from './layout.js';

export const RING = 196;            // la montagne commence ici (paroi infranchissable avant MAP.size / 2)
export const CELL = 1.5;            // maille du terrain jouable
export const GRID = MAP.size / CELL; // 320 cellules par côté

/** Sentiers entre chaque point d'insertion et le Noyau : pente douce, ni arbre ni gros rocher. */
export const PATHS = [
  [[0, 148], [7, 118], [-6, 88], [0, 44]],
  [[-60, -52], [-46, -34], [-34, -24]],
  [[38, -152], [31, -122], [12, -92], [4, -44]],
  [[96, 100], [72, 78], [50, 54], [32, 34]],
  [[-160, 57], [-122, 47], [-82, 22], [-44, 8]],
  [[-86, 134], [-72, 104], [-46, 76], [-27, 38]],
  [[112, -128], [84, -108], [52, -90], [28, -62], [18, -42]],
];
const SEG = PATHS.flatMap(p => p.slice(1).map((b, i) => [p[i][0], p[i][1], b[0] - p[i][0], b[1] - p[i][1], 1 / ((b[0] - p[i][0]) ** 2 + (b[1] - p[i][1]) ** 2)]));

const clamp01 = t => t < 0 ? 0 : t > 1 ? 1 : t;
const sstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Distance (m) au sentier le plus proche. */
export function pathDistance(x, z) {
  let m = 1e9;
  for (let i = 0; i < SEG.length; i++) { const s = SEG[i], px = x - s[0], pz = z - s[1], t = clamp01((px * s[2] + pz * s[3]) * s[4]), dx = px - s[2] * t, dz = pz - s[3] * t, d = dx * dx + dz * dz; if (d < m) m = d; }
  return Math.sqrt(m);
}
/** Distance signée au bord plat d'une zone (négative dedans). */
export function padDistance(p, x, z) {
  if (p.shape === 'c') return Math.hypot(x - p.x, z - p.z) - p.r;
  const dx = Math.abs(x - p.x) - p.hx, dz = Math.abs(z - p.z) - p.hz;
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0);
}
/** Distance à la zone aplanie la plus proche (gouffre exclu si demandé). */
export function anyPadDistance(x, z, skipDebris = false) {
  let m = 1e9; for (const p of PADS) if (!(skipDebris && p.id === 'debris')) m = Math.min(m, padDistance(p, x, z));
  return m;
}

// Bruit de gradient avec dérivées (résultat dans N0, NX, NZ : aucune allocation).
let N0 = 0, NX = 0, NZ = 0;
const GX = new Float64Array(256), GZ = new Float64Array(256), PERM = new Uint8Array(512);
{ // mulberry32 : tirage stable
  let a = 0x5eed; const m = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = m() * (i + 1) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 256; i++) { const t = m() * Math.PI * 2; GX[i] = Math.cos(t); GZ[i] = Math.sin(t); PERM[i] = PERM[i + 256] = p[i]; } }
function noised(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, X = xi & 255, Z = zi & 255;
  const a = PERM[PERM[X] + Z], b = PERM[PERM[(X + 1) & 255] + Z], c = PERM[PERM[X] + ((Z + 1) & 255)], d = PERM[PERM[(X + 1) & 255] + ((Z + 1) & 255)];
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10), du = 30 * fx * fx * (fx * (fx - 2) + 1), dv = 30 * fz * fz * (fz * (fz - 2) + 1);
  const va = GX[a] * fx + GZ[a] * fz, vb = GX[b] * (fx - 1) + GZ[b] * fz, vc = GX[c] * fx + GZ[c] * (fz - 1), vd = GX[d] * (fx - 1) + GZ[d] * (fz - 1), k = va - vb - vc + vd;
  N0 = va + u * (vb - va) + v * (vc - va) + u * v * k;
  NX = GX[a] + u * (GX[b] - GX[a]) + v * (GX[c] - GX[a]) + u * v * (GX[a] - GX[b] - GX[c] + GX[d]) + du * (v * k + vb - va);
  NZ = GZ[a] + u * (GZ[b] - GZ[a]) + v * (GZ[c] - GZ[a]) + u * v * (GZ[a] - GZ[b] - GZ[c] + GZ[d]) + dv * (u * k + vc - va);
}
/** Bruit de gradient simple, environ -0,7..0,7. */
export function noise2(x, z) { noised(x, z); return N0; }
function fbm(x, z, o) { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { noised(x, z); s += a * N0; a *= 0.5; const t = x * 1.62 - z * 1.18; z = x * 1.18 + z * 1.62; x = t + 17.3; } return s; }
/** Crêtes érodées : la pente accumulée amortit les octaves fines, d'où des arêtes nettes et des vallées lisses. */
function ridged(x, z, o) {
  let s = 0, a = 0.5, dx = 0, dz = 0, prev = 1;
  for (let i = 0; i < o; i++) {
    noised(x, z); const sg = N0 < 0 ? -1 : 1, r = 1 - Math.abs(N0) * 1.55, rr = r * r;
    dx += -sg * NX * r * a * 1.5; dz += -sg * NZ * r * a * 1.5;
    s += a * rr * prev / (1 + 0.55 * (dx * dx + dz * dz)); prev = 0.35 + 0.65 * clamp01(rr);
    a *= 0.5; const t = x * 1.62 - z * 1.18; z = x * 1.18 + z * 1.62; x = t + 31.7;
  }
  return s;
}

/** Éloignement du bord intérieur de la cuvette ; au sud, la montagne ne reprend qu'après le lac. */
export const edgeDistance = (x, z) => { const ax = Math.abs(x), az = z < 0 ? -z : z - 92, m = Math.max(ax, az), n = Math.min(ax, az); return n > RING - 60 ? Math.hypot(m, Math.max(0, n - (RING - 60))) * 0.5 + m * 0.5 : m; };

/** Altitude du terrain (m) en tout point, y compris dans les montagnes lointaines (jusqu'à ~1600 m). */
export function terrainHeight(x, z) {
  // 1. assise : moyenne des altitudes voulues, pondérée par la proximité, donc pentes douces entre les zones
  let sw = 0, sy = 0, free = 1e9;
  for (let i = 0; i < PADS.length; i++) {
    const p = PADS[i]; if (p.id === 'debris') continue;
    const d = Math.max(0, padDistance(p, x, z)); if (d < free) free = d;
    const w = 1 / (d * d * d + 900); sw += w; sy += w * p.y;
  }
  let h = sy / sw;
  // 2. bosses et affleurements, calmés près des zones et des sentiers
  const pd = pathDistance(x, z), calm = sstep(3, 26, free) * (0.16 + 0.84 * sstep(3.5, 17, pd));
  const e = edgeDistance(x, z) + fbm(x * 0.021 + 9, z * 0.021, 3) * 26;
  if (e < 420) {
    const out = sstep(0.02, 0.3, fbm(x * 0.017 + 40, z * 0.017 - 12, 2)); // affleurements rocheux
    h += calm * (fbm(x * 0.019, z * 0.019, 4) * 17 + out * ridged(x * 0.045, z * 0.045, 4) * 11);
    h += (0.35 + 0.65 * calm) * fbm(x * 0.13, z * 0.13, 3) * 1.1;
  }
  // 3. ceinture de montagnes
  if (e > RING - 14) {
    const rise = sstep(RING - 12, RING + 44, e), far = sstep(RING + 10, 620, e);
    const south = sstep(0, 260, z - 150) * (1 - sstep(0.35, 1.1, Math.abs(x) / Math.max(60, z - 60)));
    const amp = (52 * rise + 330 * far) * (1 - 0.72 * south) * (1 - 0.45 * sstep(1000, 1600, e));
    const wx = fbm(x * 0.0021 + 3, z * 0.0021, 2) * 0.9, wz = fbm(x * 0.0021 - 7, z * 0.0021 + 5, 2) * 0.9;
    let m = amp * (0.34 * rise + 0.72 * ridged(x * 0.0021 + wx * 0.5 + 4, z * 0.0021 + wz * 0.5, 3) * (0.3 + 0.7 * far) + 0.5 * ridged(x * 0.0061 + wx, z * 0.0061 + wz, 5)) + rise * 24 * ridged(x * 0.03, z * 0.03, 4);
    // strates : la roche se casse en gradins
    const step = 13 + 4 * fbm(x * 0.01, z * 0.01, 2), q = (m + fbm(x * 0.03 + 50, z * 0.03, 3) * 9) / step, f = q - Math.floor(q);
    m += (sstep(0.25, 0.75, f) - f) * step * 0.5 * rise * (1 - far * 0.6);
    h += m;
  }
  // 4. lac
  const lx = (x - LAKE.x) / LAKE.rx, lz = (z - LAKE.z) / LAKE.rz, lr = Math.sqrt(lx * lx + lz * lz) + fbm(x * 0.024, z * 0.024 + 70, 3) * 0.16;
  if (lr < 1.45) { const t = sstep(1.42, 0.98, lr); h += (1.1 - h) * t; if (lr < 1.06) h = 1.1 - (LAKE.depth + 1.1) * sstep(1.06, 0.5, lr); }
  // 5. zones aplanies (le gouffre d'abord, avec un bord déchiqueté)
  for (let k = 0; k < 2; k++) for (let i = 0; i < PADS.length; i++) {
    const p = PADS[i]; if ((p.id === 'debris') === (k === 1)) continue;
    let d = padDistance(p, x, z); if (d >= p.f * 1.35) continue;
    if (k === 0) d += clamp01(d / 6) * (fbm(x * 0.06, z * 0.06, 4) * 15 - ridged(x * 0.09, z * 0.09, 2) * 3);
    let t = 1 - sstep(0, p.f, d); if (k === 1 && d > 0) t *= sstep(0, 9, padDistance(PADS[2], x, z)); h += (p.y - h) * t;
    if (k === 0 && t > 0 && t < 1) { const q = h / 6.5 + fbm(x * 0.05, z * 0.05, 2) * 1.2, f = q - Math.floor(q); h += (sstep(0.3, 0.7, f) - f) * 6.5 * 0.55 * Math.min(t, 1 - t) * 4 * 0.6; }
  }
  // 6. éperon d'où l'on saute vers les débris figés
  { const d = Math.hypot(Math.max(0, Math.abs(x - 180) - 6), Math.max(0, Math.abs(z + 30) - 6)); if (d < 16) h += (30 - h) * (1 - sstep(0, 16, d)); }
  // 7. sous la dalle de l'esplanade, le sol s'efface un peu pour ne pas la percer
  { const r = Math.hypot(x, z); if (r < 45) h -= 0.25 * sstep(45, 43.5, r); }
  return h;
}
/** Normale (unitaire, tableau [x, y, z] fourni). */
export function terrainNormal(x, z, out = [0, 1, 0], e = 0.75) {
  const nx = terrainHeight(x - e, z) - terrainHeight(x + e, z), nz = terrainHeight(x, z - e) - terrainHeight(x, z + e), l = 1 / Math.hypot(nx, 2 * e, nz);
  out[0] = nx * l; out[1] = 2 * e * l; out[2] = nz * l; return out;
}
