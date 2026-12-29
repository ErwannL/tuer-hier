// Mains gantées et manches. Les gants sont modelés par champ de distance (capsules fondues) puis maillés une fois au chargement (surface nets).
// Repère : celui de la poignée de l'arme, en mm ; x droite, y haut, f avant.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, matKeys } from './gunkit.js';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
function capsule(px, py, pz, a, b, ra, rb) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], x = px - a[0], y = py - a[1], z = pz - a[2], l = bx * bx + by * by + bz * bz, t = l > 0 ? Math.max(0, Math.min(1, (x * bx + y * by + z * bz) / l)) : 0, dx = x - bx * t, dy = y - by * t, dz = z - bz * t; ct = t; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t); }
let ct = 0; const gauss = x => Math.exp(-x * x);
const hac = (i, j, k) => { let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function bruit(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w); const f = (a, b) => hac(i, j + a, k + b) * (1 - u) + hac(i + 1, j + a, k + b) * u; return (f(0, 0) * (1 - v) + f(1, 0) * v) * (1 - w) + (f(0, 1) * (1 - v) + f(1, 1) * v) * w; }
/** Plis de cuir : crêtes d'un bruit lent, 0 à 1 au creux. */
function pliures(x, y, z) { const a = 1 - Math.abs(2 * bruit(x * .085 + 7, y * .085, z * .055 + 3) - 1), b = 1 - Math.abs(2 * bruit(x * .16, y * .16 + 5, z * .12) - 1); return a ** 7 + .5 * b ** 6; }

/** Bosse au dos de chaque articulation : [x, y, z, axe du doigt, rayon]. */
function bosses(p, r) { return [1, 2].map(i => { const u = [0, 1, 2].map(k => p[i][k] - p[i - 1][k]), v = [0, 1, 2].map(k => p[i + 1][k] - p[i][k]), lu = Math.hypot(...u), lv = Math.hypot(...v), n = [0, 1, 2].map(k => u[k] / lu - v[k] / lv), l = Math.hypot(...n) || 1, a = [0, 1, 2].map(k => u[k] / lu + v[k] / lv), la = Math.hypot(...a) || 1; return [...[0, 1, 2].map(k => p[i][k] + n[k] / l * 2.2), ...a.map(q => q / la), r[i] * .93]; }); }
/**
 * pose : { wrist, palm: point au creux de la paume, thumb: [4 points], fingers: [[MCP, PIP, DIP, bout] x4], trigger: bool }.
 * Renvoie la fonction de distance et de couleur.
 */
