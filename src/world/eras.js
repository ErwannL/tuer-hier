// Réglages d'ambiance des époques. ombre : flou du soleil, eclairs : orage (facultatifs). Couleurs en linéaire. fill : lumière d'appoint du ciel [r, v, b, intensité], pour garder les ombres lisibles. sun : azimut (rad, 0 = est, π/2 = sud) et hauteur (rad).
export const LOOK = {
  nuit: {
    sun: { az: -2.2, el: 0.72, color: [0.55, 0.72, 1.0], power: 3.3 }, env: 3.6, fill: [0.30, 0.40, 0.58, 0.7], snow: 0, wet: 1, ice: 0, wind: [7, 0, 3.4],
    fog: { color: [0.027, 0.039, 0.057], density: 0.0020, a: 0.005, k: 0.055, y: 4, glow: 0.05, glowColor: [0.35, 0.5, 0.8] },
    sky: { zenith: [0.010, 0.016, 0.034], horizon: [0.036, 0.052, 0.078], cover: 0.36, soft: 0.30, lit: [0.20, 0.27, 0.40], dark: [0.010, 0.014, 0.022], scale: 0.62, speed: 0.02, stars: 1, disc: [3.2, 3.6, 4.2], discSize: 0.9997, halo: 0.25, hdr: null },
    tint: { grass: [0.8, 0.95, 0.9], ground: [0.85, 0.9, 1], rock: [0.86, 0.94, 1.06], tree: [0.8, 0.95, 0.95] },
    weather: { kind: 'rain', count: 1 }, water: { deep: [0.006, 0.014, 0.02], rough: 1.3 }, mist: 0.24,
  },
  crepuscule: {
    sun: { az: 2.02, el: 0.2, color: [1.0, 0.47, 0.22], power: 5.6 }, env: 2.0, fill: [0.62, 0.66, 0.85, 0.75], snow: 0, wet: 0, ice: 0, wind: [2.4, 0, -1.2],
    fog: { color: [0.105, 0.062, 0.058], density: 0.0012, a: 0.006, k: 0.045, y: 6, glow: 0.8, glowColor: [1.0, 0.36, 0.11] },
    sky: { cirrus: 0.35, zenith: [0.12, 0.09, 0.14], horizon: [0.5, 0.2, 0.12], cover: 0.5, soft: 0.34, lit: [0.85, 0.17, 0.06], dark: [0.055, 0.024, 0.028], scale: 0.42, speed: 0.006, stars: 0, disc: [30, 9, 2.4], discSize: 0.99985, halo: 1.1, hdr: 'dusk', gain: [0.58, 0.34, 0.27], sunU: 0.665 },
    tint: { grass: [0.62, 0.74, 0.66], ground: [0.62, 0.74, 0.84], rock: [0.74, 0.86, 1.0], tree: [0.85, 0.75, 0.62] },
    weather: { kind: 'ash', count: 1 }, water: { deep: [0.02, 0.012, 0.014], rough: 0.7 }, mist: 0.22,
  },
  zenith: {
    sun: { az: 0.75, el: 1.02, color: [1.0, 0.955, 0.87], power: 7.2 }, env: 0.95, fill: [0.6, 0.75, 1.0, 0.2], snow: 0, wet: 0, ice: 0, wind: [2.6, 0, 1.4],
    fog: { color: [0.40, 0.55, 0.76], density: 0.00062, a: 0.0006, k: 0.02, y: 0, glow: 0.25, glowColor: [1.0, 0.92, 0.75] },
    sky: { cirrus: 0.55, zenith: [0.075, 0.205, 0.52], horizon: [0.47, 0.64, 0.86], cover: 0.60, soft: 0.17, lit: [1.75, 1.72, 1.66], dark: [0.27, 0.34, 0.47], scale: 0.5, speed: 0.006, stars: 0, disc: [90, 84, 70], discSize: 0.99988, halo: 0.75, hdr: null },
    tint: { grass: [0.58, 0.79, 0.62], ground: [1.1, 1.05, 1], rock: [1.08, 1.05, 1.0], tree: [1, 1, 1] },
    weather: { kind: 'dust', count: 0.35 }, water: { deep: [0.006, 0.026, 0.032], rough: 1.0 }, mist: 0,
  },
  neige: {
    sun: { az: 0.42, el: 0.27, color: [1.0, 0.66, 0.42], power: 5.2 }, env: 0.60, fill: [0.6, 0.72, 1.0, 0.2], snow: 1, wet: 0, ice: 1, wind: [3.6, 0, 1.6],
    fog: { color: [0.28, 0.37, 0.50], density: 0.0011, a: 0.004, k: 0.03, y: 10, glow: 0.6, glowColor: [0.95, 0.5, 0.27] },
    sky: { zenith: [0.26, 0.36, 0.52], horizon: [0.62, 0.66, 0.74], cover: 0.45, soft: 0.42, lit: [0.80, 0.58, 0.50], dark: [0.21, 0.265, 0.36], scale: 0.34, speed: 0.01, stars: 0, disc: [12, 8, 5], discSize: 0.9998, halo: 0.8, hdr: 'winter', gain: [0.62, 0.60, 0.68], sunU: 0.6025 },
    tint: { grass: [1, 0.92, 0.75], ground: [1, 1, 1], rock: [0.92, 0.96, 1.05], tree: [0.8, 0.9, 0.92] },
    weather: { kind: 'snow', count: 1 }, water: { deep: [0.012, 0.03, 0.045], rough: 0.35 }, mist: 0.15,
  },
  aube: {
    sun: { az: -0.5, el: 0.31, color: [1.0, 0.70, 0.36], power: 5.6 }, env: 1.05, fill: [0.55, 0.72, 1.0, 0.45], snow: 0, wet: 0.16, ice: 0, wind: [1.1, 0, 0.5],
    fog: { color: [0.46, 0.355, 0.235], density: 0.0013, a: 0.006, k: 0.062, y: 3, glow: 1.0, glowColor: [1.35, 0.82, 0.34] },
    sky: { cirrus: 0.5, zenith: [0.20, 0.33, 0.50], horizon: [0.92, 0.70, 0.42], cover: 0.62, soft: 0.34, lit: [1.75, 1.15, 0.66], dark: [0.36, 0.32, 0.35], scale: 0.3, speed: 0.004, stars: 0, disc: [60, 40, 18], discSize: 0.9998, halo: 1.6, hdr: null },
    tint: { grass: [0.85, 0.92, 0.66], ground: [1.08, 1, 0.9], rock: [1.05, 1.0, 0.93], tree: [1.0, 1.02, 0.85] },
    weather: { kind: 'dust', count: 1 }, water: { deep: [0.018, 0.034, 0.034], rough: 0.25 }, mist: 0.8,
  },
  // ---------- ville basse
  averse: {
    sun: { az: 0.9, el: 0.8, color: [0.55, 0.70, 1.0], power: 1.5 }, env: 3.0, fill: [0.34, 0.40, 0.56, 0.7], snow: 0, wet: 1, ice: 0, wind: [4.5, 0, 2.2], ombre: 2.4, eclairs: true,
    fog: { color: [0.040, 0.044, 0.056], density: 0.0026, a: 0.006, k: 0.05, y: 2, glow: 0.08, glowColor: [0.5, 0.5, 0.7] },
    sky: { zenith: [0.010, 0.014, 0.028], horizon: [0.060, 0.058, 0.070], cover: 0.22, soft: 0, lit: [0.17, 0.18, 0.24], dark: [0.014, 0.016, 0.024], scale: 0.55, speed: 0.016, stars: 0, disc: [0, 0, 0], discSize: 0.9997, halo: 0.2, hdr: 'averse', gain: [0.030, 0.034, 0.044], contraste: 1.5, derive: 0.0004, sunU: 0.467 },
    tint: { grass: [0.8, 0.95, 0.9], ground: [0.85, 0.9, 1], rock: [0.86, 0.94, 1.06], tree: [0.8, 0.95, 0.95] },
    weather: { kind: 'rain', count: 1 }, water: { deep: [0.006, 0.012, 0.018], rough: 1.2 }, mist: 0.3,
  },
  soir: {
    sun: { az: 2.5, el: 0.24, color: [1.0, 0.62, 0.30], power: 6.6 }, env: 1.35, fill: [0.55, 0.66, 0.95, 0.45], snow: 0, wet: 0.1, ice: 0, wind: [1.6, 0, 0.6], ombre: 1.9,
    fog: { color: [0.40, 0.35, 0.33], density: 0.00062, a: 0.002, k: 0.04, y: 2, glow: 0.6, glowColor: [1.15, 0.70, 0.36] },
    sky: { cirrus: 0.6, zenith: [0.13, 0.24, 0.46], horizon: [0.84, 0.60, 0.42], cover: 0.55, soft: 0.34, lit: [1.7, 0.95, 0.50], dark: [0.25, 0.21, 0.27], scale: 0.4, speed: 0.005, stars: 0, disc: [60, 34, 14], discSize: 0.9998, halo: 1.3, hdr: null },
    tint: { grass: [0.85, 0.88, 0.62], ground: [1.05, 1, 0.92], rock: [0.90, 0.96, 1.0], tree: [1.0, 0.98, 0.80] },
    weather: { kind: 'dust', count: 0.6 }, water: { deep: [0.016, 0.034, 0.040], rough: 0.4 }, mist: 0.15,
  },
  // ---------- Site 12
  sables: {
    sun: { az: 0.5, el: 1.12, color: [1.0, 0.95, 0.85], power: 8.2 }, env: 0.9, fill: [0.85, 0.80, 0.80, 0.22], snow: 0, wet: 0, ice: 0, wind: [2.2, 0, 0.8], ombre: 1.1,
    fog: { color: [0.62, 0.56, 0.48], density: 0.00055, a: 0.0008, k: 0.02, y: 0, glow: 0.3, glowColor: [1.0, 0.90, 0.70] },
    sky: { cirrus: 0.5, zenith: [0.070, 0.19, 0.48], horizon: [0.66, 0.68, 0.70], cover: 0.85, soft: 0.12, lit: [1.75, 1.70, 1.60], dark: [0.62, 0.62, 0.66], scale: 0.6, speed: 0.004, stars: 0, disc: [100, 92, 76], discSize: 0.99988, halo: 0.9, hdr: null },
    tint: { grass: [1.1, 0.95, 0.6], ground: [1.0, 0.97, 0.93], rock: [1.12, 1.10, 1.02], tree: [1.05, 0.95, 0.7] },
    weather: { kind: 'dust', count: 0.7 }, water: { deep: [0.02, 0.03, 0.03], rough: 0.4 }, mist: 0, mirage: 1, filets: 0.10, sable: [0.86, 0.70, 0.50], // sol brûlant qui renvoie le ciel, filets de sable
  },
  tempete: {
    sun: { az: 2.8, el: 0.22, color: [1.0, 0.50, 0.20], power: 3.4 }, env: 1.8, fill: [0.90, 0.60, 0.42, 0.7], snow: 0, wet: 0, ice: 0, wind: [11, 0, 3.5], ombre: 2.6,
    fog: { color: [0.36, 0.195, 0.095], density: 0.0075, a: 0.010, k: 0.03, y: 4, glow: 1.0, glowColor: [1.2, 0.52, 0.16] },
    sky: { zenith: [0.20, 0.12, 0.075], horizon: [0.44, 0.23, 0.11], cover: 0.18, soft: 0.45, lit: [0.52, 0.27, 0.12], dark: [0.19, 0.105, 0.058], voile: 2.4, scale: 0.3, speed: 0.05, stars: 0, disc: [14, 6, 2], discSize: 0.9997, halo: 1.4, hdr: null },
    tint: { grass: [1.0, 0.8, 0.5], ground: [0.76, 0.84, 0.94], rock: [0.92, 0.98, 1.0], tree: [0.95, 0.8, 0.6] },
    weather: { kind: 'dust', count: 1.6 }, water: { deep: [0.02, 0.02, 0.016], rough: 0.8 }, mist: 0, eclairs: true, houle: 0.75, filets: 0.75, sable: [0.42, 0.25, 0.125], // orage sec, visibilité par vagues, sable au ras du sol
  },
};
