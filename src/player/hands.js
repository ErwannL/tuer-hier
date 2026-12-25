// Mains gantées et manches. Les gants sont modelés par champ de distance (capsules fondues) puis maillés une fois au chargement (surface nets).
// Repère : celui de la poignée de l'arme, en mm ; x droite, y haut, f avant.
import * as THREE from 'three';
import { Kit } from './gunkit.js';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
function capsule(px, py, pz, a, b, ra, rb) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], x = px - a[0], y = py - a[1], z = pz - a[2], l = bx * bx + by * by + bz * bz, t = l > 0 ? Math.max(0, Math.min(1, (x * bx + y * by + z * bz) / l)) : 0, dx = x - bx * t, dy = y - by * t, dz = z - bz * t; ct = t; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t); }
let ct = 0; const gauss = x => Math.exp(-x * x);

/**
 * pose : { wrist, palm: point au creux de la paume, thumb: [4 points], fingers: [[MCP, PIP, DIP, bout] x4], trigger: bool }.
 * Renvoie la fonction de distance et de couleur.
 */
function field(pose, only) {
  const segs = []; const F = pose.fingers, Rf = [[11.2, 10.2, 9.1, 8], [11.6, 10.6, 9.4, 8.2], [11.2, 10.2, 9.1, 8], [10, 9, 8, 7.2]];
  const fingers = F.map((p, i) => ({ p, r: Rf[i], idx: i })).filter(o => only === undefined ? !(pose.trigger && o.idx === 0) : o.idx === only);
  const palm = only !== undefined ? [] : [...F.map((p, i) => [pose.wrist, p[0], i === 3 ? 17 : 19, i === 3 ? 12 : 13.5]), [pose.palm, pose.thumb[1], 15, 12.5], [pose.wrist, pose.palm, 20, 17], [F[0][0], F[3][0], 12.5, 11], [pose.thumb[0], F[0][0], 13, 11.5]];
  const T = only !== undefined ? null : pose.thumb, tr = [15, 12.6, 11, 9.2];
  const d = (x, y, z) => {
    let D = 1e3;
    for (const [a, b, ra, rb] of palm) D = smin(D, capsule(x, y, z, a, b, ra, rb), 13);
    let K = 1e3, mx = 0;
    for (const { p, r } of fingers) { // plis aux articulations, bague de couture sur chaque phalange
      let e = 1e3; for (let i = 0; i < 3; i++) { let c = capsule(x, y, z, p[i], p[i + 1], r[i], r[i + 1]); if (i > 0) c += .55 * gauss((ct - .06) * 16); if (i < 2) c += .45 * gauss((ct - .93) * 14); c -= .5 * Math.sin(ct * 21 + i) * Math.max(0, 1 - Math.abs(ct - (i ? .12 : .9)) * 5); e = smin(e, c, 2.5); } K = Math.min(K, e);
    }
    D = smin(D, K, 7);
    if (T) { let e = 1e3; for (let i = 0; i < 3; i++) { let c = capsule(x, y, z, T[i], T[i + 1], tr[i], tr[i + 1]); if (i) c += .6 * gauss((ct - .05) * 14); c -= .5 * Math.sin(ct * 19) * Math.max(0, 1 - Math.abs(ct - .1) * 5); e = smin(e, c, i === 0 ? 8 : 2.5); } D = smin(D, e, 9); }
    return D;
  };
  return { d, fingers, palm };
}

