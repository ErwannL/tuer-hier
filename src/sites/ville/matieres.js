// Matières propres à la ville : pavés, pierre de taille, crépi, toitures, ferronneries, fenêtres habitées, enseignes, feuillage.
// Branchées sur la fabrique commune (src/level/materials.js) par des accesseurs : rien n'est lu ni créé tant qu'on n'entre pas en ville.
import * as THREE from 'three';
import { TILE } from '../../level/builder.js';
Object.assign(TILE, { pave: 3, pierre: 4, crepi: 4, toit: 2, volet: 1, fer: 1, croisee: 1, enseigne: 1, feuille: 1, brique: 1.1, faience: .9, dalle: 3.2, terre: 2.6, gazon: 2.1 });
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
  c = c * on * teinte + mur * .012;
  if (!shop && !bureau) { float larg = r3 < .25 ? .5 : .12 + .16 * r; float x = min(f.x, 1. - f.x), pli = .82 + .18 * sin(f.x * (60. + r * 30.) + sin(f.y * 6.)); float vo = smoothstep(larg + .015, larg - .015, x + .03 * sin(f.y * 3. + r * 9.) * step(larg, .4)); vec3 tis = mix(vec3(.78, .74, .66), mix(vec3(.55, .30, .20), vec3(.42, .50, .46), step(.5, r2)), step(.72, r)) * pli; c = mix(c, tis * (on * teinte * .55 + .03), vo * (r3 < .25 ? .96 : .85)); }
  else if (bureau && r3 < .4) { float st = step(1. - .4 - r * .4, f.y); c = mix(c, vec3(.5, .48, .42) * (.6 + .4 * step(.3, fract(q.y * 14.))) * (on * .4 + .03), st); }
  if (genre > .05 && fract(r * 91.) < .06 && !shop) c = mix(c, vec3(.16, .26, .42) * (.8 + .5 * h21(vec2(floor(uTime * 5.), r))), .7); // télévision
  cPiece = c;
}`)
      .replace('#include <color_fragment>', `lirePiece(); diffuseColor.rgb = mix(vec3(.012, .015, .017), vColor.rgb, cBois);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(roughness, .55, cBois); { float sal = texture2D(uNoise, vWP.xy * .13 + vWP.z * .11).r; roughnessFactor = mix(roughnessFactor, .32, (1. - cBois) * uDecay * smoothstep(.5, .95, sal)); }`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += cPiece * (1. - cBois) * mix(.55, 1.5, uNight);`);
  }; m.customProgramCacheKey = () => 'ville-croisee'; return m;
}
/** Feuillage de platane : normales en boule (dans la géométrie), feuilles translucides à contre-jour, balancement au vent. */
function feuille(tx, MONDE) {
  const m = new THREE.MeshStandardMaterial({ map: tx.load('assets/tex/feuilles_c.webp', { srgb: true, repeat: false }), alphaTest: .5, side: THREE.DoubleSide, roughness: .72, metalness: 0, color: 0xffffff });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: MONDE.uTime, uWind: MONDE.uWind, uSunDir: MONDE.uSunDir, uSunCol: MONDE.uSunCol, uWetM: MONDE.uWet });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uWind; varying vec3 vWp;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 o = instanceMatrix[3].xyz; float a = smoothstep(2.5, 9., position.y), w = length(uWind.xz), ph = dot(o.xz, vec2(.13, .09)); transformed.xz += normalize(uWind.xz + 1e-3) * a * w * .02 * (1. + sin(uTime * .9 + ph)); transformed += vec3(sin(uTime * 2.3 + position.x * 2. + ph), sin(uTime * 2.9 + position.z * 2.3), cos(uTime * 2.1 + position.y * 1.7)) * (.012 + .006 * w) * a; }`).replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (instanceMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunDir, uSunCol; uniform float uWetM; varying vec3 vWp;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal; float faceDirection = 1.; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))), .42 * uWetM) * (1. - .35 * uWetM);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness - .3 * uWetM;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n { float b = pow(max(dot(normalize(vWp - cameraPosition), uSunDir), 0.), 4.); reflectedLight.directDiffuse += diffuseColor.rgb * uSunCol * (.05 + .22 * b); reflectedLight.indirectSpecular *= .35; }`); };
  m.customProgramCacheKey = () => 'ville-feuille'; return m;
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
    pave: () => site(std({ ...pbr('pave'), normalScale: V2(1.1, 1.1) }), { clair: 1.3, micro: 'pierre' }),
    gazon: () => site(std({ ...pbr('gazon'), normalScale: V2(1.2, 1.2), envMapIntensity: .45 }), { clair: 1.5, micro: 'terre', grain: .5 }),
    brique: () => site(std({ ...pbr('pierre'), normalScale: V2(1, 1) }), { clair: 1.02, micro: 'pierre' }), faience: () => site(std({ ...pbr('pierre'), normalScale: V2(.55, .55), roughness: .34, envMapIntensity: 1.3 }), { tint: [1.3, 1.32, 1.3, .85], clair: 1.25, micro: 'peinture', grain: .6 }), dalle: () => site(std({ ...pbr('concrete_floor'), normalScale: V2(.8, .8) }), { pose: 'DALLE', clair: 1.14 }), terre: () => site(std({ ...pbr('sandstone') }), { tint: [1.02, .92, .78, .5], clair: 1.05, micro: 'terre' }), pierre: () => site(std({ ...pbr('pierre'), normalScale: V2(.8, .8) }), { micro: 'pierre' }), crepi: () => site(std({ ...pbr('crepi'), normalScale: V2(.8, .8) })), toit: () => site(std({ ...pbr('toit'), normalScale: V2(1.1, 1.1), side: THREE.DoubleSide }), { micro: 'pierre', grain: .8 }),
    fer: () => std({ map: tx.load('assets/tex/fer_c.webp', { srgb: true }), alphaTest: .4, side: THREE.DoubleSide, vertexColors: true, roughness: .45, metalness: .35 }),
    croisee: () => croisee(U), enseigne: () => enseigne(tx, U), feuille: () => feuille(tx, MONDE),
  };
  for (const [n, f] of Object.entries(faire)) { let m = null; Object.defineProperty(M, n, { configurable: true, enumerable: false, get() { if (!m) { m = f(); m.name = 'niveau:' + n; } return m; } }); }
}