function field(pose, only) {
  const segs = []; const F = pose.fingers, Rf = [[11.2, 10.2, 9.1, 8], [11.6, 10.6, 9.4, 8.2], [11.2, 10.2, 9.1, 8], [10, 9, 8, 7.2]];
  const fingers = F.map((p, i) => ({ p, r: Rf[i], idx: i, h: bosses(p, Rf[i]) })).filter(o => only === undefined ? !(pose.trigger && o.idx === 0) : o.idx === only);
  const palm = only !== undefined ? [] : [...F.map((p, i) => [pose.wrist, p[0], i === 3 ? 17 : 19, i === 3 ? 12 : 13.5]), [pose.palm, pose.thumb[1], 15, 12.5], [pose.wrist, pose.palm, 20, 17], [F[0][0], F[3][0], 12.5, 11], [pose.thumb[0], F[0][0], 13, 11.5]];
  const T = only !== undefined ? null : pose.thumb, tr = [15, 12.6, 11, 9.2], souple = only !== undefined ? [[pose.fingers[only][1], 11]] : [[pose.wrist, 30], [pose.thumb[0], 24], [pose.thumb[1], 15], [pose.thumb[2], 9], ...pose.fingers.map(f => [f[0], 13])];
  const mou = (x, y, z) => { let w = 0; for (const [c, q] of souple) w = Math.max(w, gauss(Math.hypot(x - c[0], y - c[1], z - c[2]) / q)); return w; };
  const d = (x, y, z) => {
    let D = 1e3;
    for (const [a, b, ra, rb] of palm) D = smin(D, capsule(x, y, z, a, b, ra, rb), 13);
    let K = 1e3, mx = 0;
    for (const { p, r, h } of fingers) { // phalanges creusées, articulations saillantes côté dos, plis, pulpe
      let e = 1e3; for (let i = 0; i < 3; i++) { let c = capsule(x, y, z, p[i], p[i + 1], r[i], r[i + 1]); c += .9 * gauss((ct - .5) * 3.2) * (i < 2 ? 1 : 0); if (i > 0) c += .7 * gauss((ct - .03) * 15); if (i < 2) c += .55 * gauss((ct - .97) * 14); if (i === 2) c -= .7 * gauss((ct - .62) * 3.5); e = smin(e, c, 3); }
      for (const o of h) { const u = (x - o[0]) * o[3] + (y - o[1]) * o[4] + (z - o[2]) * o[5], q = Math.hypot(x - o[0], y - o[1], z - o[2]); e = smin(e, q - o[6] - .45 * Math.sin(u * 1.5), 4); }
      K = Math.min(K, e);
    }
    D = smin(D, K, 7);
    if (T) { let e = 1e3; for (let i = 0; i < 3; i++) { let c = capsule(x, y, z, T[i], T[i + 1], tr[i], tr[i + 1]); if (i) c += .8 * gauss((ct - .04) * 13); if (i === 1) c += .8 * gauss((ct - .5) * 3); if (i === 2) c -= .8 * gauss((ct - .6) * 3.5); e = smin(e, c, i === 0 ? 8 : 3); } D = smin(D, e, 9); }
    if (D < 8 && D > -8) D += (.3 + .7 * mou(x, y, z)) * 1.3 * pliures(x, y, z); // le cuir casse au poignet, à la fourche du pouce, à la racine des doigts
    return D;
  };
  return { d, mou, fingers, palm };
}

/** Surface nets sur une boîte, avec saut des blocs vides. cell en mm. Renvoie une géométrie en mètres. */
function mesh(fn, min, max, cell, paint, allege = null) {
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / cell) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz).fill(9), B = 5, id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = fn(min[0] + (i + B / 2) * cell, min[1] + (j + B / 2) * cell, min[2] + (k + B / 2) * cell), full = Math.abs(c) < B * cell * .95 + 2; for (let c2 = k; c2 < Math.min(nz, k + B); c2++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) D[id(a, b, c2)] = full ? fn(min[0] + a * cell, min[1] + b * cell, min[2] + c2 * cell) : c;
  }
  let P = [], I = []; const at = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, sx = 0, sy = 0, sz = 0, c = 0; const v = []; for (let q = 0; q < 8; q++) { const e = D[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(e); if (e < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    for (let a = 0; a < 8; a++) for (let ax = 1; ax < 8; ax <<= 1) { if (a & ax) continue; const b = a | ax; if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); sx += (a & 1) + (ax === 1 ? t : 0); sy += (a >> 1 & 1) + (ax === 2 ? t : 0); sz += (a >> 2) + (ax === 4 ? t : 0); c++; }
    at[id(i, j, k)] = P.length / 3; P.push(min[0] + (i + sx / c) * cell, min[1] + (j + sy / c) * cell, min[2] + (k + sz / c) * cell);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = D[id(i, j, k)] < 0; const q = (b, w, x, y, z) => { if (a === b || w < 0 || x < 0 || y < 0 || z < 0) return; a ? I.push(w, x, y, w, y, z) : I.push(w, y, x, w, z, y); };
    q(D[id(i + 1, j, k)] < 0, at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)]); q(D[id(i, j + 1, k)] < 0, at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)]); q(D[id(i, j, k + 1)] < 0, at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)]);
  }
  if (allege) [P, I] = allege(P, I);
  const c = P.length / 3, N = new Float32Array(c * 3), W = new Float32Array(c * 3), Q = new Float32Array(c * 3), e = .5;
  for (let i = 0; i < c; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let a = fn(x + e, y, z) - fn(x - e, y, z), b = fn(x, y + e, z) - fn(x, y - e, z), d = fn(x, y, z + e) - fn(x, y, z - e); const l = Math.hypot(a, b, d) || 1; a /= l; b /= l; d /= l;
    let ao = 0; for (const [h, w] of [[3, .3], [7, .35], [14, .35]]) ao += w * Math.min(1, Math.max(0, fn(x + a * h, y + b * h, z + d * h) / h)); N[i * 3] = a; N[i * 3 + 1] = b; N[i * 3 + 2] = -d; W[i * 3 + 1] = .3 + .7 * ao; const p = paint?.(x, y, z, a, b, d); if (p) { W[i * 3] = p[0]; W[i * 3 + 2] = p[1]; W[i * 3 + 1] *= p[2] ?? 1; } Q[i * 3] = x * .001; Q[i * 3 + 1] = y * .001; Q[i * 3 + 2] = -z * .001;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Q, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('wo', new THREE.BufferAttribute(W, 3));
  { const i = I[0] * 3, j = I[1] * 3, k = I[2] * 3, A = new THREE.Vector3().fromArray(Q, i), b2 = new THREE.Vector3().fromArray(Q, j).sub(A), c2 = new THREE.Vector3().fromArray(Q, k).sub(A); if (b2.cross(c2).dot(new THREE.Vector3().fromArray(N, i)) < 0) for (let t = 0; t < I.length; t += 3) { const u = I[t]; I[t] = I[t + 1]; I[t + 1] = u; } }
  g.setIndex(I); return g;
}