/** Surface nets sur une boîte, avec saut des blocs vides. cell en mm. Renvoie une géométrie en mètres. */
function mesh(fn, min, max, cell, paint) {
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / cell) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz).fill(9), B = 5, id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = fn(min[0] + (i + B / 2) * cell, min[1] + (j + B / 2) * cell, min[2] + (k + B / 2) * cell), full = Math.abs(c) < B * cell * .95 + 2; for (let c2 = k; c2 < Math.min(nz, k + B); c2++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) D[id(a, b, c2)] = full ? fn(min[0] + a * cell, min[1] + b * cell, min[2] + c2 * cell) : c;
  }
  const P = [], I = [], at = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, sx = 0, sy = 0, sz = 0, c = 0; const v = []; for (let q = 0; q < 8; q++) { const e = D[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(e); if (e < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    for (let a = 0; a < 8; a++) for (let ax = 1; ax < 8; ax <<= 1) { if (a & ax) continue; const b = a | ax; if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); sx += (a & 1) + (ax === 1 ? t : 0); sy += (a >> 1 & 1) + (ax === 2 ? t : 0); sz += (a >> 2) + (ax === 4 ? t : 0); c++; }
    at[id(i, j, k)] = P.length / 3; P.push(min[0] + (i + sx / c) * cell, min[1] + (j + sy / c) * cell, min[2] + (k + sz / c) * cell);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = D[id(i, j, k)] < 0; const q = (b, w, x, y, z) => { if (a === b || w < 0 || x < 0 || y < 0 || z < 0) return; a ? I.push(w, x, y, w, y, z) : I.push(w, y, x, w, z, y); };
    q(D[id(i + 1, j, k)] < 0, at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)]); q(D[id(i, j + 1, k)] < 0, at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)]); q(D[id(i, j, k + 1)] < 0, at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)]);
  }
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
const mirror = p => ({ ...p, wrist: mx(p.wrist), palm: mx(p.palm), thumb: p.thumb.map(mx), fingers: p.fingers.map(f => f.map(mx)) }), mx = a => [-a[0], a[1], a[2]];
const POSES = { grip: GRIP, fist: FIST, under: UNDER, cup: CUP, fistL: mirror(FIST) };

/** Repères tirés d'une pose. */
function frame(pose) {
  const M = new THREE.Vector3(), W = new THREE.Vector3(...pose.wrist); for (const f of pose.fingers) M.add(new THREE.Vector3(...f[0])); M.multiplyScalar(.25);
  const axis = M.clone().sub(W).normalize(), across = new THREE.Vector3(...pose.fingers[0][0]).sub(new THREE.Vector3(...pose.fingers[3][0])).normalize();
  const back = new THREE.Vector3().crossVectors(axis, across).normalize(), toPip = new THREE.Vector3(...pose.fingers[1][2]).sub(new THREE.Vector3(...pose.fingers[1][0])); if (back.dot(toPip) > 0) back.negate(); if (pose.back) back.set(...pose.back).normalize(); // dos de la main : à l'opposé du pli des doigts
  return { M, W, axis, back, cuff: W.clone().addScaledVector(axis, -26) };
}
/** Maille une pose (hors ligne : dev/player/bake.mjs, ou en secours si le fichier manque). Renvoie { hand, index? }. */
export function sculpt(pose, cell) {
  const { W, axis, back, cuff } = frame(pose), all = [pose.wrist, pose.palm, ...pose.thumb, ...pose.fingers.flat()], out = {};
  const bounds = l => { const a = [1e3, 1e3, 1e3], b = [-1e3, -1e3, -1e3]; for (const p of l) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i] - 33); b[i] = Math.max(b[i], p[i] + 33); } return [a, b]; };
  const paint = (x, y, z, a, b, c) => { const k = -(a * back.x + b * back.y + c * back.z), u = (x - W.x) * axis.x + (y - W.y) * axis.y + (z - W.z) * axis.z, seam = Math.exp(-(((k - .3) / .05) ** 2)); return [0, u < 2 ? 1 : k > .3 ? 1 : seam * .6, 1 - seam * .55]; };
  const { d } = field(pose), w = cuff.toArray(), w2 = W.toArray(), fn = (x, y, z) => { let e = smin(d(x, y, z), capsule(x, y, z, w2, w, 25, 27), 14); const u = (x - W.x) * axis.x + (y - W.y) * axis.y + (z - W.z) * axis.z; e += 1.3 * gauss((u - 5) / 1.5); if (u < 3) e += .8 * Math.sin(u * 1.55) * Math.min(1, (3 - u) / 4); return Math.max(e, -u - 34); };
  { const [a, b] = bounds([...all, w]); out.hand = mesh(fn, a, b, cell, paint); }
  if (pose.trigger) { const f = field(pose, 0), p = pose.fingers[0], [a, b] = bounds(p); out.index = mesh(f.d, a, b, cell, paint); out.index.translate(-p[0][0] * .001, -p[0][1] * .001, p[0][2] * .001); }
  return out;
}

