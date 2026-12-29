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
 * Matières. Toutes les pièces d'une arme partagent UN matériau et donc un seul appel : chaque sommet porte le numéro de sa matière (attribut mi),
 * le shader lit ses réglages dans cette table. wear : arêtes usées jusqu'au métal nu ; scratch : rayures ; nTile, tile : motifs par mètre ;
 * nrm 0 polymère, 1 cuir (paume) et toile (dos de la main), 2 toile ; glow : lumière propre ; charge : cette lumière suit la charge du rail ; paint : reçoit la finition choisie ; heat : bobine.
 */
const PAL = {
  anodise: { color: 0x191a1c, rough: .40, metal: .3, wear: .8, scratch: .3, bare: 0x7e8184, bareRough: .32, nScale: .16, nTile: 150, grime: .22, paint: 1 },
  ardoise: { color: 0x26292d, rough: .38, metal: .35, wear: .8, scratch: .3, bare: 0x84878a, bareRough: .32, nScale: .15, nTile: 150, grime: .22, paint: 2 },
  sable: { color: 0x6b5a40, rough: .7, metal: 0, wear: .6, scratch: .3, bare: 0x8c7a5c, bareRough: .5, bareMetal: 0, nScale: .42, nTile: 60, grime: .35, paint: 3 },
  acier: { color: 0x74777a, rough: .27, metal: 1, wear: .7, scratch: .6, bare: 0xd2d2cf, nScale: .07, nTile: 90, brosse: 1 },
  noirci: { color: 0x26282b, rough: .33, metal: .6, wear: .8, scratch: .3, bare: 0x7a7d7f, bareRough: .30, nScale: .10, nTile: 120, grime: .25, brosse: .5 },
  polymere: { color: 0x1a1b1c, rough: .66, wear: .45, scratch: .15, bare: 0x3a3b3c, bareRough: .45, bareMetal: 0, nScale: .8, nTile: 32 },
  gomme: { color: 0x151617, rough: .86, wear: .3, bare: 0x2b2b2b, bareRough: .8, bareMetal: 0, nScale: .35, nTile: 26 },
  laiton: { color: 0xc4923f, rough: .28, metal: 1, wear: .5, scratch: .4, bare: 0xe8c47c, nScale: .05 },
  cuivre: { color: 0xb0643a, rough: .32, metal: 1, wear: .4, scratch: .3, bare: 0xe0a07a, nScale: .06, nTile: 40, heat: 1 },
  lame: { color: 0x565a5d, rough: .30, metal: 1, wear: .75, scratch: .55, bare: 0xdcdddc, bareRough: .16, nScale: .05, nTile: 90, brosse: 1 },
  gant: { color: 0x272523, tint2: 0x3a382f, rough: .7, grime: .4, nrm: 1, nScale: 1.0, nTile: 52, wear: .4, bare: 0x4a443b, bareRough: .8, bareMetal: 0 },
  coque: { color: 0x1b1c1e, rough: .42, wear: .75, scratch: .3, bare: 0x5b5d60, bareRough: .45, bareMetal: 0, nScale: .3, nTile: 20 },
  sangle: { color: 0x2a2925, rough: .9, grime: .5, nrm: 2, nScale: 1.2, nTile: 42, wear: .5, bare: 0x4b473f, bareRough: .9, bareMetal: 0 },
  manche: { color: 0x494c3f, tint2: 0x3a3d33, rough: .95, grime: .4, nrm: 2, nScale: .7, nTile: 26, tile: 3 },
  trou: { color: 0x030303, rough: 1, grime: 0, nScale: 0 },
  lentille: { color: 0x2c1a3a, tint2: 0x2c1a3a, rough: .06, metal: 1, grime: .04, nScale: 0 },
  voyant: { color: 0xffd9a0, rough: .5, glow: 1, grime: 0, nScale: 0 },
  rouge: { color: 0xc0341a, rough: .6, wear: .3, bareMetal: 0, nScale: .2 },
  stase: { color: 0x57bfe0, rough: .3, glow: .8, grime: 0, nScale: 0 },
  plasma: { color: 0xff9440, rough: .3, glow: 1.25, charge: 1, grime: 0, nScale: 0 }, // accumulateur du rail : s'éteint au tir, se recharge
  filet: { color: 0x6fcbe8, rough: .3, glow: .55, grime: 0, nScale: 0 },
};
const NOMS = Object.keys(PAL), LENT = NOMS.indexOf('lentille'), MANCHE = NOMS.indexOf('manche'), RANG = 6, SANS_AO = 64;
/** Clés de matière seules (hors navigateur : cuisson de l'occlusion). */
export function matKeys() { const k = {}; NOMS.forEach((n, i) => { k[n] = { nom: n, mi: i, emissive: new THREE.Color(0), emissiveIntensity: 0 }; }); k.verre = { transparent: true }; k.marques = { transparent: true, uv: true }; return k; }

