// Voitures du décor, tirées des modèles des engins qu'on conduit : berline, break et fourgonnette garés en ville, épaves du désert.
import { modele, mouler, rond, decoupe, arrondi, boudin, feu, tourne, lerp, clamp, bruit } from './atelier.js';
import * as THREE from 'three';
import { rng } from '../builder.js';
import { brut } from '../../vehicles/moules.js';
import { TRAITS } from '../../vehicles/livree.js';

const NOIR = [.03, .03, .032], sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/** Demi-largeur de la tôle d'un modèle au point (z, y), avant vers +z. */
const profils = {};
function flanc(type, z, y) {
  const L = profils[type] ??= (() => { const T = brut(type); if (!T) return []; const g = T.lods[1][0], P = g.attributes.position.array, A = g.attributes.aFam.array, I = g.index.array, O = []; for (let j = 0; j < I.length; j += 3) { const t = [I[j], I[j + 1], I[j + 2]]; if (A[t[0] * 4] === 0 && t.every(i => P[i * 3] < -.45)) O.push(t.map(i => [-P[i * 3 + 2], P[i * 3 + 1], -P[i * 3]])); } return O; })();
  let x = 0; for (const [a, b, c] of L) { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue; const u = ((b[1] - c[1]) * (z - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (z - c[0]) + (a[0] - c[0]) * (y - c[1])) / d, w = 1 - u - v; if (u > -.01 && v > -.01 && w > -.01) x = Math.max(x, u * a[2] + v * b[2] + w * c[2]); } return x;
}
/** Jours des portières : filets sombres au ras de la tôle. */
function jours(k, type, garde = () => true) {
  for (const P of TRAITS[type].cote) for (let i = 1; i < P.length; i++) { const [za, ya] = P[i - 1], [zb, yb] = P[i], n = Math.max(1, Math.round(Math.hypot(zb - za, yb - ya) / .08)), l = Math.hypot(zb - za, yb - ya), dz = -(yb - ya) / l * .0042, dy = (zb - za) / l * .0042; let av = null;
    for (let j = 0; j <= n; j++) { const z = -lerp(za, zb, j / n), y = lerp(ya, yb, j / n), x = flanc(type, z, y); if (!x || !garde(z, y)) { av = null; continue; } if (av) for (const s of [-1, 1]) { const f = (p, e) => [s * (p[0] + .003), p[1] + e * dy, p[2] - e * dz], q = [f(av, -1), f(av, 1), f([x, y, z], 1), f([x, y, z], -1)], [A, B, , D] = q, nx = (B[1] - A[1]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[1] - A[1]); if (nx * s < 0) q.reverse(); k.quad('gomme', ...q, { col: NOIR }); } av = [x, y, z]; } }
}
/** Chiffres d'une plaque, face +z. */
const plaque = (k, x, y, z, n, h, ry = 0, col = [.05, .05, .05]) => k.at(x, y, z, ry, () => String(n).split('').forEach((c, i, L) => c !== ' ' && k.decal('n' + c, (i - (L.length - 1) / 2) * h * .68, 0, 0, 180, h * .66, h, { off: .008, col })));
/** Ce que personne ne voit d'une voiture garée : dessous, intérieur des roues. */
const cache = (f, x, y, z, s) => f === 15 || f === 13 || s > 0 && s < 5 ? false : undefined;
/** Roue de tourisme : flanc bombé, jante emboutie à ouïes, enjoliveur chromé. Côté vu : s. Origine au moyeu. */
function roue(k, r, w, s, jante = [.52, .52, .5], n = 22) {
  k.at(0, 0, 0, s * Math.PI / 2, () => { const o = { axe: 'z', net: 1 }; tourne(k, 'gomme', [[r * .985, -w * .42], [r, w * .1], [r * .95, w * .45], [r * .67, w * .44]], n, { ...o, col: [.075, .073, .07] });
    tourne(k, 'laque', [[r * .68, w * .41], [r * .64, w * .45], [r * .58, w * .2], [r * .31, w * .30]], n, { ...o, col: jante }); tourne(k, 'chrome', [[r * .34, w * .32], [r * .31, w * .42], [0, w * .53]], 12, { ...o, col: [.8, .8, .79] });
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.quad('gomme', ...[[-.03, .47], [.03, .47], [.034, .55], [-.034, .55]].map(([u, v]) => { const c = Math.cos(a), q = Math.sin(a), X = u * r * 1.5, Y = v * r; return [X * c - Y * q, X * q + Y * c, w * .222]; }), { col: NOIR }); } });
}
const quatre = k => { for (const s of [-1, 1]) for (const z of [1.38, -1.32]) k.at(s * .76, .325, z, 0, () => roue(k, .325, .19, s)); };