// ---- Poses ----
const GRIP = { // main droite sur poignée pistolet, index sur la détente
  trigger: true, wrist: [15, -50, -112], palm: [13, -46, -66], thumb: [[11, -32, -84], [-7, -7, -64], [-21, 3, -34], [-23, 4, -4]],
  fingers: [[[25, -14, -34], [26, -9, 6], [18, -11, 30], [5, -12, 41]], [[27, -35, -38], [22, -38, 2], [-4, -40, 9], [-23, -41, -8]], [[26, -55, -44], [21, -58, -5], [-4, -60, 2], [-22, -61, -15]], [[22, -73, -50], [18, -77, -14], [-4, -79, -7], [-20, -79, -22]]],
};
const FIST = { ...GRIP, trigger: false, fingers: [[[25, -14, -32], [22, -17, 7], [-4, -19, 14], [-23, -21, -4]], ...GRIP.fingers.slice(1)], thumb: [[11, -30, -84], [-8, -5, -62], [-24, -6, -30], [-24, -16, -2]] };
const UNDER = { // main gauche sous le garde-main (origine : axe du canon)
  back: [-.45, -.89, 0], wrist: [-50, -60, -84], palm: [-20, -44, -30], thumb: [[-24, -40, -44], [-36, -18, -10], [-34, 4, 18], [-27, 15, 42]],
  fingers: [[[-12, -35, 32], [19, -36, 42], [33, -15, 43], [30, 7, 41]], [[-10, -37, 10], [23, -39, 17], [36, -17, 18], [32, 7, 17]], [[-10, -37, -11], [22, -38, -7], [35, -17, -6], [32, 5, -6]], [[-12, -34, -31], [17, -34, -29], [32, -16, -28], [30, 1, -27]]],
};
const CUP = { // main gauche en appui sur la main droite (pistolet)
  wrist: [-45, -62, -88], palm: [-36, -44, -40], thumb: [[-32, -36, -52], [-37, -10, -22], [-32, 3, 10], [-27, 7, 36]],
  fingers: [[[-34, -22, 8], [-14, -28, 47], [16, -30, 50], [36, -30, 32]], [[-35, -43, 2], [-13, -49, 41], [16, -51, 45], [37, -50, 27]], [[-33, -63, -6], [-11, -69, 33], [15, -70, 37], [34, -67, 19]], [[-29, -80, -14], [-9, -86, 24], [14, -87, 27], [31, -84, 10]]],
};
const OUVERTE = { // main gauche détendue, paume vers la droite et le haut : trajets, tape sous le chargeur, appui au mur
  back: [-.45, -.89, 0], wrist: [-50, -60, -84], palm: [-22, -46, -30], thumb: [[-26, -42, -46], [-42, -20, -18], [-46, 0, 8], [-43, 15, 28]],
  fingers: [[[-12, -36, 32], [7, -38, 66], [20, -31, 87], [30, -21, 102]], [[-9, -39, 10], [14, -42, 45], [28, -36, 69], [38, -25, 85]], [[-9, -40, -11], [15, -43, 20], [29, -36, 44], [39, -25, 60]], [[-12, -38, -31], [10, -40, -8], [23, -33, 11], [32, -23, 24]]],
};
const PINCE = { // main gauche par-dessus une pièce (culasse, levier) : origine 18 mm sous le creux de la main
  back: [-.2, .97, 0], wrist: [-80, 12, -40], palm: [-38, 21, -14], thumb: [[-44, 14, -34], [-34, 0, -10], [-29, -8, 12], [-24, -12, 30]],
  fingers: [[[-7, 29, 25], [22, 27, 31], [28, 6, 31], [23, -9, 28]], [[-9, 31, 4], [22, 30, 9], [29, 7, 9], [23, -10, 8]], [[-11, 30, -16], [18, 28, -13], [26, 7, -12], [21, -9, -11]], [[-14, 26, -34], [11, 24, -33], [20, 7, -32], [17, -6, -30]]],
};
const mirror = p => ({ ...p, wrist: mx(p.wrist), palm: mx(p.palm), thumb: p.thumb.map(mx), fingers: p.fingers.map(f => f.map(mx)) }), mx = a => [-a[0], a[1], a[2]];
const POSES = { grip: GRIP, fist: FIST, under: UNDER, cup: CUP, fistL: mirror(FIST), ouverte: OUVERTE, pince: PINCE };

