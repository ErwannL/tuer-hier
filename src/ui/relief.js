// Calculs de la mini-carte, sans page ni image : essayés par relief.test.js.
/** Écart de hauteur (m) à partir duquel on dit « au-dessus » ou « en dessous ». */
const ETAGE = 2.6;
/** Teinte d'une case : claire quand c'est haut, sombre au pied d'un mur, un peu d'ombre venue du nord-ouest. H : N × N hauteurs, NaN hors du site. Rend un tableau RVBA. */
export function ombrer(H, n, pas = 2, eau = null) {
  const tri = Float32Array.from(H).filter(Number.isFinite).sort(), bas = tri[tri.length * .03 | 0] ?? 0, haut = Math.max(bas + 6, tri[tri.length * .985 | 0] ?? 1), out = new Uint8ClampedArray(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, y = H[k], o = k * 4; if (!Number.isFinite(y)) { out[o + 3] = 0; continue; }
    const v = (a, b) => { const q = H[Math.max(0, Math.min(n - 1, b)) * n + Math.max(0, Math.min(n - 1, a))]; return Number.isFinite(q) ? q : y; }, dx = v(i + 1, j) - v(i - 1, j), dz = v(i, j + 1) - v(i, j - 1);
    let L = 34 + 118 * Math.sqrt(Math.max(0, Math.min(1, (y - bas) / (haut - bas)))); L += Math.max(-26, Math.min(26, (dx + dz) / pas * -9)); const mur = Math.max(v(i + 1, j), v(i - 1, j), v(i, j + 1), v(i, j - 1)) - y; if (mur > 2.2) L *= .52; else if (y - Math.min(v(i + 1, j), v(i - 1, j), v(i, j + 1), v(i, j - 1)) > 2.2) L = Math.min(226, L + 34);
    const mouille = eau != null && y <= eau + .05; out[o] = mouille ? 26 : L * .95; out[o + 1] = mouille ? 48 : L; out[o + 2] = mouille ? 62 : L * 1.06; out[o + 3] = 255;
  }
  return out;
}
/** Ce que l'on dit de la hauteur d'un autre par rapport à la tienne : 1 au-dessus, -1 en dessous, 0 au même étage. */
export const etage = dy => dy > ETAGE ? 1 : dy < -ETAGE ? -1 : 0;