const E0 = .93;
const formes = [
  k => { modele(k, 'berline', { teintes: k.teintes, fam: cache }); jours(k, 'berline'); quatre(k); },
  k => { // break : pavillon prolongé, hayon, troisième vitre latérale
    quatre(k);     modele(k, 'berline', { teintes: k.teintes, fam: (f, x, y, z, s) => [6, 7].includes(f) && z < -1.25 || (f === 2 || f === 3) && y > .75 && z < -.6 ? false : cache(f, x, y, z, s), f: p => { const w = sm(.80, .87, p.y), z = p.z; if (w > 0 && z < -.3) { const t = clamp((p.y - .86) / .52), zb = lerp(-1.66, -1.0, t), zn = lerp(-2.2, -1.93, t); p.z = lerp(z, z > zb ? lerp(-.3, zn, (z + .3) / (zb + .3)) : lerp(zn, -2.27, clamp((z - zb) / (-2.27 - zb))), w); if (t > .8) p.y += .025 * sm(-.3, -1.4, z); } } });
    jours(k, 'berline', (z, y) => y < .84); const C = arrondi([[-.62, .955, .03], [.0, .955, .03], [-.10, 1.285, .05], [-.50, 1.285, .06]], .04, 3); for (const s of [-1, 1]) { const f = (u, v, w) => [s * (lerp(.735, .60, (v - .9) / .42) - .05 * clamp((-.12 - u) / .5) + w), v, -1.4 + u]; decoupe(k, 'window', C, [], .008, { f, dos: 0, b: 0, inv: s < 0 ? 0 : 1, col: [1, 1, 1, .05], uv: p => [.1 + (p[2] + 2) * .2, .4 + p[1] * .1] }); boudin(k, 'gomme', C.map(p => f(p[0], p[1], .006)), .009, 4, { ferme: true, col: NOIR }); }
    for (const s of [-1, 1]) boudin(k, 'chrome', [[s * .47, 1.435, -.35], [s * .475, 1.47, -.5], [s * .48, 1.475, -1.7], [s * .475, 1.44, -1.84]], .011, 4, { col: [.75, .75, .74] });
  },
  k => { // fourgonnette : caisse tôlée derrière la cabine
    const W = .745, H = 1.87, Z0 = -2.2, Z1 = -.30, B = .80; quatre(k); modele(k, 'berline', { teintes: k.teintes, fam: (f, x, y, z, s) => (y > .86 && z < (f === 2 || f === 3 ? 0 : -.6) && f !== 4 && f !== 5) || [6, 7].includes(f) && z < -.5 ? false : cache(f, x, y, z, s) }); jours(k, 'berline', (z, y) => y < .86 && z > -.45);
    const col = k.teintes[0]; rond(k, 'laque', 0, B, (Z0 + Z1) / 2, W * 2, H - B, Z1 - Z0, .09, { n: 2, col }); for (let i = 0; i < 5; i++) rond(k, 'laque', -.5 + i * .25, H - .012, (Z0 + Z1) / 2, .07, .026, Z1 - Z0 - .24, .012, { col }); for (const s of [-1, 1]) { for (const y of [.93, 1.72]) rond(k, 'laque', s * (W + .002), y, (Z0 + Z1) / 2, .02, .035, Z1 - Z0 - .2, .009, { col }); boudin(k, 'laque', [[s * .66, H - .03, Z0 + .1], [s * .66, H - .03, Z1 - .08]], .013, 5, { col }); }
    k.at(0, 0, Z0 - .004, Math.PI, () => { k.box('gomme', 0, .88, .002, .007, .92, .006, { col: NOIR }); for (const s of [-1, 1]) { k.box('gomme', s * .66, .88, .002, .006, .92, .006, { col: NOIR }); decoupe(k, 'window', arrondi([[s * .33 - .2, 1.34], [s * .33 + .2, 1.34], [s * .33 + .2, 1.68], [s * .33 - .2, 1.68]], .05, 3), [], .008, { b: 0, dos: 0, col: [1, 1, 1, .05], uv: p => [.1 + p[0] * .2, .4 + p[1] * .1], f: (x, y, z) => [x, y, z + .004] }); boudin(k, 'gomme', arrondi([[s * .33 - .2, 1.34], [s * .33 + .2, 1.34], [s * .33 + .2, 1.68], [s * .33 - .2, 1.68]], .05, 3).map(p => [p[0], p[1], .01]), .010, 4, { ferme: true, col: NOIR }); for (const y of [1.0, 1.72]) rond(k, 'laque', s * .69, y, .012, .05, .09, .03, .01, { col }); } k.box('chrome', .05, 1.12, .02, .03, .13, .03, { c: .01, col: [.75, .75, .74] }); }); for (const s of [-1, 1]) feu(k, s * .69, 1.79, Z0 - .002, .05, .07, [.42, .02, .015], { ry: Math.PI, n: 2 });
  },
];
/** Sabot jaune d'immobilisation, posé sur la roue (moyeu à l'origine du repère, côté vu : s). Règle du jeu : sabot ou bâche = on ne conduit pas ; feux qui clignotent = on conduit. */
export function sabot(k, x, y, z, s, r = .3) {
  const J = [.95, .62, .03], N = [.05, .05, .05];
  k.at(x, y, z, s * Math.PI / 2, () => { k.lathe('paint', 0, 0, [[0, .165], [r * .5, .165], [r * .62, .15], [r * .62, .118], [0, .118]], 20, { col: J, axe: 'z' }); });
  k.at(x + s * .14, y, z, 0, () => { for (const a of [.5, 2.64]) { const c = Math.cos(a), q = Math.sin(a); k.tube('paint', [[0, 0, 0], [s * .012, q * r * .6, c * r * .6], [0, q * r * 1.16, c * r * 1.16]], .026, 6, { col: J }); k.tube('paint', [[s * .01, q * r * 1.14, c * r * 1.14], [-s * .24, q * r * 1.14, c * r * 1.14]], .026, 6, { col: J }); }
    k.tube('paint', [[0, 0, 0], [s * .012, -r * .5, 0], [0, -r * .96, 0]], .026, 6, { col: J }); k.tube('paint', [[0, -r * .96, 0], [-s * .24, -r * .96, 0]], .022, 6, { col: J }); k.box('paint', s * .035, -r * .34, 0, .035, .07, .055, { col: N }); });
}
/** Voiture garée. genre 0 berline, 1 break, 2 fourgonnette ; repère : sol à y = 0, avant vers +z. */
export function garee(k, col, genre = 0, o = {}) {
  mouler(k, `garee${genre}:${col}`, K => { K.teintes = [col, col]; K.at(0, 0, 0, 0, () => { K.M.scale({ x: E0, y: E0, z: E0 }); formes[genre](K); const n = 4100 + Math.round((col[0] * 71 + col[1] * 37 + genre * 13) * 97) % 5000; plaque(K, 0, .37, 2.345, n + ' 75', .075); plaque(K, 0, .632, -2.306, n + ' 75', .075, Math.PI); }); }, { ao: 0, sale: .42, haut: 1.35 });
  if (!o.libre) for (const s of [-1, 1]) sabot(k, s * .76 * E0, .325 * E0, 1.38 * E0, s, .325 * E0);
  if (o.feux) for (const s of [-1, 1]) for (const x of [.455, .625]) k.at(s * x * E0, .56 * E0, 2.255 * E0, 0, () => k.lathe('lamp', 0, 0, [[.07, 0], [.04, .012], [0, .014]], 12, { col: [1, .85, .55, 1] }), Math.PI / 2);
}
/** Rouille à bords francs : éclats irréguliers posés au milieu des faces de tôle, plus nombreux en bas et sur le dessus. */
function cloques(k, n, taille) {
  const B = [...k.buckets.values()].find(b => b.mat === 'laque'); if (!B) return; const P = B.p.out, N = B.n.out, I = B.i.out, r = rng(77), T = I.length / 3, v = [0, 1, 2].map(() => new THREE.Vector3()), a = new THREE.Vector3(), b = new THREE.Vector3(), f = new THREE.Vector3(), L = [];
  for (let j = 0, m = 0; j < n * 60 && m < n; j++) { const q = (r() * T | 0) * 3; for (let e = 0; e < 3; e++) v[e].fromArray(P, I[q + e] * 3); a.subVectors(v[1], v[0]); b.subVectors(v[2], v[0]); f.crossVectors(a, b); const s = f.length(); if (s < .004 || r() > s * 14) continue; f.multiplyScalar(1 / s); const i0 = I[q] * 3; if (f.x * N[i0] + f.y * N[i0 + 1] + f.z * N[i0 + 2] < 100 || f.y < -.3) continue; /* face plate seulement : l'éclat y colle */
    const y = (v[0].y + v[1].y + v[2].y) / 3; if (y > .75 && f.y < .5 && r() < .55) continue; const l = Math.max(a.length(), b.length(), b.sub(a).length()), R = s / l * .5; if (R < .012) continue; a.normalize(); L.push([v[0].clone().add(v[1]).add(v[2]).divideScalar(3).addScaledVector(f, .0016), f.clone(), a.clone(), Math.min(.085, R * (1.0 + r())) * taille]); m++; }
  const inv = k.M.clone().invert(); for (const [p, n, u, R] of L) { p.applyMatrix4(inv); /* les sommets lus sont déjà placés */ const w = new THREE.Vector3().crossVectors(n, u), g = .62 + .5 * r(), S = R * (.22 + .78 * r() ** 2.2), tache = (x, y, s, m) => { const B = k.bucket('rust'), V = []; for (let i = 0; i < m; i++) { const A = i / m * 6.2832, q = s * (.45 + .55 * r()) * (i & 1 ? 1 : .72), X = x + Math.cos(A) * q, Y = y + Math.sin(A) * q * .7; V.push(k.vert(B, p.x + u.x * X + w.x * Y, p.y + u.y * X + w.y * Y, p.z + u.z * X + w.z * Y, n.x, n.y, n.z, [1.05 * g, .72 * g, .55 * g], .85 + .3 * r())); } const c = k.vert(B, p.x + u.x * x + w.x * y, p.y + u.y * x + w.y * y, p.z + u.z * x + w.z * y, n.x, n.y, n.z, [.8 * g, .52 * g, .4 * g]); for (let i = 0; i < m; i++) k.tri(B, c, V[i], V[(i + 1) % m]); };
    tache(0, 0, S, 11); for (let i = 0, m = 2 + r() * 3; i < m; i++) { const A = r() * 6.2832, d = S * (.8 + r() * 1.3); tache(Math.cos(A) * d, Math.sin(A) * d * .7, S * (.07 + .22 * r() * r()), 5); } }
}
/** Voiture abandonnée au désert. o : { col, van, casse } ; roues : [gardée ?] × 4 (gauche avant, gauche arrière, droite avant, droite arrière). */
export function abandonnee(k, o, roues) {
  const col = o.col || [.40, .20, .12], t = o.van ? '4x4' : 'berline', X = o.casse === 1, e = o.van ? .93 : .95; const R = [2, 4, 1, 3]; // os : 1, 3 côté gauche du modèle, avant vers -z, donc à droite ici
  mouler(k, `abandon${t}${X}${roues.map(Number).join('')}:${col}`, K => K.at(0, 0, 0, 0, () => { K.M.scale({ x: e, y: e, z: e });
    const q = X ? p => { const c = sm(1.0, 1.4, p.y); p.y -= c * .07 * sm(-1.5, .2, p.z) + .02 * bruit(p.x * 3, p.y * 3 + 5, p.z * 3) * sm(.5, .9, p.y); p.x += (bruit(p.x * 2 + 9, p.y * 3, p.z * 2.4) - .5) * .05 * sm(.3, .5, p.y); if (p.z > 1.9) p.z -= .09 * bruit(p.x * 2.4, p.y * 3, 4) * (p.x > -.2 ? 1 : .2); } : null;
    modele(K, t, { teintes: [col, col.map(v => v * .8)], f: q ? p => p.y > .33 && q(p) : null, fam: (f, x, y, z, s) => { if (s > 0 && s < 5) return roues[R.indexOf(s)] ? undefined : f === 5 && Math.abs(x) < .72 ? ['steel', [.42, .3, .22]] : false; if (f === 15 && y < .3) return false; if (X) { if (f === 19) return z > .3 || x > .3 || z < -1 ? false : undefined; if (f === 9 && x > 0) return ['dark', [.5, .5, .5]]; if (f === 2) return ['steel', [.7, .62, .55]]; if (f === 6 || f === 7) return ['sack', [.34, .22, .14]]; } return f === 14 ? ['sack', [.42, .36, .26]] : undefined; } });
    jours(K, t); cloques(K, X ? 120 : 55, X ? 1 : .7); if (X) { for (let i = 0; i < 7; i++) boudin(K, 'gomme', [[-.5 + i * .13, .9, .7], [-.52 + i * .14, .86 + .03 * (i % 3), .62], [-.5 + i * .13, .8, .55]], .004, 3); }
  }), { ao: 0, sale: X ? 1 : .8, haut: 1.5, rouille: X ? .62 : .34 });
}