/** Repères tirés d'une pose. */
function frame(pose) {
  const M = new THREE.Vector3(), W = new THREE.Vector3(...pose.wrist); for (const f of pose.fingers) M.add(new THREE.Vector3(...f[0])); M.multiplyScalar(.25);
  const axis = M.clone().sub(W).normalize(), across = new THREE.Vector3(...pose.fingers[0][0]).sub(new THREE.Vector3(...pose.fingers[3][0])).normalize();
  const back = new THREE.Vector3().crossVectors(axis, across).normalize(), toPip = new THREE.Vector3(...pose.fingers[1][2]).sub(new THREE.Vector3(...pose.fingers[1][0])); if (back.dot(toPip) > 0) back.negate(); if (pose.back) back.set(...pose.back).normalize(); // dos de la main : à l'opposé du pli des doigts
  return { M, W, axis, back, cuff: W.clone().addScaledVector(axis, -26) };
}
/** Maille une pose (hors ligne : dev/player/bake.mjs, ou en secours si le fichier manque). Renvoie { hand, index? }. */
export function sculpt(pose, cell, allege) {
  const { W, axis, back, cuff } = frame(pose), all = [pose.wrist, pose.palm, ...pose.thumb, ...pose.fingers.flat()], out = {};
  const bounds = l => { const a = [1e3, 1e3, 1e3], b = [-1e3, -1e3, -1e3]; for (const p of l) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i] - 33); b[i] = Math.max(b[i], p[i] + 33); } return [a, b]; };
  let lisse, mou; const paint = (x, y, z, a, b, c) => { const h = 5, f = lisse; let gx = f(x + h, y, z) - f(x - h, y, z), gy = f(x, y + h, z) - f(x, y - h, z), gz = f(x, y, z + h) - f(x, y, z - h); const l = Math.hypot(gx, gy, gz) || 1, k = (gx * back.x + gy * back.y + gz * back.z) / l, u = (x - W.x) * axis.x + (y - W.y) * axis.y + (z - W.z) * axis.z; return [mou(x, y, z), Math.max(0, Math.min(1, Math.max(.5 + (k - .12) * .8, .5 + (1 - u) / 16))), 1 - .22 * Math.min(1, pliures(x, y, z))]; };
  const { d, mou: m0 } = field(pose); lisse = d; mou = m0; const w = cuff.toArray(), w2 = W.toArray(), fn = (x, y, z) => { let e = smin(d(x, y, z), capsule(x, y, z, w2, w, 25, 27), 14); const u = (x - W.x) * axis.x + (y - W.y) * axis.y + (z - W.z) * axis.z; e += 1.3 * gauss((u - 5) / 1.5); if (u < 3) e += .8 * Math.sin(u * 1.55) * Math.min(1, (3 - u) / 4); return Math.max(e, -u - 34); };
  { const [a, b] = bounds([...all, w]); out.hand = mesh(fn, a, b, cell, paint, allege); }
  if (pose.trigger) { const f = field(pose, 0); lisse = f.d; mou = f.mou; const p = pose.fingers[0], [a, b] = bounds(p); out.index = mesh(f.d, a, b, cell, paint, allege); out.index.translate(-p[0][0] * .001, -p[0][1] * .001, p[0][2] * .001); }
  return out;
}

