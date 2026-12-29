// Décor qui cède : poteaux arrachés, clôtures couchées, caisses éclatées, voitures poussées, arbres couchés.
// L'objet lui-même se casse : ses sommets quittent leur place dans le lot commun (aucun maillage de plus), ses triangles de collision s'annulent.
// Tout revient en place à chaque essai. Une trace au volant casse à son tour ce qu'elle traverse : tuer la trace l'en empêche.
import * as THREE from 'three';
import { GENRES, SOUFFLE } from './casse-genres.js';
import { Kit } from './builder.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), clamp = (x, a, b) => x < a ? a : x > b ? b : x, G = 11.5, CASE = 10, GRAVATS = 180;
const BRUIT = { metal: ['imp_metal', 2.4, .62], wood: ['craque', 3.2, .8], concrete: ['imp_concrete', 2.4, .55], rock: ['imp_rock', 2.4, .6], glass: ['bris_vitre', 1.3, .95], plante: ['imp_wood', 1.8, .7], tissu: ['corps', 1, 1.1] };
const POUSSIERE = { metal: [.34, .32, .30], wood: [.42, .34, .25], concrete: [.55, .53, .50], rock: [.5, .46, .40], glass: [.7, .74, .78], plante: [.30, .30, .20], tissu: [.45, .42, .38] };
/** Forme des gravats quand l'objet n'est fait que d'un bloc : proportions x, y, z. */
export const GRAVAT = { metal: [1.5, .42, 1], wood: [2.7, .17, .55], concrete: [1.2, .8, 1], rock: [1.1, .8, 1], glass: [1, .06, 1], plante: [1.4, .5, .5], tissu: [1.1, .5, .9] };

/** Planche rompue : les deux bouts déchirés en échardes, biais d'une face à l'autre. */
function echarde(k, mat) {
  const Z = [-.5, -.34, -.27, -.1, .02, .16, .3, .38, .5], D = [.5, .46, .33, .39, .25, .31, .14, .2, .06], G = [.18, .3, .25, .41, .36, .5, .41, .46, .33], clair = { col: [1.25, 1.15, 1] }, o = { col: [1, 1, 1] };
  for (let j = 0; j < 8; j++) { const h = (i, y) => [D[i] - (y > 0 ? 0 : .09), y, Z[i]], g = (i, y) => [-G[i] + (y > 0 ? .09 : 0), y, Z[i]], y = .5 - .08 * (j & 1), i = j + 1; k.quad(mat, g(i, y), h(i, y), h(j, y), g(j, y), o); k.quad(mat, g(j, -.5), h(j, -.5), h(i, -.5), g(i, -.5), o); k.quad(mat, h(i, -.5), h(j, -.5), h(j, y), h(i, y), clair); k.quad(mat, g(j, -.5), g(i, -.5), g(i, y), g(j, y), clair); }
  k.quad(mat, [-G[8], -.5, .5], [D[8], -.5, .5], [D[8], .42, .5], [-G[8], .42, .5], o); k.quad(mat, [D[0], -.5, -.5], [-G[0], -.5, -.5], [-G[0], .5, -.5], [D[0], .5, -.5], o);
}
/** Tesson : plaque à pointes, tranche franche. */
function tesson(k, mat) { const P = [[-.5, -.12], [-.16, -.5], [.5, -.34], [.3, .5], [-.2, .2]], o = { col: [1, 1, 1] }, n = P.length; for (let i = 1; i + 1 < n; i++) for (const y of [.5, -.5]) { const a0 = [P[0][0], y, P[0][1]], b0 = [P[i][0], y, P[i][1]], c0 = [P[i + 1][0], y, P[i + 1][1]]; if (y > 0) k.quad(mat, a0, c0, b0, b0, o); else k.quad(mat, a0, b0, c0, c0, o); } for (let i = 0; i < n; i++) { const p = P[i], u = P[(i + 1) % n]; k.quad(mat, [p[0], .5, p[1]], [u[0], .5, u[1]], [u[0], -.5, u[1]], [p[0], -.5, p[1]], { col: [1.3, 1.3, 1.3] }); } }
/** Tôle arrachée : feuille pliée, froissée, un coin rabattu ; deux faces et une tranche claire. */
function froisse(k, mat) {
  const X = [-.5, -.24, .06, .3, .5], W = [-.5, -.1, .24, .5], h = (i, j) => { const x = Math.sin(i * 91.7 + j * 47.3) * 9631.7; return x - Math.floor(x) - .5; }, V = X.map((x, i) => W.map((z, j) => [x + h(i, j) * .13, -.36 + .7 * Math.abs(x + .1) ** 1.2 + (i === 4 && j === 3 ? .34 : 0) + h(j + 5, i) * .2, z * (1 - .16 * (i & 1)) + h(i + 9, j) * .1])), e = .1, d = p => [p[0], p[1] - e, p[2]];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const a0 = V[i][j], b0 = V[i][j + 1], c0 = V[i + 1][j + 1], d0 = V[i + 1][j]; k.quad(mat, a0, b0, c0, c0, { col: [1, 1, 1] }); k.quad(mat, a0, c0, d0, d0, { col: [1, 1, 1] }); k.quad(mat, d(c0), d(b0), d(a0), d(a0), { col: [.6, .6, .6] }); k.quad(mat, d(d0), d(c0), d(a0), d(a0), { col: [.6, .6, .6] }); }
  const T = [...V.map(l => l[0]), ...V[4].slice(1), ...V.slice(0, 4).reverse().map(l => l[3]), V[0][2], V[0][1]]; T.forEach((p, i) => { const u = T[(i + 1) % T.length]; k.quad(mat, p, u, d(u), d(p), { col: [1.4, 1.4, 1.4] }); });
}
/** Éclats par matière, dans un cube de 1 m : le musée les montre (éclats.*). */
export const ECLATS = { wood: echarde, glass: tesson, metal: froisse };