/** Assemble un gant : mailles, coques rigides, repères du poignet. */
function glove(mats, pose, geos) {
  const G = new THREE.Group(), { M, W, axis, back, cuff } = frame(pose);
  const add = (g, mat, to = G) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; to.add(m); return m; };
  add(geos.hand, mats.gant); if (geos.index) { const p = pose.fingers[0], root = new THREE.Group(); root.position.set(p[0][0] * .001, p[0][1] * .001, -p[0][2] * .001); add(geos.index, mats.gant, root); G.add(root); G.userData.index = root; }
  // Coques : une plaque sur chaque articulation, une sur le dos de la main, une sangle au poignet
  const K = new Kit(mats), mm = new THREE.Matrix4(), cv = a => new THREE.Vector3(a.x, a.y, -a.z);
  const put = (pos, dir, up, fn) => { const z = cv(dir).normalize().negate(), y = cv(up); y.addScaledVector(z, -y.dot(z)).normalize(); mm.makeBasis(new THREE.Vector3().crossVectors(y, z), y, z).setPosition(cv(pos)); const old = K.xf; K.xf = mm.clone(); fn(); K.xf = old; };
  const v = a => new THREE.Vector3(...a), pad = (w, l, h) => { K.loft(mats.coque, [{ f: 0, y: 0, a: l, b: w }, { f: 0, y: h * .55, a: l * .97, b: w * .97 }, { f: 0, y: h * .9, a: l * .86, b: w * .84 }, { f: 0, y: h, a: l * .6, b: w * .55 }], { p: 3.2, seg: 24, sub: 2 }); };
  pose.fingers.forEach((p, i) => { const r = [11.2, 11.6, 11.2, 10][i], dir = v(p[1]).sub(v(p[0])), A = v(p[0]).addScaledVector(back, r + 1.2); if (!(pose.trigger && i === 0)) put(A.addScaledVector(dir.clone().normalize(), 2), dir.clone().addScaledVector(axis, 20), back, () => pad(8.6, 11, 5.2)); if (!(pose.trigger && i === 0)) { const c = v(p[0]).lerp(v(p[1]), .58), n = back.clone().addScaledVector(dir.clone().normalize(), -back.dot(dir.clone().normalize())).normalize(); put(c.addScaledVector(n, r - .6), dir, n, () => pad(5.6, 9, 3)); } });
  put(W.clone().lerp(M, .55).addScaledVector(back, 17.5), axis, back, () => { pad(19, 21, 5.4); pad(12, 13, 7); });
  const G2 = K.build(); G.add(G2); G.userData.wrist = cuff.clone().multiplyScalar(.001).setZ(-cuff.z * .001); G.userData.axis = new THREE.Vector3(axis.x, axis.y, -axis.z); G.userData.back = new THREE.Vector3(back.x, back.y, -back.z);
  return G;
}

/** Avant-bras : du poignet (origine) vers le coude (+z). Manche plissée, revers, sangle ; bracelet du temps à gauche. */
function forearm(mats, left) {
  const K = new Kit(mats), L = 470, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const seg = 56, ring = 96, P = [], W = [], I = []; // manche : cylindre à plis
  for (let i = 0; i <= ring; i++) for (let j = 0; j < seg; j++) {
    const u = i / ring, t = j / seg * Math.PI * 2, s = u * L; let r = 33 + 15 * sm(.035, .42, u) + 9 * u; const fold = Math.max(0, 1 - Math.abs(u - .14) * 4.5) * .9 + .55;
    r += fold * (1.7 * Math.sin(s * (.15 + .03 * Math.sin(t + 2)) + 2.6 * Math.sin(t + 1) + Math.cos(t * 3 + s * .03)) * (.55 + .45 * Math.sin(t * 2 + s * .021)) + 1.3 * Math.sin(s * .33 + t * 2 + 2.6 * Math.sin(t + s * .025)) * (.5 + .5 * Math.sin(t - s * .04)) + .9 * Math.sin(t * 5 + s * .07 + 1.5 * Math.sin(s * .05))); if (u < .025) r = 31 + 3 * Math.sin(u / .025 * Math.PI); if (s > 14 && s < 17) r -= 2;
    P.push(Math.cos(t) * r, Math.sin(t) * r * .92, -s); W.push(0, .55 + .45 * 1, s < 15 ? .9 : 0);
  }
  for (let i = 0; i < ring; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; I.push(a, a + seg, b, b, a + seg, b + seg); }
  const g = new THREE.BufferGeometry(); for (let i = 2; i < P.length; i += 3) P[i] = -P[i]; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('wo', new THREE.Float32BufferAttribute(W, 3)); for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); g.computeVertexNormals(); K.add(mats.manche, g.toNonIndexed());
  K.lathe(mats.trou, [[29, -3], [0, -3]], { seg: 24 });
  // sangle et boucle
  K.at([0, 0, -44], [0, 0, 0], () => { K.lathe(mats.coque, [[36, -8], [40.5, -8], [41.5, -7], [41.5, 7], [40.5, 8], [36, 8]], { seg: 48 }); K.box(mats.polymere, [-12, 12], [38, 45], [-10, 10], 1.5); K.box(mats.acier, [-8, 8], [44, 46.5], [-3, 3], .6); });
  const G = K.build(); let screen = null;
  if (left) { // bracelet : chrono de la boucle, bleu glace (couleur du temps)
    const B = new Kit(mats); B.at([0, 0, -82], [0, 0, 0], () => { B.lathe(mats.gomme, [[40, -13], [45, -13], [46.5, -11.5], [46.5, 11.5], [45, 13], [40, 13]], { seg: 48 }); B.plate(mats.anodise, [[-30, -19], [30, -19], [30, 19], [-30, 19]], 11, { axis: 'y', x: 48, r: 5, c: 1.4, cs: 2 }); for (const x of [-15, 15]) for (const f of [-26, 26]) B.screw(x, 53.6, f, 'y', 1, 1.8); B.box(mats.noirci, [19, 22.5], [46, 51], [-10, -2], .8); B.box(mats.noirci, [19, 22.5], [46, 51], [2, 10], .8); }); G.add(B.build());
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const pl = new THREE.PlaneGeometry(.044, .026); pl.rotateX(-Math.PI / 2); pl.rotateY(Math.PI / 2); pl.translate(0, .0540, .082); screen = { canvas: c, tex: t, mesh: new THREE.Mesh(pl, new THREE.MeshBasicMaterial({ map: t, toneMapped: true })) }; screen.mesh.frustumCulled = false; G.add(screen.mesh);
  }
  G.userData.screen = screen; return G;
}