const CLES = matKeys(), ATTR = ['position', 'normal', 'wo', 'mi'];
/** Donne une matière à une maille, et la rend mergeable. */
function matiere(g, mi) { g.setAttribute('mi', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(mi), 1)); for (const k of Object.keys(g.attributes)) if (!ATTR.includes(k)) g.deleteAttribute(k); return g; }
/** Gant complet en un maillage (deux avec l'index mobile) : peau, coques des articulations, sangle du poignet. */
function gant(pose, cell, allege) {
  const geos = sculpt(pose, cell, allege), { M, W, axis, back } = frame(pose), K = new Kit(CLES), KI = new Kit(CLES), mm = new THREE.Matrix4(), cv = a => new THREE.Vector3(a.x, a.y, -a.z), v = a => new THREE.Vector3(...a);
  const put = (k, pos, dir, up, fn) => { const z = cv(dir).normalize().negate(), y = cv(up); y.addScaledVector(z, -y.dot(z)).normalize(); mm.makeBasis(new THREE.Vector3().crossVectors(y, z), y, z).setPosition(cv(pos)); k.xf = mm.clone(); fn(); k.xf = null; };
  const pad = (k, mat, w, l, h, p = 3.4) => k.loft(mat, [{ f: 0, y: -2, a: l, b: w }, { f: 0, y: h * .5, a: l * .98, b: w * .97 }, { f: 0, y: h * .86, a: l * .88, b: w * .84 }, { f: 0, y: h, a: l * .66, b: w * .58 }], { p, seg: 24, sub: 2 });
  pose.fingers.forEach((p, i) => {
    const mob = pose.trigger && i === 0, k = mob ? KI : K, r = [11.2, 11.6, 11.2, 10][i], dir = v(p[1]).sub(v(p[0])).normalize(), dos = d => back.clone().addScaledVector(d, -back.dot(d)).normalize();
    if (!mob) put(k, v(p[0]).addScaledVector(back, r - .4).addScaledVector(dir, 2), dir.clone().addScaledVector(axis, .7), back, () => { pad(k, CLES.coque, 9.6, 13, 5.6); pad(k, CLES.gomme, 6, 8.5, 7); });
    const n = dos(dir); put(k, v(p[0]).lerp(v(p[1]), .56).addScaledVector(n, r - 1.5), dir, n, () => { pad(k, CLES.coque, 6.6, 9.5, 3.4); for (const f of [-4, 0, 4]) k.box(CLES.gomme, [-4.6, 4.6], [2.6, 4], [f - 1, f + 1], .4); });
    const d2 = v(p[2]).sub(v(p[1])).normalize(), n2 = v(p[1]).multiplyScalar(2).sub(v(p[0])).sub(v(p[2])).normalize(), m2 = n2.addScaledVector(d2, -n2.dot(d2)).normalize(); put(k, v(p[1]).lerp(v(p[2]), .54).addScaledVector(m2, r - 2.4), d2, m2, () => pad(k, CLES.coque, 5.4, 6.4, 2.8));
  });
  for (const [i, w, l] of [[1, 6.6, 8.5], [2, 5.6, 7]]) { // renforts du pouce, côté dos
    const a = v(pose.thumb[i]), b = v(pose.thumb[i + 1]), dir = b.clone().sub(a).normalize(), m = a.clone().lerp(b, .54), n = m.clone().sub(M).addScaledVector(back, 14); n.addScaledVector(dir, -n.dot(dir)).normalize();
    put(K, m.addScaledVector(n, [0, 11.8, 10.1][i] - 1.9), dir, n, () => { pad(K, CLES.gomme, w, l, 2.7); for (let f = -1; f <= 1; f++) K.box(CLES.trou, [-w * .6, w * .6], [2.5, 2.75], [f * l * .36 - .35, f * l * .36 + .35], 0); }); }
  put(K, W.clone().lerp(M, .52).addScaledVector(back, 16.5), axis, back, () => { pad(K, CLES.coque, 20, 19, 5.2, 4); pad(K, CLES.gomme, 14, 12, 6.4, 4); K.box(CLES.coque, [-9, 9], [6, 7.4], [-2.6, 2.6], .6); });
  put(K, W.clone().addScaledVector(axis, -11), axis, back, () => { K.lathe(CLES.sangle, [[25.6, -9], [30.2, -9], [30.9, -8.2], [30.9, -6.6], [30.5, -6.1], [30.5, 6.1], [30.9, 6.6], [30.9, 8.2], [30.2, 9], [25.6, 9]], { seg: 48 }); K.plate(CLES.gomme, [[-7.6, -13, 2.5], [7.6, -13, 2.5], [7.6, 9, 5], [-7.6, 9, 5]], 3.4, { axis: 'y', x: 31.4, c: .8 }); for (let i = 0; i < 4; i++) K.box(CLES.coque, [-9 + i * 3.6, -7.4 + i * 3.6], [32.8, 33.7], [-5.5, 5.5], .3); });
  const fini = (g, k, dx) => { const l = [matiere(g, CLES.gant.mi)]; for (const [mat, list] of k.by) for (const q of list) { q.scale(.001, .001, .001); if (dx) q.translate(...dx); l.push(mergeVertices(matiere(q, mat.mi), 1e-5)); } return mergeGeometries(l); };
  const out = { hand: fini(geos.hand, K) }; if (geos.index) { const p = pose.fingers[0][0]; out.index = fini(geos.index, KI, [-p[0] * .001, -p[1] * .001, p[2] * .001]); } return out;
}
/** Monte un gant cuit et pose les repères du poignet lus par viewmodel.js. */
function glove(mats, pose, geos) {
  const G = new THREE.Group(), { axis, back, cuff } = frame(pose), add = (g, to) => { const m = new THREE.Mesh(g, mats.bras); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; to.add(m); };
  add(geos.hand, G); if (geos.index) { const p = pose.fingers[0], root = new THREE.Group(); root.position.set(p[0][0] * .001, p[0][1] * .001, -p[0][2] * .001); add(geos.index, root); G.add(root); G.userData.index = root; }
  G.userData.wrist = cuff.clone().multiplyScalar(.001).setZ(-cuff.z * .001); G.userData.axis = new THREE.Vector3(axis.x, axis.y, -axis.z); G.userData.back = new THREE.Vector3(back.x, back.y, -back.z);
  return G;
}

