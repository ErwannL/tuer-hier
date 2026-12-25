// Outils de modelage en dur : plaques extrudées et chanfreinées, tournages, lissages, vis, marquages, matériaux triplanaires.
// Unités de modelage : millimètres. x = droite, y = haut, f = vers l'avant (converti en -z, mètres).
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

let tex = null;
function textures(ctx) {
  if (tex) return tex; const L = new THREE.TextureLoader(ctx.loader ?? undefined), an = Math.min(8, ctx.renderer?.capabilities.getMaxAnisotropy?.() ?? 1), waits = [];
  const load = n => { let t; waits.push(new Promise(k => { t = L.load(`assets/player/${n}.webp`, k, undefined, k); })); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; return t; };
  tex = { grain: load('grain'), polymere: load('polymere_n'), cuir: load('cuir_n'), toile: load('toile_n') }; tex.ready = Promise.all(waits); return tex;
}

/**
 * Matériau PBR projeté selon les trois axes : pas d'UV à gérer sur les pièces.
 * wear 0..1 : arêtes usées jusqu'au métal nu (attribut wo.x) ; scratch : rayures ; nrm : 'polymere' | 'cuir' | 'toile' ; tile : motifs par mètre.
 */
export function makeMat(ctx, { color, rough = .5, metal = 0, wear = 0, scratch = 0, bare = 0x9a9a98, bareRough = .32, bareMetal = 1, grime = .35, nrm = 'polymere', nScale = .4, nTile = 14, tile = 5, tint2 = null, ...rest }) {
  const T = textures(ctx), m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...rest });
  const U = { tGrain: { value: T.grain }, tNrm: { value: T[nrm] }, uK: { value: new THREE.Vector4(wear, scratch, grime, nScale) }, uT: { value: new THREE.Vector2(tile, nTile) }, uBare: { value: new THREE.Color(bare) }, uB: { value: new THREE.Vector2(bareRough, bareMetal) }, uC2: { value: new THREE.Color(tint2 ?? color) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wo; varying vec3 vOP; varying vec3 vON; varying vec3 vWo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal; vWo = wo;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tGrain, tNrm; uniform vec4 uK; uniform vec2 uT, uB; uniform vec3 uBare, uC2; varying vec3 vOP; varying vec3 vON; varying vec3 vWo;
#ifndef USE_NORMALMAP_OBJECTSPACE
uniform mat3 normalMatrix;
#endif
vec3 gG; float gW;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 oN = normalize(vON), bw = pow(abs(oN), vec3(5.)); bw /= bw.x + bw.y + bw.z; vec3 tp = vOP * uT.x;
gG = texture2D(tGrain, tp.zy).rgb * bw.x + texture2D(tGrain, tp.xz + .37).rgb * bw.y + texture2D(tGrain, tp.xy + .71).rgb * bw.z;
float big = texture2D(tGrain, tp.zy * .23 + tp.x * .1).b; gW = vWo.x * uK.x; gW = clamp(smoothstep(.38, 1.05, gW * (.46 + (gG.b - .5) * 1.5 + (big - .5) * 2.2 + (gG.r - .5) * .5 + .12)) * .85 + smoothstep(.35, .9, gG.g) * uK.y * (.3 + big), 0., 1.);
diffuseColor.rgb = mix(diffuseColor.rgb, uC2, vWo.z); diffuseColor.rgb *= 1. + (gG.b - .5) * uK.z + (big - .5) * uK.z * .8; diffuseColor.rgb = mix(diffuseColor.rgb, uBare * (.8 + gG.r * .3), gW); diffuseColor.rgb *= mix(.55, 1., vWo.y);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(mix(roughnessFactor * (1. + (gG.b - .5) * .7 + (gG.r - .5) * .25), uB.x + gG.r * .15, gW), .06, 1.);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, uB.y, gW);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 q = vOP * uT.y; vec3 a = texture2D(tNrm, q.zy).xyz * 2. - 1., b = texture2D(tNrm, q.xz).xyz * 2. - 1., c = texture2D(tNrm, q.xy).xyz * 2. - 1.; float k = uK.w * (1. - gW * .8);
vec3 o = normalize(vec3(a.xy * k + oN.zy, oN.x).zyx * bw.x + vec3(b.xy * k + oN.xz, oN.y).xzy * bw.y + vec3(c.xy * k + oN.xy, oN.z) * bw.z); normal = normalize(normalMatrix * o); }`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vWo.y; reflectedLight.indirectSpecular *= vWo.y * vWo.y;');
  };
  m.customProgramCacheKey = () => 'tri1'; m.userData.uniforms = U; return m;
}

/** Tous les matériaux des armes et des bras. */
export function createMats(ctx) {
  const k = {
    anodise: makeMat(ctx, { color: 0x35393d, rough: .45, metal: .85, wear: .95, scratch: .5, bare: 0x77797a, nScale: .1, nTile: 40 }),
    ardoise: makeMat(ctx, { color: 0x5d6468, rough: .5, metal: .62, wear: .92, scratch: .45, bare: 0x86888a, nScale: .16, nTile: 34 }),
    sable: makeMat(ctx, { color: 0x837a69, rough: .58, metal: .3, wear: .9, scratch: .4, bare: 0x8d8c88, nScale: .2, nTile: 30 }),
    acier: makeMat(ctx, { color: 0x6d6f70, rough: .33, metal: 1, wear: .7, scratch: .6, bare: 0xc9c9c6, nScale: .06, nTile: 30 }),
    noirci: makeMat(ctx, { color: 0x26282b, rough: .4, metal: .9, wear: .9, scratch: .4, bare: 0x6b6d6e, nScale: .08, nTile: 34 }),
    polymere: makeMat(ctx, { color: 0x2c2e2f, rough: .62, wear: .55, scratch: .15, bare: 0x4a4b4b, bareRough: .55, bareMetal: 0, nScale: .55, nTile: 17 }),
    gomme: makeMat(ctx, { color: 0x202122, rough: .84, wear: .3, bare: 0x2b2b2b, bareRough: .8, bareMetal: 0, nScale: .8, nTile: 22 }),
    laiton: makeMat(ctx, { color: 0xb8893f, rough: .3, metal: 1, wear: .5, scratch: .4, bare: 0xe0bb76, nScale: .05 }),
    cuivre: makeMat(ctx, { color: 0xa8623c, rough: .34, metal: 1, wear: .4, scratch: .3, bare: 0xe0a07a, nScale: .06, nTile: 40 }),
    lame: makeMat(ctx, { color: 0x53575a, rough: .34, metal: 1, wear: .75, scratch: .55, bare: 0xd8d9d8, bareRough: .18, nScale: .05, nTile: 40 }),
    gant: makeMat(ctx, { color: 0x4a5053, tint2: 0x2c3033, rough: .74, grime: .55, nrm: 'cuir', nScale: .55, nTile: 24, wear: .5, bare: 0x5a564f, bareRough: .8, bareMetal: 0 }),
    coque: makeMat(ctx, { color: 0x25272a, rough: .42, wear: .8, scratch: .3, bare: 0x55575a, bareRough: .5, bareMetal: 0, nScale: .3, nTile: 20 }),
    manche: makeMat(ctx, { color: 0x4c555b, tint2: 0x2c3135, rough: .86, grime: .6, nrm: 'toile', nScale: .85, nTile: 9, tile: 3 }),
    trou: new THREE.MeshStandardMaterial({ color: 0x030303, roughness: 1, metalness: 0, envMapIntensity: .15 }),
    verre: new THREE.MeshPhysicalMaterial({ color: 0x90a4a8, roughness: .04, metalness: 0, transparent: true, opacity: .1, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }),
    lentille: new THREE.MeshPhysicalMaterial({ color: 0x0a1016, roughness: .03, metalness: .2, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.7, envMapIntensity: 1.5 }),
    voyant: new THREE.MeshBasicMaterial({ color: 0xffe2ad, side: THREE.DoubleSide }),
    stase: new THREE.MeshStandardMaterial({ color: 0x0c1a1f, emissive: 0x57bfe0, emissiveIntensity: .8, roughness: .3 }),
    marques: new THREE.MeshStandardMaterial({ map: marks(), transparent: true, roughness: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  };
  k.ready = textures(ctx).ready; return k;
}

// Planche de marquages : une ligne par texte.
const MARKS = ['INSTITUT DU NOYAU', 'K-9  CAL. 6,2 × 41', 'N° 0417 — SÉRIE B', 'ÉCHO  9 mm  INT. SIL.', 'MINUIT  RAIL 3 MJ', 'DANGER — BOBINES SOUS TENSION', '●  I  III', 'IIIIII IIII II IIIII I III', '26·11·19', 'TU ES EN RETARD'];
function marks() {
  if (typeof document === 'undefined' || !document.createElement) return null; const c = document.createElement('canvas'); c.width = 1024; c.height = 64 * MARKS.length; const g = c.getContext('2d'); if (!g) return null;
  g.fillStyle = 'rgba(233,228,218,.86)'; g.textBaseline = 'middle'; MARKS.forEach((t, i) => { let s = 44; g.font = `600 ${s}px "Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif`; const w = g.measureText(t).width; if (w > 1000) { s *= 1000 / w; g.font = g.font.replace(/\d+px/, s + 'px'); } g.fillText(t, 8, i * 64 + 34); });
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .7})`; const r = Math.random() ** 3 * 5; g.fillRect(Math.random() * 1024, Math.random() * c.height, r * 2 + .5, r * .6 + .5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

const V = (x, y, f) => new THREE.Vector3(x, y, -f);
/** Soupe de triangles avec usure. */
class Soup {
  p = []; n = []; w = [];
  tri(a, b, c, wear = 0, na, nb, nc) { const N = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize(); this.p.push(...a, ...b, ...c); for (const k of [na, nb, nc]) this.n.push(...(k ?? N)); for (let i = 0; i < 3; i++) this.w.push(wear, 1, 0); }
  quad(a, b, c, d, wear, na, nb, nc, nd) { this.tri(a, b, c, wear, na, nb, nc); this.tri(a, c, d, wear, na, nc, nd); }
  /** Oriente automatiquement vers l'extérieur du centre o. */
  out(o, wear, ...q) { const N = new THREE.Vector3().subVectors(q[1], q[0]).cross(new THREE.Vector3().subVectors(q[2], q[0])); if (N.dot(new THREE.Vector3().subVectors(q[0], o)) < 0) q.reverse(); q.length === 4 ? this.quad(...q, wear) : this.tri(...q, wear); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('wo', new THREE.Float32BufferAttribute(this.w, 3)); return g; }
}

/** Contour [f, y, congé?] -> points avec arêtes arrondies ou chanfreinées. */
function fillet(pts, dr = 0, seg = 3) {
  const out = []; const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], r = p[2] ?? dr; if (!(r > 0)) { out.push(new THREE.Vector2(p[0], p[1])); continue; }
    const ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1], la = Math.hypot(ax, ay), lb = Math.hypot(bx, by), t = Math.min(r, la * .48, lb * .48), k = r < 1.6 ? 1 : seg;
    const A = [p[0] + ax / la * t, p[1] + ay / la * t], B = [p[0] + bx / lb * t, p[1] + by / lb * t]; for (let j = 0; j <= k; j++) { const u = j / k, v = 1 - u; out.push(new THREE.Vector2(A[0] * v * v + 2 * p[0] * u * v + B[0] * u * u, A[1] * v * v + 2 * p[1] * u * v + B[1] * u * u)); }
  }
  return out;
}

/** Ensemble de pièces regroupées par matériau. */
export class Kit {
  constructor(mats) { this.m = mats; this.by = new Map(); this.xf = null; }
  add(mat, g) { if (this.xf) g.applyMatrix4(this.xf); if (!this.by.has(mat)) this.by.set(mat, []); this.by.get(mat).push(g); return this; }
  /** Applique une transformation (en mm, repère x y f) aux pièces ajoutées par fn. rot en degrés autour de x, y, f. */
  at([x = 0, y = 0, f = 0], [rx = 0, ry = 0, rf = 0], fn, sx = 1) { const old = this.xf, m = new THREE.Matrix4().compose(V(x, y, f), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx * Math.PI / 180, ry * Math.PI / 180, -rf * Math.PI / 180)), new THREE.Vector3(sx, 1, 1)); this.xf = old ? old.clone().multiply(m) : m; fn(); this.xf = old; return this; }

  /** Plaque : contour (f, y) extrudé en largeur (x) avec chanfrein. holes : liste de contours. */
  plate(mat, pts, width, { x = 0, c = .8, r = 0, holes = [], seg = 3, axis = 'x', cs = 1 } = {}) {
    const sh = new THREE.Shape(fillet(pts, r, seg)); for (const h of holes) sh.holes.push(new THREE.Path(fillet(h, h.r ?? 0, seg)));
    let g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(.01, width - 2 * c), bevelEnabled: c > 0, bevelThickness: c, bevelSize: c, bevelOffset: -c, bevelSegments: cs, curveSegments: 6 }); g.translate(0, 0, -width / 2 + c); g.deleteAttribute('uv'); if (g.index) g = g.toNonIndexed(); g = toCreasedNormals(g, .5);
    const P = g.attributes.position, N = g.attributes.normal, w = new Float32Array(P.count * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), fn = new THREE.Vector3();
    for (let i = 0; i < P.count; i += 3) {
      a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); d.fromBufferAttribute(P, i + 2); fn.subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize(); const nz = Math.abs(fn.z); let k = nz > .12 && nz < .96 ? 1 : 0;
      if (nz <= .12) { const L = Math.max(Math.hypot(a.x - b.x, a.y - b.y), Math.hypot(b.x - d.x, b.y - d.y), Math.hypot(d.x - a.x, d.y - a.y)); if (L < Math.max(1.5, c * 1.8)) k = .9; }
      for (let j = 0; j < 3; j++) { w[(i + j) * 3] = k; w[(i + j) * 3 + 1] = 1; }
    }
    g.setAttribute('wo', new THREE.BufferAttribute(w, 3)); if (axis === 'x') g.rotateY(Math.PI / 2); else if (axis === 'y') { g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2); } // contour (f, x) extrudé en hauteur
    g.translate(axis === 'x' ? x : 0, axis === 'y' ? x : 0, 0); return this.add(mat, g); // axis 'f' : contour (x, y) extrudé en profondeur
  }
  /** Bloc chanfreiné, bornes [min, max] sur chaque axe. */
  box(mat, X, Y, F, c = .8) {
    const h = [(X[1] - X[0]) / 2, (Y[1] - Y[0]) / 2, (F[1] - F[0]) / 2], o = [(X[0] + X[1]) / 2, (Y[0] + Y[1]) / 2, (F[0] + F[1]) / 2], O = V(...o), s = new Soup(); c = Math.min(c, ...h.map(v => v * .95));
    const p = (sx, sy, sf, k) => { const q = [sx, sy, sf].map((v, i) => o[i] + v * (h[i] - (i === k ? 0 : c))); return V(...q); };
    for (let k = 0; k < 3; k++) { const a = (k + 1) % 3, b = (k + 2) % 3, S = (u, v, w) => { const r = []; r[k] = u; r[a] = v; r[b] = w; return r; }; for (const u of [-1, 1]) s.out(O, 0, p(...S(u, -1, -1), k), p(...S(u, 1, -1), k), p(...S(u, 1, 1), k), p(...S(u, -1, 1), k)); if (c > 0) for (const u of [-1, 1]) for (const v of [-1, 1]) s.out(O, 1, p(...S(u, v, -1), k), p(...S(u, v, 1), k), p(...S(u, v, 1), a), p(...S(u, v, -1), a)); }
    if (c > 0) for (const x of [-1, 1]) for (const y of [-1, 1]) for (const f of [-1, 1]) s.out(O, 1, p(x, y, f, 0), p(x, y, f, 1), p(x, y, f, 2)); return this.add(mat, s.geo());
  }
  /** Tournage : profil [[rayon, position]...] le long de l'axe 'f', 'x' ou 'y'. Rayon 0 aux bouts pour fermer. */
  lathe(mat, prof, { x = 0, y = 0, f = 0, axis = 'f', seg = 28, flat = false, ph = 0 } = {}) {
    const s = new Soup(), D = (t, r, p) => { const a = Math.cos(t) * r, b = Math.sin(t) * r; return axis === 'f' ? V(x + a, y + b, f + p) : axis === 'x' ? V(x + p, y + a, f + b) : V(x + a, y + p, f + b); }, O = D(0, 0, 0);
    for (let i = 0; i < prof.length - 1; i++) {
      const [r0, p0] = prof[i], [r1, p1] = prof[i + 1], L = Math.hypot(r1 - r0, p1 - p0); if (L < 1e-4) continue; const nr = (p1 - p0) / L, np = -(r1 - r0) / L, sg = nr === 0 ? 0 : 1, wear = L < 1.7 && Math.max(r0, r1) > 2 ? 1 : 0;
      for (let j = 0; j < seg; j++) {
        const t0 = ph + j / seg * Math.PI * 2, t1 = ph + (j + 1) / seg * Math.PI * 2, a = D(t0, r0, p0), b = D(t1, r0, p0), c = D(t1, r1, p1), d = D(t0, r1, p1), nn = t => D(t, nr, np).sub(O).normalize(), tm = (t0 + t1) / 2, n0 = flat ? nn(tm) : nn(t0), n1 = flat ? n0 : nn(t1);
        const N = new THREE.Vector3().subVectors(c, a).cross(new THREE.Vector3().subVectors(d, b)); const ok = N.dot(n0) >= 0; // sens des faces selon la normale voulue
        if (r0 > 0) ok ? s.tri(a, b, c, wear, n0, n1, n1) : s.tri(a, c, b, wear, n0, n1, n1); if (r1 > 0) ok ? s.tri(a, c, d, wear, n0, n1, n0) : s.tri(a, d, c, wear, n0, n0, n1);
      }
    }
    return this.add(mat, s.geo());
  }
  /** Cylindre chanfreiné. */
  cyl(mat, r, a, b, o = {}) { const c = o.c ?? Math.min(.8, r * .25); return this.lathe(mat, [[0, a], [r - c, a], [r, a + c], [r, b - c], [r - c, b], [0, b]], o); }
  /** Tube ouvert. */
  tube(mat, r, ri, a, b, o = {}) { const c = Math.min(.8, (r - ri) * .4); return this.lathe(mat, [[ri, a + c], [ri + c, a], [r - c, a], [r, a + c], [r, b - c], [r - c, b], [ri + c, b], [ri, b - c], [ri, a + c]], o); }
  /** Vis à six pans creux, tête affleurante. side : +1 vers +axe. */
  screw(x, y, f, axis = 'x', side = 1, r = 2.6, mat = this.m.noirci) { const s = side; this.lathe(mat, [[r, -.5 * s], [r, .5 * s], [r - .5, 1.1 * s], [r * .62, 1.1 * s], [r * .55, .7 * s], [0, .7 * s]], { x, y, f, axis, seg: 16 }); return this.lathe(this.m.trou, [[r * .5, 1.12 * s], [0, 1.12 * s]], { x, y, f, axis, seg: 6 }); }
  /** Rail Picatinny entre f0 et f1, base à y. */
  rail(mat, y, f0, f1, w = 21, step = 10) {
    this.box(mat, [-w / 2 + 2.6, w / 2 - 2.6], [y, y + 5], [f0, f1], .5); for (let f = f0 + 1.5; f + 5.4 <= f1; f += step) this.at([0, 0, f + 2.7], [0, 0, 0], () => this.plate(mat, [[-w / 2 + 2.2, y + 4], [-w / 2, y + 6.2], [-w / 2 + 2, y + 9], [w / 2 - 2, y + 9], [w / 2, y + 6.2], [w / 2 - 2.2, y + 4]], 5.4, { axis: 'f', c: .45 })); return this;
  }
  /** Lissage de sections superelliptiques : { f, y, a (demi-longueur f), b (demi-largeur x), t (inclinaison degrés), x }. */
  loft(mat, secs, { p = 3, seg = 36, sub = 3, cap = true, bump = null } = {}) {
    const S = []; const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < sub; j++) { const o = {}; for (const k of ['f', 'y', 'a', 'b', 't', 'x']) { const g = q => secs[Math.max(0, Math.min(secs.length - 1, q))][k] ?? 0; o[k] = cr(g(i - 1), g(i), g(i + 1), g(i + 2), j / sub); } S.push(o); } S.push({ x: 0, t: 0, ...secs[secs.length - 1] });
    const P = [], I = [], W = []; S.forEach((s, i) => { const c = Math.cos(s.t * Math.PI / 180), n = Math.sin(s.t * Math.PI / 180); for (let j = 0; j < seg; j++) { const t = j / seg * Math.PI * 2, u = Math.cos(t), v = Math.sin(t); let A = Math.sign(u) * Math.abs(u) ** (2 / p) * s.a, B = Math.sign(v) * Math.abs(v) ** (2 / p) * s.b; if (bump) { const k = 1 + bump(i / (S.length - 1), t) / Math.hypot(A, B); A *= k; B *= k; } P.push(B + (s.x ?? 0), s.y + A * n, -(s.f + A * c)); W.push(0, 1, 0); } });
    for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; I.push(a, c, b, b, c, d); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('wo', new THREE.Float32BufferAttribute(W, 3)); g.setIndex(I); g.computeVertexNormals();
    // sens des faces : la normale moyenne doit sortir
    { const n = g.attributes.normal, q = g.attributes.position, k = Math.floor(S.length / 2) * seg, s = S[Math.floor(S.length / 2)]; if ((q.getX(k + seg / 4) - (s.x ?? 0)) * n.getX(k + seg / 4) < 0) { for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); g.computeVertexNormals(); } }
    g = g.toNonIndexed(); this.add(mat, g);
    if (cap) for (const [i, sg] of [[0, -1], [S.length - 1, 1]]) { const s = new Soup(), o = S[i], O = new THREE.Vector3(o.x ?? 0, o.y, -o.f), prev = S[i - sg], back = new THREE.Vector3(prev.x ?? 0, prev.y, -prev.f); for (let j = 0; j < seg; j++) { const a = new THREE.Vector3().fromArray(P, (i * seg + j) * 3), b = new THREE.Vector3().fromArray(P, (i * seg + (j + 1) % seg) * 3); s.out(back, 0, O, a, b); } this.add(mat, s.geo()); }
    return this;
  }
  /** Marquage posé sur une face. side : 'l' | 'r' (faces latérales) ou 't' (dessus). h : hauteur du texte en mm. */
  mark(i, x, y, f, h, side = 'l') { const g = new THREE.PlaneGeometry(h * 16, h); const u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setY(k, 1 - (i + 1 - u.getY(k)) / MARKS.length); g.translate(h * 8, 0, 0); if (side === 'l') g.rotateY(-Math.PI / 2); else if (side === 'r') g.rotateY(Math.PI / 2); else { g.rotateX(-Math.PI / 2); g.rotateY(side === 't' ? 0 : Math.PI); } g.translate(x, y, -f); g.setAttribute('wo', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3)); return this.add(this.m.marques, g.toNonIndexed()); }

  /** Un maillage par matériau, en mètres. */
  build(name = '') {
    const G = new THREE.Group(); G.name = name;
    for (const [mat, list] of this.by) { const keepUv = mat === this.m.marques; for (const g of list) if (!keepUv) g.deleteAttribute('uv'); const g = mergeGeometries(list); g.scale(.001, .001, .001); const me = new THREE.Mesh(g, mat); me.castShadow = !mat.transparent; me.receiveShadow = !mat.transparent && !mat.isMeshBasicMaterial; me.frustumCulled = false; G.add(me); }
    return G;
  }
}
