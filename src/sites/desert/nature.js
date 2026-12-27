// Nature du Site 12 : relief érodé, parois, blocs, cailloux, végétation sèche, chaussées, sable qui file, mines du pourtour. Contrat : docs/CONTRATS.md, « Sites ».
import * as THREE from 'three';
import { U, rng, smooth, GLSL_HEIGHT, fogU, FOG } from '../../world/shared.js'; import { noise2 } from '../../world/heightmap.js'; import { Scatter } from '../../world/scatter.js'; import { shape } from '../../world/rocks.js';
import { height, route, profils, occupied, platDistance } from './relief.js'; import { ROUTES, CHAMPS, ENTAILLES, OUED, MINES, BORDS, courbe, index, ss } from './trace.js';
import { matieres } from './sol.js'; import { batirParois, lotParois, lotFalaises, indicesCollision } from './parois.js'; import { semer } from './flore.js'; import { DESERT } from './plan.js'; import { souffle } from '../../core/souffle.js';

/** Vrai là où la clôture minée remplace la falaise. cote : 0 nord, 1 est, 2 sud, 3 ouest ; v : abscisse le long du côté. */
export const mine = (cote, v) => { const r = [null, BORDS.E, BORDS.S, BORDS.O][cote]; return !r || v < r[0] - 26 || v > r[1] + 26; };
const enMine = (x, z) => { const M = MINES + 1.2; return z < -M && mine(0, x) || x > M && mine(1, z) || z > M && mine(2, x) || x < -M && mine(3, z); };

/** Ce que le sol porte en (x, z) : 0..1 chacun. */
const ax = ENTAILLES.map(e => index(courbe(e.p, 3), 30)), ou = index(courbe(OUED.p, 3), 30);
export function solde(x, z, o = { sable: 0, croute: 0, cailloux: 0 }) {
  let s = 0; for (const c of CHAMPS) { const d = Math.hypot(x - c.x, z - c.z); if (d < c.r) s = Math.max(s, ss(c.r, c.r * .6, d) * Math.min(1, c.a / 5)); }
  for (const f of ax) { const d = f(x, z).d; s = Math.max(s, .85 * ss(11, 4, d)); } s = Math.max(s, .95 * ss(8.5, 5, ou(x, z).d)); s = Math.max(s, .8 * ss(.16, .34, noise2(x * .017 + 11, z * .017)));
  const c = ss(.13, .22, noise2(x * .0135 + 70, z * .0135 + 3)) * (1 - s) * ss(3, 9, ou(x, z).d - 8); o.sable = s; o.croute = c; o.cailloux = (1 - s) * (1 - c) * (.35 + .65 * ss(-.25, .2, noise2(x * .03, z * .03 + 21))); return o; }

/** Chaussées : rubans posés 5 cm au-dessus du relief, 5 points de large ; collision identique. */
export function chaussees() {
  const P = [], A = [], I = [], cas = { n: 0, c: [], d: [], e: [0], s: [], f: [] }, pr = profils();
  const ruban = (L, w, genre, l0 = 0) => { let l = l0; const X = genre ? [-1, -.5, 0, .5, 1] : [-1, -.55, 0, .55, 1]; for (let a = 0; a < L.length - 1; a += 12) { const b = Math.min(L.length - 1, a + 12), o = P.length / 3; for (let i = a; i <= b; i++) { const p = L[i], q = L[Math.min(L.length - 1, i + 1)], m = L[Math.max(0, i - 1)], tx = q[0] - m[0], tz = q[1] - m[1], k = 1 / Math.hypot(tx, tz); if (i > a) l += Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]); for (const u of X) { const x = p[0] - tz * k * u * w / 2, z = p[1] + tx * k * u * w / 2, dev = genre ? 0 : .05 * (1 - u * u); P.push(x, Math.max(height(x, z), p[3] ? p[2] : -99) + .045 + dev, z); A.push(u * w / 2, l, w / 2, genre); } } cas.d.push(I.length); for (let i = 0; i < b - a; i++) for (let j = 0; j < 4; j++) { const v = o + i * 5 + j; I.push(v, v + 1, v + 5, v + 1, v + 6, v + 5); } const m = L[(a + b) >> 1]; cas.c.push(m[0], m[2] ?? 0, m[1], (b - a) * 1.2 + w); cas.s.push(1e6); cas.f.push(I.length); cas.e.push(++cas.n); } };
  for (const r of ROUTES) if (r.sol === 'bitume') { let run = []; for (const p of [...pr[r.id], null]) { if (p && !p[3]) run.push(p); else { if (run.length > 2) ruban(run, r.w, 0); run = []; } } }
  ruban(Array.from({ length: 119 }, (_, i) => [0, -350 + i * 2, 0, 0]), 26, 1); const tar = Array.from({ length: 65 }, (_, i) => [152, -126 + i * 2, 0, 0]); ruban(tar, 62, 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); g.computeVertexNormals(); return { g, cas };
}

