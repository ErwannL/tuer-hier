// Matières propres à la ville : pavés, pierre de taille, crépi, toitures, ferronneries, fenêtres habitées, enseignes, feuillage.
// Branchées sur la fabrique commune (src/level/materials.js) par des accesseurs : rien n'est lu ni créé tant qu'on n'entre pas en ville.
import * as THREE from 'three';
import { TILE } from '../../level/builder.js';
Object.assign(TILE, { pave: 3, pierre: 4, crepi: 4, toit: 2, volet: 1, fer: 1, croisee: 1, enseigne: 1, feuille: 1, brique: 1.1, faience: .9, dalle: 1.7, bitume: 4, chape: 5, caniveau: 3, terre: 2.6, gazon: 2.1 });
export const IMAGES = ['pave', 'pierre', 'crepi', 'toit', 'gazon'];

/** Fenêtre : cadre et petits bois dessinés dans l'épaisseur de la vitre, pièce en parallaxe derrière. uv = case entière (numéro) + place dans la baie ;
 *  couleur = peinture du cadre ; alpha : 1 vitrine de boutique, .5 logement, .25 bureau ou cage d'escalier, 0 éteint. */
function croisee(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .06, metalness: 0, vertexColors: true, envMapIntensity: 1.35 }); m.userData.vitrage = true;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; varying vec2 vRm;').replace('#include <project_vertex>', '#include <project_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = inverseTransformDirection(transformedNormal, viewMatrix); vRm = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <color_pars_fragment>', `#include <color_pars_fragment>
varying vec3 vWP; varying vec3 vWN; varying vec2 vRm; uniform sampler2D uNoise; uniform float uLit, uDecay, uTime, uNight, uWet; float cBois = 0.; vec3 cPiece = vec3(0.);
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float trait(float x, float l) { float w = fwidth(x) + 1e-5; return 1. - smoothstep(l - w, l + w, abs(x)); }
void lirePiece() {
  vec2 id = floor(vRm), f = vRm - id; float genre = vColor.a, r = h21(id), r2 = h21(id + 17.), r3 = h21(id + 41.3); bool shop = genre > .8, bureau = genre > .1 && genre < .35;
  vec2 S = shop ? vec2(2.7, 2.5) : bureau ? vec2(1.6, 1.5) : vec2(1.15, 2.1), q = f * S; 
  float b = max(trait(min(q.x, S.x - q.x), .055), trait(min(q.y, S.y - q.y), shop ? .09 : .06));
  if (shop) b = max(b, max(trait(q.y - S.y * .8, .035), trait(q.y, .34))); else { b = max(b, trait(q.x - S.x * .5, .045)); if (!bureau) b = max(b, max(trait(q.y - S.y * .36, .017), trait(q.y - S.y * .68, .017))); }
  cBois = b; if (b > .995) return;
  vec3 N = normalize(vWN), V = normalize(vWP - cameraPosition), T = normalize(cross(vec3(0., 1., 0.), N)); vec3 R = shop ? vec3(5.4, 3.1, 5.) : vec3(3.6, 2.8, 4.2);
  vec3 p = vec3(q.x + (R.x - S.x) * .5, q.y + (shop ? .1 : .35), 0.), d = vec3(dot(V, T), V.y, max(1e-3, -dot(V, N))), inv = 1. / (abs(d) + 1e-4), k = (mix(p, R - p, step(0., d))) * inv; k.z = R.z * inv.z; float t = min(k.x, min(k.y, k.z)); vec3 h = p + d * t;
  float on = step(1. - (shop ? .55 + .4 * uNight : bureau ? .5 : uLit * 1.15), r); if (genre < .05) on = 0.;
  vec3 mur = r2 < .3 ? vec3(.62, .52, .38) : r2 < .55 ? vec3(.44, .47, .42) : r2 < .8 ? vec3(.60, .56, .50) : vec3(.50, .33, .26), c; if (shop) mur = mix(vec3(.62, .52, .40), vec3(.70, .70, .66), step(.5, r2));
  if (t == k.y) c = d.y > 0. ? vec3(.72, .70, .64) + (shop ? vec3(2.6, 2.2, 1.6) * step(abs(fract(h.x * .55 + .2) - .5), .06) * step(abs(fract(h.z * .5) - .5), .3) : vec3(5., 4., 2.6) * smoothstep(.34, .28, length(h.xz - R.xz * .5))) : mix(vec3(.24, .15, .09), vec3(.30, .26, .22), step(.6, r3)) * (.75 + .25 * step(.5, fract(h.x * 5.)));
  else { bool fond = t == k.z; vec2 w = fond ? h.xy : h.zy; c = mur * (fond ? 1. : .8); c *= 1. - .3 * smoothstep(.12, 0., w.y);
    if (shop) { // rayonnages : livres et boîtes, pains, bouteilles, vêtements, vaisselle selon la boutique
      float st = mod(id.y, 5.), et = step(.35, w.y) * step(w.y, 2.35); vec2 gs = st < 1. ? vec2(5.5, 2.6) : st < 2. ? vec2(2.7, 2.2) : st < 3. ? vec2(8., 2.3) : st < 4. ? vec2(2.7, .98) : vec2(3.3, 2.2), g = vec2(w.x, w.y - .35) * gs, gi = floor(g), gf = fract(g); float a = h21(gi + id * 3.1), a2 = fract(a * 7.); vec3 obj; float forme;
      if (st < 1.) { obj = mix(vec3(.55, .16, .08), mix(vec3(.12, .26, .38), vec3(.78, .62, .28), step(.45, a)), step(.3, a)) * (.5 + a); forme = step(abs(gf.x - .5), .22 + .2 * a) * step(gf.y, .3 + .5 * a2); }
      else if (st < 2.) { vec2 e = (gf - vec2(.5, .26)) * vec2(1., 1.7); obj = mix(vec3(.52, .26, .08), vec3(.86, .56, .24), a) * (1.15 - 1.6 * dot(e, e)) * (.85 + .15 * step(.25, fract(gf.x * 4. + gf.y * 2.))); forme = step(length(e), .43); }
      else if (st < 3.) { obj = mix(mix(vec3(.05, .16, .07), vec3(.34, .14, .04), step(.4, a)), vec3(.60, .54, .36), step(.78, a)) * (.7 + 1.4 * step(abs(gf.x - .38), .04)); obj = mix(obj, vec3(.78, .72, .58), step(abs(gf.y - .28), .09)); forme = step(abs(gf.x - .5), gf.y < .5 ? .3 : .11) * step(gf.y, .78); }
      else if (st < 4.) { obj = mix(vec3(.42, .10, .12), mix(vec3(.16, .24, .36), vec3(.74, .68, .56), step(.5, a)), step(.25, a)) * (.8 + .3 * sin(gf.x * 26.)); forme = step(abs(gf.x - .5), .44 - .22 * smoothstep(.62, .95, gf.y)) * step(.1 + .32 * a2, gf.y) * step(gf.y, .94); }
      else { float d2 = length(gf - vec2(.5, .42)); obj = mix(vec3(.82, .80, .74), mix(vec3(.16, .28, .50), vec3(.60, .38, .16), step(.5, a)), step(.2, d2) * step(d2, .27) + step(.75, a2)); forme = step(d2, .34); }
      c = mix(c, mix(mur * .42 * (1. + step(.92, gf.y) * 1.3), obj, forme), et); }
    else if (fond) { float tb = step(abs(w.x - 1.1 - r3 * 1.4), .42) * step(abs(w.y - 1.65), .30); c = mix(c, mix(vec3(.10, .09, .08), mix(vec3(.24, .34, .40), vec3(.52, .30, .16), r), step(abs(w.x - 1.1 - r3 * 1.4), .37) * step(abs(w.y - 1.65), .25)), tb); c = mix(c, vec3(.20, .12, .07) * (.7 + .5 * step(.5, fract(w.y * 2.4))), step(w.y, 1.9) * step(R.x - .95, w.x) * step(r2, .6)); c = mix(c, vec3(.16, .13, .15), step(w.y, .8) * step(abs(w.x - 1.5), .9)); } }
  vec3 L = vec3(R.x * .5, R.y - .4, R.z * .45); float dl = length(h - L); c *= (shop ? 1.7 : 1.5) / (1. + dl * dl * (shop ? .12 : .34)); vec3 teinte = mix(vec3(1., .72, .42), vec3(1., .86, .66), r3); if (shop) teinte = mix(vec3(1., .84, .60), vec3(.92, .97, 1.), step(.75, r3));
  if (shop) { // présentoir en vitrine : étagère de bois, petits objets posés dessus
    float tz = .55 * inv.z; vec3 g = p + d * tz; if (tz < t && g.y < .98) { float ta = .62, gx = g.x * 4.2, a = h21(vec2(floor(gx), 3.) + id), st = mod(id.y, 5.); if (g.y < ta) c = vec3(.20, .13, .08) * (.75 + .25 * step(.06, fract(g.x * 1.1))) * (1. + .5 * step(ta - .05, g.y)); else { vec2 q = vec2(fract(gx) - .5, (g.y - ta) / (.10 + .24 * a)); float f = st < 1. ? step(abs(q.x), .34) * step(q.y, 1.) : step(length(q - vec2(0., .4)), .46); if (f > .5) c = mix(mix(vec3(.62, .20, .10), vec3(.74, .64, .44), step(.35, a)), vec3(.18, .30, .34), step(.68, a)) * (.8 + .3 * q.y); } } }
  if (!shop && !bureau) { float r4 = h21(id + 63.1); // une plante sur l'appui ; quelqu'un debout dans la pièce, qui se balance un peu
    if (r4 < .17) { float tz = (.7 + 4. * r4) * inv.z; vec3 g = p + d * tz; if (tz < t) { float H = 1.50 + .16 * r3, X = R.x * .5 + (r2 - .5) * 1.1 + .07 * sin(uTime * .31 + r * 40.), a = g.x - X, y = g.y - H; float te = length(vec2((a - .02 * sin(uTime * .8 + r * 9.)) * 1.22, y)) - .115, co = length(max(abs(vec2(a, y + .78)) - vec2(.12 + .02 * r2, .44), 0.)) - .10, cou = max(abs(a) - .05, abs(y + .15) - .1), br = max(abs(a - sign(r3 - .5) * (.25 + .10 * smoothstep(-.3, -.75, y))) - .045, abs(y + .52) - .30), s = min(min(te, co), min(cou, br)), w = fwidth(s) + .004; vec3 ha = mix(vec3(.10, .11, .15), mix(vec3(.24, .09, .07), vec3(.34, .31, .26), step(.6, r3)), step(.4, r2)); c = mix(c, (te < co ? vec3(.10, .065, .045) : ha) * (.35 + .5 * smoothstep(-.1, .25, a * sign(r2 - .5) + .08)), 1. - smoothstep(-w, w, s)); } }
    else if (r4 < .36) { float tz = .13 * inv.z; vec3 g = p + d * tz; float X = R.x * .5 + (r3 - .5) * .7, a = g.x - X, y = g.y - .37; vec2 e = vec2(a, y - .30); float an = atan(e.y, e.x), f = length(e * vec2(1., .85)) - .17 * (.72 + .28 * sin(an * 9. + r * 20.) * sin(an * 5. + 1.)); float po = max(abs(a) - .062 - .10 * y, abs(y - .06) - .065); if (f < 0. && y > .1) c = vec3(.055, .11, .035) * (.7 + .9 * smoothstep(-.12, .12, e.y)); if (po < 0.) c = vec3(.30, .13, .07); } }
  c = c * on * teinte + mur * .012;
  if (!shop && !bureau) { float larg = r3 < .25 ? .5 : .12 + .16 * r; float x = min(f.x, 1. - f.x), pli = .82 + .18 * sin(f.x * (60. + r * 30.) + sin(f.y * 6.)); float vo = smoothstep(larg + .015, larg - .015, x + .03 * sin(f.y * 3. + r * 9.) * step(larg, .4)); vec3 tis = mix(vec3(.78, .74, .66), mix(vec3(.55, .30, .20), vec3(.42, .50, .46), step(.5, r2)), step(.72, r)) * pli; c = mix(c, tis * (on * teinte * .55 + .03), vo * (r3 < .25 ? .96 : .85)); }
  else if (bureau && r3 < .4) { float st = step(1. - .4 - r * .4, f.y); c = mix(c, vec3(.5, .48, .42) * (.6 + .4 * step(.3, fract(q.y * 14.))) * (on * .4 + .03), st); }
  if (genre > .05 && fract(r * 91.) < .06 && !shop) c = mix(c, vec3(.16, .26, .42) * (.8 + .5 * h21(vec2(floor(uTime * 5.), r))), .7); // télévision
  cPiece = c;
}`)
      .replace('#include <color_fragment>', `lirePiece(); diffuseColor.rgb = mix(vec3(.012, .015, .017), vColor.rgb, cBois);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(roughness, .55, cBois); { float sal = texture2D(uNoise, vWP.xy * .13 + vWP.z * .11).r; roughnessFactor = mix(roughnessFactor, .32, (1. - cBois) * uDecay * smoothstep(.5, .95, sal)); }`)
      .replace('#include <normal_fragment_maps>', `{ vec2 id = floor(vRm); vec2 g = vec2(texture2D(uNoise, vWP.xy * .55 + vWP.z * .31).r, texture2D(uNoise, vWP.zy * .55 + vWP.x * .27).g) - .5; normal = normalize(normal + (viewMatrix * vec4((h21(id + 5.) - .5) * .05 + g.x * .035, (h21(id + 9.) - .5) * .05 + g.y * .035, (h21(id + 2.) - .5) * .05 + g.y * .035, 0.)).xyz * (1. - cBois)); } /* verre ancien : chaque carreau a sa pente et ondule un peu */`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += cPiece * (1. - cBois) * mix(.55, 1.5, uNight);`);
  }; m.customProgramCacheKey = () => 'ville-croisee'; return m;
}
/** Feuillage de platane : normales en boule (dans la géométrie), feuilles translucides à contre-jour, balancement au vent. */
function feuille(tx, MONDE) {
  const m = new THREE.MeshStandardMaterial({ map: tx.load('assets/tex/feuilles_c.webp', { srgb: true, repeat: false }), alphaTest: .5, side: THREE.DoubleSide, roughness: .72, metalness: 0, color: 0xffffff });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: MONDE.uTime, uWind: MONDE.uWind, uSunDir: MONDE.uSunDir, uSunCol: MONDE.uSunCol, uWetM: MONDE.uWet });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uWind; varying vec3 vWp;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 o = instanceMatrix[3].xyz; float a = smoothstep(2.5, 9., position.y), w = length(uWind.xz), ph = dot(o.xz, vec2(.13, .09)); transformed.xz += normalize(uWind.xz + 1e-3) * a * w * .02 * (1. + sin(uTime * .9 + ph)); transformed += vec3(sin(uTime * 2.3 + position.x * 2. + ph), sin(uTime * 2.9 + position.z * 2.3), cos(uTime * 2.1 + position.y * 1.7)) * (.012 + .006 * w) * a; }`).replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (instanceMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunDir, uSunCol; uniform float uWetM; varying vec3 vWp;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal; float faceDirection = 1.; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))), .42 * uWetM) * (1. - .35 * uWetM);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness - .08 * uWetM;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n { float b = pow(max(dot(normalize(vWp - cameraPosition), uSunDir), 0.), 4.); reflectedLight.directDiffuse += diffuseColor.rgb * uSunCol * (.05 + .22 * b); reflectedLight.indirectSpecular *= .35; }`); };
  m.customProgramCacheKey = () => 'ville-feuille'; return m;
}
/** Sols de rue. Greffés sur la matière commune : chaussée rapiécée, huile, chewing-gums, feuilles mortes ; sous la pluie, l'eau se rassemble dans les creux, les joints et les caniveaux, et chaque lampe s'y étire.
 *  L'alpha de uLueurs porte la distance au bord de la chaussée le plus proche (.5 au bord, moins de .5 sur la chaussée, 8 m d'un bout à l'autre) : voir lumieres() dans rues.js. */
