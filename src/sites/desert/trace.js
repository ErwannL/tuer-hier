// Tracé du Site 12 : données pures partagées par le précalcul du relief (tools/desert/cuire.mjs), le relief, la nature et le bâti.
// Mètres ; x = est, z = sud. Toute modification impose de relancer `node tools/desert/cuire.mjs && python3 tools/desert/cuire.py`.
/** Zones aplanies. c : cercle (r) ; b : boîte (hx, hz) ; f : raccord. */
export const PLATS = [
  { id: 'coeur', shape: 'c', x: 0, z: 0, y: 0, r: 45, f: 26 },
  { id: 'piste', shape: 'b', x: 0, z: -232, y: 0, hx: 15, hz: 120, f: 16 },
  { id: 'tarmac', shape: 'b', x: 152, z: -62, y: 0, hx: 40, hz: 66, f: 18 },
  { id: 'hangars', shape: 'b', x: 216, z: -62, y: 0, hx: 30, hz: 66, f: 14 },
  { id: 'cimetiere', shape: 'b', x: -214, z: -124, y: 1.5, hx: 56, hz: 40, f: 22 },
  { id: 'relais', shape: 'b', x: 254, z: 150, y: 2, hx: 25, hz: 24, f: 14 },
  { id: 'radar', shape: 'c', x: 160, z: -230, y: 24, r: 21, f: 6 },
  { id: 'forage', shape: 'b', x: -55, z: 296, y: 3, hx: 32, hz: 25, f: 18 },
  { id: 'tour', shape: 'b', x: 46, z: -150, y: 0, hx: 14, hz: 12, f: 12 },
];
/** Routes et pistes : [x, z, y?] ; y imposé seulement sur les rampes. w : largeur roulable ; sol : 'bitume' ou 'terre'. */
export const ROUTES = [
  { id: 'boucle', w: 8, sol: 'bitume', ferme: true, p: [[40, -174], [100, -160], [165, -160], [232, -152], [278, -112], [300, -40], [302, 30], [292, 100], [290, 165], [268, 232], [205, 284], [140, 308], [78, 310], [18, 284], [-46, 256], [-118, 258], [-190, 268], [-256, 246], [-293, 200], [-300, 150], [-296, 90], [-288, 20], [-290, -60], [-291, -140], [-262, -200], [-190, -216], [-110, -198], [-40, -180]] },
  { id: 'sud', w: 6.4, sol: 'bitume', p: [[70, 311], [52, 262], [44, 210], [40, 165], [36, 120], [24, 82], [10, 44]] },
  { id: 'est', w: 6.4, sol: 'bitume', p: [[122, -36], [92, -28], [62, -14], [42, -6]] },
  { id: 'taxi', w: 14, sol: 'bitume', p: [[0, -128], [50, -122], [92, -108], [128, -96]] },
  { id: 'relais', w: 4.6, sol: 'terre', p: [[240, 132], [196, 98], [150, 82], [104, 62], [64, 44], [36, 26]] },
  { id: 'ouest', w: 4.6, sol: 'terre', p: [[-160, -112], [-132, -92], [-96, -66], [-62, -36], [-40, -18]] },
  { id: 'lacet', w: 6, sol: 'terre', p: [[120, -162, 1], [150, -170, 3], [190, -178, 7.5], [210, -205, 12], [210, -238, 17], [192, -264, 21.5], [172, -262, 24], [160, -248, 24]] },
  { id: 'nord', w: 9, sol: 'bitume', p: [[0, -112], [0, -78], [0, -44]] },
  { id: 'canyon', w: 3, sol: 'terre', p: [[-68, 58], [-54, 44], [-38, 26]] },
];
/** Entailles à parois : [x, z, demi-largeur, fond]. */
export const ENTAILLES = [
  { id: 'canyon', p: [[-396, 150, 11, -18], [-345, 162, 12, -18], [-298, 158, 11, -18.5], [-240, 180, 13, -18], [-186, 190, 15, -17], [-134, 172, 12, -15.5], [-106, 136, 8, -14], [-108, 100, 10, -11.5], [-86, 72, 8, -6.5], [-64, 54, 6, -1.2], [-52, 43, 5, 0.4]] },
  { id: 'ravine', p: [[-134, 172, 9, -15.5], [-80, 158, 7.5, -13], [-20, 160, 8, -11.5], [40, 165, 7, -10], [96, 160, 6, -7], [138, 142, 5, -3.4], [160, 128, 4, 0.6]] },
];
/** Oued sec : chenal à berges douces, il tombe dans le canyon. */
export const OUED = { l: 6.5, prof: 3.4, p: [[-352, -372], [-318, -300], [-240, -262], [-176, -236], [-138, -186], [-128, -128], [-114, -82], [-98, -30], [-112, 30], [-108, 84], [-107, 112]] };
/** Buttes et mesas : r rayon, h hauteur au-dessus du sol. */
export const BUTTES = [
  { id: 'radar', x: 160, z: -230, r: 33, h: 24, y: 24 }, { id: 'jumelle', x: 128, z: 214, r: 19, h: 19 }, { id: 'jumelle2', x: 164, z: 232, r: 12, h: 13 },
  { id: 'ouest', x: -190, z: 44, r: 27, h: 21 }, { id: 'dent', x: 74, z: -84, r: 9, h: 9 }, { id: 'croc', x: -44, z: 112, r: 9.5, h: 11 }, { id: 'table', x: -228, z: 336, r: 26, h: 24 }, { id: 'garde', x: 232, z: 40, r: 15, h: 15 },
];
/** Falaise du pourtour : côté, plage couverte, ligne. Ailleurs : dunes et clôture minée. */
export const BORDS = { ligne: 370, O: [-150, 420], S: [-420, 128], E: [-196, 196] };
export const CHAMPS = [ // champs de dunes : centre, rayon, amplitude
  { x: 300, z: -330, r: 150, a: 6.5 }, { x: -300, z: -340, r: 170, a: 7.5 }, { x: 330, z: 330, r: 150, a: 7.5 }, { x: -200, z: -20, r: 60, a: 2 }, { x: 60, z: -350, r: 130, a: 4 }, { x: 175, z: 20, r: 52, a: 2.6 },
];
/** Côtés minés : la clôture court à e = MINES du centre, là où il n'y a pas de falaise. */
export const MINES = 383;