/** Congères : le sable s'entasse au pied des murs. [x, z, azimut de la normale au mur (0 nord, 90 est), longueur, largeur, hauteur]. */
const TAS = [[204, -123, 0, 13, 3.6, 1.1], [228, -122.8, 0, 9, 3, .8], [203, -1, 180, 10, 3.4, 1], [222, -1.2, 180, 15, 4.2, 1.3], [237.4, -112, 90, 12, 3.6, 1], [237.4, -70, 90, 14, 4, 1.2], [237.4, -52, 90, 8, 3, .8], [237.4, -26, 90, 11, 3.4, 1], [192.6, -118, 270, 6, 3, .8], [192.6, -34, 270, 6, 3, .8], [192.6, -46.5, 270, 5, 2.6, .7],
  [-31, -314, 0, 15, 3.4, 1.1], [-31, -262, 180, 16, 3.6, 1.2], [-33, -224, 180, 12, 3.4, 1], [-30, -200, 0, 14, 3.4, 1.1], [-39.8, -270, 270, 9, 3.2, 1], [-39.8, -232, 270, 9, 3, .9], [245, 143, 270, 13, 3.4, 1], [250, 135.4, 0, 7, 2.6, .7], [49.2, -150, 90, 8, 3, .8], [46, -154.8, 0, 7, 2.6, .7],
  ...[[150, 9, 1], [186, 12, 1.3], [214, 9, 1.1], [276, 10, 1.2], [304, 8, .9]].map(([a, L, h]) => { const t = a * Math.PI / 180; return [Math.sin(t) * 15.3, 27 - Math.cos(t) * 15.3, a, L, 3.6, h]; }),
  ...[[18, 41.3], [31, 41.3], [52, 41.8], [70, 41.8], [146, 42], [191, 47.4], [206, 47.4], [218, 47.4], [252, 41.4], [274, 41.4], [312, 41.8], [336, 41.8], [14, 46.6], [28, 46.6], [57, 46.6]].map(([a, R], i) => { const t = a * Math.PI / 180; return [Math.sin(t) * R, -Math.cos(t) * R, a, 7 + i * 5 % 5, 2.6 + i % 3 * .5, .55 + i * 7 % 5 * .12]; }),
];
export function congeres() {
  const P = [], I = [], cas = { n: 0, c: [], d: [], e: [0], s: [], f: [] }, NU = 14, NV = 6; for (const [x, z, a, L, W, h] of TAS) { const t = a * Math.PI / 180, nx = Math.sin(t), nz = -Math.cos(t), o = P.length / 3; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const u = i / NU * 2 - 1, v = j / NV, r = 1 - .28 * u * u, d = v * W * r - .25, X = x - nz * u * L / 2 + nx * d, Z = z + nx * u * L / 2 + nz * d, k = Math.max(0, 1 - u * u) ** .8 * (1 - v) ** 1.45; P.push(X, height(X, Z) + h * k * (.82 + .5 * noise2(X * .5, Z * .5 + 4)) - .10 * (1 - k), Z); }
    cas.d.push(I.length); for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const q = o + j * (NU + 1) + i; I.push(q, q + 1, q + NU + 1, q + 1, q + NU + 2, q + NU + 1); } cas.c.push(x, height(x, z), z, L * .6 + W); cas.s.push(1e6); cas.f.push(I.length); cas.e.push(++cas.n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return { g, cas };
}

