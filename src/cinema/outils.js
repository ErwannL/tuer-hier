// Petits outils communs de la scène de fin : courbes, bruit, pistes d'images clés.
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Départ et arrêt d'un geste humain : accélération et freinage doux (minimum de secousse). */
export const geste = k => { k = clamp(k); return k * k * k * (k * (k * 6 - 15) + 10); };
/** Bruit lisse à une dimension, -1..1, déterministe. */
const h = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
export function bruit(t, g = 0) { const i = Math.floor(t), f = t - i, u = f * f * f * (f * (f * 6 - 15) + 10); return mix(h(i + g * 57), h(i + 1 + g * 57), u); }
export const fbm = (t, g = 0) => bruit(t, g) * .6 + bruit(t * 2.13, g + 7) * .28 + bruit(t * 4.7, g + 13) * .12;
/** Valeur d'une piste [[t, v, durée?], ...] à l'instant t. v : nombre ou tableau. Chaque clé est rejointe en `durée` secondes (0,8 par défaut) à partir de t. */
export function piste(K, t, out) {
  const tab = Array.isArray(K[0][1]); if (!tab) { let v = K[0][1]; for (let i = 1; i < K.length && K[i][0] < t; i++) v = mix(v, K[i][1], geste((t - K[i][0]) / (K[i][2] ?? .8))); return v; }
  const n = K[0][1].length; for (let j = 0; j < n; j++) out[j] = K[0][1][j]; for (let i = 1; i < K.length && K[i][0] < t; i++) { const k = geste((t - K[i][0]) / (K[i][2] ?? .8)); for (let j = 0; j < n; j++) out[j] = mix(out[j], K[i][1][j], k); } return out;
}
/** Dernière entrée commencée à l'instant t : [entrée, rang, temps écoulé]. */
export function encours(K, t) { let i = -1; while (i + 1 < K.length && K[i + 1][0] <= t) i++; return i; }