export function createCasse(ctx, mats, group, vivant) {
  const { M, U } = mats, ev = ctx.events, UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
  let objets = [], grille = new Map(), par = null, faits = [], corps = [], lourds = [], marque = 0, pools = new Map(), cols = new Map();
  const a = V(), b = V(), c = V(), d = V(), e = V(), n = V(), r = V(), w = V(), t = V(), q = Q(), q2 = Q(), mi = new THREE.Matrix4(), hit = { point: V(), normal: V(), distance: 0, surface: '', object: null, mover: null };

  // ---------- mise en place ----------
  /** x : époque préparée par level/index.js. S'y ajoutent les arbres du décor naturel (ctx.env.cassables). */
  function setEra(x) {
    vide(); par = x.cas?.par ?? new Map(); cols.clear(); for (const m of x.colliders) if (m.name.endsWith(':cassable')) cols.set(m.userData.surface, m);
    objets = []; grille = new Map(); for (const B of x.k.cassables) ajoute(B); for (const B of ctx.env?.cassables ?? []) ajoute(B);
    for (const p of pools.values()) { p.im.removeFromParent(); p.im.dispose(); p.im.geometry.dispose(); } pools.clear(); for (const o of objets) if (o.G.mode === 'eclate') { const m = matiereDe(o); if (m && !pools.has(m) && pools.size < 8) pools.set(m, reserve(m, FORMES[o.G.mat])); }
  }
  function ajoute(B) {
    const o = B.objet ??= { ...B, G: { ...GENRES[B.genre] ?? GENRES.caisse, ...B.o }, id: objets.length, fait: false, vu: 0 }; if (B.instance && !o.lie) o.lie = feuilles(B.instance); o.id = objets.length; o.fait = false; o.vu = 0; objets.push(o); const X = o.boite; o.R = Math.hypot(X.hx, X.hz); X.c = Math.cos(X.yaw); X.s = Math.sin(X.yaw);
    for (let i = Math.floor((X.x - o.R) / CASE); i <= Math.floor((X.x + o.R) / CASE); i++) for (let j = Math.floor((X.z - o.R) / CASE); j <= Math.floor((X.z + o.R) / CASE); j++) { const k = i * 4096 + j; let L = grille.get(k); if (!L) grille.set(k, L = []); L.push(o); }
  }
  function voisins(X, R) { const L = []; for (let i = Math.floor((X.x - R) / CASE); i <= Math.floor((X.x + R) / CASE); i++) for (let j = Math.floor((X.z - R) / CASE); j <= Math.floor((X.z + R) / CASE); j++) { const l = grille.get(i * 4096 + j); if (l) L.push(...l); } return L; }
  /** Houppier instancié d'un arbre du bâti : il suit son tronc. */
  function feuilles({ def, i }) { const m0 = def.M[i].clone(), m = new THREE.Matrix4(); return (q, base, p) => { const im = def.dyn?.im; if (!im) return; if (q) m.makeRotationFromQuaternion(q).multiply(mi.makeTranslation(-base.x, -base.y, -base.z)).premultiply(mi.makeTranslation(p.x, p.y, p.z)).multiply(m0); else m.copy(m0); im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; }; }
  /** Matière des gravats : la pierre ou le bois de l'objet avant sa ferraille, sinon ce qu'il a de plus. */
  const FERS = new Set(['paint', 'fer', 'steel', 'dark', 'rust', 'panel', 'grating']), dure = o => o.G.mat === 'concrete' || o.G.mat === 'rock' || o.G.mat === 'wood';
  const matiereDe = o => { let m = null, k = 0; for (const l of o.lots) { const n = l.n * (dure(o) && FERS.has(l.mat) ? .001 : 1); if (n > k && par.get(l.mat)?.ombre) { k = n; m = l.mat; } } return m; };
  /** Éclat de maçonnerie : cube à arêtes rompues, faces planes, jamais d'équerre. */
  function bris(k, mat) {
    const h = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); }, c = new THREE.Vector3(), P = [], F = []; for (let i = 0; i < 8; i++) { const v = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]; for (let a = 0; a < 3; a++) { const p = v.map((x, q) => x * (.5 - .12 * h(i, q))); p[a] *= .45 + .5 * h(i, 7 + a); P.push(p); } } // chaque coin est coupé en trois
    for (let a = 0; a < 3; a++) for (const s of [0, 1]) { const u = (a + 1) % 3, w = (a + 2) % 3, L = []; for (let i = 0; i < 8; i++) if ((i >> a & 1) === s) for (const b of [u, w]) L.push(P[i * 3 + b]); F.push(L); } for (let i = 0; i < 8; i++) F.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
    for (let a = 0; a < 3; a++) for (let i = 0; i < 8; i++) if (!(i >> a & 1)) { const j = i | 1 << a, u = (a + 1) % 3, w = (a + 2) % 3; F.push([P[i * 3 + u], P[i * 3 + w], P[j * 3 + w], P[j * 3 + u]]); }
    for (const L of F) { c.set(0, 0, 0); for (const p of L) c.add(a.fromArray(p)); c.divideScalar(L.length); n.copy(c).normalize(); d.fromArray(L[0]).sub(c); d.addScaledVector(n, -d.dot(n)).normalize(); e.crossVectors(n, d); const O = L.map(p => [Math.atan2(a.fromArray(p).sub(c).dot(e), a.dot(d)), p]).sort((x, y) => x[0] - y[0]).map(x => x[1]); for (let i = 1; i + 1 < O.length; i++) k.quad(mat, O[0], O[i], O[i + 1], O[i + 1], { col: [1, 1, 1] }); }
  }
  const FORMES = { ...ECLATS, concrete: bris, rock: bris };
  function reserve(mat, forme) { const k = new Kit({ era: 'nuit', decay: 0 }); k.exposure = .8; if (forme) forme(k, mat); else k.box(mat, 0, -.5, 0, 1, 1, 1, { c: .18 }); const g = [...k.buckets.values()][0].geometry(), im = new THREE.InstancedMesh(g, M[mat], GRAVATS); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.name = 'gravats:' + mat; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.matrixAutoUpdate = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setMatrixAt(0, mi.makeTranslation(0, -900, 0)); im.count = 1; group.add(im); return { im, n: 1 }; }

  // ---------- rectangles au sol ----------
  const A = { x: 0, z: 0, ux: 1, uz: 0, vx: 0, vz: 1, hx: 1, hz: 1 }, N = { x: 0, z: 0, d: 0 };
  /** Emprise d'un engin : u vers sa droite, v vers son arrière. */
  function emprise(C, plus) { const T = C.T.taille; let x = C.dr.x, z = C.dr.z; const l = Math.hypot(x, z) || 1; x /= l; z /= l; A.x = C.pos.x; A.z = C.pos.z; A.ux = x; A.uz = z; A.vx = -z; A.vz = x; A.hx = T[0] / 2 + .03 + plus * Math.abs(C.vel.x * x + C.vel.z * z); A.hz = T[2] / 2 + .03 + plus * Math.abs(-C.vel.x * z + C.vel.z * x); }
  /** L'emprise A touche-t-elle le rectangle (bx, bz, demi-tailles, axe) ? N : normale de A vers lui, d : enfoncement. */
  function touche(bx, bz, hx, hz, c0, s0) {
    const dx = bx - A.x, dz = bz - A.z, px = c0, pz = -s0, rx = s0, rz = c0; let best = 1e9;
    for (let i = 0; i < 4; i++) { const x = i === 0 ? A.ux : i === 1 ? A.vx : i === 2 ? px : rx, z = i === 0 ? A.uz : i === 1 ? A.vz : i === 2 ? pz : rz, k = dx * x + dz * z, o = A.hx * Math.abs(A.ux * x + A.uz * z) + A.hz * Math.abs(A.vx * x + A.vz * z) + hx * Math.abs(px * x + pz * z) + hz * Math.abs(rx * x + rz * z) - Math.abs(k); if (o <= 0) return false; if (o < best) { best = o; const g = k < 0 ? -1 : 1; N.x = x * g; N.z = z * g; } } N.d = best; return true;
  }

  /** Grand objet : l'engin touche-t-il vraiment une de ses pièces ? Il passe sous un auvent, entre deux poteaux, sous la toile d'un parasol. N : normale contre la pièce. */
  function pieceTouchee(o, y0, y1) { const L = o.pieces ??= piecesDe(o); if (!L.length) return true; for (const B of L) if (B.y1 > y0 && B.y0 < y1 && touche(B.x, B.z, B.hx, B.hz, B.c, B.s)) return true; return false; }
  /** Boîtes des pièces de collision de l'objet (triangles reliés), dans l'axe de sa boîte. */
  function piecesDe(o) {
    const R = [], { c, s } = o.boite; for (const x of o.cols) { if (x.peau) continue; const P = ctx.physics.sommets(x.mesh ?? cols.get(x.surf), x.s, x.n); if (!P) continue; const nt = x.n / 3, up = Array.from({ length: nt }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, vus = new Map(), G = new Map();
      for (let i = 0; i < x.n; i++) { const j = i * 3, k = `${Math.round(P[j] * 100)},${Math.round(P[j + 1] * 100)},${Math.round(P[j + 2] * 100)}`, z = vus.get(k), t0 = i / 3 | 0; if (z === undefined) vus.set(k, t0); else up[top(t0)] = top(z); }
      for (let i = 0; i < x.n; i++) { const g = top(i / 3 | 0), j = i * 3, u = P[j] * c - P[j + 2] * s, y = P[j + 1], v = P[j] * s + P[j + 2] * c; let b = G.get(g); if (!b) G.set(g, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); if (u < b[0]) b[0] = u; if (u > b[3]) b[3] = u; if (y < b[1]) b[1] = y; if (y > b[4]) b[4] = y; if (v < b[2]) b[2] = v; if (v > b[5]) b[5] = v; }
      for (const b of G.values()) { const u = (b[0] + b[3]) / 2, v = (b[2] + b[5]) / 2; R.push({ x: u * c + v * s, z: -u * s + v * c, y0: b[1], y1: b[4], hx: (b[3] - b[0]) / 2, hz: (b[5] - b[2]) / 2, c, s }); } }
    return R;
  }

  // ---------- un engin avance ----------
  /**
   * C : corps d'un engin (sim.js). force : trace ou engin mené par un personnage, il casse tout ce qu'il traverse sans être freiné. by : 'player' | 'ghost' | acteur.
   * Appelé à chaque pas de simulation, avant les contacts avec le décor : ce qui cède n'arrête plus la coque.
   */
  function heurte(C, h, force = false, by = 'player') {
    if (!objets.length) return; const m = C.T.masse, P = C.pos, vit = Math.hypot(C.vel.x, C.vel.z); if (vit < .15 && Math.abs(C.cmd.gaz) < .05) return; emprise(C, h * 1.5); const y0 = P.y + .1, y1 = P.y + C.T.taille[1], Z = C.T.taille[2] / 2 + 1; marque++;
    for (let i = Math.floor((P.x - Z) / CASE); i <= Math.floor((P.x + Z) / CASE); i++) for (let j = Math.floor((P.z - Z) / CASE); j <= Math.floor((P.z + Z) / CASE); j++) {
      const L = grille.get(i * 4096 + j); if (L) for (const o of L) {
        if (o.fait || o.vu === marque) continue; o.vu = marque; const X = o.boite; if (X.y1 < y0 || X.y0 > y1 || Math.hypot(X.x - P.x, X.z - P.z) > Z + o.R + .6 || !touche(X.x, X.z, X.hx, X.hz, X.c, X.s) || o.R > .9 && !pieceTouchee(o, y0, y1)) continue;
        const nx = N.x, nz = N.z, vn = C.vel.x * nx + C.vel.z * nz; if (force ? vit < 1 : vn < .05 && C.cmd.gaz * (C.av.x * nx + C.av.z * nz) <= 0) continue;
        const pousse = Math.max(0, C.cmd.gaz * C.T.a * .35 * (C.av.x * nx + C.av.z * nz)); if (!force && m * (Math.max(0, vn) + pousse) < o.G.tenue) continue;
        // point de contact : le coin de l'objet le plus avancé dans l'engin
        const du = (X.x - A.x) * A.ux + (X.z - A.z) * A.uz, dv = (X.x - A.x) * A.vx + (X.z - A.z) * A.vz, u = clamp(du, -A.hx, A.hx), v = clamp(dv, -A.hz, A.hz); e.set(A.x + A.ux * u + A.vx * v, clamp(P.y + .7, X.y0 + .05, Math.max(X.y0 + .06, X.y1 - .02)), A.z + A.uz * u + A.vz * v);
        let dvit = 0; if (!force) { const leger = o.G.mode === 'pousse' ? 0 : o.G.masse * .65; dvit = Math.min(Math.max(0, vn) * .8, (o.G.tenue * .5 + leger * Math.max(0, vn)) / m); if (dvit > 0) freine(C, e, nx, nz, dvit); }
        casse(o, { p: e, v: C.vel, nx, nz, vn: Math.max(vn, force ? vit * .7 : 1), m, by });
      }
    }
    for (const B of lourds) if (Math.abs(B.p.x - P.x) < Z + B.R && Math.abs(B.p.z - P.z) < Z + B.R && B.p.y + B.e.y > y0 && B.p.y - B.e.y < y1) pousseCorps(C, B, m, force);
    for (const B of corps) { if (B.lourd || B.G.masse > 130 || B.mort || Math.abs(B.p.x - P.x) > Z || Math.abs(B.p.z - P.z) > Z || B.p.y > y1 || B.p.y < P.y - .3 || vit < 2) continue; const x = B.p.x - A.x, z = B.p.z - A.z; if (Math.abs(x * A.ux + z * A.uz) > A.hx || Math.abs(x * A.vx + z * A.vz) > A.hz || B.v.x * C.vel.x + B.v.z * C.vel.z > vit * vit * .7) continue; B.v.set(C.vel.x * 1.02, Math.max(B.v.y, vit * .08), C.vel.z * 1.02); B.w.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(vit * .4); B.dort = false; B.calme = 0; } // débris au sol : l'engin les chasse
  }
  function freine(C, p, nx, nz, dv) { const j = -dv; C.vel.x += nx * j; C.vel.z += nz * j; r.subVectors(p, C.cg); r.y = 0; w.set(nx * j, 0, nz * j); w.crossVectors(r.clone(), w).multiplyScalar(.3); C.rot.add(C.tourne(w)); if (dv > C.choc) { C.choc = dv; C.chocN.set(-nx, 0, -nz); C.chocP.copy(p); } C.dort = false; }
  /** Voiture garée, benne : les deux masses se partagent l'élan. */
  function pousseCorps(C, B, m, force) {
    a.set(1, 0, 0).applyQuaternion(B.q); const l = Math.hypot(a.x, a.z) || 1; if (!touche(B.p.x, B.p.z, B.e.x, B.e.z, a.x / l, -a.z / l)) return; const nx = N.x, nz = N.z, mb = B.G.masse, vn = (C.vel.x - B.v.x) * nx + (C.vel.z - B.v.z) * nz, k = B.bloque > 0 ? 0 : force ? 1 : m / (m + mb), ov = Math.min(N.d, .25);
    B.p.x += nx * ov * k; B.p.z += nz * ov * k; if (!force) { C.pos.x -= nx * ov * (1 - k); C.pos.z -= nz * ov * (1 - k); C.cg.x -= nx * ov * (1 - k); C.cg.z -= nz * ov * (1 - k); } B.dort = false; B.calme = 0; if (vn <= 0) return;
    const j = (B.bloque > 0 ? vn * m : vn * 1.08 / (1 / m + 1 / mb)), u = clamp((B.p.x - A.x) * A.ux + (B.p.z - A.z) * A.uz, -A.hx, A.hx), v = clamp((B.p.x - A.x) * A.vx + (B.p.z - A.z) * A.vz, -A.hz, A.hz); e.set(A.x + A.ux * u + A.vx * v, B.p.y, A.z + A.uz * u + A.vz * v);
    if (!force) freine(C, e, nx, nz, j / m); if (B.bloque > 0) return; B.v.x += nx * j / mb; B.v.z += nz * j / mb; B.w.y += clamp(((e.z - B.p.z) * nx - (e.x - B.p.x) * nz) * j / (mb * (B.e.x ** 2 + B.e.z ** 2) * .5), -4, 4); if (vn > 3 && (B.bruit ?? -9) < T - .25) { B.bruit = T; son(B.G.mat, e, vn / 14); ctx.vfx?.sparks?.(e, n.set(-nx, .4, -nz), { n: 26, speed: 6, spread: 1, life: .6, size: .01 }); }
  }

  // ---------- un objet cède ----------
  let T = 0; const son = (mat, p, k) => { const [nom, vol, rate] = BRUIT[mat] ?? BRUIT.metal; k = clamp(k, .25, 1.4); ctx.audio?.play?.(nom, { pos: p.clone(), vol: vol * (.5 + .6 * k), rate: rate * (.92 + Math.random() * .16) * (1.12 - .15 * k) }); };
  /** f : { p, v (vitesse de ce qui frappe), nx, nz, vn, m, by }. */
  function casse(o, f) {
    if (o.fait) return; o.fait = true; const X = o.boite, mode = o.G.mode, fait = { o, effaces: [], avant: [], remets: [] }; faits.push(fait); const ph = ctx.physics;
    for (const x of o.cols) { const m = x.mesh ?? cols.get(x.surf), g = m && ph?.efface?.(m, x.s, x.n); if (g) fait.effaces.push(g); } const P = ctx.player; if (P?.body && !P.body.mover && P.body.grounded && Math.abs(P.pos.x - X.x) < X.hx + 1 && Math.abs(P.pos.z - X.z) < X.hz + 1) P.body.grounded = false;
    eteint(o, fait); if (o.vifs.length) vivant.arracher(o.source ?? o.vifs[0].cas);
    const k = clamp(f.vn / 14, .2, 1.4), mat = o.G.mat, haut = X.y1 - X.y0;
    if (mode === 'arbre') couche(o, f, fait); else { const s = o.lots.length ? morceaux(o, mode === 'eclate') : null; if (mode === 'eclate' && (!s || s.length < 4)) { const m0 = matiereDe(o), fers = dure(o) && s ? s.filter(y => y.v.every(([m]) => FERS.has(m) && m !== m0)) : []; for (const S of fers) lance(o, S, f, fait, mode); if (s) { const x = groupeDe(s.filter(y => !fers.includes(y)).flatMap(y => y.v)); garde(x, fait); cache(x); } gravats(o, f, fait); } else if (s) for (const S of mode === 'eclate' ? s : [fusionne(s)]) lance(o, S, f, fait, mode); }
    // poussière, étincelles, bruit
    c.copy(f.p); n.set(-f.nx, .5, -f.nz).normalize(); d.set(f.v.x, 1, f.v.z).normalize(); const V3 = ctx.vfx, dur = mat === 'concrete' || mat === 'rock';
    V3?.impact?.(c, n, mat === 'plante' ? 'wood' : mat === 'tissu' ? 'dirt' : mat, { power: .8 + k, mover: true }); if (mat === 'metal') V3?.sparks?.(c, d, { n: Math.round(18 + 40 * k), speed: 5 + 6 * k, spread: .9, life: .8, size: .011 });
    V3?.smoke?.(c, { n: dur ? 7 : 3, size: (dur ? .9 : .45) * (.7 + k * .5), grow: 2.2, life: dur ? 3.2 : 1.8, speed: 1.5 + 2 * k, spread: 1.2, alpha: dur ? .5 : .3, rgb: POUSSIERE[mat] ?? POUSSIERE.metal, rise: .15, dir: d }); if (dur) for (let i = 0; i < 3; i++) { a.set(X.x + (Math.random() - .5) * X.hx * 1.6, X.y0 + haut * Math.random() * .7, X.z + (Math.random() - .5) * X.hz * 1.6); V3?.smoke?.(a, { n: 2, size: .8, grow: 2.2, life: 3, speed: 1, spread: 1.4, alpha: .4, rgb: POUSSIERE[mat], rise: .1 }); }
    son(mat, c, k); if (o.G.masse > 300 || mat === 'concrete') son(mat === 'metal' ? 'concrete' : mat, c, k * 1.1); if (o.lots.some(l => l.mat === 'glass' || l.mat === 'window' || l.mat === 'croisee')) son('glass', c, k);
    // ce qui était posé dessus ou dedans suit
    for (const g of new Set(voisins(X, o.R))) { const Y = g.boite; if (g.fait || g === o || Y.y0 < X.y0 + .25 || Y.y0 > X.y1 + .25) continue; const dx = Y.x - X.x, dz = Y.z - X.z; if (Math.abs(dx * X.c - dz * X.s) > X.hx || Math.abs(dx * X.s + dz * X.c) > X.hz) continue; casse(g, { ...f, p: new THREE.Vector3(Y.x, Y.y0 + .1, Y.z), v: f.v.clone().multiplyScalar(.6), vn: f.vn * .6 }); }
    ev?.emit('casse', { objet: o, genre: o.genre, by: f.by, pos: c.clone(), force: k });
  }
  /** Lampes, enseignes et taches de lumière portées par l'objet. */
  function eteint(o, fait) {
    for (const l of o.lamps) { const p = l.power, k = l.flick; l.power = 0; l.flick = 0; fait.remets.push(() => { l.power = p; l.flick = k; }); }
    for (const l of o.lots) { const x = par.get(l.mat), feu = l.mat === 'lamp' || l.mat === 'led' ? 1 : l.mat === 'enseigne' || l.mat === 'croisee' ? 2 : 0; if (!feu || !x) continue; const C = x.lot.geometry.attributes.color, av = C.array.slice(l.s * 4, (l.s + l.n) * 4); for (let i = l.s * 4; i < (l.s + l.n) * 4; i += 4) if (feu === 1) { C.array[i] = C.array[i + 1] = C.array[i + 2] = 5; } else C.array[i + 3] = 0; maj(C, l.s, l.n); fait.remets.push(() => { C.array.set(av, l.s * 4); maj(C, l.s, l.n); }); if (feu === 1 && ctx.vfx) { a.set(0, 0, 0); const P = x.lot.geometry.attributes.position.array; for (let i = l.s; i < l.s + l.n; i++) a.add(b.fromArray(P, i * 3)); a.divideScalar(l.n); ctx.vfx.sparks?.(a, UP, { n: 30, speed: 4, spread: 1.3, life: .9, size: .01 }); } }
    const L = U.uLueurs.value, D = L?.image?.data, C = L?.image?.width; if (!o.feux.length || !D || C !== 512) return; const S = 640, k = S / C; for (const [x, z, col, p, h] of o.feux) { if (!p) continue; const R = Math.min(26, h * 4.6), i0 = Math.max(0, Math.floor((x - R + S / 2) / k)), i1 = Math.min(C - 1, Math.ceil((x + R + S / 2) / k)), j0 = Math.max(0, Math.floor((z - R + S / 2) / k)), j1 = Math.min(C - 1, Math.ceil((z + R + S / 2) / k)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + .5) * k - S / 2 - x, dz = (j + .5) * k - S / 2 - z, d2 = dx * dx + dz * dz; if (d2 > R * R) continue; const f = 1 - d2 / (R * R), I = 5.6 * p * f * f / Math.pow(1 + d2 / (h * h), 1.5), q = (j * C + i) * 4; for (let e = 0; e < 3; e++) { const A0 = (D[q + e] / 255) ** 2 * 4; D[q + e] = Math.sqrt(Math.max(0, A0 - col[e] * I) / 4) * 255; } } } lueursSales = true; L.needsUpdate = true;
  }
  let lueursSales = false, lueurs0 = null;

  // ---------- morceaux ----------
  const maj = (at, s, k) => { at.addUpdateRange(s * at.itemSize, k * at.itemSize); at.needsUpdate = true; };
  /** Morceaux de l'objet : ses pièces (sommets reliés ou confondus), réunies en douze groupes au plus. Un morceau : { v: [[matière, sommets]], n }. */
  function morceaux(o, coupe) {
    const P = []; for (const l of o.lots) { const x = par.get(l.mat); if (!x) continue; if (!coupe) { P.push({ v: [[l.mat, Uint32Array.from({ length: l.n }, (_, i) => l.s + i)]] }); continue; }
      const up = new Int32Array(l.n).map((_, i) => i), top = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }, pos = x.lot.geometry.attributes.position.array, vus = new Map(); for (let i = 0; i < l.n; i++) { const j = (l.s + i) * 3, k = `${Math.round(pos[j] * 200)},${Math.round(pos[j + 1] * 200)},${Math.round(pos[j + 2] * 200)}`, z = vus.get(k); if (z === undefined) vus.set(k, i); else up[top(i)] = top(z); }
      for (let i = l.i; i < l.i + l.ni; i += 3) { const p = top(x.index[i] - l.s); up[top(x.index[i + 1] - l.s)] = p; up[top(x.index[i + 2] - l.s)] = p; } const g = new Map(); for (let i = 0; i < l.n; i++) { const z = top(i); let L = g.get(z); if (!L) g.set(z, L = []); L.push(l.s + i); } for (const L of g.values()) P.push({ v: [[l.mat, Uint32Array.from(L)]] }); }
    if (!coupe || P.length < 4) return P; for (const p of P) mesure(p); P.sort((x, y) => y.vol - x.vol); const G0 = P.slice(0, 14); for (const p of P.slice(14)) { let best = null, l = 1e9; for (const g of G0) { const k = Math.max(0, Math.abs(p.c.x - g.c.x) - g.e.x) + Math.max(0, Math.abs(p.c.y - g.c.y) - g.e.y) + Math.max(0, Math.abs(p.c.z - g.c.z) - g.e.z); if (k < l) { l = k; best = g; } } best.v.push(...p.v); } return G0;
  }
  const fusionne = L => ({ v: L.flatMap(x => x.v) }), groupeDe = v => ({ v });
  function mesure(S, yaw = 0) { const cs = Math.cos(yaw), sn = Math.sin(yaw), B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const [m, L] of S.v) { const P = par.get(m).lot.geometry.attributes.position.array; for (const i of L) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], u = x * cs - z * sn, v = x * sn + z * cs; if (u < B[0]) B[0] = u; if (u > B[3]) B[3] = u; if (y < B[1]) B[1] = y; if (y > B[4]) B[4] = y; if (v < B[2]) B[2] = v; if (v > B[5]) B[5] = v; } } const u = (B[0] + B[3]) / 2, v = (B[2] + B[5]) / 2; S.c = new THREE.Vector3(u * cs + v * sn, (B[1] + B[4]) / 2, -u * sn + v * cs); S.e = new THREE.Vector3(Math.max(.02, (B[3] - B[0]) / 2), Math.max(.02, (B[4] - B[1]) / 2), Math.max(.02, (B[5] - B[2]) / 2)); S.vol = S.e.x * S.e.y * S.e.z; return S; }
  /** Garde la place d'origine des sommets, et élargit les cases de dessin autour. */
  function garde(S, fait) { S.g = S.v.map(([m, L]) => { const x = par.get(m), A0 = x.lot.geometry.attributes, p = new Float32Array(L.length * 3), k = new Int8Array(L.length * 3); let lo = 1e9, hi = 0; for (let i = 0; i < L.length; i++) { const j = L[i] * 3; for (let z = 0; z < 3; z++) { p[i * 3 + z] = A0.position.array[j + z]; k[i * 3 + z] = A0.normal.array[j + z]; } if (L[i] < lo) lo = L[i]; if (L[i] > hi) hi = L[i]; } for (const l of [x.lot, x.ombre && x.ombre !== true ? x.ombre : null]) if (l) elargir(l, p[0], p[1], p[2]); return { x, L, p, k, lo, hi }; }); fait.avant.push(S); }
  function elargir(l, x, y, z) { const K = l.cases; K.r0 ??= K.c.slice(); for (let i = 0; i < K.n; i++) { const k = i * 4, D = Math.hypot(K.c[k] - x, K.c[k + 1] - y, K.c[k + 2] - z); if (D < K.r0[k + 3] + 3) K.c[k + 3] = Math.max(K.c[k + 3], K.r0[k + 3] + 26); } l.version = -1; }
  const ecrit = g => { const n0 = g.hi - g.lo + 1, A0 = g.x.lot.geometry.attributes; maj(A0.position, g.lo, n0); maj(A0.normal, g.lo, n0); if (g.x.ombre) maj(g.x.ombre.geometry.attributes.position, g.x.base + g.lo, n0); };
  function cache(S) { for (const g of S.g) { const P = g.x.lot.geometry.attributes.position.array, O = g.x.ombre ? g.x.ombre.geometry.attributes.position.array : null; for (const i of g.L) { P[i * 3] = P[i * 3 + 2] = 0; P[i * 3 + 1] = -900; if (O) { const j = (g.x.base + i) * 3; O[j] = O[j + 2] = 0; O[j + 1] = -900; } } ecrit(g); } }
  /** Place les sommets : rotation Q0 autour de c, puis position p. */
  function pose(S, c0, Q0, p) {
    const { x: qx, y: qy, z: qz, w: qw } = Q0, xx = 1 - 2 * (qy * qy + qz * qz), xy = 2 * (qx * qy - qz * qw), xz = 2 * (qx * qz + qy * qw), yx = 2 * (qx * qy + qz * qw), yy = 1 - 2 * (qx * qx + qz * qz), yz = 2 * (qy * qz - qx * qw), zx = 2 * (qx * qz - qy * qw), zy = 2 * (qy * qz + qx * qw), zz = 1 - 2 * (qx * qx + qy * qy);
    for (const g of S.g) { const A0 = g.x.lot.geometry.attributes, P = A0.position.array, K = A0.normal.array, O = g.x.ombre ? g.x.ombre.geometry.attributes.position.array : null, B = g.x.base; for (let i = 0; i < g.L.length; i++) { const s = i * 3, j = g.L[i] * 3, x = g.p[s] - c0.x, y = g.p[s + 1] - c0.y, z = g.p[s + 2] - c0.z, X = xx * x + xy * y + xz * z + p.x, Y = yx * x + yy * y + yz * z + p.y, Z = zx * x + zy * y + zz * z + p.z; P[j] = X; P[j + 1] = Y; P[j + 2] = Z; if (O) { const o = B * 3 + j; O[o] = X; O[o + 1] = Y; O[o + 2] = Z; } const u = g.k[s], v = g.k[s + 1], w0 = g.k[s + 2]; K[j] = xx * u + xy * v + xz * w0; K[j + 1] = yx * u + yy * v + yz * w0; K[j + 2] = zx * u + zy * v + zz * w0; } ecrit(g); }
  }

  // ---------- corps qui tombent, volent, glissent ----------
  function lance(o, S, f, fait, mode) {
    const yaw = mode === 'eclate' ? 0 : o.boite.yaw; mesure(S, yaw); garde(S, fait); const q0 = Q().setFromAxisAngle(UP, yaw), lourd = mode === 'pousse', B = { S, o, G: { ...o.G, masse: mode === 'eclate' ? Math.max(1, o.G.masse / 10) : o.G.masse }, c0: S.c.clone(), p: S.c.clone(), q: q0.clone(), q0i: q0.clone().invert(), e: S.e.clone(), v: V(), w: V(), R: Math.hypot(S.e.x, S.e.z), dort: false, calme: 0, sol: null, lourd, bloque: 0, bruit: T + .1, tour: 0 };
    if (mode === 'tombe') B.e.set(Math.min(B.e.x, Math.max(.08, o.boite.hx + .04)), B.e.y, Math.min(B.e.z, Math.max(.08, o.boite.hz + .04))); // les bras d'un lampadaire ne comptent pas
    const vit = Math.hypot(f.v.x, f.v.z);
    if (lourd) { const j = f.vn / (1 / f.m + 1 / o.G.masse) / o.G.masse; B.v.set(f.nx * j, 0, f.nz * j); B.w.y = clamp(((f.p.z - B.p.z) * f.nx - (f.p.x - B.p.x) * f.nz) * j / ((B.e.x ** 2 + B.e.z ** 2) * .5), -4, 4); const src = B.src = { corps: B, size: [B.e.x * 2, B.e.y * 2, B.e.z * 2], surface: o.G.mat === 'concrete' ? 'concrete' : 'metal', off: false, at: (_, p, r0) => { p.copy(B.p); r0.copy(B.q); } }; ctx.physics?.ajoute(src); fait.remets.push(() => ctx.physics?.retire(src)); lourds.push(B); }
    else {
      const k = mode === 'tombe' ? .5 : mode === 'vole' ? 1.0 : .55 + Math.random() * .6, h = Math.random; B.v.set(f.v.x * k + f.nx * vit * .12, mode === 'tombe' ? .4 : (.06 + .12 * h()) * vit + .8, f.v.z * k + f.nz * vit * .12);
      if (mode === 'tombe') { w.set(f.v.z, 0, -f.v.x).normalize(); B.w.copy(w).multiplyScalar(-Math.min(3.2, vit * .22 / Math.max(.6, B.e.y * .5))); B.w.y = (h() - .5) * 1.5; } // le pied part devant, la tête revient sur l'engin
      else { r.subVectors(B.p, f.p); if (mode === 'eclate') B.v.addScaledVector(r.normalize(), 1 + vit * .18); B.w.set(h() - .5, h() - .5, h() - .5).multiplyScalar(2 + vit * .5); w.set(f.v.z, 0, -f.v.x).multiplyScalar(.14); B.w.add(w); if (f.haut) B.v.y += f.haut; }
      B.v.clampLength(0, 34); B.w.clampLength(0, 14);
    } corps.push(B); return B;
  }
  /** L'objet n'était qu'un bloc : il part en gravats de sa matière et de sa couleur. */
  function gravats(o, f, fait) {
    const m = matiereDe(o), pool = pools.get(m) ?? pools.values().next().value; if (!pool) return; const X = o.boite, h = X.y1 - X.y0, vol = 8 * X.hx * X.hz * h / 2, nb = clamp(Math.round(Math.cbrt(vol) * 16), 9, 34), F = GRAVAT[o.G.mat] ?? GRAVAT.concrete, cote = clamp(Math.cbrt(vol / nb) * .95, .06, .36), col = new THREE.Color(.8, .8, .8), x = par.get(m), l = o.lots.find(l => l.mat === m); if (x && l) { const C = x.lot.geometry.attributes.color.array; let s = [0, 0, 0]; for (let i = l.s; i < l.s + l.n; i++) for (let z = 0; z < 3; z++) s[z] += C[i * 4 + z]; col.setRGB(s[0] / l.n / 255, s[1] / l.n / 255, s[2] / l.n / 255); }
    for (let i = 0; i < nb && pool.n < GRAVATS; i++) {
      const u = (Math.random() * 2 - 1) * X.hx, v = (Math.random() * 2 - 1) * X.hz, k = cote * (.35 + 1.25 * Math.random() ** 1.6), id = pool.n++; pool.im.count = pool.n; pool.im.setColorAt(id, col); pool.im.instanceColor.needsUpdate = true; const p = new THREE.Vector3(X.x + u * X.c + v * X.s, X.y0 + h * (.1 + .85 * Math.random()), X.z - u * X.s + v * X.c), vit = Math.hypot(f.v.x, f.v.z), loin = Math.hypot(p.x - f.p.x, p.z - f.p.z), g = Math.exp(-loin * .35);
      const B = { pool, id, o, G: { ...o.G, masse: 8 }, p, q: Q().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)), e: new THREE.Vector3(F[0] * k * (.55 + .9 * Math.random()), F[1] * k, F[2] * k * (.6 + .7 * Math.random())).multiplyScalar(.5 * (o.G.mat === 'wood' ? 1.4 : 1)), v: V(), w: V(), dort: false, calme: 0, sol: null, bloque: 0, bruit: T + .1, tour: 0 }; B.R = B.e.length(); B.v.set(f.v.x * g * (.4 + Math.random() * .7) + (Math.random() - .5) * 2.5, (.5 + Math.random() * .16 * vit) * g + .4, f.v.z * g * (.4 + Math.random() * .7) + (Math.random() - .5) * 2.5); B.w.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(10); corps.push(B);
    } void fait;
  }
  const coin = V();
  function avance(B, dt) {
    const ph = ctx.physics; B.v.y -= G * dt; const vit = B.v.length(); B.bloque = Math.max(0, B.bloque - dt);
    if (vit > 1.2 || B.lourd && vit > .3) { a.copy(B.v).divideScalar(vit); const l = B.lourd ? Math.abs(a.dot(b.set(1, 0, 0).applyQuaternion(B.q))) * B.e.x + Math.abs(a.dot(b.set(0, 0, 1).applyQuaternion(B.q))) * B.e.z : Math.min(B.e.x, B.e.y, B.e.z); ph.sans = true; const h = ph.raycast(B.p, a, vit * dt + l + .03, hit); ph.sans = null; if (h && h.normal.y < .6) { n.copy(h.normal); const vn = B.v.dot(n); if (vn < 0) { B.v.addScaledVector(n, -vn * 1.3); if (-vn > 2.5 && B.bruit < T) { B.bruit = T + .3; son(B.G.mat, h.point, -vn / 20); } } if (B.lourd) B.bloque = .12; else B.v.multiplyScalar(.7); } }
    B.p.addScaledVector(B.v, dt); q.set(B.w.x * dt / 2, B.w.y * dt / 2, B.w.z * dt / 2, 0).multiply(B.q); B.q.set(B.q.x + q.x, B.q.y + q.y, B.q.z + q.z, B.q.w + q.w).normalize();
    if (!B.sol || (B.tour++ & 1) === 0) { ph.sans = true; const h = ph.raycast(a.copy(B.p).setY(B.p.y + .35), DOWN, 30, hit); ph.sans = null; if (h) (B.sol ??= { p: V(), n: V() }).p.copy(h.point), B.sol.n.copy(h.normal.y > .3 ? h.normal : UP); else B.sol = null; }
    if (!B.sol) return; const S = B.sol, E = B.e, ix = 3 / (E.y * E.y + E.z * E.z), iy = 3 / (E.x * E.x + E.z * E.z), iz = 3 / (E.x * E.x + E.y * E.y); let enf = 0, frappe = 0; q2.copy(B.q).invert(); const dur = B.G.mat, reb = dur === 'metal' ? .28 : .14, mu = B.lourd ? .5 : .6;
    const tourner = (R, J) => { w.crossVectors(R, J).applyQuaternion(q2); w.x *= ix; w.y *= iy; w.z *= iz; return w.applyQuaternion(B.q); };
    for (let i = 0; i < 8; i++) {
      r.set(i & 1 ? E.x : -E.x, i & 2 ? E.y : -E.y, i & 4 ? E.z : -E.z).applyQuaternion(B.q); coin.copy(B.p).add(r); const pen = -(coin.sub(S.p).dot(S.n)); if (pen <= 0) continue; if (pen > enf) enf = pen; d.crossVectors(B.w, r).add(B.v); const vn = d.dot(S.n); if (vn >= 0) continue; if (-vn > frappe) frappe = -vn;
      const souple = 1 + b.copy(tourner(r, S.n)).cross(r).dot(S.n), j = -(1 + (vn < -1.2 ? reb : 0)) * vn / souple; t.copy(S.n).multiplyScalar(j); B.v.add(t); B.w.add(tourner(r, t)); d.addScaledVector(S.n, -vn); const vt = d.length(); if (vt > .01) { d.divideScalar(vt); const k = 1 + b.copy(tourner(r, d)).cross(r).dot(d); t.copy(d).multiplyScalar(-Math.min(mu * j + mu * G * dt * .25, vt / k)); B.v.add(t); B.w.add(tourner(r, t)); }
    }
    if (enf > 0) { B.p.addScaledVector(S.n, enf * .6); B.w.multiplyScalar(Math.exp(-(B.lourd ? 1.2 : 2.6) * dt)); if (frappe > 2 && B.bruit < T) { B.bruit = T + .22; if (B.G.masse > 6) son(dur, B.p, frappe / 16); if (dur === 'metal' && B.v.length() > 4) ctx.vfx?.sparks?.(a.copy(S.p), UP, { n: 10, speed: 4, spread: 1, life: .4, size: .008 }); if (B.G.masse > 150 && frappe > 3) ctx.vfx?.smoke?.(a.copy(S.p), { n: 3, size: .7, grow: 2, life: 2, speed: 1, spread: 1.4, alpha: .3, rgb: POUSSIERE.rock, rise: .1 }); }
      if (B.v.lengthSq() < .09 && B.w.lengthSq() < .16) { if ((B.calme += dt) > .35) B.dort = true; } else B.calme = Math.max(0, B.calme - dt * .5); }
  }
  function dessine(B) { if (B.pool) { mi.compose(B.p, B.q, a.copy(B.e).multiplyScalar(2)); B.pool.im.setMatrixAt(B.id, mi); B.pool.sale = true; } else pose(B.S, B.c0, q.copy(B.q).multiply(B.q0i), B.p); }

  // ---------- arbres ----------
  const arbres = [];
  function couche(o, f, fait) {
    const X = o.boite, l = Math.hypot(f.v.x, f.v.z) || 1, L = o.G.haut ?? X.y1 - X.y0, S = o.lots.length ? fusionne(morceaux(o, false)) : null; if (S) garde(S, fait); const B = { o, S, base: new THREE.Vector3(X.x, X.y0 + (o.G.souche ?? .15), X.z), axe: new THREE.Vector3(f.v.z / l, 0, -f.v.x / l), dir: new THREE.Vector3(f.v.x / l, 0, f.v.z / l), L, a: .02, w: Math.min(2.2, .35 + l * .5 / Math.max(1.5, L)), fin: 1.5, reb: 0, u: 0, p: V(), q: Q() };
    ctx.physics.sans = true; a.copy(B.base).addScaledVector(B.dir, L * .75).setY(B.base.y + L * .8 + 2); const h = ctx.physics.raycast(a, DOWN, L * 2 + 20, hit); ctx.physics.sans = null; if (h) B.fin = clamp(Math.PI / 2 - Math.atan2(h.point.y - B.base.y, L * .75) - (o.G.houppier ?? .1), .5, 2.1); B.p.copy(B.base); arbres.push(B); if (o.lie) { fait.remets.push(() => o.lie(null)); }
  }
  function tombe(B, dt) {
    if (B.fini) return; B.w += 1.5 * G / B.L * Math.sin(B.a) * dt; B.w *= Math.exp(-.25 * dt); B.a += B.w * dt; B.u = Math.min(1, B.u + dt * 1.4); if (B.a >= B.fin) { B.a = B.fin; if (B.reb === 0) { a.copy(B.base).addScaledVector(B.dir, B.L * .5); ctx.vfx?.smoke?.(a, { n: 10, size: 1.6, grow: 2.2, life: 3, speed: 2, spread: 1.6, alpha: .4, rgb: POUSSIERE.rock, rise: .1 }); son('wood', a, 1); son('rock', a, clamp(B.L / 12, .3, 1.2)); if (ctx.player?.pos.distanceTo(a) < 25) ctx.player.addShake?.(clamp(B.L / 40, .05, .4)); } B.w *= -.22; if (++B.reb > 3 || Math.abs(B.w) < .05) B.fini = true; }
    B.q.setFromAxisAngle(B.axe, B.a); B.p.copy(B.base).addScaledVector(B.dir, B.u * .35); if (B.S) pose(B.S, B.base, B.q, B.p); B.o.lie?.(B.q, B.base, B.p);
  }

  // ---------- explosions ----------
  /** Une explosion emporte ce qui est léger autour d'elle. */
  function souffle(p, R, by = 'player') { const f = { p: V(), v: V(), nx: 0, nz: 0, vn: 0, m: 4000, by, haut: 0 }; for (const o of [...objets]) { if (o.fait || o.G.mode === 'arbre' && o.G.tenue > SOUFFLE) continue; const X = o.boite, dx = X.x - p.x, dz = X.z - p.z, l = Math.max(.3, Math.hypot(dx, dz) - o.R * .7), dy = p.y < X.y0 ? X.y0 - p.y : p.y > X.y1 ? p.y - X.y1 : 0; if (Math.hypot(l, dy) > R) continue; const k = 1 - Math.hypot(l, dy) / R; if (SOUFFLE * k < o.G.tenue) continue; const h = Math.hypot(dx, dz) || 1; f.nx = dx / h; f.nz = dz / h; f.vn = 4 + 9 * k; f.haut = 2 + 5 * k; f.v.set(f.nx * f.vn, 0, f.nz * f.vn); f.p.set(X.x - f.nx * Math.min(o.R, h), clamp(p.y, X.y0, X.y1), X.z - f.nz * Math.min(o.R, h)); casse(o, f); } }
  ev?.on('courseSaute', x => souffle(x.point, x.radius, 'ghost')); // la course d'une trace abattue : le décor cède sur son passage
  ev?.on('explosion', x => { if (x.point) souffle(x.point, x.radius || 5, x.by); });

  // ---------- à chaque image, à chaque essai ----------
  function update(dt) {
    if (lueurs0 !== U.uLueurs.value) lueurs0 = U.uLueurs.value; if (!(dt > 0)) return; dt = Math.min(dt, .05); T += dt; if (!corps.length && !arbres.length) return; const pas = dt > .02 ? 2 : 1;
    for (const B of corps) { if (B.dort || B.mort) continue; for (let i = 0; i < pas; i++) avance(B, dt / pas); if (B.p.y < -80) { B.mort = B.dort = true; } if (!Number.isFinite(B.p.x + B.q.x)) { B.mort = B.dort = true; continue; } dessine(B); }
    for (const B of arbres) tombe(B, dt); for (const p of pools.values()) if (p.sale) { p.im.instanceMatrix.needsUpdate = true; p.sale = false; }
  }
  /** Tout revient en place, au sommet près. */
  function reset() {
    if (!faits.length) return; for (const f of faits) { for (const g of f.effaces) ctx.physics.restaure(g); for (const S of f.avant) for (const g of S.g) { const A0 = g.x.lot.geometry.attributes, O = g.x.ombre ? g.x.ombre.geometry.attributes.position.array : null; for (let i = 0; i < g.L.length; i++) for (let z = 0; z < 3; z++) { A0.position.array[g.L[i] * 3 + z] = g.p[i * 3 + z]; A0.normal.array[g.L[i] * 3 + z] = g.k[i * 3 + z]; if (O) O[(g.x.base + g.L[i]) * 3 + z] = g.p[i * 3 + z]; } ecrit(g); } for (const x of f.remets) x(); f.o.fait = false; }
    for (const x of par?.values() ?? []) for (const l of [x.lot, x.ombre]) if (l?.cases?.r0) { l.cases.c.set(l.cases.r0); l.version = -1; } for (const p of pools.values()) { p.n = p.im.count = 1; }
    if (lueursSales) { rendLueurs(); lueursSales = false; } faits = []; corps = []; lourds = []; arbres.length = 0;
  }
  const copies = new WeakMap(); function rendLueurs() { const L = U.uLueurs.value, c0 = copies.get(L); if (c0) { L.image.data.set(c0); L.needsUpdate = true; } }
  const gardeLueurs = () => { const L = U.uLueurs.value; if (L?.image?.width === 512 && !copies.has(L)) copies.set(L, L.image.data.slice()); };
  ev?.on('phase', s => { gardeLueurs(); if (s.phase === 'intro' || s.phase === 'countdown' && s.prev !== 'intro' && s.prev !== 'paused') reset(); });
  function vide() { reset(); objets = []; grille = new Map(); }
  return { setEra, update, reset, vide, heurte, casse, souffle, get objets() { return objets; }, get corps() { return corps; }, get arbres() { return arbres; }, get faits() { return faits.length; } };
}