/** Blocs : éboulis au pied des parois, affleurements, champs de pierres. sol : { meshY, slopeAt } ; np : petits cailloux. */
const V = 5, forme = d => Array.from({ length: V }, (_, v) => shape(v * 17 + 5, d));
export function semerBlocs(terrain, geo, demoiselles, np) {
  const r = rng(77), gros = [], petits = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), dep = Object.values(DESERT.spawns);
  const libre = (x, z, R) => route(x, z) > R + .8 && !occupied(x, z, R + .8) && platDistance(x, z) > R - 4 && dep.every(p => Math.hypot(p.pos[0] - x, p.pos[2] - z) > R + 5) && demoiselles.every(d => Math.hypot(d[0] - x, d[1] - z) > R + d[2]);
  const add = (L, x, z, sx, sy, sz, sink) => { const y = terrain.meshY(x, z) - sink; e.set((r() - .5) * .6, r() * 6.283, (r() - .5) * .6); m4.compose(p3.set(x, y, z), q.setFromEuler(e), s3.set(sx, sy, sz)); L.push({ x, y, z, v: r() * V | 0, m: m4.clone(), ref: Math.max(.6, Math.min(3, sx / 1.6)), size: Math.max(sx, sy, sz), r: Math.max(sx, sy, sz) * 1.15 }); };
  const PP = geo.attributes.position.array; // au pied des parois : on part des sommets bas des rubans
  for (let i = 0; i < 60000 && gros.length < 430; i++) { const k = (r() * PP.length / 3 | 0) * 3, a = r() * 6.283, d = 1.5 + r() * 7, x = PP[k] + Math.cos(a) * d, z = PP[k + 2] + Math.sin(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) > 392 || PP[k + 1] - terrain.meshY(x, z) < 1.5 || terrain.slopeAt(x, z) < .62) continue; const s = .35 + r() ** 3 * 2.6; if (!libre(x, z, s) || Math.abs(x) > 366 && s < .8) continue; add(gros, x, z, s * (.9 + r() * .5), s * (.7 + r() * .5), s * (.8 + r() * .4), s * .12); }
  for (let i = 0; i < 9000 && gros.length < 640; i++) { const x = r() * 760 - 380, z = r() * 760 - 380; if (r() > smooth(.05, .42, noise2(x * .024 + 60, z * .024)) * (1 - solde(x, z).sable)) continue; const s = .4 + r() ** 3.4 * 2.4; if (!libre(x, z, s) || terrain.slopeAt(x, z) < .8) continue; add(gros, x, z, s * (.9 + r() * .6), s * (.6 + r() * .5), s * (.8 + r() * .4), s * .14); }
  for (let i = 0; i < np * 4 && petits.length < np; i++) { const x = r() * 760 - 380, z = r() * 760 - 380, o = solde(x, z); if (r() > .12 + o.cailloux * .7 || route(x, z) < .4 || occupied(x, z, .4)) continue; const s = .05 + r() ** 3.2 * .30; add(petits, x, z, s * 1.2, s * .75, s, s * .25); petits.at(-1).ref = Math.max(.35, s * 5); }
  return { gros, petits };
}
/** Sol de collision : les cases presque planes sont réunies (carrés de 2 à 16 mailles). Écart permis : 2 cm près des routes et des zones bâties, 6 cm au large, 20 cm au pied de la falaise du pourtour, hors d'atteinte. */
export function* solAllege(H, size) {
  const G = Math.round(Math.sqrt(H.length)) - 1, N = G + 1, C = size / G, T = new Float32Array(N * N), num = new Int32Array(N * N).fill(-1), P = [], I = [];
  for (let j = 0; j < N; j++) { if ((j & 7) === 0) yield; for (let i = 0; i < N; i++) { const x = i * C - size / 2, z = j * C - size / 2; T[j * N + i] = Math.max(Math.abs(x), Math.abs(z)) > size / 2 - 32 ? .2 : route(x, z) < 12 || platDistance(x, z) < 8 ? .02 : .06; } }
  const s = (i, j) => { const k = j * N + i; if (num[k] < 0) { num[k] = P.length / 3; P.push(i * C - size / 2, H[k], j * C - size / 2); } return num[k]; };
  const plat = (i, j, s) => { const k = j * N + i, a = H[k], b = H[k + s], c = H[k + s * N], d = H[k + s * N + s]; for (let y = 0; y <= s; y++) for (let x = 0; x <= s; x++) { const f = x / s, g = y / s, q = k + y * N + x; if (Math.abs((f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g)) - H[q]) > T[q]) return false; } return true; };
  const carre = (i, j, t) => { if (t === 1 || plat(i, j, t)) { const a = s(i, j), b = s(i + t, j), c = s(i, j + t); I.push(a, c, b, b, c, s(i + t, j + t)); return; } t /= 2; carre(i, j, t); carre(i + t, j, t); carre(i, j + t, t); carre(i + t, j + t, t); };
  for (let j = 0; j < G; j += 16) { yield; for (let i = 0; i < G; i += 16) carre(i, j, 16); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(P), 3)); g.setIndex(new THREE.BufferAttribute(Uint32Array.from(I), 1)); return g;
}
/** Collisions de la nature : blocs, parois, troncs, chaussée. */
export function solides(terrain, geo, gros, troncs, rg, tg) {
  const p3 = new THREE.Vector3(), src = [1, 2, 3].map(forme), collision = (nom, pos, ix, surface) => { const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.BufferAttribute(pos, 3)); c.setIndex(new THREE.BufferAttribute(ix, 1)); const m = new THREE.Mesh(c, new THREE.MeshBasicMaterial()); m.name = nom; m.visible = false; m.userData.surface = surface; return m; };
  const P = [], I = []; for (const it of gros) { const f = src[it.size > 1.4 ? 2 : it.size > .75 ? 1 : 0][it.v], a = f.attributes.position, o = P.length / 3; for (let i = 0; i < a.count; i++) { p3.fromBufferAttribute(a, i).applyMatrix4(it.m); P.push(p3.x, p3.y, p3.z); } for (const i of f.index.array) I.push(i + o); }
  const Q = [], J = []; for (const [x, z, R, h] of troncs) { const y = terrain.meshY(x, z) - .3, o = Q.length / 3; for (let j = 0; j < 2; j++) for (let k = 0; k < 6; k++) Q.push(x + Math.cos(k * Math.PI / 3) * R, y + j * h, z + Math.sin(k * Math.PI / 3) * R); for (let k = 0; k < 6; k++) { const n = (k + 1) % 6; J.push(o + k, o + 6 + k, o + n, o + n, o + 6 + k, o + 6 + n); if (k > 1) J.push(o + 6, o + 6 + k, o + 5 + k); } }
  return [collision('col-rochers', Float32Array.from(P), Uint32Array.from(I), 'rock'), collision('col-parois', geo.attributes.position.array, indicesCollision(geo), 'rock'), collision('col-troncs', Float32Array.from(Q), Uint32Array.from(J), 'wood'), collision('col-chaussee', rg.attributes.position.array, rg.index.array, 'concrete'), collision('col-congeres', tg.attributes.position.array, tg.index.array, 'dirt')];
}