const C = new THREE.Color();
function table(out, patch = {}) {
  NOMS.forEach((n, i) => {
    const m = { rough: .5, metal: 0, wear: 0, scratch: 0, grime: .35, bare: 0x9a9a98, bareRough: .3, bareMetal: 1, nrm: 0, nScale: .4, nTile: 14, tile: 5, glow: 0, paint: 0, heat: 0, charge: 0, brosse: 0, ...PAL[n], ...patch[n] }, r = i * RANG;
    C.set(m.color); out[r].set(C.r, C.g, C.b, m.rough); C.set(m.tint2 ?? m.color); out[r + 1].set(C.r, C.g, C.b, m.metal); C.set(m.bare); out[r + 2].set(C.r, C.g, C.b, m.bareRough);
    out[r + 3].set(m.wear, m.scratch, m.grime, m.nScale); out[r + 4].set(m.bareMetal, m.nTile, m.tile, m.nrm); out[r + 5].set(m.glow, m.paint, m.heat || m.brosse * .4, m.charge);
  });
}

const GLSL_TETE = `#include <common>
uniform sampler2D tGrain, tPoly, tCuir, tToile; uniform highp sampler3D tAO; uniform vec4 uPal[${NOMS.length * RANG}]; uniform vec4 uF0, uF1, uF2, uF3; uniform vec3 uAOa, uAOb; uniform float uHeat, uFin;
varying vec3 vOP; varying vec3 vON; varying vec3 vWo; flat varying float vMi;
#ifndef USE_NORMALMAP_OBJECTSPACE
uniform mat3 normalMatrix;
#endif
vec3 gG, gGlow; float gPli, gLustre, gBro; float gW, gR, gAO, gSeam, gLay; vec4 mA, mB, mC, mD, mE, mF;
vec3 nTap(vec2 u, vec2 dx, vec2 dy) { return (gLay < .5 ? textureGrad(tPoly, u, dx, dy) : gLay < 1.5 ? textureGrad(tCuir, u, dx, dy) : textureGrad(tToile, u, dx, dy)).xyz * 2. - 1.; }
float hc(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float br(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(hc(i), hc(i + e.yxx), f.x), mix(hc(i + e.xyx), hc(i + e.yyx), f.x), f.y), mix(mix(hc(i + e.xxy), hc(i + e.yxy), f.x), mix(hc(i + e.xyy), hc(i + e.yyy), f.x), f.y), f.z); }
/** Cassures du cuir : crêtes d'un bruit, deux tailles. p en mm. */
float casse(vec3 p) { p += (br(p * .11) - .5) * 9.; float a = 1. - abs(2. * br(p * vec3(.13, .13, .075)) - 1.), b = 1. - abs(2. * br(p * vec3(.31, .31, .20) + 9.) - 1.); return pow(a, 9.) + .45 * pow(b, 7.); }
/** Finition : motif sur les surfaces peintes. Rien ne dépend d'un programme à part. */
void finition(vec2 p, inout vec3 col, float zone) {
  float a = texture2D(tGrain, p * 2.1).b, b = texture2D(tGrain, p.yx * 3.7 + .31).b, k = uF0.x; vec2 cell = texture2D(tCuir, p * uF0.y).xy * 2. - 1.; float bord = smoothstep(.12, .6, length(cell));
  float doux = textureLod(tGrain, p * .9 + .2, 4.2).b;
  if (k < 1.5) { vec2 g = floor(p * 230.) / 230.; float c = texture2D(tGrain, g * vec2(1.7, 3.1)).b, d = texture2D(tGrain, g.yx * vec2(4.3, 2.2) + .4).b; col = mix(col, uF1.rgb, smoothstep(.53, .54, c)); col = mix(col, uF2.rgb, smoothstep(.61, .62, d)); }
  else if (k < 2.5) { float fer = bord * smoothstep(.36, .62, a); col = mix(col, uF1.rgb, smoothstep(.42, .7, b) * .7); col = mix(col, uF2.rgb, fer); gR -= fer * .35; }
  else if (k < 3.5) { float br = smoothstep(.45, 1., bord) * smoothstep(.58, .76, a + (doux - .5) * .5); col = mix(col, uF1.rgb, smoothstep(.4, .75, a)); col *= 1. - br * .6; gGlow += uF2.rgb * br * br * uF3.x; }
  else if (k < 4.5) { float h = doux * 16., w = fwidth(h), l = 1. - smoothstep(.045, .045 + w * 1.4, abs(fract(h) - .5)); col = mix(col, uF1.rgb, smoothstep(.35, .7, b)); col = mix(col, uF2.rgb, l * .85 * step(w, .5)); gR -= l * .3; }
  else { float h = doux * 22., w = fwidth(h), l = 1. - smoothstep(.10, .10 + w * 1.4, abs(fract(h) - .5)); l *= smoothstep(.47, .5, textureLod(tGrain, p.yx * 1.6, 3.).b) * step(w, .6); col = mix(col, uF1.rgb, l); gR += l * .8; }
}`;
const GLSL_COULEUR = `#include <color_fragment>
int mr = int(vMi + .5); float libre = 0.; if (mr >= ${SANS_AO}) { mr -= ${SANS_AO}; libre = 1.; } mr *= ${RANG}; mA = uPal[mr]; mB = uPal[mr + 1]; mC = uPal[mr + 2]; mD = uPal[mr + 3]; mE = uPal[mr + 4]; mF = uPal[mr + 5]; gGlow = vec3(0.); gSeam = 0.; gPli = 0.; gR = 0.; gBro = 0.; gLay = mE.w; diffuseColor.rgb = mA.rgb;
vec3 oN = normalize(vON), bw = pow(abs(oN), vec3(5.)); bw /= bw.x + bw.y + bw.z; vec3 tp = vOP * mE.z;
gAO = vWo.y; if (libre < .5) { float o = texture(tAO, (vOP + oN * .0045 - uAOa) * uAOb).r; gAO *= o; }
gG = texture2D(tGrain, tp.zy).rgb * bw.x + texture2D(tGrain, tp.xz + .37).rgb * bw.y + texture2D(tGrain, tp.xy + .71).rgb * bw.z;
float big = texture2D(tGrain, tp.zy * .23 + tp.x * .1).b; vec2 fp = bw.x > .5 ? vOP.zy : bw.y > .5 ? vOP.zx + .13 : vOP.xy + .29;
if (gLay == 1.) { // gant : panneau de cuir et panneau de toile, bord net et surpiqûre
  float z = vWo.z - .5, w = max(fwidth(z), 1e-4), dos = smoothstep(-w, w, z); diffuseColor.rgb = mix(diffuseColor.rgb, mB.rgb, dos); gSeam = exp(-z * z / .0016); gPli = casse(vOP * 1000.) * (.25 + 1.0 * vWo.x) * (1. - dos * .5); float fil = exp(-pow((abs(z) - .085) / .014, 2.)) * step(.36, fract((vOP.x + vOP.y * .6 + vOP.z) * 360.)); diffuseColor.rgb = mix(diffuseColor.rgb * (1. - gSeam * .6), vec3(.20, .185, .15), fil * .5); diffuseColor.rgb *= (1. + (gG.r - .5) * .3) * (1. - .35 * min(1., gPli)); gLay = dos > .5 ? 2. : 1.; }
else diffuseColor.rgb = mix(diffuseColor.rgb, mB.rgb, vWo.z);
if (uFin > .5 && mr == ${MANCHE * RANG}) { // manche : toile froissée entre les grands plis, deux coutures rabattues dans la longueur, trame qui accroche la poussière
  vec3 q = vOP * 1000.; float x = q.x + (br(q * .05) - .5) * 4., b = exp(-x * x / 1.1), fil = exp(-pow((abs(x) - 3.2) / .5, 2.)) * step(.34, fract(q.z * .34)), l = clamp(1.5 - length(fwidth(q)) * 1.2, 0., 1.);
  float c = casse(q * vec3(.7, .7, 1.7)); gPli = c * .6 * smoothstep(.40, .70, br(q * .045 + 7.)) + b * 2.4 - fil * .9; diffuseColor.rgb *= (1. - .42 * b - .05 * c) * (1. + (gG.r - .5) * .55 + (br(q * .06 + 4.) - .5) * .30); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.15, .15, .115), fil * .55 * l); }
if (mF.y > .5 && uF0.x > .5) finition(fp, diffuseColor.rgb, mF.y);
// arêtes : un poli discret partout, le métal nu par éclats là où ça frotte ; rayures fines
float us = gLay > .5 && vWo.z > 0. ? 0. : gLay > .5 ? vWo.x * .5 : vWo.x, zone = smoothstep(.40, .72, big * .8 + gG.b * .3), gfin = texture2D(tGrain, (bw.x > .5 ? tp.zy : bw.y > .5 ? tp.xz : tp.xy) * 3.3 + .17).r, tissu = step(.5, gLay);
gLustre = 0.; if (us > .01) { // arête : lustrée partout, mise à nu là où la main, la sangle et l'étui frottent ; éclats calculés, nets à toute distance
  vec3 q = vOP * 1000.; float usage = br(q * .035 + 3.) * .62 + br(q * .11) * .38, gros = br(q * vec3(.8, .8, .45)) * .42 + br(q * 1.9 + 5.) * .33 + br(q * 4.6) * .25, s = mix(.92, .54, smoothstep(.40, .80, usage)), l = clamp(length(fwidth(q)) * .35, .05, .30); gLustre = us * smoothstep(.25, .75, usage); gW = us * mD.x * 1.15 * smoothstep(s - l, s + l, gros); }
else gW = 0.; gW = clamp(gW + smoothstep(.35, .95, texture2D(tGrain, (bw.x > .5 ? tp.zy : bw.y > .5 ? tp.xz : tp.xy) * 1.7 + .4).g) * mD.y * zone * .8, 0., 1.) * (1. - tissu * .5); diffuseColor.rgb *= 1. + gLustre * .28 * (1. - tissu); gR -= gLustre * .24 * (1. - tissu);
if (mF.z > .1 && mF.z < .5) { vec2 bp = (bw.x > .5 ? vOP.yz : bw.y > .5 ? vOP.xz : vOP.xy) * vec2(210., 6.); float bs = texture2D(tGrain, bp).r - .5; gR += bs * mF.z * 1.1; gBro = bs * mF.z; } // passes d'outil dans la longueur
diffuseColor.rgb *= 1. + (gG.b - .5) * mD.z * .3 + (big - .5) * mD.z * .25 + (gfin - .5) * .07; diffuseColor.rgb = mix(diffuseColor.rgb, mC.rgb * (.8 + gG.r * .3), gW);
// poussière dans les creux et sur le dessus, traces d'huile
float creux = 1. - gAO, pou = clamp(creux * 1.1 * (.5 + gG.b) + smoothstep(.62, .9, big + (gG.b - .5) * .8) * .25 + max(0., oN.y) * .08, 0., 1.) * mD.z; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.062, .054, .043), pou * mix(.42, .16, tissu));
gR += (big - .5) * .18 + (gfin - .5) * .16 + pou * .5 - smoothstep(.58, .78, texture2D(tGrain, tp.xy * .31 + tp.z * .27 + .5).b) * .16 * (1. - pou) * (1. - tissu); diffuseColor.rgb *= mix(mix(.35, 1., gAO), mix(.6, 1., gAO), tissu);
if (mr == ${LENT * RANG}) { // verre traité multicouche : la teinte tourne avec l'angle, anneau sombre du barillet au bord
  float nv = saturate(dot(normalize(vViewPosition), normalize(vNormal))); diffuseColor.rgb = mix(vec3(.05, .30, .22), mix(vec3(.34, .07, .36), vec3(.05, .09, .30), smoothstep(.55, .97, nv)), smoothstep(.15, .62, nv)) * (.75 + .25 * gG.b); gR += smoothstep(.62, .8, gG.b) * 1.2; }
if (mF.x > 0.) { gGlow += mA.rgb * mF.x * mix(1., 1. - uHeat * .96, mF.w); diffuseColor.rgb = vec3(.01); }
if (mF.z > .5) { float f = (-vOP.z - .2) / .46, pret = 1. - uHeat, on = smoothstep(f, f + .12, pret * 1.16); gGlow += vec3(1., .42, .12) * on * .16 * (libre < .5 ? 1. : 0.) + vec3(1., .3, .07) * uHeat * uHeat * 2.4; }`;