/** Avant-bras : du poignet (origine) vers le coude (+z). Plis de la manche simulés dans Blender (tools/blender/joueur/manche.py) ; bracelet du temps à gauche. */
const TOURS = 96, RANGS = 168, HAUT = 26;
function forearm(mats, left, plis) {
  const K = new Kit(mats), L = 470, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const seg = TOURS, ring = 150, P = [], W = [], I = [], Q = [], lu = (i, j) => plis[Math.max(0, Math.min(RANGS - 1, i)) * TOURS + (j + TOURS) % TOURS] / 255 * HAUT;
  const haut = (s, j) => { if (!plis) return 6; const q = s / L * (RANGS - 1), i = Math.floor(q), f = q - i; j = left ? j : TOURS - 1 - j; return lu(i, j) * (1 - f) + lu(i + 1, j) * f; };
  for (let i = 0; i <= ring; i++) for (let j = 0; j < seg; j++) {
    const s = (i / ring) ** 1.25 * L, u = s / L, t = j / seg * Math.PI * 2, bras = 27 + 13 * sm(.05, .42, u) + 7 * u, h = haut(s, j), k = sm(20, 44, s), libre = bras + .5 + h * 1.35, col = 33 + (s < 3 ? s * .7 : 2.1) - (s > 24 ? 2 : 0) + .25 * Math.sin(t * 7);
    const r = col * (1 - k) + libre * k; let c = 0; for (const [a, b] of [[7, 0], [-7, 0], [0, 4], [0, -4]]) c += haut(Math.max(0, Math.min(L, s + a)), j + b) - h; Q.push(k * Math.max(-.6, Math.min(1.1, c * .14))); // creux : plus bas que ses voisins
    P.push(Math.cos(t) * r, Math.sin(t) * r * .95, s); W.push(0, s > 24 && s < 32 ? .6 : 1, 1 - sm(24, 27, s));
  }
  for (let n = 0; n < 3; n++) for (const pas of [1, seg]) { const o = Q.slice(); for (let i = 0; i <= ring; i++) for (let j = 0; j < seg; j++) { const q = i * seg + j, a = pas === 1 ? i * seg + (j + seg - 1) % seg : Math.max(j, q - seg), b = pas === 1 ? i * seg + (j + 1) % seg : Math.min(ring * seg + j, q + seg); Q[q] = o[q] * .5 + (o[a] + o[b]) * .25; } } // lissé sur ses voisins : l'ombre d'un pli est douce, sans dents
  for (let q = 0; q < Q.length; q++) { W[q * 3] = Math.max(0, Math.min(.8, -Q[q] * 1.1 - .06)); W[q * 3 + 1] *= Math.min(1, 1 - Math.min(.62, Q[q] * .8)); }
  for (let i = 0; i < ring; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('wo', new THREE.Float32BufferAttribute(W, 3)); g.setIndex(I); g.computeVertexNormals(); K.add(mats.manche, g.toNonIndexed()); K.lathe(mats.trou, [[31, -4], [0, -4]], { seg: 20 });
  K.at([0, 0, -15], [0, 0, 0], () => { K.plate(mats.sangle, [[-9, -26, 2], [9, -26, 2], [9, 14, 5], [-9, 14, 5]], 3, { axis: 'y', x: 34, c: .8 }); K.plate(mats.gomme, [[-7, 4, 2], [7, 4, 2], [7, 12, 4], [-7, 12, 4]], 1.6, { axis: 'y', x: 35.8, c: .4 }); }); // patte
  let screen = null;
  if (left) { // bracelet : chrono de la boucle, bleu glace (couleur du temps)
    K.at([0, 0, -82], [0, 0, 0], () => { K.lathe(mats.sangle, [[38, -11], [42.4, -11], [43.4, -10], [43.4, 10], [42.4, 11], [38, 11]], { seg: 36 }); K.plate(mats.coque, [[-28, -18.5], [28, -18.5], [28, 18.5], [-28, 18.5]], 9, { axis: 'y', x: 45, r: 6, c: 1.8, cs: 2 }); K.plate(mats.acier, [[-24.4, -15.4], [24.4, -15.4], [24.4, 15.4], [-24.4, 15.4]], 1.2, { axis: 'y', x: 49.4, r: 3, c: .5 }); for (const x of [-15, 15]) for (const f of [-25.6, 25.6]) K.screw(x, 49.3, f, 'y', 1, 1.5); for (const f of [-7, 7]) K.box(mats.acier, [18, 20.6], [43, 47], [f - 4, f + 4], .8); });
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const pl = new THREE.PlaneGeometry(.044, .026); pl.rotateX(-Math.PI / 2); pl.rotateY(Math.PI / 2); pl.translate(0, .0502, .082); screen = { canvas: c, tex: t, mesh: new THREE.Mesh(pl, new THREE.MeshBasicMaterial({ map: t, toneMapped: true })) }; screen.mesh.frustumCulled = false;
  }
  const G = K.build('bras', ''); if (screen) G.add(screen.mesh); G.userData.screen = screen; return G;
}

// ---- Fichier cuit : en-tête JSON puis positions Int16 (1/16 mm), normales Int8, wo et matière Uint8, indices ----
export function packGloves(cell, allege) {
  const head = [], parts = []; let off = 0; const put = a => { const o = off, b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); parts.push(b); off += b.length; const pad = -off & 3; if (pad) { parts.push(new Uint8Array(pad)); off += pad; } return o; };
  for (const k in POSES) { const s = gant(POSES[k], cell, allege); for (const n in s) { const g = s[n], p = g.attributes.position.array, i = g.index.array, big = p.length / 3 > 65535; head.push({ k, n, v: p.length / 3, i: i.length, big, p: put(Int16Array.from(p, x => Math.round(x * 16000))), o: put(Int8Array.from(g.attributes.normal.array, x => Math.round(x * 127))), w: put(Uint8Array.from(g.attributes.wo.array, x => Math.round(Math.min(1, Math.max(0, x)) * 255))), m: put(Uint8Array.from(g.attributes.mi.array)), x: put(big ? Uint32Array.from(i) : Uint16Array.from(i)) }); } }
  let j = JSON.stringify(head); while ((j.length + 4) & 3) j += ' '; const out = new Uint8Array(4 + j.length + off); new DataView(out.buffer).setUint32(0, j.length, true); out.set(new TextEncoder().encode(j), 4); let o = 4 + j.length; for (const b of parts) { out.set(b, o); o += b.length; } return out;
}
function unpackGloves(buf) {
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n, out = {};
  for (const h of head) { const g = new THREE.BufferGeometry(), at = (T, o, c) => new T(buf, base + o, c); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(at(Int16Array, h.p, h.v * 3), x => x / 16000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(at(Int8Array, h.o, h.v * 3), x => x / 127), 3)); g.setAttribute('wo', new THREE.BufferAttribute(Float32Array.from(at(Uint8Array, h.w, h.v * 3), x => x / 255), 3)); g.setAttribute('mi', new THREE.BufferAttribute(Float32Array.from(at(Uint8Array, h.m, h.v)), 1)); g.setIndex(new THREE.BufferAttribute(at(h.big ? Uint32Array : Uint16Array, h.x, h.i), 1)); (out[h.k] ??= {})[h.n] = g; }
  return out;
}
/** Charge les gants cuits et monte les bras. */
export async function createHands(ctx, mats) {
  const url = 'assets/player/gants.bin'; let geos = {}; ctx.loader?.itemStart?.(url); try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); geos = unpackGloves(await r.arrayBuffer()); } catch (e) { console.warn('gants : fichier absent, modelage sur place', e.message); } ctx.loader?.itemEnd?.(url);
  let plis = null; const u2 = 'assets/player/manche.bin'; ctx.loader?.itemStart?.(u2); try { const r = await fetch(u2); if (r.ok) plis = new Uint8Array(await r.arrayBuffer()); if (plis?.length !== TOURS * RANGS) plis = null; } catch { /* manche lisse */ } ctx.loader?.itemEnd?.(u2);
  const o = {}; for (const k in POSES) o[k] = glove(mats, POSES[k], geos[k] ?? gant(POSES[k], 4)); return { ...o, armR: forearm(mats, false, plis), armL: forearm(mats, true, plis) };
}