const clamp01 = t => t < 0 ? 0 : t > 1 ? 1 : t; export const ss = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Courbe de Catmull-Rom passant par les points, échantillonnée tous les `pas` mètres (toutes les composantes sont interpolées). */
export function courbe(p, pas = 2, ferme = false) {
  const n = p.length, at = i => ferme ? p[(i + n) % n] : p[Math.min(n - 1, Math.max(0, i))], out = [], D = p[0].length;
  for (let i = 0; i < (ferme ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), m = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / pas)); for (let j = 0; j < m; j++) { const t = j / m, q = []; for (let k = 0; k < D; k++) q.push(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); out.push(q); } }
  out.push([...(ferme ? p[0] : p[n - 1])]); return out;
}
/** Index de segments par case de 20 m : plus proche(x, z) -> { d, t (indice réel sur la courbe) }. */
export function index(P, portee = 40) {
  const C = 20, M = new Map(), k = (i, j) => i * 4096 + j, R = Math.ceil(portee / C); for (let s = 0; s < P.length - 1; s++) { const a = P[s], b = P[s + 1], i0 = Math.floor(Math.min(a[0], b[0]) / C) - R, i1 = Math.floor(Math.max(a[0], b[0]) / C) + R, j0 = Math.floor(Math.min(a[1], b[1]) / C) - R, j1 = Math.floor(Math.max(a[1], b[1]) / C) + R; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const q = k(i, j); let l = M.get(q); if (!l) M.set(q, l = []); l.push(s); } }
  const o = { d: 1e9, t: 0, c: 0 };
  return (x, z) => { o.d = 1e9; const l = M.get(k(Math.floor(x / C), Math.floor(z / C))); if (l) for (const s of l) { const a = P[s], b = P[s + 1], ux = b[0] - a[0], uz = b[1] - a[1], px = x - a[0], pz = z - a[1], t = clamp01((px * ux + pz * uz) / (ux * ux + uz * uz || 1)), d = Math.hypot(px - ux * t, pz - uz * t); if (d < o.d) { o.d = d; o.t = s + t; o.c = ux * pz - uz * px; } } return o; };
}
/** Distance signée au bord d'une zone plate (négative dedans). */
export const distPlat = (p, x, z) => { if (p.shape === 'c') return Math.hypot(x - p.x, z - p.z) - p.r; const dx = Math.abs(x - p.x) - p.hx, dz = Math.abs(z - p.z) - p.hz; return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz); };