function uber(ctx, U) {
  const T = textures(ctx), m = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const u = { ...U, tGrain: { value: T.grain }, tPoly: { value: T.polymere }, tCuir: { value: T.cuir }, tToile: { value: T.toile }, tAO: { value: VIDE }, uAOa: { value: new THREE.Vector3() }, uAOb: { value: new THREE.Vector3(1, 1, 1) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wo; attribute float mi; varying vec3 vOP; varying vec3 vON; varying vec3 vWo; flat varying float vMi;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal; vWo = wo; vMi = mi;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', GLSL_TETE).replace('#include <color_fragment>', GLSL_COULEUR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(mA.w * (1. + (gG.b - .5) * .5 + (gG.r - .5) * .25), mC.w + gG.r * .15, gW) * (1. + gR), .06, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(mB.w, mE.x, gW);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gGlow;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 q = vOP * mE.y, dx = dFdx(q), dy = dFdy(q); vec3 a = nTap(q.zy, dx.zy, dy.zy), b = nTap(q.xz, dx.xz, dy.xz), c = nTap(q.xy, dx.xy, dy.xy); float k = mD.w * (1. - gW * .8);
vec3 o = normalize(vec3(a.xy * k + oN.zy, oN.x).zyx * bw.x + vec3(b.xy * k + oN.xz, oN.y).xzy * bw.y + vec3(c.xy * k + oN.xy, oN.z) * bw.z); normal = normalize(normalMatrix * o);
if (gSeam + gPli > .02) { float loin = clamp(1.4 - length(fwidth(vOP)) * 1400., .25, 1.), h = -gSeam * .0005 - gPli * .00045 * loin; /* pli plus fin que l'image : il s'efface au lieu de grésiller sous l'éclair du tir */ vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); normal = normalize(abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); } }`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= gAO; reflectedLight.indirectSpecular *= gAO * gAO; reflectedLight.directSpecular *= mix(.4, 1., gAO);\nif (gLay > 1.5) { float fd = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); reflectedLight.indirectDiffuse *= 1. + fd * .5; reflectedLight.directDiffuse *= 1. + fd * .4; reflectedLight.directSpecular *= .4; reflectedLight.indirectSpecular *= .5; }\n{ float l = dot(reflectedLight.indirectDiffuse, vec3(.2126, .7152, .0722)); reflectedLight.indirectDiffuse = mix(vec3(l), reflectedLight.indirectDiffuse, .6); l = dot(reflectedLight.indirectSpecular, vec3(.2126, .7152, .0722)); reflectedLight.indirectSpecular = mix(vec3(l), reflectedLight.indirectSpecular, .65); }');
  };
  m.customProgramCacheKey = () => 'arme2'; m.userData.uniforms = u; return m;
}
const VIDE = new THREE.Data3DTexture(new Uint8Array([255]), 1, 1, 1); VIDE.format = THREE.RedFormat; VIDE.needsUpdate = true;

/** Matières des armes et des bras. k.arme(nom) : matériau d'une arme, avec son volume d'occlusion ; k.finition(skin) : change la peinture. */
export function createMats(ctx) {
  const k = matKeys(), vec = () => ({ value: new THREE.Vector4() }), U = { uPal: { value: NOMS.flatMap(() => Array.from({ length: RANG }, () => new THREE.Vector4())) }, uF0: vec(), uF1: vec(), uF2: vec(), uF3: vec(), uHeat: { value: 0 }, uFin: { value: 1 } }; k.fin = q => { U.uFin.value = q === 'low' || q === 'medium' ? 0 : 1; }; k.fin(ctx.settings?.quality);
  table(U.uPal.value); const par = {};
  k.arme = nom => par[nom ?? ''] ??= uber(ctx, U); k.bras = k.arme('');
  /** La chaleur des bobines vient de cuivre.emissiveIntensity, réglée par viewmodel.js. */
  k.avant = () => { U.uHeat.value = Math.min(1, Math.sqrt(Math.max(0, k.cuivre.emissiveIntensity) / 1.1)); };
  k.finition = f => { table(U.uPal.value, f.pal); U.uF0.value.set(f.motif ?? 0, f.echelle ?? 3, 0, 0); const c = (u, h) => { C.set(h ?? 0); u.value.set(C.r, C.g, C.b, 1); }; c(U.uF1, f.a); c(U.uF2, f.b); U.uF3.value.set(f.lueur ?? 0, 0, 0, 0); };
  k.verre = new THREE.MeshStandardMaterial({ color: 0x1c1712, roughness: .22, metalness: 0, transparent: true, opacity: .5, depthWrite: false });
  const pl = marks(); k.marques = new THREE.MeshStandardMaterial({ map: pl?.t ?? null, bumpMap: pl?.b ?? null, bumpScale: -1.6, transparent: true, roughness: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  k.ready = Promise.all([textures(ctx).ready, occlusion(ctx, k)]); return k;
}

/** Volumes d'occlusion cuits (dev/player/bake.mjs) : en-tête JSON { nom: { n:[x,y,z], a:[min], c:maille, o:décalage } } puis octets. */
async function occlusion(ctx, k) {
  const url = 'assets/player/ombre.bin'; ctx.loader?.itemStart?.(url);
  try {
    const r = await fetch(url); if (!r.ok) throw new Error(r.status); const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    for (const nom in head) { const h = head[nom], t = new THREE.Data3DTexture(new Uint8Array(buf, 4 + n + h.o, h.n[0] * h.n[1] * h.n[2]), ...h.n); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; const u = k.arme(nom).userData.uniforms; u.tAO.value = t; u.uAOa.value.set(...h.a.map(v => v - h.c / 2)); u.uAOb.value.set(...h.n.map(v => 1 / (v * h.c))); }
  } catch (e) { console.warn('occlusion des armes absente', e.message); } ctx.loader?.itemEnd?.(url);
}

// Planche de marquages : une ligne par texte.
const MARKS = ['INSTITUT DU NOYAU', 'K-9  CAL. 6,2 × 41', 'N° 0417 — SÉRIE B', 'ÉCHO  9 mm  INT. SIL.', 'MINUIT  RAIL 3 MJ', 'DANGER — BOBINES SOUS TENSION', '●  I  III', 'IIIIII IIII II IIIII I III', '26·11·19', 'TU ES EN RETARD'];
function marks() {
  if (typeof document === 'undefined' || !document.createElement) return null; const c = document.createElement('canvas'); c.width = 1024; c.height = 64 * MARKS.length; const g = c.getContext('2d'); if (!g) return null;
  g.fillStyle = 'rgba(233,228,218,.86)'; g.textBaseline = 'middle'; MARKS.forEach((t, i) => { let s = 44; g.font = `600 ${s}px "Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif`; const w = g.measureText(t).width; if (w > 1000) { s *= 1000 / w; g.font = g.font.replace(/\d+px/, s + 'px'); } g.fillStyle = 'rgba(0,0,0,.75)'; g.fillText(t, 6.5, i * 64 + 32); g.fillStyle = 'rgba(214,208,196,.8)'; g.fillText(t, 8, i * 64 + 34); });
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .7})`; const r = Math.random() ** 3 * 5; g.fillRect(Math.random() * 1024, Math.random() * c.height, r * 2 + .5, r * .6 + .5); }
  // relief : la lettre est gravée, la peinture au fond du trait
  const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const h = d.getContext('2d'); h.fillStyle = '#000'; h.fillRect(0, 0, d.width, d.height); h.filter = 'blur(1.3px)'; h.drawImage(c, 0, 0);
  const t = new THREE.CanvasTexture(c), b = new THREE.CanvasTexture(d); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = b.anisotropy = 8; return { t, b };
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
      if (nz <= .12) { const L = Math.max(Math.hypot(a.x - b.x, a.y - b.y), Math.hypot(b.x - d.x, b.y - d.y), Math.hypot(d.x - a.x, d.y - a.y)); if (L < Math.max(1.4, c * .8)) k = axis === 'f' ? .5 : .8; }
      for (let j = 0; j < 3; j++) { w[(i + j) * 3] = k; w[(i + j) * 3 + 1] = 1; }
    }
    g.setAttribute('wo', new THREE.BufferAttribute(w, 3)); if (axis === 'x') g.rotateY(Math.PI / 2); else if (axis === 'y') { g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2); } // contour (f, x) extrudé en hauteur
    g.translate(axis === 'x' ? x : 0, axis === 'y' ? x : 0, 0); return this.add(mat, g); // axis 'f' : contour (x, y) extrudé en profondeur
  }
  /** Prisme : contour (x, y) extrudé de f0 à f1. */
  prism(mat, pts, f0, f1, o = {}) { this.at([0, 0, (f0 + f1) / 2], [0, 0, 0], () => this.plate(mat, pts, f1 - f0, { ...o, axis: 'f' })); return this; }
  /** Câble le long de points [x, y, f]. */
  fil(mat, pts, r, n = 20, seg = 7) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, seg).toNonIndexed(); g.setAttribute('wo', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return this.add(mat, g); }
  /** Bloc chanfreiné, bornes [min, max] sur chaque axe. */
  box(mat, X, Y, F, c = .8) {
    const h = [(X[1] - X[0]) / 2, (Y[1] - Y[0]) / 2, (F[1] - F[0]) / 2], o = [(X[0] + X[1]) / 2, (Y[0] + Y[1]) / 2, (F[0] + F[1]) / 2], O = V(...o), s = new Soup(); c = Math.min(c, ...h.map(v => v * .95));
    const p = (sx, sy, sf, k) => { const q = [sx, sy, sf].map((v, i) => o[i] + v * (h[i] - (i === k ? 0 : c))); return V(...q); };
    for (let k = 0; k < 3; k++) { const a = (k + 1) % 3, b = (k + 2) % 3, S = (u, v, w) => { const r = []; r[k] = u; r[a] = v; r[b] = w; return r; }; for (const u of [-1, 1]) s.out(O, 0, p(...S(u, -1, -1), k), p(...S(u, 1, -1), k), p(...S(u, 1, 1), k), p(...S(u, -1, 1), k)); if (c > 0) for (const u of [-1, 1]) for (const v of [-1, 1]) s.out(O, 1, p(...S(u, v, -1), k), p(...S(u, v, 1), k), p(...S(u, v, 1), a), p(...S(u, v, -1), a)); }
    if (c > 0) for (const x of [-1, 1]) for (const y of [-1, 1]) for (const f of [-1, 1]) s.out(O, 1, p(x, y, f, 0), p(x, y, f, 1), p(x, y, f, 2)); return this.add(mat, s.geo());
  }
  /** Tournage : profil [[rayon, position]...] le long de l'axe 'f', 'x' ou 'y'. Rayon 0 aux bouts pour fermer. */
  lathe(mat, prof, { x = 0, y = 0, f = 0, axis = 'f', seg = 28, flat = false, ph = 0 } = {}) {
    if (!flat && seg >= 12 && seg < 30) seg = Math.round(seg * 1.7); // les ronds restent ronds à bout de bras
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
  build(name = '', arme = name, mobile = false) {
    const G = new THREE.Group(), pal = []; G.name = name;
    for (const [mat, list] of this.by) {
      if (mat.mi !== undefined) { for (const g of list) { g.deleteAttribute('uv'); g.setAttribute('mi', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(mat.mi + (mobile ? SANS_AO : 0)), 1)); pal.push(g); } continue; }
      for (const g of list) { if (!mat.uv && !mat.map) g.deleteAttribute('uv'); g.deleteAttribute('wo'); } const me = new THREE.Mesh(mergeGeometries(list).scale(.001, .001, .001), mat); me.frustumCulled = false; me.renderOrder = 2; G.add(me);
    }
    if (pal.length) { const m = this.m, me = new THREE.Mesh(mergeGeometries(pal).scale(.001, .001, .001), m.arme?.(arme)); me.castShadow = me.receiveShadow = true; me.frustumCulled = false; if (m.avant) me.onBeforeRender = m.avant; G.add(me); }
    return G;
  }
}

/**
 * Doublure d'ombre : fond les pièces fixes d'un groupe en un maillage grossier (sommets regroupés par maille de `grille` mètres), visible seulement
 * dans la carte d'ombre (couche 5). Les pièces d'origine ne projettent plus : un appel au lieu d'une dizaine, quatre à dix fois moins de triangles.
 */
export function doublure(racine, grille = .0022, garde = () => true) {
  racine.updateMatrixWorld(true); const inv = racine.matrixWorld.clone().invert(), m = new THREE.Matrix4(), v = new THREE.Vector3(), P = [], I = [], cases = new Map(); grille *= 1.7;
  const visite = o => { if (o !== racine && !garde(o)) return; if (o.isMesh && o.castShadow) {
    o.castShadow = false; const g = o.geometry, p = g.attributes.position, n = p.count, id = new Int32Array(n); m.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); const k = (Math.round(v.x / grille) + 4096) * 67108864 + (Math.round(v.y / grille) + 4096) * 8192 + Math.round(v.z / grille) + 4096; let j = cases.get(k); if (j === undefined) { cases.set(k, j = P.length / 3); P.push(v.x, v.y, v.z); } id[i] = j; }
    const N = g.index ? g.index.count : n, at = g.index ? i => id[g.index.getX(i)] : i => id[i]; for (let i = 0; i < N; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); if (a !== b && b !== c && a !== c) I.push(a, b, c); }
  } for (const c of o.children) visite(c); };
  visite(racine); if (!I.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const o = new THREE.Mesh(g, DOUBLE); o.name = 'doublure'; o.castShadow = true; o.frustumCulled = false; o.layers.set(5); racine.add(o); return o;
}
const DOUBLE = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
