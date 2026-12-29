// Objets vivants : fûts qui sautent en chaîne, vitres, écrans et lampes qui éclatent, panneaux qui sonnent, toiles au vent, vapeur.
// Rien ici ne touche au trajet des traces ni au chrono : les fûts ne blessent jamais la cible ni un joueur distant, et tout revient
// en place au début de chaque boucle. Un seul maillage par matière ; seuls les sommets des objets touchés sont réécrits.
import * as THREE from 'three';
import { Kit, TAU } from '../builder.js';
import { C } from '../parts.js'; import { tour, tuyau, galbe } from './fins.js';
import { matiereEcran } from './ecrans.js'; import { Lot, decouper } from '../../world/lots.js';

const V = () => new THREE.Vector3(), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const PORTEE = { fut: 5.2, bonbonne: 4.2, pompe: 7 };

/** Rivet à tête ronde, face +z. */
const tour1 = (k, x, y, z) => k.at(x, y, z, 0, () => tour(k, 'laque', [[.009, 0, .6], [.0075, .003], [0, .0045]], 9, { col: C.light }), Math.PI / 2);
/** Géométrie d'un objet vivant dans la trousse kv (repère monde). Rend le nom de l'état, un appel par état. */
const FORME = {
  fut(k) {
    const col = [.60, .035, .02], J = y => [[.285, y - .02, .75], [.298, y - .009], [.304, y], [.298, y + .009], [.285, y + .02, .75]], t = (P, col) => tour(k, 'laque', P, 36, { col });
    t([[.285, -.438, .5], [.296, -.45, .6], [.298, -.436, .8], [.286, -.424, .75], [.285, -.3], ...J(-.155)], col); t([[.285, -.135, .75], [.285, -.1], [.285, .1], [.285, .135, .75]], C.white); t([...J(.155), [.285, .3], [.286, .4, .75], [.297, .412], [.299, .424], [.294, .433], [.283, .432], [.279, .41, .6], [.27, .405, .7], [0, .407]], col);
    for (const [x, r] of [[.17, .036], [-.19, .02]]) k.at(x, .407, 0, 0, () => { tour(k, 'laque', [[r * 1.35, 0, .6], [r * 1.05, .008], [r, .008], [r, .017], [r * .62, .02], [r * .6, .012, .4], [0, .012, .5]], 14, { col: C.light }); k.box('laque', 0, .012, 0, r * 1.15, .007, r * .25, { col: C.grey }); });
    for (const a of [0, Math.PI]) k.at(0, 0, 0, a, () => k.decal('danger', 0, 0, .2862, 180, .32, .213, { off: .003 }));
  },
  /** Pompe à essence (type « fut », forme « pompe ») : 1,75 m, cadran des deux côtés, pistolet au flanc. */
  pompe(k) {
    const col = [.50, .06, .035], cr = [.74, .72, .64], al = [.8, .8, .78]; k.box('laque', 0, -.875, 0, .74, .1, .52, { c: .012, col: C.dark }); k.box('laque', 0, -.775, 0, .66, .985, .44, { c: .03, col, g: .7 }); k.box('laque', 0, .222, 0, .68, .5, .46, { c: .035, col: cr }); k.box('laque', 0, .725, 0, .7, .15, .48, { c: .05, col }); k.box('laque', 0, .206, 0, .672, .016, .452, { c: .004, col: al }); k.box('laque', 0, .716, 0, .69, .014, .47, { c: .004, col: al });
    for (const a of [0, Math.PI]) k.at(0, 0, 0, a, () => {
      k.box('laque', 0, -.70, .218, .56, .70, .012, { c: .006, col }); for (const y of [-.62, -.1]) k.box('laque', -.283, y, .222, .02, .07, .014, { c: .004, col: C.grey }); k.box('laque', .23, -.36, .225, .03, .07, .012, { c: .004, col: al });
      k.box('laque', 0, .30, .226, .56, .34, .014, { c: .006, col: al }); k.box('dark', 0, .315, .2345, .53, .31, .004); for (const [y, n] of [[.50, 5], [.36, 4]]) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .074; k.box('laque', x, y - .012, .2385, .062, .098, .004, { c: .002, col: [.05, .05, .055] }); k.decal('n' + ((i * 7 + n) % 10), x, y + .037, .2408, 180, .052, undefined, { off: .001 }); }
      k.box('laque', 0, .16, .222, .5, .035, .01, { c: .003, col: cr }); k.decal('logo', 0, -.2, .2245, 180, .26, undefined, { col: [.9, .87, .78], off: .001 }); k.decal('danger', 0, -.5, .2245, 180, .24, undefined, { off: .001 }); });
    // support et pistolet, flexible
    k.box('laque', .355, -.02, 0, .05, .26, .16, { c: .012, col: C.dark }); k.at(.4, .06, 0, 0, () => { k.box('laque', 0, -.02, -.01, .034, .05, .16, { c: .012, col: [.05, .05, .055] }); k.box('laque', 0, -.12, .05, .03, .13, .036, { c: .01, rx: .25, col: [.05, .05, .055] }); tuyau(k, 'laque', [[0, .01, -.08], [0, .02, -.14], [0, -.05, -.2]], .011, 8, { coude: .05, col: al }); tuyau(k, 'laque', [[0, -.02, .0], [0, -.09, -.02], [0, -.12, .04]], .005, 6, { coude: .03, col: al }); }); tuyau(k, 'laque', [[.4, -.07, .06], [.44, -.45, .1], [.47, -.8, .14], [.43, -.8, .2], [.36, -.3, .16], [.33, .12, .12]], .019, 10, { coude: .14, n: 5, col: [.045, .045, .05] });
  },
  bonbonne(k) {
    const col = [.60, .035, .02], t = (P, c = col, s = 24) => tour(k, 'laque', P, s, { col: c }); t([[.12, -.655, .4], [.15, -.66, .6], [.163, -.64, .8], [.165, -.6], [.165, .045]]); t([[.1655, .05], [.1655, .2]], C.white); t(galbe([[.165, .205], [.165, .3], [.16, .36], [.14, .43], [.1, .485], [.058, .51], [.045, .53]], 2));
    t([[.046, .515, .6], [.046, .56], [.036, .566]], C.light, 16); k.box('laque', 0, .56, 0, .05, .06, .04, { c: .006, col: [.58, .45, .22] }); k.at(.025, .592, 0, 0, () => tour(k, 'laque', [[.016, 0], [.016, .05], [.01, .056], [0, .056]], 12, { col: [.58, .45, .22] }), 0, -Math.PI / 2); t([[.008, .61], [.008, .632]], C.grey, 8); tour(k, 'laque', [[.02, .628, .6], [.056, .626], [.062, .636], [.056, .648], [.018, .65], [0, .655]], 20, { col: [.08, .08, .08], bosse: (a, y) => y > .627 && y < .647 ? .004 * Math.sin(a * 6) : 0 });
    k.decal('danger', 0, -.15, .1665, 180, .2, .14, { off: .003 }); k.decal('danger', 0, .125, -.1665, 0, .16, .107, { off: .003 });
  },
  vitre(k, v) { const w = v.w / 2, h = v.h / 2; k.quad('glass', [-w, -h, 0], [w, -h, 0], [w, h, 0], [-w, h, 0]); },
  ecran(k, v) { const w = v.w / 2, h = v.h / 2; k.quad('ecran', [-w, -h, 0], [w, -h, 0], [w, h, 0], [-w, h, 0], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], col: [k.r(), (v.genre + .5) / 8, Math.min(1, v.w / v.h / 4), 1] }); },
  panneau(k, v) { // tôle à bord retourné, raidisseurs et rivets au dos
    const w = v.w, h = v.h, W = Math.min(w * .9, h * 1.3), dos = [.42, .43, .43]; const r = Math.min(.05, w * .12, h * .12), B = k.bucket('laque'), C0 = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 5; i++) { const a = (a0 + i / 5) * Math.PI / 2; C0.push([Math.cos(a), Math.sin(a), sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]); } /* coins ronds, bord roulé vers l'arrière */
    const an = (d, z, nr, nz, col, o = 1) => C0.map(([c, s, x, y]) => k.vert(B, x - c * d, y - s * d, z, c * nr, s * nr, nz, col, o)), lie = (A, D) => { for (let i = 0, n = A.length; i < n; i++) { const j = (i + 1) % n; k.tri(B, A[i], A[j], D[j]); k.tri(B, A[i], D[j], D[i]); } }, plat = (z, nz, d, col) => { const m = k.vert(B, 0, 0, z, 0, 0, nz, col), A = an(d, z, 0, nz, col); for (let i = 0, n = A.length; i < n; i++) nz > 0 ? k.tri(B, m, A[i], A[(i + 1) % n]) : k.tri(B, m, A[(i + 1) % n], A[i]); };
    plat(.0065, 1, .003, v.col); plat(-.001, -1, .008, dos); const b0 = an(0, .003, 1, .2, v.col), b1 = an(0, -.010, 1, -.2, v.col, .9), b2 = an(.003, .0065, .5, .8, v.col); lie(b0, b2); lie(b1, b0); lie(an(.008, -.012, 0, -1, v.col, .8), b1); lie(an(.008, -.001, -1, 0, dos, .6), an(.008, -.012, -1, 0, v.col, .8)); for (const s of [-1, 1]) { k.box('laque', 0, s * h * .25 - .02, -.012, w * .94, .04, .02, { c: .004, col: dos }); for (const e of [-1, 0, 1]) tour1(k, e * w * .4, s * h * .25, .0068); }
    k.decal(v.decal, 0, 0, .0072, 180, W, undefined, { off: .001 }); },
};
/** Éclats restés dans le cadre. */
function eclats(k, v) { const w = v.w / 2, h = v.h / 2, r = k.r; for (let i = 0; i < 14; i++) { const s = i % 4, t = r() * 2 - 1, L = r.r(.1, .42), b = r.r(.08, .2), P = s === 0 ? [[t * w - b, -h], [t * w + b, -h], [t * w + r.s(.1), -h + L]] : s === 1 ? [[t * w + b, h], [t * w - b, h], [t * w + r.s(.1), h - L]] : s === 2 ? [[-w, t * h + b], [-w, t * h - b], [-w + L, t * h]] : [[w, t * h - b], [w, t * h + b], [w - L, t * h]]; for (const p of P) { p[0] = clamp(p[0], -w, w); p[1] = clamp(p[1], -h, h); } k.quad('glass', [...P[0], 0], [...P[1], 0], [...P[2], 0], [...P[2], 0]); } }