// ---- Fichier cuit : en-tête JSON puis positions Int16 (1/16 mm), normales Int8, wo Uint8, indices ----
export function packGloves(cell) {
  const head = [], parts = []; let off = 0; const put = a => { const o = off, b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); parts.push(b); off += b.length; const pad = -off & 3; if (pad) { parts.push(new Uint8Array(pad)); off += pad; } return o; };
  for (const k in POSES) { const s = sculpt(POSES[k], cell); for (const n in s) { const g = s[n], p = g.attributes.position.array, i = g.index.array, big = p.length / 3 > 65535; head.push({ k, n, v: p.length / 3, i: i.length, big, p: put(Int16Array.from(p, x => Math.round(x * 16000))), o: put(Int8Array.from(g.attributes.normal.array, x => Math.round(x * 127))), w: put(Uint8Array.from(g.attributes.wo.array, x => Math.round(Math.min(1, Math.max(0, x)) * 255))), x: put(big ? Uint32Array.from(i) : Uint16Array.from(i)) }); } }
  let j = JSON.stringify(head); while ((j.length + 4) & 3) j += ' '; const out = new Uint8Array(4 + j.length + off); new DataView(out.buffer).setUint32(0, j.length, true); out.set(new TextEncoder().encode(j), 4); let o = 4 + j.length; for (const b of parts) { out.set(b, o); o += b.length; } return out;
}
function unpackGloves(buf) {
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n, out = {};
  for (const h of head) { const g = new THREE.BufferGeometry(), at = (T, o, c) => new T(buf, base + o, c); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(at(Int16Array, h.p, h.v * 3), x => x / 16000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(at(Int8Array, h.o, h.v * 3), x => x / 127), 3)); g.setAttribute('wo', new THREE.BufferAttribute(Float32Array.from(at(Uint8Array, h.w, h.v * 3), x => x / 255), 3)); g.setIndex(new THREE.BufferAttribute(at(h.big ? Uint32Array : Uint16Array, h.x, h.i), 1)); (out[h.k] ??= {})[h.n] = g; }
  return out;
}
/** Charge les gants cuits et monte les bras. */
export async function createHands(ctx, mats) {
  const url = 'assets/player/gants.bin'; let geos = {}; ctx.loader?.itemStart?.(url); try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); geos = unpackGloves(await r.arrayBuffer()); } catch (e) { console.warn('gants : fichier absent, modelage sur place', e.message); } ctx.loader?.itemEnd?.(url);
  const o = {}; for (const k in POSES) o[k] = glove(mats, POSES[k], geos[k] ?? sculpt(POSES[k], 3.2)); return { ...o, armR: forearm(mats, false), armL: forearm(mats, true) };
}