export async function nature(ctx, { site, layers, textures, buildTerrain, bord, pause }) {
  const g = new THREE.Group(), T = { uHeight: { value: null }, uMask: { value: null } }; g.name = 'nature:' + site.id;
  const M = await matieres(ctx, { layers, textures }), loin = await new THREE.FileLoader(ctx.loader).setResponseType('arraybuffer').loadAsync('assets/world/far-desert.bin'), terrain = await buildTerrain(ctx, M.terrain, loin, T, { ...site, pathDistance: () => 9, occupied: () => false, pads: [] }); await pause();
  // --- masque du sol : R piste de terre, V croûte, B sable, A cailloux
  { const N = site.grille + 1, C = site.size / site.grille, m = terrain.mask, o = {}; for (let j = 0; j < N; j++) { if ((j & 31) === 0) await pause(); for (let i = 0; i < N; i++) { const x = i * C - 400, z = j * C - 400, k = (j * N + i) * 4; solde(x, z, o); const p = 1 - smooth(-.6, 1.4, route(x, z, true)), b = 1 - smooth(-.5, 2.5, platDistance(x, z)) * 1; m[k] = Math.max(p, b * .45) * 255; m[k + 1] = o.croute * (1 - p) * 255; m[k + 2] = o.sable * (1 - p * .7) * (1 - .6 * b) * 255; m[k + 3] = o.cailloux * 255; } } T.uMask.value.needsUpdate = true; }
  const { geo, cas, demoiselles } = await batirParois(pause), par = lotFalaises(geo, M.paroi, cas, ctx.settings), { g: rg, cas: rc } = chaussees(), rue = lotParois(rg, M.route, rc), { g: tg, cas: tc } = congeres(), tas = lotParois(tg, M.terrain, tc); rue.name = 'chaussees'; rue.castShadow = false; tas.name = 'congeres'; tas.castShadow = false; await pause();
  const masque = (x, z) => solde(x, z), flore = semer(ctx, terrain, textures, masque); await pause();

  const { gros, petits } = semerBlocs(terrain, geo, demoiselles, { low: 1500, medium: 3500, high: 7500, ultra: 12000 }[ctx.settings.quality] ?? 7500), r = rng(79); await pause();
  const gg = forme(24), gm = forme(11), g0 = forme(6), g1 = forme(3), g2 = forme(1), go = forme(2), n1 = (geo, from, to, o) => ({ meshes: [{ geo, mat: M.bloc }], from, to, ...o }); await pause();
  const blocs = new Scatter(gros, g0.map((a, v) => [n1(gg[v], 0, 6), n1(gm[v], 6, 15), n1(a, 15, 40), n1(g1[v], 40, 100), n1(go[v], 100, 170), n1(g2[v], 170, 420), n1(g1[v], 0, 40, { ombre: 0 }), n1(go[v], 0, 110, { ombre: 1 })])), pierres = new Scatter(petits, go.map((a, v) => [n1(g1[v], 0, 8), n1(a, 8, 16), n1(g2[v], 16, 60, { cap: 1600 }), n1(g2[v], 0, 22, { ombre: 0 })]), { step: 4 }); for (const S of [blocs, pierres]) S.sets.forEach(L => L.forEach(s => { s.hard = true; }));
  g.add(terrain.group, par, rue, tas, blocs.group, pierres.group, flore.group);

  { const p = terrain.collider.geometry.attributes.position.array, H = new Float32Array(p.length / 3), e = solAllege(H, site.size); for (let i = 0; i < H.length; i++) H[i] = p[i * 3 + 1]; let r; while (!(r = e.next()).done) await souffle(); terrain.collider.geometry = r.value; }
  const colliders = [terrain.collider, bord(site.size, -40, 200), ...solides(terrain, geo, gros, flore.troncs, rg, tg)];

  // --- sable qui file au ras du sol : lanières emportées par le vent, posées sur le relief
  const NF = 1500, fg = new THREE.InstancedBufferGeometry(); { const p = [], ix = []; for (let i = 0; i <= 6; i++) p.push(i / 6, -1, 0, i / 6, 1, 0); for (let i = 0; i < 6; i++) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); fg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); fg.setIndex(ix); fg.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array(NF * 4).map(() => r()), 4)); fg.instanceCount = 0; }
  const fu = { ...fogU(), uTime: U.uTime, uCam: U.uCam, uWind: U.uWind, uHeight: T.uHeight, uMonde: U.uMonde, uNoise: U.uNoise, uForce: { value: 0 }, uTeinte: { value: new THREE.Color() } };
  const filets = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: fu, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, vertexShader: /* glsl */`attribute vec4 iS; uniform vec3 uCam, uWind; uniform float uTime, uForce; varying vec2 vU; varying float vA, vS;\n${GLSL_HEIGHT}\n#include <fog_pars_vertex>
    void main() { float w = length( uWind.xz ); vec2 d = uWind.xz / w, s = vec2( - d.y, d.x ); float sp = w * ( 0.75 + 0.7 * iS.w ), B = iS.z < 0.35 ? 34.0 : 90.0; vec2 q = iS.xy * B + d * uTime * sp; q = mod( q - uCam.xz + B * 0.5, B ) - B * 0.5 + uCam.xz; float l = ( B < 50.0 ? 2.6 : 7.0 ) * ( 0.6 + iS.w ), la = ( B < 50.0 ? 0.16 : 0.55 ) * ( 0.5 + iS.y );
      float t = position.x, on = sin( uTime * 1.7 + iS.x * 40.0 + t * 3.0 ) * 0.35 * t; vec2 p = q + d * t * l + s * ( position.y * la + on ); float y = groundY( p ), h = 0.05 + 0.32 * iS.z * iS.z * ( 0.4 + 0.6 * sin( t * 3.14 ) ); vec3 P = vec3( p.x, y + h + position.y * 0.10 * la, p.y ); float D = distance( P, cameraPosition ); vA = smoothstep( B * 0.5, B * 0.28, D ) * smoothstep( 1.2, 6.0, D ) * sin( t * 3.14159 ); vU = vec2( t, position.y ); vS = iS.x * 17.0 + iS.y;
      float raf = 0.5 + 0.5 * sin( uTime * 0.55 - dot( q, d ) * 0.045 + iS.w ); vA *= 0.25 + 0.75 * raf; vec4 mvPosition = viewMatrix * vec4( P, 1.0 ); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: /* glsl */`varying vec2 vU; varying float vA, vS; uniform sampler2D uNoise; uniform float uForce, uTime; uniform vec3 uTeinte;\n#include <common>\n#include <fog_pars_fragment>\nvoid main() { float n = texture2D( uNoise, vec2( vU.x * 0.5 + vS - uTime * 0.15, vU.y * 0.11 + vS * 3.7 ) ).r; float a = ( 1.0 - vU.y * vU.y ) * smoothstep( 0.35, 0.8, n ) * vA * uForce; if ( a < 0.004 ) discard; gl_FragColor = vec4( uTeinte, a );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` })); filets.frustumCulled = false; filets.matrixAutoUpdate = false; filets.renderOrder = 4; filets.name = 'filets'; g.add(filets);

  // --- vie du lieu : houle de visibilité dans la tempête, mines au-delà de la clôture
  let L = null, t = 0, saute = 0, sonde = 0, couvert = 0, abrite = 0; const UP = new THREE.Vector3(0, 1, 0), hc = { point: new THREE.Vector3(), normal: new THREE.Vector3() }; const nn = [0, 1, 0], boum = new THREE.Vector3();
  function update(cam, dt) {
    t += dt; blocs.update(cam); pierres.update(cam); flore.sc.update(cam); if (!dt) return;
    if ((sonde -= dt) < 0) { sonde = .2; const p = cam; couvert = ctx.physics?.raycast?.(p, UP, 24, hc) ? 1 : Math.hypot(p.x, p.z - 27) < 15 ? .7 : 0; } abrite += (couvert - abrite) * Math.min(1, dt * 2.2); // sous un toit, dans la cour ronde : moins de vent
    if (L && !L.houle) fu.uForce.value = (L.filets ?? 0) * (1 - .9 * abrite);
    if (L?.houle) { const s = U.uTime.value, h = .5 + .5 * Math.sin(s * .21 + 1.2) * Math.cos(s * .087), k = (1 + L.houle * (h * h * 1.7 - .45)) * (1 - .38 * abrite); ctx.scene.fog.density = L.fog.density * k; FOG.a.x = L.fog.a * k; fu.uForce.value = L.filets * (.75 + .5 * h) * (1 - .9 * abrite); }
    const p = ctx.player; if (p?.alive && t > saute && enMine(p.pos.x, p.pos.z) && p.pos.y - terrain.meshY(p.pos.x, p.pos.z) < .25) { saute = t + 2; boum.copy(p.pos); ctx.vfx?.explosion?.(boum, 4.5); ctx.events?.emit('explosion', { point: boum.clone(), radius: 4.5 }); p.kill?.('mine'); }
  }
  return { site, group: g, terrain, reserve: M.reserve, sol: [terrain.sol, par, rue, tas], colliders, cassables: flore.cassables(colliders.find(c => c.name === 'col-troncs')), hauteur: T.uHeight.value, masque: T.uMask.value, capture: [6, 12, 60], cache: [flore.group, pierres.group, filets], solPied: (x, z) => terrain.meshY(x, z), update,
    couper(v) { blocs.couper(v); pierres.couper(v); flore.sc.couper(v); }, couperTout(v) { blocs.couper(v); }, couperOmbre(i, v) { blocs.couperOmbre(i, v); pierres.couperOmbre(i, v); flore.sc.couperOmbre(i, v); }, qualite(q, R) { blocs.setScale(R.pierres); pierres.setScale(R.pierres * (q === 'ultra' ? 1.2 : 1)); flore.sc.setScale({ low: .55, medium: .8, high: 1, ultra: 1.6 }[q] ?? 1); fg.instanceCount = L?.filets ? { low: 400, medium: 800, high: 1200, ultra: NF }[q] ?? 1200 : 0; },
    epoque(l) { L = l; M.V.uMirage.value = l.mirage ?? 0; M.V.uCiel.value.setRGB(...l.sky.horizon).multiplyScalar(1.0); fu.uForce.value = l.filets ?? 0; fu.uTeinte.value.setRGB(...(l.sable ?? [.6, .45, .3])); fg.instanceCount = l.filets ? 1200 : 0; filets.visible = !!l.filets; terrain.collider.userData.surface = 'dirt'; terrain.collider.userData.surfaceAt = (x, z) => this.surfaceAt(x, z); },
    surfaceAt(x, z) { terrainNormalDe(x, z, nn); return nn[1] < .74 ? 'rock' : 'dirt'; } };
}
function terrainNormalDe(x, z, o) { const a = height(x - .8, z) - height(x + .8, z), b = height(x, z - .8) - height(x, z + .8), l = 1 / Math.hypot(a, 1.6, b); o[0] = a * l; o[1] = 1.6 * l; o[2] = b * l; }