const GENRE = { bitume: 1, pave: 2, dalle: 3, chape: 4, terre: 5, caniveau: 6 };
function rue(m, genre) {
  const avant = m.onBeforeCompile, cle = m.customProgramCacheKey, g = GENRE[genre];
  m.onBeforeCompile = s => { avant(s); const F = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('sol de rue : greffe perdue', a.slice(0, 60)); s.fragmentShader = s.fragmentShader.replace(a, () => b); };
    F('void pose(vec2 uv, vec2 dx, vec2 dy)', `#define RUE ${g}
float rBord = 9., rEau = 0., rLisse = 0.;
vec2 r2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
void pose(vec2 uv, vec2 dx, vec2 dy)`);
    F('  float sVert = 1. - smoothstep(.35, .6, abs(sG.y));', `
  if (sG.y > .9) { vec2 w = vWP.xz; rBord = (texture2D(uLueurs, w / uMonde.x + .5).a - .5) * 8.;
  #if RUE == 4 && !defined(SITE_LEGER)
    { vec2 q = abs(fract(w / vec2(6.75, 5.833) + .5) - .5) * vec2(6.75, 5.833); float j = min(q.x, q.y), l = max(fwidth(j), .001); diffuseColor.rgb *= 1. - .55 * (1. - smoothstep(.006, .006 + l * 1.5, j)) / (1. + l * 40.); } /* joints sciés */
  #endif
  #ifndef SITE_LEGER
    float loin = 1. - smoothstep(30., 70., sD);
    #if RUE == 1 || RUE == 4
    if (loin > 0.) { // tranchées rebouchées : un enrobé plus noir, un joint de goudron autour ; fissures colmatées ; huile
      #if RUE == 1
      for (int i = 0; i < 2; i++) { vec2 P = i == 0 ? vec2(9.3, 13.7) : vec2(17.1, 7.9), c = floor(w / P), a = r2(c + float(i) * 13.1), b = r2(c + 5.7 + float(i)), e = P * mix(vec2(.06), vec2(.30, .22), b), d = abs(w - (c + .32 + a * .36) * P) - e; float k = max(d.x, d.y) + (sN2.r - .5) * .05, l = fwidth(k) + .004; if (b.x + a.y > 1.15) continue; float de = (1. - smoothstep(-l, l, k)) * loin; diffuseColor.rgb *= mix(1., mix(.62, 1.28, step(.5, b.y)), de); float jo = (1. - smoothstep(.02, .02 + l, abs(k))) * loin / (1. + l * 8.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012), jo * .8); rLisse = max(rLisse, jo * .8); }
      { float n = texture2D(uNoise, w * .017 + .31).g - .5, l = length(vec2(dFdx(n), dFdy(n))) / max(length(vec2(length(sPx), length(sPy))), 1e-4); float d = abs(n) / max(l, .004); float t = (1. - smoothstep(.02, .045, d)) * smoothstep(.45, .6, sN.b) * (1. - smoothstep(10., 26., sD)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.010), t * .85); rLisse = max(rLisse, t * .8); }
      { float v = -rBord, r = smoothstep(.55, .0, abs(v - 1.1)) + smoothstep(.55, .0, abs(v - 2.75)); rLisse = max(rLisse, r * .28); diffuseColor.rgb *= 1. + .16 * r * smoothstep(.2, .7, sN.g); }
      #endif
      { vec2 P = vec2(2.6), c = floor(w / P), a = r2(c + 3.3); float R = .10 + .38 * a.y * a.y, d = length(w - (c + .25 + .5 * a) * P) + (sN2.a - .5) * .22; float h = (1. - smoothstep(R * .35, R, d)) * step(.52, r2(c + 8.1).x) * (RUE == 4 ? 1. : step(rBord, 0.)) * loin; diffuseColor.rgb *= 1. - .52 * h; rLisse = max(rLisse, h * .55); } }
    #endif
    #if RUE == 3 || RUE == 1
    if (sD < 13.) { // gommes écrasées
      vec2 P = vec2(.46), c = floor(w / P), a = r2(c + 21.); float d = length(w - (c + .2 + .6 * a) * P), R = .010 + .012 * r2(c + 2.2).y; float t = (1. - smoothstep(R, R + .004 + fwidth(d), d)) * step(.80, r2(c + 4.4).x) * step(-.1, rBord) * (1. - smoothstep(8., 13., sD)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .35 + .006, t * .8); }
    #endif
    #if RUE != 4 && RUE != 5
    if (sD < 22. && sExp > .45) { // feuilles de platane tombées, que le vent pousse contre la bordure
      float am = .02 + .55 * exp(-abs(rBord + .18) * 3.2) + .15 * smoothstep(.6, .85, sN.a); for (int i = 0; i < 2; i++) { vec2 P = vec2(i == 0 ? .31 : .23), c = floor(w / P + float(i) * .5), a = r2(c + float(i) * 7.7 + 1.), b = r2(c + 31. + float(i)); if (b.x > am) continue; vec2 q = w - (c - float(i) * .5 + .3 + .4 * a) * P; float an = a.x * 6.283 + b.y * 9.; q = mat2(cos(an), sin(an), -sin(an), cos(an)) * q; float R = .035 + .035 * b.y, ph = atan(q.y, q.x), r = length(q) / (R * (.40 + (.24 + .20 * cos(ph)) * 1.4 * pow(abs(cos(ph * 2.5)), .7))), fl = fwidth(q.x) + fwidth(q.y), k = max(1. - smoothstep(.9, 1. + fl / R, r), (1. - smoothstep(.0015, .0015 + fl, abs(q.y + q.x * .15))) * step(-R * 1.5, q.x) * step(q.x, 0.) / (1. + fl * 220.)); k *= 1. - smoothstep(12., 22., sD);
        vec3 f = mix(vec3(.21, .115, .028), mix(vec3(.10, .052, .020), vec3(.26, .19, .045), step(.62, a.y)), step(.35, a.x)) * (.75 + .5 * smoothstep(.10, .0, abs(q.y / R))); diffuseColor.rgb = mix(diffuseColor.rgb, f * (1. - .45 * uWet), k); rLisse = max(rLisse, k * .25); rEau -= k * .6; } }
    #endif
  #endif
    float cr = smoothstep(1.1, .05, abs(rBord + .22)); sSale = max(sSale, cr * (RUE == 3 ? .22 : .5)); // fil d'eau : noir de poussière mouillée
  }
  float sVert = 1. - smoothstep(.35, .6, abs(sG.y));`)
    F('sPud = smoothstep(.56, .66, sN.b * .75 + sN2.a * .25) * step(.985, up) * smoothstep(.2, .5, uWet) * sExp;', `{ // l'eau monte d'abord dans les joints et les creux, puis noie la pierre
      float niv = sN.b * .62 + sN2.a * .22 + sN2.g * .10 + ${g === 6 ? '.42' : g === 5 ? '.10' : '0.'} + (RUE == 3 ? .0 : (.24 + .22 * (sN2.r - .5)) * smoothstep(1.3, .1, abs(rBord + .25)) * step(rBord, .02)) + rEau;
      #ifdef USE_ROUGHNESSMAP
        float jo = ${g === 2 || g === 6 ? '1. - smoothstep(.45, .85, lire(roughnessMap).r)' : '(sN2.b - .5) * .4'}; niv += jo * ${g === 2 || g === 6 ? '.20' : '.10'};
      #endif
      sPud = smoothstep(${g === 3 ? '.60, .74' : g === 1 ? '.55, .72' : '.52, .66'}, niv) * step(.985, up) * smoothstep(.2, .5, uWet) * sExp; diffuseColor.rgb *= 1. - .62 * sPud; /* eau noire : on voit le ciel et les lampes, pas le bitume */ }`);
    F('roughnessFactor = mix(roughnessFactor, roughnessFactor * .6, sWet);', 'roughnessFactor = mix(roughnessFactor, roughnessFactor * .62, rLisse); roughnessFactor = mix(roughnessFactor, max(.13, roughnessFactor * .46), sWet);');
    F('* step(-.3, sG0.y); }', `* step(-.3, sG0.y);
  #ifndef SITE_LEGER
    if (uHaut * sWet > .3 && sG0.y > .9 && uNight > .05) { // chaque lampe posée sur la carte des lumières se reflète à sa hauteur : une traînée qui vient vers l'œil
      vec3 V = normalize(vWP - cameraPosition), Nw = normalize(mix(vec3(0., 1., 0.), inverseTransformDirection(normal, viewMatrix), .55 * (1. - .82 * smoothstep(6., 34., sD)))), Rf = reflect(V, Nw); float e = max(Rf.y, .035), F0 = .025 + .975 * pow(1. - clamp(dot(-V, Nw), 0., 1.), 5.); vec2 dir = Rf.xz / e; vec3 tr = vec3(0.);
      for (int i = 0; i < 4; i++) { float hh = i == 0 ? 2.4 : i == 1 ? 3.7 : i == 2 ? 4.7 : 6.2; vec2 at = dir * hh; float L = length(at); if (L > 95.) continue; vec3 c = texture2D(uLueurs, (vWP.xz + at) / uMonde.x + .5).rgb; c *= c; float y = max(c.r, max(c.g, c.b)); tr += c * y * y * smoothstep(.10, .75, y) * (1. - L / 95.); }
      tr *= F0 * uNight * sWet * mix(.55, 1.25, sPud) * mix(1., .35, uMirror * sPud); reflectedLight.indirectSpecular += tr / (1. + 2.6 * max(tr.r, max(tr.g, tr.b))); /* la traînée sature sans blanchir le sol */ }
  #endif
  }`);
  }; m.customProgramCacheKey = () => cle() + '-rue' + g; return m;
}
/** Carreau de métro : 15 × 7,5 cm, biseauté, vernissé, joints gris, quelques carreaux ternis ou refaits. Les uv sont en mètres divisés par TILE.faience. */
function carreau(m) {
  const avant = m.onBeforeCompile, cle = m.customProgramCacheKey;
  m.onBeforeCompile = s => { avant(s); const F = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('carreau : greffe perdue', a.slice(0, 60)); s.fragmentShader = s.fragmentShader.replace(a, () => b); };
    F('void pose(vec2 uv, vec2 dx, vec2 dy)', 'vec3 cBis = vec3(0.); float cJoint = 0., cNet = 1.;\nvoid pose(vec2 uv, vec2 dx, vec2 dy)');
    F('vec4 sC = lire(map);', `vec4 sC; { const vec2 S = vec2(.15, .075); vec2 q = vMapUv * ${TILE.faience.toFixed(2)} / S; q.x += .5 * mod(floor(q.y), 2.); vec2 id = floor(q), l = (q - id) * S, d = min(l, S - l), fw = fwidth(vMapUv) * ${TILE.faience.toFixed(2)}; float px = max(fw.x, fw.y); cNet = 1. - smoothstep(.010, .035, px); vec2 vu = 1. - smoothstep(S * .16, S * .5, fw), jn = (1. - smoothstep(vec2(.0012), .0018 + fw, d)) * vu; /* joints : chaque sens s'efface à sa distance */
      float e = min(d.x, d.y); cJoint = max(max(jn.x, jn.y), .07); float b = (1. - smoothstep(.011, .012 + px, e)) * cNet; vec2 sg = sign(l - S * .5); cBis = vec3(d.x < d.y ? vec2(sg.x, 0.) : vec2(0., sg.y), 0.) * b * .62; cBis.xy += (vec2(h1(id), h1(id + 3.7)) - .5) * .035 * cNet; float a = h1(id + 1.3);
      sC = vec4(vec3(.86, .85, .80) * mix(1., .90 + .16 * a, cNet), 1.); sC.rgb *= mix(vec3(1.), a > .965 ? vec3(.62, .56, .46) : a < .02 ? vec3(1.08, 1.1, 1.14) : vec3(1.), cNet); sC.rgb = mix(sC.rgb, vec3(.20, .19, .17), cJoint); }`);
    F('roughnessFactor *= sOrm.g;', 'roughnessFactor = mix(.13, .85, cJoint);');
    F('vec3 mapN = lire(normalMap).xyz;', 'vec3 mapN = vec3(cBis.xy * .5 + .5, 1.);');
    F('mapN.xy *= normalScale * mix(1., .5, smoothstep(10., 55., sD));', '');
  }; m.customProgramCacheKey = () => cle() + '-carreau'; return m;
}
/** Enseignes : planche peinte ; l'alpha de sommet dit la part de lumière propre (caisson éclairé la nuit). */
function enseigne(tx, U) {
  const m = new THREE.MeshStandardMaterial({ map: tx.load('assets/tex/enseignes_c.webp', { srgb: true, repeat: false }), alphaTest: .5, roughness: .5, metalness: 0, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = s => { s.uniforms.uNight = U.uNight; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vColor.a * uNight * 1.7;'); };
  m.customProgramCacheKey = () => 'ville-enseigne'; return m;
}
/** Ajoute les matières de la ville à la table M. site : greffe commune (usure, pluie) ; pbr, std : raccourcis de la fabrique. */
export function brancherVille(M, { site, std, pbr, tx, U, MONDE }) {
  const V2 = (a, b) => new THREE.Vector2(a, b), faire = {
    pave: () => rue(site(std({ ...pbr('pave'), normalScale: V2(1.1, 1.1) }), { clair: 1.3, micro: 'pierre', creux: [.026, .40, .74] }), 'pave'), caniveau: () => rue(site(std({ ...pbr('pave'), normalScale: V2(1.1, 1.1) }), { clair: 1.05, micro: 'pierre' }), 'caniveau'),
    bitume: () => rue(site(std({ ...pbr('asphalt') }), { micro: 'bitume' }), 'bitume'), chape: () => rue(site(std({ ...pbr('asphalt'), normalScale: V2(.45, .45), roughness: .82 }), { tint: [3.5, 3.4, 3.15, .7], micro: 'beton', grain: .5 }), 'chape'),
    gazon: () => site(std({ ...pbr('gazon'), normalScale: V2(1.2, 1.2), envMapIntensity: .45 }), { clair: 1.5, micro: 'terre', grain: .5 }),
    brique: () => site(std({ ...pbr('pierre'), normalScale: V2(1, 1) }), { clair: 1.02, micro: 'pierre', creux: [.010, .62, .93] }), faience: () => carreau(site(std({ ...pbr('pierre'), envMapIntensity: 1.2 }), { micro: 'laque', grain: .4 })), dalle: () => rue(site(std({ ...pbr('concrete_floor'), normalScale: V2(.8, .8) }), { pose: 'DALLE', clair: 1.14, creux: [.012, .3, .82] }), 'dalle'), terre: () => rue(site(std({ ...pbr('sandstone') }), { tint: [.92, .84, .74, .6], clair: .92, micro: 'terre', creux: [.022, .36, .74] }), 'terre'), pierre: () => site(std({ ...pbr('pierre'), normalScale: V2(.8, .8) }), { micro: 'pierre', creux: [.014, .62, .93] }), crepi: () => site(std({ ...pbr('crepi'), normalScale: V2(.8, .8) })), toit: () => site(std({ ...pbr('toit'), normalScale: V2(1.1, 1.1), side: THREE.DoubleSide }), { micro: 'pierre', grain: .8, creux: [.024, .54, .92] }),
    fer: () => std({ map: tx.load('assets/tex/fer_c.webp', { srgb: true }), alphaTest: .4, side: THREE.DoubleSide, vertexColors: true, roughness: .45, metalness: .35 }),
    croisee: () => croisee(U), enseigne: () => enseigne(tx, U), feuille: () => feuille(tx, MONDE),
  };
  for (const [n, f] of Object.entries(faire)) { let m = null; Object.defineProperty(M, n, { configurable: true, enumerable: false, get() { if (!m) { m = f(); m.name = 'niveau:' + n; } return m; } }); }
}
