// Précalcul (node dev/world/bake.mjs) : érosion hydraulique des montagnes lointaines, normales et occlusion du relief.
// Sorties : public/assets/world/far.bin (Int16, décimètres, 512², ±1536 m) et /tmp/{near,far}.ppm, convertis en webp par bake.py.
import { terrainHeight as H, noise2, padDistance, edgeDistance, RING } from '../../src/world/heightmap.js';
import { PADS } from '../../src/world/layout.js';
import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('public/assets/world', { recursive: true });
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function field(n, half, f) { const a = new Float32Array(n * n), s = 2 * half / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = f((i + 0.5) * s - half, (j + 0.5) * s - half); return a; }
let rs = 12345; const rnd = () => { rs = rs + 0x6D2B79F5 | 0; let t = Math.imul(rs ^ rs >>> 15, 1 | rs); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** Érosion par gouttes. mask : liberté de creuser par cellule. */
function erode(h, n, drops, mask, cell) {
  const R = 2, br = []; let bw = 0; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const w = Math.max(0, R + 0.5 - Math.hypot(x, y)); if (w) { br.push([y * n + x, w]); bw += w; } } br.forEach(b => b[1] /= bw);
  for (let d = 0; d < drops; d++) {
    let x = 4 + rnd() * (n - 9), y = 4 + rnd() * (n - 9), dx = 0, dy = 0, sp = 1, wa = 1, sed = 0;
    for (let s = 0; s < 70; s++) {
      const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * n + i, a = h[k], b = h[k + 1], c = h[k + n], e = h[k + n + 1];
      const gx = ((b - a) * (1 - v) + (e - c) * v) / cell, gy = ((c - a) * (1 - u) + (e - b) * u) / cell, h0 = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + e * u * v;
      dx = dx * 0.1 - gx * 0.9; dy = dy * 0.1 - gy * 0.9; const l = Math.hypot(dx, dy); if (l < 1e-5) break; dx /= l; dy /= l; x += dx; y += dy;
      if (x < 4 || y < 4 || x > n - 5 || y > n - 5) break;
      const I = x | 0, J = y | 0, U = x - I, V = y - J, K = J * n + I, h1 = h[K] * (1 - U) * (1 - V) + h[K + 1] * U * (1 - V) + h[K + n] * (1 - U) * V + h[K + n + 1] * U * V, dh = (h1 - h0) / cell;
      const cap = Math.max(-dh, 0.015) * sp * wa * 2.6, m = mask[k];
      if (sed > cap || dh > 0) { const q = (dh > 0 ? Math.min(dh * cell, sed) : (sed - cap) * 0.25) ; sed -= q; const w = q * m; h[k] += w * (1 - u) * (1 - v); h[k + 1] += w * u * (1 - v); h[k + n] += w * (1 - u) * v; h[k + n + 1] += w * u * v; }
      else { const q = Math.min((cap - sed) * 0.32, -dh * cell); for (const [o, w] of br) h[k + o] -= q * w * m; sed += q; }
      sp = Math.sqrt(Math.max(0, sp * sp - dh * 5)); wa *= 0.975;
    }
  }
}
/** Occlusion par horizon : 12 directions. */
function occlusion(h, n, cell, reach) {
  const o = new Float32Array(n * n); const dirs = Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6), Math.sin(i * Math.PI / 6)]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; const h0 = h[j * n + i]; for (const [a, b] of dirs) { let m = 0; for (let r = 1.5; r < reach; r *= 1.55) { const x = Math.min(n - 1, Math.max(0, Math.round(i + a * r))), y = Math.min(n - 1, Math.max(0, Math.round(j + b * r))); const t = (h[y * n + x] - h0) / (r * cell); if (t > m) m = t; } s += 1 - m / Math.sqrt(1 + m * m); } o[j * n + i] = s / 12; }
  return o;
}
function ppm(name, h, n, cell, ao) {
  const b = Buffer.alloc(n * n * 3); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const g = (x, y) => h[Math.min(n - 1, Math.max(0, y)) * n + Math.min(n - 1, Math.max(0, x))]; const nx = g(i - 1, j) - g(i + 1, j), nz = g(i, j - 1) - g(i, j + 1), l = Math.hypot(nx, nz, 2 * cell), o = (j * n + i) * 3; b[o] = (nx / l * 0.5 + 0.5) * 255 + 0.5; b[o + 1] = (nz / l * 0.5 + 0.5) * 255 + 0.5; b[o + 2] = Math.min(255, ao[j * n + i] * 255); }
  writeFileSync(`/tmp/${name}.ppm`, Buffer.concat([Buffer.from(`P6\n${n} ${n}\n255\n`), b]));
}
let t = Date.now();
{ // proche : ±240 m, avec un micro-relief que la maille ne porte pas
  const n = 1024, c = 480 / n, h = field(n, 240, (x, z) => { let p = 1e9; for (const q of PADS) p = Math.min(p, padDistance(q, x, z)); const k = ss(0, 6, p); return H(x, z) + k * (noise2(x * 0.43, z * 0.43) * 0.34 + noise2(x * 0.95 + 9, z * 0.95) * 0.16); });
  // creuse de petites ravines dans les normales des pentes, sans toucher à la géométrie
  const m = field(n, 240, (x, z) => { let p = 1e9; for (const q of PADS) p = Math.min(p, padDistance(q, x, z)); return 0.16 * ss(1, 10, p) * ss(2, 7, H(x, z)); });
  erode(h, n, 260000, m, c); ppm('near', h, n, c, occlusion(h, n, c, 60)); console.log('proche', Date.now() - t); t = Date.now();
}
{ const n = 1024, c = 3, half = 1536, h = field(n, half, H), m = field(n, half, (x, z) => ss(RING + 46, RING + 130, edgeDistance(x, z)));
  erode(h, n, 420000, m, c); console.log('érosion', Date.now() - t);
  const o = new Int16Array(512 * 512); for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) { const k = 2 * j * n + 2 * i; o[j * 512 + i] = Math.round((h[k] + h[k + 1] + h[k + n] + h[k + n + 1]) * 2.5); }
  writeFileSync('public/assets/world/far.bin', Buffer.from(o.buffer)); ppm('far', h, n, c, occlusion(h, n, c, 90)); console.log('lointain', Date.now() - t); }