/** Maillage trié comme le décor : ce qui est hors champ ou minuscule de loin n'est pas dessiné. Marge de 9 m : un fût qui saute quitte sa case. */
function enLot(g, mat) { const d = decouper(g.attributes.position.array, g.index.array, 24); for (let i = 0; i < d.cases.n; i++) d.cases.c[i * 4 + 3] += 9; g.setIndex(new THREE.BufferAttribute(d.index, 1)); return new Lot(g, mat, d.cases); }

export function createVivant(ctx, mats, group) {
  const { M, U } = mats, ecranMat = matiereEcran(U), ev = ctx.events, MAT = { ecran: ecranMat };
  let hote = null, objets = [], voiles = [], emetteurs = [], par = new Map(), mesh = {}, toile = null, chaine = [], volants = [], tremble = [], touches = [], lampes = null, kit = null, dernier = 0, T = 0, tour = 0, cause = null, qui = 'player'; const MOI = { by: 'player' };
  const o = V(), d = V(), a = V(), b = V(), inv = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), n = V(), m4 = new THREE.Matrix4(), H = { point: V(), normal: V(), distance: 0 }, HL = { point: V(), normal: V(), distance: 0 };

  function vider() { if (hote) { hote.removeFromParent(); hote.traverse(x => x.geometry?.dispose()); } hote = null; objets = []; voiles = []; emetteurs = []; par = new Map(); mesh = {}; toile = null; chaine = []; volants = []; tremble = []; touches = []; lampes = null; }
  /** Reconstruit les objets vivants décrits par la trousse k du niveau. */
  function setEra(k) {
    vider(); kit = k; hote = new THREE.Group(); hote.name = 'vivant'; const kv = new Kit({ era: k.era, decay: k.decay, seed: 777, H: k.H }); kv.zone('vivant'); kv.bucket('laque'); // l'ordre des lots ne dépend pas de l'époque
    const plage = f => { const av = new Map([...kv.buckets].map(([c, B]) => [c, B.v])); f(); const L = []; for (const [c, B] of kv.buckets) { const s = av.get(c) ?? 0; if (B.v > s) L.push({ mat: B.mat, s, n: B.v - s }); } return L; };
    for (const v of k.vifs ?? []) {
      if (v.type === 'voile') { voiles.push(v); continue; }
      const p = V().setFromMatrixPosition(v.m); if (v.type === 'vapeur') { emetteurs.push({ p, genre: v.genre, t: kv.r() * 2, dir: V().set(0, 0, 1).transformDirection(v.m), m: v.m }); continue; }
      const x = { ...v, inv: v.m.clone().invert(), c: p, dir: V().set(0, 0, 1).transformDirection(v.m), casse: false }; kv.M = v.m.clone(); if (v.type === 'fut' || v.type === 'bonbonne') { p.y += v.h / 2; kv.M.setPosition(p.x, p.y, p.z); x.id = `${v.type}:${Math.round(p.x * 2)},${Math.round(p.y)},${Math.round(p.z * 2)}`; }
      x.neuf = plage(() => FORME[v.forme ?? v.type](kv, v)); x.brise = v.type === 'vitre' ? plage(() => eclats(kv, v)) : null; objets.push(x); if (v.at) par.set(v.at, x);
    }
    kv.M = new THREE.Matrix4();
    for (const B of kv.buckets.values()) { if (!B.v) continue; const g = B.geometry(), m = B.mat === 'laque' || B.mat === 'paint' ? enLot(g, M[B.mat]) : new THREE.Mesh(g, MAT[B.mat] ?? M[B.mat]); m.name = 'vivant-' + B.mat; m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = B.mat === 'paint' || B.mat === 'laque'; m.receiveShadow = B.mat !== 'ecran'; if (B.mat === 'decal') m.renderOrder = 1; if (B.mat === 'glass') m.renderOrder = 3; for (const c of ['position', 'normal', 'color']) { g.attributes[c].setUsage(THREE.DynamicDrawUsage); m['_' + c] = g.attributes[c].array.slice(); } mesh[B.mat] = m; hote.add(m); }
    for (const x of objets) if (x.brise) montre(x, x.etat.mort);
    if (voiles.length) tisser(); group.add(hote); dernier = 0;
  }
  const maj = (at, s, c) => { at.addUpdateRange(s * at.itemSize, c * at.itemSize); at.needsUpdate = true; };
  function cache(R, oui) { for (const r of R) { const m = mesh[r.mat], P = m.geometry.attributes.position; if (oui) P.array.fill(-500, r.s * 3, (r.s + r.n) * 3); else P.array.set(m._position.subarray(r.s * 3, (r.s + r.n) * 3), r.s * 3); maj(P, r.s, r.n); } }
  const montre = (x, brise) => { cache(x.neuf, brise); cache(x.brise, !brise); };
  /** Réécrit les sommets d'un objet : rotation q autour de son centre, puis position p. teinte : assombrit (tôle brûlée). */
  function pose(x, p, teinte) {
    for (const r of x.neuf) { const m = mesh[r.mat], g = m.geometry.attributes, P = g.position.array, N = g.normal.array, col = g.color.array;
      for (let i = r.s; i < r.s + r.n; i++) { const j = i * 3; n.set(m._position[j] - x.c.x, m._position[j + 1] - x.c.y, m._position[j + 2] - x.c.z).applyQuaternion(q); P[j] = n.x + p.x; P[j + 1] = n.y + p.y; P[j + 2] = n.z + p.z; n.set(m._normal[j], m._normal[j + 1], m._normal[j + 2]).applyQuaternion(q); N[j] = n.x; N[j + 1] = n.y; N[j + 2] = n.z; if (teinte) { const c = i * 4; for (let z = 0; z < 3; z++) col[c + z] = m._color[c + z] * teinte; } }
      maj(g.position, r.s, r.n); maj(g.normal, r.s, r.n); if (teinte) maj(g.color, r.s, r.n); }
  }
  function remettre(x) { for (const r of x.neuf) { const m = mesh[r.mat]; for (const c of ['position', 'normal', 'color']) { const A = m.geometry.attributes[c], k = A.itemSize; A.array.set(m['_' + c].subarray(r.s * k, (r.s + r.n) * k), r.s * k); maj(A, r.s, r.n); } } }

  // ---------- toiles ----------
  const NX = 15, NY = 13;
  /** Trame d'une toile : bandes de couleur aux bords francs (rangées doublées), arêtes de la bâche là où elle plie. */
  function trame(v) {
    const uni = n => Float32Array.from({ length: n }, (_, i) => i / (n - 1)); v.U = v.mode === 'manche' ? Float32Array.from({ length: NX }, (_, i) => ((i / 3 | 0) + i % 3 / 2) / 5) : uni(NX); v.W = uni(NY); if (v.mode === 'drapeau') v.W = Float32Array.of(0, .09, .18, .27, .35, .35, .45, .55, .65, .65, .77, .89, 1);
    if (v.mode === 'bache') { const a = v.haut * .88 / (v.haut * 1.76 + v.h); v.W = Float32Array.of(0, a * .3, a * .62, a * .92, a + .002, .25 + a / 2, .5, .75 - a / 2, .998 - a, 1 - a * .92, 1 - a * .62, 1 - a * .3, 1); }
  }
  function tisser() {
    const N = voiles.length, S = NX * NY, P = new Float32Array(N * S * 2 * 3), Q = new Int8Array(N * S * 2 * 3), uv = new Float32Array(N * S * 2 * 2), co = new Uint8Array(N * S * 2 * 4), I = [];
    voiles.forEach((v, k) => { v.s = k * S * 2; v.c = V().setFromMatrixPosition(v.m); v.ph = (k * 2.399) % TAU; v.loc = new Float32Array(S * 3); trame(v);
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) for (let f = 0; f < 2; f++) { const z = v.s + f * S + j * NX + i, u = v.U[i], w = v.W[j], c = v.bande && (v.mode === 'drapeau' ? j > 4 && j < 9 : (i / 3 | 0) % 2) ? v.bande : v.col; uv[z * 2] = u * v.w; uv[z * 2 + 1] = w * v.h; for (let e = 0; e < 3; e++) co[z * 4 + e] = clamp(c[e] * (f ? .7 : 1), 0, 1) * 255; co[z * 4 + 3] = 255; }
      for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const z = v.s + j * NX + i; I.push(z, z + NX, z + 1, z + 1, z + NX, z + NX + 1, z + S, z + S + 1, z + S + NX, z + S + 1, z + S + NX + 1, z + S + NX); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3, true).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(co, 4, true)); g.setIndex(I);
    toile = new THREE.Mesh(g, M.sack); toile.name = 'vivant-toiles'; toile.frustumCulled = false; toile.matrixAutoUpdate = false; toile.receiveShadow = true; hote.add(toile); for (const v of voiles) souffler(v);
  }
  /** Une toile à l'instant T. Drapeau et manche suivent le vent ; rideau tenu en haut ; bâche tenue par ses sangles. */
  function souffler(v) {
    const g = toile.geometry.attributes, P = g.position.array, N = g.normal.array, S = NX * NY, L = v.loc, w = ctx.env?.wind, vx = w?.x ?? 3, vz = w?.z ?? 1, F = clamp(Math.hypot(vx, vz) / 9, .25, 1.15), t = T * (3 + F * 5) + v.ph, E = v.m.elements, vent = v.mode === 'drapeau' || v.mode === 'manche', ry = Math.atan2(-vz, vx), cx = Math.cos(ry), sx = Math.sin(ry);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const u = v.U[i], y1 = v.W[j]; let x, y, z;
      if (v.mode === 'drapeau') { const k = u * (.35 + .65 * F); x = u * v.w * (.72 + .24 * F); y = -y1 * v.h - (1 - F) * u * u * .8 + Math.sin(t * .8 + u * 4) * .05 * u; z = Math.sin(t - u * 6.5 + y1 * 1.3) * .24 * k + Math.sin(t * 1.7 - u * 11 - y1 * 2) * .07 * k; }
      else if (v.mode === 'manche') { const a = y1 * TAU, R = .27 - u * .13; x = u * v.w * (.6 + .38 * F); y = Math.sin(a) * R - (1 - F) * u * u * 1.4 + Math.sin(t * .9 - u * 3) * .12 * u; z = -Math.cos(a) * R + Math.sin(t - u * 4) * .1 * u; }
      else if (v.mode === 'bache') { const Ht = v.haut, D = v.h, LL = Ht * 1.76 + D, s = y1 * LL, bord = Math.max(0, Math.abs(y1 - .5) * 2 - D / LL) / (1 - D / LL); x = (u - .5) * (v.w + .14) * (1 + bord * .06); if (s < Ht * .88) { y = -Ht * .88 + s + .02; z = -D / 2 - .05; } else if (s < Ht * .88 + D) { y = .035; z = s - Ht * .88 - D / 2; } else { y = -(s - Ht * .88 - D) + .02; z = D / 2 + .05; } const sg = Math.sign(z) * bord, f = Math.max(0, Math.sin(t + u * 7 + v.ph) * .5 + .3 + Math.sin(t * 1.9 - u * 11) * .3); const du = Math.min(Math.abs(u - .2), Math.abs(u - .8)) / .2, lie = du < 1 ? du * du * (3 - 2 * du) : 1; /* plaquée sous ses deux sangles, elle bâille entre elles */ z += sg * bord * (f * .28 * F * lie + .035 * Math.sin(u * 31) * lie - .02 * (1 - lie)); y += bord * bord * f * .14 * F * lie + (bord ? 0 : Math.sin(t * 1.3 + u * 9 + s * 4) * .012 + (Math.sin(u * 13 + s * 5) * .02)); }
      else { const k = y1 * y1; x = (u - .5) * v.w; y = -y1 * v.h + k * .05 * Math.sin(t * 1.2 + u * 5); z = (Math.sin(t * .8 - u * 4 - y1 * 3) * .2 + Math.sin(t * 1.9 + u * 9) * .06 - .1) * k * F * 1.4 + Math.sin(u * 19) * .025 * y1; if (i & 1) { y -= .05 * (1 - y1) ** 3; z += .03 * (1 - y1); } /* la toile pend entre deux œillets */ if (v.butee !== undefined && z > v.butee) z = v.butee; /* un tube la retient par derrière */ }
      if (vent) { const X = x * cx + z * sx; z = -x * sx + z * cx; x = X; } const q = (j * NX + i) * 3; if (vent) { L[q] = E[12] + x; L[q + 1] = E[13] + y; L[q + 2] = E[14] + z; } else { L[q] = E[0] * x + E[4] * y + E[8] * z + E[12]; L[q + 1] = E[1] * x + E[5] * y + E[9] * z + E[13]; L[q + 2] = E[2] * x + E[6] * y + E[10] * z + E[14]; }
    }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const c = (j * NX + i) * 3, l = i ? c - 3 : c, r = i < NX - 1 ? c + 3 : c, tube = v.mode === 'manche', h = j ? c - NX * 3 : tube ? c + (NY - 2) * NX * 3 : c, b = j < NY - 1 ? c + NX * 3 : tube ? c - (NY - 2) * NX * 3 : c, ax = L[r] - L[l], ay = L[r + 1] - L[l + 1], az = L[r + 2] - L[l + 2], bx = L[h] - L[b], by = L[h + 1] - L[b + 1], bz = L[h + 2] - L[b + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const k = 127 / (Math.hypot(nx, ny, nz) || 1); nx *= k; ny *= k; nz *= k; const f = v.s * 3 + c, g2 = f + S * 3; P[f] = P[g2] = L[c]; P[f + 1] = P[g2 + 1] = L[c + 1]; P[f + 2] = P[g2 + 2] = L[c + 2]; N[f] = nx; N[f + 1] = ny; N[f + 2] = nz; N[g2] = -nx; N[g2 + 1] = -ny; N[g2 + 2] = -nz; }
    maj(g.position, v.s, S * 2); maj(g.normal, v.s, S * 2);
  }

  // ---------- lampes et fenêtres du bâtiment ----------
  /** Repère une fois par époque les pavés lumineux (24 sommets) et les vitrages (4 sommets coplanaires) du niveau. */
  function recenser() {
    lampes = { pav: [], vit: [] }; group.traverse(m => {
      if (!m.isMesh || m.isInstancedMesh || m.parent === hote || !m.geometry.attributes.color) return; const g = m.geometry.attributes, P = g.position.array, N = g.position.count;
      if ((m.material === M.lamp || m.material === M.led) && N % 24 === 0) for (let i = 0; i < N; i += 24) { let x = 0, y = 0, z = 0; for (let j = i; j < i + 24; j++) { x += P[j * 3]; y += P[j * 3 + 1]; z += P[j * 3 + 2]; } x /= 24; y /= 24; z /= 24; let R = 0; for (let j = i; j < i + 24; j++) R = Math.max(R, Math.hypot(P[j * 3] - x, P[j * 3 + 1] - y, P[j * 3 + 2] - z)); if (R < 2.6) lampes.pav.push({ m, s: i, n: 24, x, y, z, R, led: m.material === M.led }); }
      if (m.material === M.window || m.material.userData?.vitrage) { const Q = g.normal.array; for (let i = 0; i + 4 <= N;) { const j = i * 3; let ok = true; for (let c = 3; c < 12 && ok; c++) ok = Q[j + c] === Q[j + c % 3]; if (ok) { const D = Math.hypot(P[j] - P[j + 6], P[j + 1] - P[j + 7], P[j + 2] - P[j + 8]); if (D > .5 && D < 6) lampes.vit.push({ m, s: i, n: 4, x: (P[j] + P[j + 6]) / 2, y: (P[j + 1] + P[j + 7]) / 2, z: (P[j + 2] + P[j + 8]) / 2, R: D / 2, nx: Q[j] / 127, ny: Q[j + 1] / 127, nz: Q[j + 2] / 127, ux: (P[j + 3] - P[j]) / 2, uy: (P[j + 4] - P[j + 1]) / 2, uz: (P[j + 5] - P[j + 2]) / 2, vx: (P[j + 9] - P[j]) / 2, vy: (P[j + 10] - P[j + 1]) / 2, vz: (P[j + 11] - P[j + 2]) / 2 }); i += 4; } else i++; } }
    });
  }
  function eteindre(l, val, al) { if (l.mort) return false; l.mort = true; const A = l.m.geometry.attributes.color; l.avant = A.array.slice(l.s * 4, (l.s + l.n) * 4); for (let i = l.s; i < l.s + l.n; i++) { A.array[i * 4] = A.array[i * 4 + 1] = A.array[i * 4 + 2] = val; A.array[i * 4 + 3] = al; } maj(A, l.s, l.n); touches.push(() => { l.mort = false; A.array.set(l.avant, l.s * 4); maj(A, l.s, l.n); }); return true; }
  function lampeEn(p, rayon, bruit = true) {
    let nb = 0; for (const l of lampes?.pav ?? []) { if (l.mort || Math.hypot(l.x - p.x, l.y - p.y, l.z - p.z) > l.R + rayon) continue; if (!eteindre(l, l.led ? 3 : 5, 255)) continue; nb++;
      a.set(l.x, l.y, l.z); if (bruit && nb < 4) { ctx.vfx?.sparks?.(a, n.set(0, -1, 0), { n: 26, speed: 4, spread: 1, life: .7, size: .009 }); ctx.vfx?.impact?.(a, n, 'glass', { power: .5, mover: true }); }
      if (!l.led) for (const L of kit.lamps) if (L.power && Math.hypot(L.x - l.x, L.y - l.y, L.z - l.z) < 2.3) { const pw = L.power, f = L.flick; L.power = 0; L.flick = 0; touches.push(() => { L.power = pw; L.flick = f; }); } }
    if (nb && bruit) { ctx.audio?.play?.('imp_glass', { pos: a, rate: 1.5, vol: 1.2 }); ev?.emit('bris', { kind: 'lampe', point: a.clone(), by: qui, cause }); } return nb;
  }
  function vitrageEn(p, marge) { for (const l of lampes?.vit ?? []) { if (l.mort) continue; const x = p.x - l.x, y = p.y - l.y, z = p.z - l.z; if (Math.abs(x * l.nx + y * l.ny + z * l.nz) > .5) continue; const U2 = l.ux * l.ux + l.uy * l.uy + l.uz * l.uz, V2 = l.vx * l.vx + l.vy * l.vy + l.vz * l.vz; if (Math.abs(x * l.ux + y * l.uy + z * l.uz) > U2 * marge || Math.abs(x * l.vx + y * l.vy + z * l.vz) > V2 * marge) continue; eteindre(l, 90, 0); return l; } return null; }

  // ---------- bris et explosions ----------
  function briser(x, p, force = 1) {
    if (x.casse) return; x.casse = true; const r = x.type === 'vitre' ? 3.2 : 1.6; ctx.vfx?.impact?.(p, x.dir, 'glass', { power: r * force, mover: true });
    if (x.type === 'vitre') { if (x.etat.mort) return; x.etat.mort = true; montre(x, true); for (let i = 0; i < 4; i++) { a.set((Math.random() - .5) * x.w * .8, (Math.random() - .5) * x.h * .8, 0).applyMatrix4(x.m); ctx.vfx?.impact?.(a, n.copy(x.dir).multiplyScalar(i % 2 ? -1 : 1), 'glass', { power: 1.1, mover: true }); } touches.push(() => { x.casse = false; x.etat.mort = x.etat.depart; montre(x, x.etat.mort); }); }
    else { const A = mesh.ecran.geometry.attributes.color, R = x.neuf[0]; for (let i = R.s; i < R.s + R.n; i++) A.array[i * 4 + 1] = 6.5 / 8 * 255; maj(A, R.s, R.n); ctx.vfx?.sparks?.(p, x.dir, { n: 40, speed: 5, spread: .8, life: .9, size: .01 }); ctx.vfx?.smoke?.(p, { n: 2, size: .3, life: 2.2, alpha: .4, rgb: [.12, .12, .13], rise: .5 }); touches.push(() => { x.casse = false; remettre(x); }); }
    ctx.audio?.play?.('imp_glass', { pos: p, vol: 1.6, rate: x.type === 'vitre' ? .75 : 1.1 }); ev?.emit('bris', { kind: x.type, point: p.clone(), by: qui, cause });
  }
  function sonner(x, p) { x.frappe = T; x.amp = .5; if (!tremble.includes(x)) tremble.push(x); ctx.audio?.play?.('imp_metal', { pos: p, vol: 2.6, rate: .5 + (x.w * 7 % 1) * .2 }); ctx.audio?.play?.('ricochet', { pos: p, vol: .5, rate: .7 }); }
  /** Un fût saute : souffle, dégâts (jamais la cible ni un joueur distant), voisins allumés un peu plus tard. */
  /** par : { by: 'player' | 'ghost', trace, de } : auteur du tir de départ, trace qui le rejoue, id de l'objet qui a allumé celui-ci. */
  function sauter(x, chaineN = 0, par = MOI) {
    if (x.etat.mort) return; x.etat.mort = true; const by = par.by; cause = x.id; qui = by; const c = x.c.clone(), R = PORTEE[x.forme ?? x.type], pl = ctx.player; if (pl?.body?.mover?.src?.at === x.at) { pl.body.mover = null; pl.body.grounded = false; }
    ctx.vfx?.explosion?.(c, R * .85); ctx.post?.shock?.(c, { radius: R * 1.3, strength: .8, ms: 420 }); ev?.emit('explosion', { point: c, radius: R, by, kind: 'fut', chain: chaineN, id: x.id, cause: par.de ?? null, trace: par.trace ?? null });
    volants.push({ x, p: c.clone(), v: V().set((Math.random() - .5) * 7, 9 + Math.random() * 5, (Math.random() - .5) * 7), r: V().set(Math.random() * 9 - 4, Math.random() * 6 - 3, Math.random() * 9 - 4), a: V(), sol: null, reb: 0 });
    for (const z of [...(ctx.actors?.list ?? [])]) { if (!z.alive || z.kind === 'target' || z.kind === 'remote' || by === 'ghost' && z.kind === 'ghost') continue; /* rejouée, elle ne touche que les traces qu'elle avait touchées : game.js s'en charge */ a.copy(z.pos); if (z.kind === 'guard' || z.kind === 'ghost') a.y += 1; const l = a.distanceTo(c); if (l > R || !vue(c, a, l)) continue; b.copy(a).sub(c).normalize(); const dmg = Math.round(170 * (1 - l / R) + 35), pt = a.clone(), dir = b.clone(), etait = z.alive; z.hit(dmg, { part: 'body', point: pt, dir, normal: dir, by, weapon: 'fut', dist: l }); ev?.emit('hit', { actor: z, part: 'body', dmg, lethal: etait && !z.alive, by, weapon: 'fut', point: pt, dist: l }); }
    if (pl?.alive && pl.enabled) { a.copy(pl.pos); a.y += .9; const l = a.distanceTo(c); pl.addShake?.(clamp(1 - l / 26, 0, .75)); if (l < R && vue(c, a, l)) { const k = 1 - l / R; b.copy(a).sub(c).normalize(); pl.impulse?.(b.x * 6 * k, 2.5 + 3 * k, b.z * 6 * k); pl.damage(Math.round(12 + 48 * k), c); } if (l < 22 && !chaineN) ctx.clock?.hitstop?.(45); }
    for (const y of objets) { const l = y.c.distanceTo(c); if (y.etat && !y.etat.mort && y !== x && y.type !== 'vitre') { if (l < R * .95) chaine.push({ x: y, t: T + .09 + l * .045, n: chaineN + 1, par: { ...par, de: x.id } }); } else if ((y.type === 'vitre' || y.type === 'ecran') && l < R * 1.7) briser(y, y.c); else if (y.type === 'panneau' && l < R * 3) sonner(y, y.c); }
    lampeEn(c, R * .7); let nv = 0; for (const l of lampes?.vit ?? []) if (nv < 6 && !l.mort && Math.hypot(l.x - c.x, l.y - c.y, l.z - c.z) < R * 1.5) { nv++; eteindre(l, 90, 0); ctx.vfx?.impact?.(a.set(l.x, l.y, l.z), n.set(l.nx, l.ny, l.nz), 'glass', { power: 1.6 }); }
    cause = null; qui = 'player';
  }
  /** Refait un bris passé : ce qui est en verre, ou la lampe, autour de ce point. */
  function casser(p) { qui = 'ghost'; for (const x of objets) if ((x.type === 'vitre' || x.type === 'ecran') && !x.casse && x.c.distanceTo(p) < Math.hypot(x.w, x.h) / 2) { a.copy(p).applyMatrix4(x.inv); if (Math.abs(a.z) < .3) briser(x, p); } b.copy(p); if (!lampeEn(b, .22) && vitrageEn(b, 1.02)) ctx.vfx?.impact?.(p, n.set(0, 1, 0), 'glass', { power: 2 }); qui = 'player'; }
  /** Le support de ces objets vient d'être arraché : vitres, écrans et panneaux disparaissent avec lui, les fûts sautent. */
  function arracher(cas) { for (const x of objets) { if (x.cas !== cas) continue; if (x.type === 'fut' || x.type === 'bonbonne') { sauter(x); continue; } if (x.arrache) continue; const mort = x.etat?.mort, casse = x.casse; x.arrache = x.casse = true; if (x.etat) x.etat.mort = true; cache(x.neuf, true); if (x.brise) cache(x.brise, true); touches.push(() => { x.arrache = false; x.casse = casse && x.type !== 'vitre' ? casse : false; if (x.etat) x.etat.mort = x.etat.depart ?? mort; if (x.brise) montre(x, x.etat.mort); else cache(x.neuf, false); }); } for (const v of voiles) if (v.cas === cas && !v.arrache) { v.arrache = true; const P = toile.geometry.attributes.position, n = NX * NY * 2; P.array.fill(-500, v.s * 3, (v.s + n) * 3); maj(P, v.s, n); touches.push(() => { v.arrache = false; souffler(v); }); } }
  const objet = id => objets.find(x => x.id === id);
  function vue(p, r, l) { if (!ctx.physics || l < .6) return true; d.copy(r).sub(p).divideScalar(l); o.copy(p); const h = ctx.physics.raycast(o, d, l - .2, HL); return !h || h.surface === 'glass' || !!h.mover; }
  /** Rejoue le rayon du tir contre le décor vivant. lame : portée courte, les fûts ne font que tinter. */
  function rayon(dir, max, perce, lame) {
    const eye = ctx.player?.eye; if (!eye || !ctx.physics) return; o.copy(eye); d.copy(dir).normalize(); const hA = perce ? null : ctx.actors?.raycast?.(o, d, max); if (hA) max = hA.distance; let base = 0;
    for (let k = 0; k < 6; k++) {
      const h = ctx.physics.raycast(o, d, max - base, H), fin = h ? h.distance + .16 : max - base; let proche = null, dp = fin;
      for (const x of objets) { if (x.etat && x.type !== 'vitre' || x.casse) continue; if (x.type === 'vitre' && x.etat.mort) continue; const l = x.c.distanceTo(o); if (l > fin + 1.5) continue; a.copy(o).applyMatrix4(x.inv); b.copy(d).transformDirection(x.inv); if (Math.abs(b.z) < 1e-5) continue; const t = -a.z / b.z; if (t < 0 || t > dp) continue; if (Math.abs(a.x + b.x * t) > x.w / 2 || Math.abs(a.y + b.y * t) > x.h / 2) continue; proche = x; dp = t; }
      if (proche) { const p = V().copy(o).addScaledVector(d, dp); if (proche.type === 'panneau') { sonner(proche, p); ctx.vfx?.sparks?.(p, n.copy(d).negate(), { n: 24, speed: 6 }); } else briser(proche, p); if (proche.type !== 'vitre') return; }
      if (!h) return; const x = h.mover && par.get(h.mover.at); if (x && x.etat && x.type !== 'vitre') { if (lame) ctx.audio?.play?.('imp_metal', { pos: h.point, vol: 2, rate: .7 }); else sauter(x); return; }
      if (h.surface !== 'glass') { b.copy(h.point); const hx = h.normal.x, hy = h.normal.y, hz = h.normal.z; if (!lampeEn(b, .22)) { const v = vitrageEn(b, 1.02); if (v) { ctx.vfx?.impact?.(b, n.set(hx, hy, hz), 'glass', { power: 2.4 }); ctx.audio?.play?.('imp_glass', { pos: b, vol: 1.4, rate: .85 }); ev?.emit('bris', { kind: 'fenetre', point: b.clone(), by: qui, cause }); } } return; }
      base += h.distance + .03; o.copy(h.point).addScaledVector(d, .03);
    }
  }
  /** Tout revient en place : appelé au début de chaque boucle. */
  function reset() { chaine.length = 0; for (const v of volants) remettre(v.x); volants.length = 0; for (const x of tremble) remettre(x); tremble.length = 0; for (const x of objets) if (x.etat && x.type !== 'vitre') x.etat.mort = false; while (touches.length) touches.pop()(); if (!lampes && hote) recenser(); }

  function update(dt) {
    if (!hote) return; T += dt; const t = ctx.clock?.t ?? 0; if (t < dernier - .5) reset(); dernier = t; const cam = ctx.camera?.position;
    if (!(dt > 0)) return;
    for (let i = chaine.length - 1; i >= 0; i--) if (chaine[i].t <= T) { const z = chaine.splice(i, 1)[0]; sauter(z.x, z.n, z.par); }
    for (let i = 0; i < volants.length; i++) { const v = volants[i]; if (v.fini) continue; if (v.sol === null) v.sol = ctx.physics?.ground?.(v.p.x, v.p.z, v.p.y + .5) ?? v.p.y - .45; v.v.y -= 16 * dt; v.p.addScaledVector(v.v, dt); v.a.addScaledVector(v.r, dt); const bas = v.sol + v.x.r;
      if (v.v.y < 0 && v.p.y < bas + 1.5) v.sol = ctx.physics?.ground?.(v.p.x, v.p.z, v.p.y + .4) ?? v.sol; if (v.p.y < bas && v.v.y < 0) { v.p.y = bas; if (v.reb++ < 2) { ctx.audio?.play?.('imp_metal', { pos: v.p, vol: 2.4, rate: .55 }); ctx.vfx?.sparks?.(v.p, UP, { n: 16, speed: 4 }); } v.v.y *= -.34; v.v.x *= .6; v.v.z *= .6; v.r.multiplyScalar(.5); if (v.v.y < .8) { v.fini = true; v.a.x = Math.PI / 2; v.a.z = 0; } }
      if (v.p.y < -40) v.fini = true; q.setFromEuler(e.set(v.a.x, v.a.y, v.a.z)); pose(v.x, v.p, .16); if (!v.fini && (v.fum = (v.fum ?? 0) - dt) < 0) { v.fum = .06; ctx.vfx?.smoke?.(v.p, FUMEE); } }
    for (let i = tremble.length - 1; i >= 0; i--) { const x = tremble[i], s = T - x.frappe; if (s > 1.4) { remettre(x); tremble.splice(i, 1); continue; } a.set(1, 0, 0).transformDirection(x.m); q.setFromAxisAngle(a, Math.sin(s * 46) * .22 * Math.exp(-s * 3.4)); pose(x, x.c); }
    if (!cam) return;
    tour++; for (let i = 0; i < voiles.length; i++) { const v = voiles[i]; if (v.arrache) continue; const D = v.c.distanceToSquared(cam); if (D < 8100 && (D < 324 || (tour + i) % (D < 1600 ? 2 : 4) === 0)) souffler(v); } // au loin, une image sur deux ou quatre
    for (const m of emetteurs) { if ((m.t -= dt) > 0) continue; const D = m.p.distanceToSquared(cam); m.t = CADENCE[m.genre] * (.7 + Math.random() * .7); if (D > 2500) continue; if (m.genre === 'arc') { for (let i = 0; i < 2; i++) ctx.vfx?.sparks?.(m.p, m.dir, ARC); if (D < 600) ctx.audio?.play?.('tic', { pos: m.p, vol: 1.5, rate: 1.6 }); } else ctx.vfx?.smoke?.(m.p, m.genre === 'jet' ? (JET.dir = m.dir, JET) : m.genre === 'gaz' ? GAZ : VAPEUR); }
  }
  const UP = new THREE.Vector3(0, 1, 0), CADENCE = { gaz: .22, vapeur: .3, jet: .12, arc: 2.6 }, FUMEE = { n: 1, size: .35, life: 1.4, speed: .2, alpha: .55, rgb: [.1, .1, .1], rise: .3 }, GAZ = { n: 1, size: .16, grow: 3, life: 1.6, speed: 1.1, spread: .15, alpha: .3, rgb: [.2, .2, .21], rise: .5 }, VAPEUR = { n: 1, size: .55, grow: 2.6, life: 3.4, speed: 1.3, spread: .25, alpha: .3, rgb: [.72, .75, .78], rise: .6 }, JET = { n: 1, size: .12, grow: 4, life: .8, speed: 3.2, spread: .3, alpha: .4, rgb: [.8, .83, .86], rise: .2 }, ARC = { n: 22, speed: 3.5, spread: 1, life: .6, size: .008, rgb: [.6, .85, 1] };
  ev?.on('shot', s => { if (s.by === 'player' && s.dir && s.weapon !== 'lame') rayon(s.dir, s.weapon === 'rail' ? 400 : s.weapon === 'pistolet' ? 90 : 160, s.weapon === 'rail', false); });
  ev?.on('slash', () => { if (ctx.player?.aimDir) rayon(ctx.player.aimDir, 2.6, false, true); });
  ev?.on('phase', s => { if (s.phase === 'intro' || s.phase === 'countdown' && s.prev !== 'intro' && s.prev !== 'paused') reset(); });
  return { get lots() { return Object.values(mesh).filter(m => m.isBatchedMesh); }, setEra, update, reset, sauter, casser, arracher, objet, rayon, get objets() { return objets; }, get voiles() { return voiles; }, get lampes() { return lampes; }, dispose() { vider(); ecranMat.dispose(); } };
}
