// Matières du site. Une même matière porte toutes les époques : l'usure, la neige, la pluie et la cendre sont des uniformes
// partagés (setWeather), mélangés en espace monde pour casser la répétition des textures.
import { matiereLot } from '../world/lots-ph.js';
import * as THREE from 'three';
import { rng } from './builder.js';
import { MAZE, COVERED } from './zones/labyrinthe.js';
import { U as MONDE, GLSL_HEIGHT, GLSL_MICRO, MICRO } from '../world/shared.js';
import { CORE } from '../world/layout.js';
import { brancherVille } from '../sites/ville/matieres.js';

// Volumes couverts [xmin, ymin, zmin, xmax, ymax, zmax, lumière ambiante restante] : au sec, sans neige, plus sombres.
const ROOFED = [[100.1, 11, 103.18, 149.85, 26.5, 140.82, .34], ...COVERED.map(([i, j, a, b]) => [MAZE.x0 + i * 4, 13.5, MAZE.z0 + j * 4, MAZE.x0 + (i + a) * 4, 20.2, MAZE.z0 + (j + b) * 4, .42])];
const f3 = v => v.map(n => n.toFixed(3)).join(', ');
const ROOF_GLSL = `float sAmb = 1.;
// Sonde approchée : la lumière du dehors entre par les ouvertures et s'éteint vers le fond ; les faces tournées vers la porte en reçoivent plus.
float roofed(vec3 p, vec3 n) { float c = 1.; if (uCoeur < .5) return c; ${ROOFED.map((b, i) => `if (all(greaterThan(p, vec3(${f3(b.slice(0, 3))}))) && all(lessThan(p, vec3(${f3(b.slice(3, 6))})))) { c = 0.; sAmb = ${b[6].toFixed(2)}; ${i ? `vec2 e = min(p.xz - vec2(${b[0].toFixed(1)}, ${b[2].toFixed(1)}), vec2(${b[3].toFixed(1)}, ${b[5].toFixed(1)}) - p.xz); sAmb = mix(.72, .20, smoothstep(0., 4.2, min(e.x, e.y))) * (.8 + .2 * n.y);` : 'float o = exp(-(p.x - 100.) / 13.) * (1. - .5 * smoothstep(9., 17., abs(p.z - 122.))); sAmb = (.18 + .60 * o * (.55 - .45 * n.x)) * (.86 + .22 * n.y);'} }`).join('\n  ')}
  if (p.y > 19.9 && p.y < 24.1) { float r = length(p.xz); if (r > 36.3 && r < 44.7 && p.z < 0. && atan(p.x, -p.z) > -.66 && atan(p.x, -p.z) < 1.08) { c = 0.; sAmb = mix(1., .5, smoothstep(0., 1.6, min(r - 36.3, 44.7 - r))); } }
  if (p.y > 19.9 && p.y < 25.46 && dot(p.xz, p.xz) < 561.) { c = 0.; sAmb = .3; }
  if (p.y > 35.8 && p.y < 40.96) { vec2 q = p.xz - vec2(112., -8.); float r = length(q), a = atan(q.x, -q.y); if (r > 58.06 && r < 62.2 && a > .25 && a < .625) { c = 0.; sAmb = .4; } }
  if (p.y > 19.9 && p.y < 23.1) { vec2 q = mat2(.9135, .4067, -.4067, .9135) * (p.xz - vec2(-16.676, -37.455)); if (abs(q.x) < 3.71 && abs(q.y) < 2.21) { c = 0.; sAmb = .3; } }
  return c; }`;

const WEATHER = {
  storm: { snow: 0, wet: 1, ash: 0 }, ash: { snow: 0, wet: .12, ash: .55 }, clear: { snow: 0, wet: 0, ash: 0 }, snow: { snow: 1, wet: .1, ash: 0 }, mist: { snow: 0, wet: .35, ash: 0 }, sec: { snow: 0, wet: 0, ash: 1.6 }, sable: { snow: 0, wet: 0, ash: 2 }, // ash au-delà de 1 : sable soufflé (Site 12)
};

function noiseTexture() { // 4 bruits lissés tuilables indépendants, 128²
  const n = 128, d = new Uint8Array(n * n * 4), r = rng(99);
  for (let c = 0; c < 4; c++) {
    const f = new Float32Array(n * n);
    for (let o = 0, cells = 4, amp = 1; o < 5; o++, cells *= 2, amp *= .55) {
      const g = Float32Array.from({ length: cells * cells }, () => r() * 2 - 1);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * cells, Y = y / n * cells, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const G = (a, b) => g[(b % cells) * cells + a % cells]; f[y * n + x] += amp * ((G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v); }
    }
    const s = [...f].sort((a, b) => a - b), lo = s[n * n * .01 | 0], hi = s[n * n * .99 | 0]; for (let i = 0; i < n * n; i++) d[i * 4 + c] = Math.max(0, Math.min(255, (f[i] - lo) / (hi - lo) * 255));
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// Microrelief d'une matière : trois lectures, de loin en près : [couche, taille de la tuile (m), force des pentes, force de la teinte]. gros : jusqu'à 16 m ; moyen : jusqu'à 5 m ; fin : jusqu'à 2 m.
const MIC = {
  beton: [['beton', 1.35, .45, .75], ['beton', .47, .55, .95], ['grain', .115, .55, .55]], pierre: [['beton', 1.25, .5, .5], ['grain', .46, .65, .6], ['grain', .105, .62, .55]], terre: [['beton', 1.4, .5, .5], ['grain', .40, .85, .7], ['grain', .10, .8, .6]], bitume: [['grain', 1.3, .7, .6], ['grain', .38, 1, .85], ['grain', .10, .7, .55]],
  tole: [['metal', .95, .07, .40], ['peinture', .42, .12, .6], ['peinture', .12, .10, .45]], metal: [['metal', .9, .10, .5], ['metal', .34, .10, .4], ['brosse', .11, .12, .75]], chrome: [['metal', .9, .012, .10], ['metal', .36, .018, .12], ['metal', .12, .02, .10]], rouille: [['beton', 1.2, .7, 1.2], ['grain', .36, .95, 1], ['grain', .09, .9, .85]],
  bois: [['bois', 1.3, .25, .55], ['bois', .34, .48, 1], ['bois', .092, .40, .75]], verni: [['bois', 1.3, .08, .5], ['bois', .36, .14, .95], ['bois', .095, .10, .7]], ecorce: [['beton', 1.4, .5, .5], ['grain', .34, .9, .7], ['grain', .09, .7, .6]],
  peinture: [['metal', .85, .05, .28], ['peinture', .36, .09, .65], ['peinture', .10, .08, .5]], laque: [['metal', .95, .015, .13], ['peinture', .36, .06, .4], ['metal', .13, .02, .13]], plastique: [['metal', .8, .03, .20], ['gomme', .115, .22, .55], ['gomme', .036, .2, .45]], gomme: [['peinture', 1.1, .12, .6], ['gomme', .085, .22, .75], ['gomme', .026, .22, .6]],
  toile: [['peinture', 1.1, .13, .8], ['toile', .135, .95, 1.6], ['papier', .05, .5, .55]], papier: [['peinture', 1.3, .05, .30], ['papier', .20, .26, 1], ['papier', .06, .3, .95]],
};
/** Les trois lectures d'une matière, écrites en dur dans son programme. */
const MIC_GLSL = m => MIC[m].map(([n, c, p, t], i) => { const loin = [16, 5, 2.1][i], pres = [8, 2.8, 1.1][i], lire = `vec4 a = ${i === 1 ? 'TOURNE' : 'micro'}(${RANG[n]}., p${i === 2 ? ' + .19' : ''}, px, py, ${g3(c)}); float w = 1. - smoothstep(${g3(pres)}, ${g3(loin)}, sD); sDet += w * vec3(a.xy * ${g3(p)}, a.z * ${g3(t)});${i ? ` hf += a.w * w * ${i === 1 ? '.65' : '.35'};` : ''}`; return i ? `if (sD < ${g3(loin)}) { ${lire} }` : `{ ${lire} }`; }).join('\n    ');
const RANG = Object.fromEntries(MICRO.map(([n], i) => [n, i])), g3 = v => v.toFixed(4);
export function createMaterials(ctx) {
  const U = { uNoise: { value: noiseTexture() }, uDecay: { value: 1 }, uSnow: { value: 0 }, uWet: { value: 0 }, uAsh: { value: 0 }, uTime: { value: 0 }, uLit: { value: 1 }, uNight: { value: 1 }, uLueurs: { value: null } /* lumière des réverbères lointains, vue de dessus (racine carrée), par site */ };
  { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; U.uLueurs.value = t; U.noirLueurs = { value: t }; }
  const tx = ctx.textures, pbr = n => { const s = tx?.pbr(n); return s ? { map: s.map, normalMap: s.normalMap, roughnessMap: s.ormMap, metalnessMap: s.ormMap, aoMap: s.ormMap, roughness: 1, metalness: 1 } : {}; };
  const low = ctx.settings?.quality === 'low';

  /** Greffe : usure mêlée, taches larges, neige, eau, cendre. */
  function site(m, { dirty = null, metal = false, tint = null, drift = false, pose = null, clair = 1, micro = metal ? 'tole' : 'beton', grain = 1, fil = 0 /* fil du bois selon u : mètres couverts par une répétition */, eclats = 0 /* peinture qui saute, 0 à 1 */, poudre = 0 /* poussière sur le dessus */, plis = 0 /* rugosité selon la teinte du microrelief */, creux = null /* relief réel de près : [profondeur (m), occlusion du fond, occlusion du dessus], lu dans l'occlusion de l'image */ } = {}) {
    m.vertexColors = true;
    const D = dirty && !low ? tx?.pbr(dirty) : null;
    m.defines = { ...(m.defines || {}), ...(D ? { SITE_DIRTY: 1 } : {}), ...(metal ? { SITE_METAL: 1 } : {}), ...(drift ? { SITE_DRIFT: 1 } : {}), ...(pose ? { ['SITE_' + pose]: 1 } : {}), SITE_CLAIR: clair.toFixed(3), SITE_COULE: ['laque', 'plastique', 'gomme', 'papier', 'chrome', 'verni', 'toile'].includes(micro) ? '.35' : '1.' /* coulures : à peine sur les objets */, SITE_GRAIN: (low ? 0 : drift ? grain * 1.6 : grain).toFixed(3), ...(fil && !low ? { SITE_FIL: fil.toFixed(3), FIL_LAMES: pose === 'LAME' ? '12.' : '6.' } : {}), ...(eclats && !low ? { SITE_ECLATS: eclats.toFixed(3) } : {}), ...(poudre ? { SITE_POUDRE: poudre.toFixed(3) } : {}), SITE_PLIS: (plis || (['tole', 'metal', 'chrome', 'peinture', 'laque', 'plastique'].includes(micro) ? .42 : -.22)).toFixed(3), ...(micro === 'rouille' ? { SITE_ROUILLE: 1 } : {}), ...(creux && m.aoMap && !low ? { SITE_CREUX: creux[0].toFixed(4), CREUX_BAS: creux[1].toFixed(3), CREUX_HAUT: creux[2].toFixed(3), ...(micro === 'beton' ? { CREUX_BULLES: 1 } : {}) } : {}), ...(low ? { SITE_LEGER: 1 } : {}) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uSunDir: MONDE.uSunDir, uHeight: MONDE.uHeight, uMonde: MONDE.uMonde, uCoeur: MONDE.uCoeur, uPied: MONDE.uPied, uMirror: MONDE.uMirror, uHaut: MONDE.uHaut }); s.uniforms.tMic = MONDE.tMic; s.uniforms.uNet = MONDE.uNet; if (D) { s.uniforms.mapD = { value: D.map }; s.uniforms.nrmD = { value: D.normalMap }; }
      s.uniforms.uTint = { value: new THREE.Vector4(...(tint || [1, 1, 1, 0])) };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
#if defined(SITE_DRIFT) && defined(USE_INSTANCING)
  { vec3 o = instanceMatrix[3].xyz; float a = uTime * .05 * (fract(o.x * 7.31) - .5) + sin(uTime * .21 + o.z) * .04; float c = cos(a), q = sin(a); transformed.xz = mat2(c, q, -q, c) * transformed.xz; transformed.y += sin(uTime * .27 + o.x * 1.7) * .035; }
#endif`)
        .replace('#include <project_vertex>', `#include <project_vertex>
  vec4 wpS = vec4(transformed, 1.); 
#ifdef USE_INSTANCING
  wpS = instanceMatrix * wpS;
#endif
  vWP = (modelMatrix * wpS).xyz; vWN = inverseTransformDirection(transformedNormal, viewMatrix);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP; varying vec3 vWN; uniform sampler2D uNoise; vec3 sDet = vec3(0.) /* pente du microrelief, teinte */, sTg, sTb, sPx, sPy; float sArete = 0., sEcl = 0., sRou = 0., sHf = 0.; vec3 sNeige = vec3(0.); vec2 sPar = vec2(0.) /* décalage dû au relief, en mètres */; float sFond = 0., sOmbre = 1.; uniform vec3 uSunDir; uniform float uDecay, uSnow, uWet, uAsh, uTime, uMirror, uHaut; uniform vec4 uTint;
#ifdef SITE_DIRTY
uniform sampler2D mapD, nrmD;
#endif
${GLSL_HEIGHT}
${GLSL_MICRO}
uniform sampler2D uPied, uLueurs; uniform float uCoeur, uNight; vec3 sG0 = vec3(0., 1., 0.); float sExpo = 1.;
${ROOF_GLSL}
float sWear = 0., sSnow = 0., sWet = 0., sPud = 0., sSale = 0., sMousse = 0., sPres = 0., sRuis = 0.; vec2 sOnde = vec2(0.); vec4 sN, sN2, sOrm = vec4(1.); vec2 sUv, sDx, sDy, sSg = vec2(1.), sT, sTl; float sD = 0.;
float h1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// Pose des plaques : la même image, mais retournée et permutée d'une plaque à l'autre, donc sans motif répété.
void placer(vec2 uv) { sUv = uv;
#if defined(SITE_DALLE)
  vec2 q = uv * 2., id = floor(q), l = q - id; float a = h1(id), b = h1(id + 7.7), c = h1(id + 3.1); sSg = vec2(a < .5 ? 1. : -1., b < .5 ? 1. : -1.); l = mix(1. - l, l, step(0., sSg)); sUv = (l + floor(vec2(c * 2., fract(c * 7.3) * 2.))) * .5;
#elif defined(SITE_BANCHE)
  vec2 id = floor(uv); float a = h1(id), b = h1(id + 5.3); sSg.x = a < .5 ? 1. : -1.; sUv.x = uv.x * sSg.x + (b < .5 ? 0. : .5);
#elif defined(SITE_MARCHE)
  vec2 q = uv * .83, m = abs(fract(q * .5) * 2. - 1.); sUv = .03 + m * .44; sSg = sign(fract(q * .5) - .5) + 1e-3;
#elif defined(SITE_LAME)
  // lames jointives : on ne lit que le cœur des planches de l'image, ni clous ni recouvrements
  float q = uv.y * 12., id = floor(q), a = h1(vec2(id, 3.1)); sUv = vec2(uv.x + a * 7.3, 1. - .036 - (floor(a * 6.) + .22 + .52 * (q - id)) / 6.); sSg.y = -1.;
#endif
}
void pose(vec2 uv, vec2 dx, vec2 dy) { placer(uv); sDx = dx; sDy = dy;
#if defined(SITE_MARCHE)
  sDx *= .37; sDy *= .37;
#elif defined(SITE_LAME)
  sDx.y *= 1.04; sDy.y *= 1.04;
#endif
  sDx *= sSg * uNet; sDy *= sSg * uNet; }
void pose(vec2 uv) { pose(uv, dFdx(uv), dFdy(uv)); } // point d'accroche des greffes de la ville (sites/ville/matieres.js) : garder cette ligne telle quelle
#define lire(T) textureGrad(T, sUv, sDx, sDy)`)
        .replace('#include <aomap_pars_fragment>', `#include <aomap_pars_fragment>
#ifdef SITE_CREUX
/* Profondeur en un point de la surface (0 dessus, 1 fond) : joints, trous de banche et fissures de l'image, bulles du béton. */
float fond(vec2 uv, vec2 p, vec2 dx, vec2 dy, vec2 px, vec2 py) { placer(uv); float d = 1. - smoothstep(CREUX_BAS, CREUX_HAUT, textureGrad(aoMap, sUv, dx, dy).r);
  #ifdef CREUX_BULLES
    d = max(d, .42 * smoothstep(-.22, -.44, micro(0., p, px, py, 1.35).w));
  #endif
  return d; }
#endif
`)
        .replace('#include <map_fragment>', `
  vec3 sG = normalize(vWN); sPx = dFdx(vWP); sPy = dFdy(vWP);
  { // repère à plat ; sur un objet rond on se cale sur l'axe dominant, sinon le motif file à toute allure loin de l'origine
    float cb = length(fwidth(vWN)) / (length(abs(sPx) + abs(sPy)) + 1e-6); sArete = smoothstep(70., 260., cb); bool plat = abs(sG.y) > .7, rond = cb > .3;
    sTg = plat ? vec3(1., 0., 0.) : rond ? (abs(sG.x) > abs(sG.z) ? vec3(0., 0., -sign(sG.x)) : vec3(sign(sG.z), 0., 0.)) : normalize(vec3(sG.z, 0., -sG.x)); sTb = plat ? vec3(0., 0., 1.) : vec3(0., 1., 0.); sT = vec2(dot(vWP, sTg), dot(vWP, sTb)); sTl = rond && cb < 60. && !plat ? vec2(vWP.x + vWP.z, vWP.y) : sT; }
  sD = distance(vWP, cameraPosition); sPres = 1. - smoothstep(4., 13., sD);
  sN = texture2D(uNoise, sTl * .021 + vWP.y * .003); vec4 sNG = texture2D(uNoise, sTl * .0047 + .13); sN2 = texture2D(uNoise, sTl * .11 + .37);
  float sExp = 1.; sG0 = sG;
#ifdef USE_COLOR_ALPHA
  sExp = vColor.a;
#endif
  sExpo = sExp; sExp *= roofed(vWP, sG);
#ifdef USE_MAP
  vec2 sUv0 = vMapUv, sdx = dFdx(vMapUv), sdy = dFdy(vMapUv);
  #ifdef SITE_CREUX
  if (uHaut > .5 && sD < 6.5 && sArete < .01) { // relief réel : on suit le regard dans l'épaisseur jusqu'au fond des joints et des trous, puis on regarde si le soleil y entre
    vec3 v = (vWP - cameraPosition) / sD, G = dot(v, sG) > 0. ? -sG : sG; float nv = max(-dot(v, G), .3) /* borné : au ras du mur le motif ne s'étire pas et les joints ne disparaissent pas */, prof = SITE_CREUX * smoothstep(6.5, 3., sD);
    vec2 a = vec2(dot(sPx, sTg), dot(sPx, sTb)), b = vec2(dot(sPy, sTg), dot(sPy, sTb)); float det = a.x * b.y - a.y * b.x; det = abs(det) < 1e-12 ? 1e-12 : det; mat2 J = mat2(sdx * b.y - sdy * a.y, sdy * a.x - sdx * b.x) / det; // mètres -> image
    vec2 t = vec2(dot(v, sTg), dot(v, sTb)) / nv * prof, dx = sdx * 1.5, dy = sdy * 1.5; float d0 = 0., d1 = 0., x = 0., xp = 0., pas = .1, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + floor(mod(uTime * 60., 64.)) * 5.588, vec2(.06711056, .00583715)))) * pas;
    for (int i = 0; i < 11; i++) { d1 = fond(sUv0 + J * (t * x), sT + t * x, dx, dy, a, b); if (d1 <= x + .02) break; d0 = d1 - x; xp = x; x += i == 0 ? pas * .35 + j : pas; }
    if (x > 0.) x = min(mix(xp, x, clamp(d0 / max(d0 + x - d1, 1e-3), 0., 1.)), 1.);
    sPar = t * x; sFond = max(d1, x) * smoothstep(6.5, 3., sD);
    vec3 so = uSunDir; float ns = dot(so, G); if (ns > .03 && uNight < .9 && sD < 5.) { vec2 l = vec2(dot(so, sTg), dot(so, sTb)) / max(ns, .12) * prof; float o = 0., h = max(d1, x); for (int i = 1; i <= 4; i++) { float k = (float(i) - .35) * .25; vec2 q = sPar + l * k * max(h, .25); o = max(o, (h - max(h, .25) * k) - fond(sUv0 + J * q, sT + q, dx, dy, a, b)); } sOmbre = 1. - smoothstep(.02, .22, o) * smoothstep(5., 3., sD); }
    sUv0 += J * sPar; sT += sPar; }
  #endif
  pose(sUv0, sdx, sdy); vec4 sC = lire(map);
  #ifdef SITE_DIRTY
    sWear = smoothstep(.0, .22, sN.r * .7 + sN2.g * .3 + uDecay * .92 - 1.02) * uDecay;
    if (sWear > .003) sC.rgb = mix(sC.rgb, lire(mapD).rgb, sWear);
  #endif
  #ifdef SITE_METAL
    float sRu = clamp((sC.r - sC.b) * 7., 0., 1.); sC.rgb = mix(sC.rgb, vec3(.36, .375, .375), sRu * (1. - uDecay) * .95);
  #endif
  sC.rgb = mix(sC.rgb, vec3(dot(sC.rgb, vec3(.3, .6, .1))), uTint.a) * uTint.rgb;
  diffuseColor *= sC;
#endif
  diffuseColor.rgb *= SITE_CLAIR * mix(.80, 1.13, sN.g) * mix(.92, 1.06, sN2.b) * mix(.80, 1.12, sNG.r);
#ifdef SITE_DALLE
  { vec2 id = floor(vMapUv * 2.); float a = h1(id + 1.7), b = h1(id + 9.2); diffuseColor.rgb *= mix(.86, 1.08, a) * mix(vec3(1.03, 1., .95), vec3(.97, 1., 1.03), b); // chaque dalle a son bain
    float ta = smoothstep(.56, .74, sN2.r * .55 + sN.a * .5) * (.4 + .6 * uDecay); diffuseColor.rgb *= 1. - ta * .26;
    vec2 j = abs(fract(vMapUv * 2.) - .5); float bord = smoothstep(.40, .5, max(j.x, j.y) + (sN2.a - .5) * .07); sSale = bord * (.30 + .5 * uDecay); }
#endif
  float sVert = 1. - smoothstep(.35, .6, abs(sG.y));
  if (sVert > 0.) { // coulures : larges et pâles, fines et sombres, qui partent du haut
    float st = texture2D(uNoise, vec2(sTl.x * .19, sTl.y * .012)).b, s2 = texture2D(uNoise, vec2(sTl.x * .83 + .4, sTl.y * .028)).g; float k = smoothstep(.52, .95, st) * (.22 + .32 * uDecay) + smoothstep(.62, .92, s2) * smoothstep(.3, .7, sN.r) * (.16 + .26 * uDecay);
    diffuseColor.rgb *= mix(vec3(1.), vec3(1. - k), sExp * sVert * SITE_COULE); }
  #ifndef SITE_DRIFT
  { // pied des murs et bord des dalles : terre projetée, humidité qui remonte, mousse à l'ombre
    float sol = groundY(vWP.xz), r = length(vWP.xz); sol = uCoeur > .5 && r < 46. ? (r < ${(CORE.terraceR + 0.4).toFixed(1)} && vWP.y > ${(CORE.terraceY - 0.3).toFixed(1)} && (r < 22. || dot(sG.xz, vWP.xz) < .1) ? ${CORE.terraceY.toFixed(1)} : ${CORE.plazaY.toFixed(1)}) : sol; float h = vWP.y - sol, lim = .15 + .85 * sN.a * sN.a + .4 * sN2.g;
    float mur = sVert * (1. - smoothstep(0., lim, h)) * step(-1.5, h), joint = sVert * (1. - smoothstep(0., .16 + .12 * sN2.r, h)) * step(-1.5, h);
    float bas = sG.y > .5 && abs(h) < .7 ? texture2D(uPied, vWP.xz / uMonde.x + .5).r : 0.; bas = smoothstep(.12, .85, bas + (sN2.r - .5) * .35);
    float f = max(mur, bas * .8); sSale = max(sSale, max(f * (.42 + .42 * uDecay), joint * .75));
    sMousse = smoothstep(.45, .8, f + (sN2.g - .5) * .9 + (sN.b - .5) * .5) * smoothstep(.06, .4, f) * mix(1., .3, step(.5, sG.y)) * (.22 + .7 * uDecay) * (1. - uSnow) * max(0., 1. - .6 * uAsh) * step(uAsh, 1.); }
  #endif
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.42, .37, .31), sSale);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.050, .062, .026), vec3(.115, .125, .05), sN2.a) , sMousse * .82);
  #ifndef SITE_LEGER
  if (sD < 16.) { // microrelief : trois échelles, chacune lue seulement là où elle se voit
    #ifdef SITE_FIL
      vec2 p = vMapUv * SITE_FIL, px = dFdx(p), py = dFdy(p); p.x += h1(vec2(floor((vMapUv.y + .036) * FIL_LAMES), 1.3)) * 3.7;
      #define TOURNE micro
    #else
      vec2 p = sT, px = vec2(dot(sPx, sTg), dot(sPx, sTb)), py = vec2(dot(sPy, sTg), dot(sPy, sTb));
      #define TOURNE ${micro === 'toile' ? 'micro' : 'microR'}
    #endif
    px *= uNet; py *= uNet; float hf = 0.; ${MIC_GLSL(micro)}
    #ifdef SITE_ECLATS
    if (sD < 12.) { // la peinture saute : d'abord sur les arêtes, puis par plaques ; apprêt au bord, tôle ou rouille au fond
      vec4 e = micro(9., p, px, py, .83), am = texture2D(uNoise, sTl * .57 + .7); float ch = e.w + .5 + hf * .05, us = SITE_ECLATS * (uDecay * (.001 + .26 * smoothstep(.56, .92, am.r * .75 + sN2.g * .25 + .08 * uDecay)) + sArete * (.07 + .30 * am.g + .36 * uDecay)), l = max(fwidth(ch) * .7, .006); if (sG.y > .9) us *= sArete; /* à plat dessus, rien : bien des feuilles et des livres sont en « paint » */ float se = 1. - us + .03 * smoothstep(.012, .002, us), ba = .045 * smoothstep(.004, .03, us);
      sEcl = smoothstep(se - l, se + l, ch) * (1. - smoothstep(8., 12., sD)); sRou = smoothstep(se - ba - l, se - ba + l, ch) * (1. - smoothstep(6., 10., sD)); sDet.xy += e.xy * 1.1 * sRou * (1. - .55 * sEcl); sDet.z *= 1. - .5 * sEcl; }
    #endif
    sHf = hf;
    vec3 mk = vec3(1. + sDet.z * 1.25);
    #ifdef SITE_FIL
      if (sDet.z < 0.) mk = max(vec3(.12), 1. + sDet.z * vec3(1.15, 1.45, 1.7));
    #endif
    #ifdef SITE_ROUILLE
      mk *= mix(vec3(.62, .50, .46), vec3(1.55, 1.5, 1.35), smoothstep(-.35, .3, hf + (sN2.g - .5) * .8));
    #endif
    diffuseColor.rgb *= mk;
  }
  #endif`)
        .replace('#include <color_fragment>', `
#if defined(USE_COLOR_ALPHA) || defined(USE_COLOR)
  diffuseColor.rgb *= vColor.rgb;
#endif
#ifdef SITE_ECLATS
  { vec3 ap = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))) * .5 + vec3(.07, .06, .052), .75), nu = mix(vec3(.13, .13, .128), mix(vec3(.13, .052, .022), vec3(.055, .025, .015), smoothstep(.3, .7, sHf + .5)), smoothstep(.35, .8, uDecay * .8 + (sN2.a - .5) * .7)) * (1. + sDet.z); diffuseColor.rgb = mix(mix(diffuseColor.rgb, ap, sRou), nu, sEcl); }
#endif
#ifdef SITE_POUDRE
  { float pd = SITE_POUDRE * (.10 + .55 * uDecay) * smoothstep(.55, .95, sG.y) * (.35 + .9 * sN2.g) * (1. - uWet) ; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .245, .21), pd); sSale = max(sSale, pd * .3); }
#endif
  { float up = sG.y;
    sSnow = smoothstep(.50, .62, up * .86 + (sN2.r - .5) * .34 + (sN.a - .5) * .22) * uSnow * smoothstep(.28, .46, sExp);
    if (uSnow > 0. && up < .6 && up > -.2) sSnow = max(sSnow, uSnow * smoothstep(.5, .8, sExp) * smoothstep(-.1, .8, dot(sG.xz, vec2(-.91, -.41))) * smoothstep(.50, .78, sN2.r * .55 + sN.a * .5) * .55); // neige soufflée, plaquée sur les faces au vent
    sWet = min(1., max(uWet * sExp, sSale * .55 * uWet + sSale * .18)) * (up > .5 ? 1. : .72 + .28 * sN.b);
    sPud = smoothstep(.56, .66, sN.b * .75 + sN2.a * .25) * step(.985, up) * smoothstep(.2, .5, uWet) * sExp;
    if (uHaut * uWet > .6 && sExp > .4) {
      if (up > .9 && sD < 24.) { vec2 q = vWP.xz * 2.1; for (int k = 0; k < 2; k++) { vec2 c = floor(q), f = fract(q) - .5; float h = h1(c + float(k) * 3.7), ph = fract(uTime * 1.25 + h), l = length(f), d = l - ph * .5; sOnde += f / (l + 1e-4) * sin(d * 48.) * smoothstep(.09, 0., abs(d)) * (1. - ph); q = q * 1.43 + 4.7; } sOnde *= (.10 * sWet + .30 * sPud) * (1. - sD / 24.); } // gouttes
      else if (up < .5 && sVert > 0. && sD < 26.) { float c = texture2D(uNoise, vec2(sT.x * 1.35, sT.y * .035 + .2)).g, v = texture2D(uNoise, vec2(sT.x * 1.1 + .6, sT.y * .16 + uTime * .21)).a; sRuis = smoothstep(.55, .80, c) * (.45 + .55 * smoothstep(.35, .7, v)) * sVert * (1. - smoothstep(14., 26., sD)); } } // filets d'eau
    diffuseColor.rgb *= 1. - .35 * sRuis;
    float a = uAsh * step(uAsh, 1.) * smoothstep(.45, .8, up) * smoothstep(.25, .8, sN2.r * .6 + sN.a * .4) * sExp;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.105, .10, .097), a * .8);
    if (uAsh > 1.) { // sable : nappes sur le plat, talus au pied des murs, poussière partout
      float q = uAsh - 1., h = vWP.y - groundY(vWP.xz), n = sN.a * .5 + sN2.r * .35 + sN2.a * .25, nap = smoothstep(.70 - .22 * q, .86 - .20 * q, n) * smoothstep(.55, .9, up) * sExp, pied = (1. - smoothstep(.0, .55 + 1.1 * sN.r, h + (sN2.g - .5) * .5)) * step(up, .6) * step(-2., h) * (.35 + .65 * sExp), rid = .93 + .14 * texture2D(uNoise, vec2(vWP.x * .9, vWP.z * .12)).r;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.60, .455, .30) * rid, max(max(nap * .92, pied * .62), (.07 + .10 * q) * (.5 + sN2.b))); }
    diffuseColor.rgb *= mix(1., .60, sWet) * mix(1., .55, sPud);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .84, .90) * (.88 + .12 * sN2.g + .10 * sN.a), smoothstep(0., .8, sSnow)); }`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
  #ifdef USE_MAP
    sOrm = lire(roughnessMap);
  #else
    sOrm = texture2D(roughnessMap, vRoughnessMapUv);
  #endif
  roughnessFactor *= sOrm.g;
#endif
  roughnessFactor = clamp(roughnessFactor * mix(.86, 1.12, sN2.a) + sMousse * .3, .05, 1.);
  roughnessFactor = clamp(roughnessFactor + sDet.z * SITE_PLIS, .05, 1.);
  #ifdef SITE_ROUILLE
    roughnessFactor = clamp(.86 - sDet.z * .25, .6, 1.);
  #endif
  #ifdef SITE_ECLATS
    roughnessFactor = mix(roughnessFactor, mix(.42, .92, smoothstep(.35, .8, uDecay * .8 + (sN2.a - .5) * .7)), max(sEcl, sRou * .6));
  #endif
  roughnessFactor = mix(roughnessFactor, roughnessFactor * .6, sWet); roughnessFactor = mix(roughnessFactor, .045, sPud); roughnessFactor = mix(roughnessFactor, .13, sRuis); roughnessFactor = mix(roughnessFactor, .8, sSnow); if (sSnow > .5 && sD < 14.) roughnessFactor = mix(roughnessFactor, .16, smoothstep(.62, .72, texture2D(uNoise, sT * 9.7).a * texture2D(uNoise, sT.yx * 7.1 + .3).a) * (1. - sD / 14.));`)
        .replace('#include <metalnessmap_fragment>', `float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
  metalnessFactor *= sOrm.b;
#endif
  #ifdef SITE_ECLATS
    metalnessFactor = mix(metalnessFactor, .7 - .6 * smoothstep(.35, .8, uDecay * .8 + (sN2.a - .5) * .7), sEcl);
  #endif
  metalnessFactor *= (1. - sSnow) * (1. - .8 * sSale);`)
        .replace('#include <normal_fragment_maps>', `
#ifdef USE_NORMALMAP_TANGENTSPACE
  #ifdef USE_MAP
    vec3 mapN = lire(normalMap).xyz;
    #ifdef SITE_DIRTY
      mapN = mix(mapN, lire(nrmD).xyz, sWear);
    #endif
    mapN = mapN * 2. - 1.; mapN.xy *= sSg;
  #else
    vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2. - 1.;
  #endif
  mapN.xy *= normalScale * mix(1., .5, smoothstep(10., 55., sD));
  normal = normalize(tbn * mapN);
#endif
  #ifndef SITE_LEGER
  if (sD < 16.) { // microrelief ; sur une pente raide la bosse reste une bosse : on borne
    #ifdef SITE_FIL
      vec3 mt = tbn[0], mb = tbn[1];
    #else
      vec3 mt = (viewMatrix * vec4(sTg, 0.)).xyz, mb = (viewMatrix * vec4(sTb, 0.)).xyz;
    #endif
    normal = normalize(normal + (mt * sDet.x + mb * sDet.y) * SITE_GRAIN * 2.6 * (1. - sSnow)); }
  #endif
  #ifndef SITE_LEGER
  if (sSnow > .05 && sG.y > .5) { // neige : ondulations du vent, grain, tassement
    vec2 q = vWP.xz * vec2(.21, .13) + sN.rg * .2; const vec2 e = vec2(.008, 0.); float a = texture2D(uNoise, q).r, k = texture2D(uNoise, q * 5.3).g; vec2 g = vec2(texture2D(uNoise, q + e).r - a, texture2D(uNoise, q + e.yx).r - a) * 1.5 + vec2(texture2D(uNoise, q * 5.3 + e).g - k, texture2D(uNoise, q * 5.3 + e.yx).g - k) * .55;
    sNeige = (viewMatrix * vec4(-g.x + sDet.x * .35, 0., -g.y + sDet.y * .35, 0.)).xyz * sSnow * (1. - smoothstep(18., 60., sD) * .8); }
  #endif
  normal = normalize(mix(normal, nonPerturbedNormal, max(sPud * .97, max(sSnow * .75, sRuis * .6))) + sNeige);
  if (uHaut * uWet > .6) { vec2 r = sOnde; if (sRuis > 0.) { float c = texture2D(uNoise, vec2(sT.x * 1.35 + .012, sT.y * .035 + .2)).g - texture2D(uNoise, vec2(sT.x * 1.35 - .012, sT.y * .035 + .2)).g; normal = normalize(normal - (viewMatrix * vec4(normalize(vec3(sG.z, 0., -sG.x)) * c * 2.4 * sRuis, 0.)).xyz); } normal = normalize(normal + (viewMatrix * vec4(r.x, 0., r.y, 0.)).xyz); }`)
        .replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= sOmbre; reflectedLight.directSpecular *= sOmbre; reflectedLight.indirectDiffuse *= 1. - .45 * sFond; reflectedLight.indirectSpecular *= 1. - .7 * sFond;\n#ifdef USE_AOMAP\n { float o = sOrm.r; reflectedLight.indirectDiffuse *= o; reflectedLight.indirectSpecular *= computeSpecularOcclusion(saturate(dot(geometryNormal, geometryViewDir)), o, material.roughness); }\n#endif\n  if (uCoeur < .5) sAmb *= mix(.34, 1., sExpo); reflectedLight.indirectDiffuse *= sAmb * (1. - .35 * sSale); reflectedLight.indirectSpecular *= sAmb;\n  if (uCoeur < .5) { vec3 lu = texture2D(uLueurs, (vWP.xz + sG0.xz * 1.1) / uMonde.x + .5).rgb; float lh = vWP.y - groundY(vWP.xz); reflectedLight.indirectDiffuse += diffuseColor.rgb * lu * lu * uNight * (sG0.y > .5 ? 1. : .75) * exp(-max(0., lh - 3.5) * .42) * step(-1., lh) * step(-.3, sG0.y); }')
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a = 1. - uMirror * max(sPud, sWet * .78 * smoothstep(.93, .99, sG.y)) * (1. - sSnow);');
      if (m.clearcoat > 0) s.fragmentShader = s.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n clearcoatNormal = normalize(mix(clearcoatNormal, normal, .10 + .5 * sSnow) + sNeige);') // couche de vernis : tendue, avec un reste de peau d'orange ; elle part avec les éclats et se ternit sous la crasse
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat *= (1. - max(sEcl, sRou * .7)) * (1. - sSnow) * (1. - .75 * sSale) * (1. - .30 * uDecay * smoothstep(.4, .8, sN2.g)); material.clearcoatRoughness = clamp(material.clearcoatRoughness + .16 * uDecay * sN2.b + max(sDet.z, 0.) * .5 + .3 * sSale, .03, 1.);')
        .replace('reflectedLight.indirectDiffuse *= sAmb', 'clearcoatSpecularIndirect *= sAmb; reflectedLight.indirectDiffuse *= sAmb');
      if (!/nonPerturbedNormal/.test(THREE.ShaderChunk.normal_fragment_begin)) s.fragmentShader = s.fragmentShader.replace('nonPerturbedNormal, max', 'normal, max');
    };
    m.customProgramCacheKey = () => 'site' + micro + grain + '_' + fil + '_' + eclats + '_' + poudre + '_' + plis + '_' + (creux ?? '') + (low ? 'L' : '') + (D ? 'D' : '') + (metal ? 'M' : '') + (drift ? 'I' : '') + (pose || '') + clair;
    return m;
  }
  const std = p => new THREE.MeshStandardMaterial(p);
  const M = {
    concrete: site(std({ ...pbr('concrete'), normalScale: new THREE.Vector2(.5, .5) }), { dirty: 'concrete_dirty', pose: 'BANCHE', clair: .94, creux: [.018, .42, .74] }),
    marche: site(std({ ...pbr('concrete_floor'), normalScale: new THREE.Vector2(.7, .7) }), { pose: 'MARCHE', clair: 1.04, creux: [.010, .3, .82] }),
    floor: site(std({ ...pbr('concrete_floor') }), { pose: 'DALLE', clair: .76, creux: [.014, .3, .82] }),
    asphalt: site(std({ ...pbr('asphalt') }), { micro: 'bitume', creux: [.012, .5, .84] }),
    rubble: site(std({ ...pbr('sandstone') }), { tint: [1.02, 1.0, .97, .82], micro: 'pierre', creux: [.022, .36, .74] }),
    panel: site(std({ ...pbr('panel') }), { metal: true, creux: [.008, .34, .84] }),
    corrug: site(std({ ...pbr('corrug') }), { metal: true, creux: [.022, .70, .97] }),
    grating: site(std({ ...pbr('grating'), alphaTest: .24, side: THREE.DoubleSide }), { metal: true }),
    steel: site(std({ color: 0x8a8d8e, roughness: .42, metalness: .85, normalMap: tx?.pbr('metal').normalMap ?? null, roughnessMap: tx?.pbr('metal').ormMap ?? null }), { micro: 'metal', poudre: .6 }),
    rust: site(std({ ...pbr('rust'), color: 0xa89890, metalness: .18 }), { micro: 'rouille' }),
    wood: site(std({ ...pbr('planks') }), { micro: 'bois', fil: 1.6, creux: [.012, .32, .88] }),
    bark: site(std({ ...pbr('bark') }), { micro: 'ecorce' }),
    dark: site(std({ color: 0x1b1c1d, roughness: .7, metalness: .1 }), { micro: 'plastique', eclats: .5, poudre: .8, plis: .4 }),
    paint: site(std({ color: 0xffffff, roughness: .5, metalness: .05 }), { micro: 'peinture', eclats: 1, poudre: 1 }),
    sack: site(std({ color: 0xffffff, roughness: .95 }), { micro: 'toile', poudre: .5 }),
    glass: std({ color: 0x9fb4b8, roughness: .06, metalness: 0, transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 }),
    decal: std({ map: tx?.load?.('assets/tex/decals_c.webp', { srgb: true, repeat: false }) ?? null, vertexColors: true, transparent: true, depthWrite: false, roughness: .75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  };
  // Matières fines des objets vus de près. laque : tôle peinte vernie ; plastique : coque moulée ; gomme : pneus, joints, câbles ; papier : feuilles, carton ; imprime : planche des imprimés (photos, étiquettes, cadrans) ; chrome : métal poli ; verni : bois ciré.
  const fin = p => low ? std((({ clearcoat, clearcoatRoughness, ...r }) => ({ ...r, roughness: r.roughness * .75 }))(p)) : new THREE.MeshPhysicalMaterial(p); // vernis : une couche transparente de plus, réservée à ces deux matières
  Object.assign(M, {
    laque: site(fin({ color: 0xffffff, roughness: .46, metalness: .12, clearcoat: 1, clearcoatRoughness: .05 }), { micro: 'laque', eclats: .8, poudre: 1 }), plastique: site(std({ color: 0xffffff, roughness: .52, metalness: 0 }), { micro: 'plastique', poudre: .9 }), gomme: site(std({ color: 0xffffff, roughness: .86, metalness: 0 }), { micro: 'gomme', poudre: 1, plis: .3 }),
    papier: site(std({ color: 0xffffff, roughness: .92, metalness: 0 }), { micro: 'papier', poudre: .3 }), chrome: site(std({ color: 0xffffff, roughness: .09, metalness: 1, envMapIntensity: 1.15 }), { micro: 'chrome', poudre: .35 }), verni: site(fin({ ...pbr('planks'), normalScale: new THREE.Vector2(.25, .25), roughness: .55, clearcoat: 1, clearcoatRoughness: .10 }), { micro: 'verni', fil: 1.6, pose: 'LAME', poudre: .7 }),
  });
  { // imprimés (k.imprime) : planche nette de près, l'alpha dit la brillance (1 papier mat, .8 satiné, .62 vitre ou vernis) et découpe les bords
    const t = tx?.load?.('assets/tex/imprimes_c.webp', { srgb: true, repeat: false }) ?? null, m = M.imprime = site(std({ color: 0xffffff, map: t, alphaTest: .5, roughness: .9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { grain: 0 }), g = m.onBeforeCompile; m.defines.SITE_LEGER = 1;
    m.onBeforeCompile = s => { g(s); s.fragmentShader = s.fragmentShader.replace('float roughnessFactor = roughness;', 'float roughnessFactor = roughness * mix(.20, 1., smoothstep(.60, .97, sC.a));'); }; m.customProgramCacheKey = () => 'site-imprime'; }
  { // brins et feuilles : mats, la lumière passe au travers à contre-jour, le pied reste sombre (uv.x : hauteur dans la plante, uv.y : 1 feuille cirée)
    const h = M.herbe = std({ color: 0xffffff, vertexColors: true, roughness: .8, metalness: 0, side: THREE.DoubleSide });
    h.onBeforeCompile = s => { Object.assign(s.uniforms, { uSnow: U.uSnow, uWet: U.uWet, uSunDir: MONDE.uSunDir, uTime: U.uTime, uWind: MONDE.uWind });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uWind; varying vec2 vHe; varying vec3 vVu;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vHe = uv; { float w = uv.x * uv.x * (uv.y > .5 ? .12 : 1.), p = dot(position.xz, vec2(1.7, 1.3)); transformed.xz += uWind.xz * w * (.006 + .007 * sin(uTime * 2.6 + p) + .003 * sin(uTime * 7.1 + p * 3.)); }').replace('#include <project_vertex>', '#include <project_vertex>\n vVu = (modelMatrix * vec4(transformed, 1.)).xyz - cameraPosition;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow, uWet; uniform vec3 uSunDir; varying vec2 vHe; varying vec3 vVu;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .77, .83), uSnow * .6 * smoothstep(.2, .9, vHe.x)) * (1. - .3 * uWet);')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.85, .5, uWet), .42, vHe.y);')
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n { float c = max(dot(normalize(vVu), uSunDir), 0.), o = mix(mix(.35, 1., vHe.x), 1., vHe.y * .5); reflectedLight.directDiffuse *= o * (1. + (.3 + 2.8 * c * c * c) * vec3(1.1, 1., .25) * (1. - uSnow * .7)); reflectedLight.indirectDiffuse *= o; reflectedLight.indirectSpecular *= o * .5; }'); };
    h.customProgramCacheKey = () => 'herbe-bac'; }
  { // verre : le reflet garde sa force quelle que soit la transparence, le bord de vue renvoie plus ; voile, coulures et traces de doigts d'abord visibles dans la lumière, gouttes sous la pluie
    const v = M.glass; v.onBeforeCompile = s => { Object.assign(s.uniforms, { uNoise: U.uNoise, uDecay: U.uDecay, uWet: U.uWet, uHaut: MONDE.uHaut, uTime: U.uTime });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 w = vec4(transformed, 1.); \n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n vWP = (modelMatrix * w).xyz; vWN = inverseTransformDirection(transformedNormal, viewMatrix); }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform sampler2D uNoise; uniform float uDecay, uWet, uHaut, uTime; float vSale = 0., vGoutte = 0.; vec3 vBille = vec3(0.);')
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness;
  { vec3 n = normalize(vWN), T = abs(n.y) > .8 ? vec3(1., 0., 0.) : normalize(vec3(n.z, 0., -n.x)), B = abs(n.y) > .8 ? vec3(0., 0., 1.) : vec3(0., 1., 0.); vec2 p = vec2(dot(vWP, T), dot(vWP, B)); float d = distance(vWP, cameraPosition);
    if (uHaut > .5) { float voile = texture2D(uNoise, p * .31).r * .6 + texture2D(uNoise, p * 1.7 + .3).g * .4, coule = texture2D(uNoise, vec2(p.x * 2.1, p.y * .06 + .4)).b, doigt = texture2D(uNoise, p * 4.3 + .6).a;
    vSale = clamp((.05 + .30 * uDecay) * smoothstep(.35, .85, voile) + (.05 + .34 * uDecay) * smoothstep(.62, .92, coule) * (1. - .6 * uWet) + .05 * smoothstep(.62, .8, doigt) * smoothstep(.5, .7, voile), 0., .6); }
    if (uHaut * uWet > .6 && d < 6. && abs(n.y) < .8) for (int k = 0; k < 2; k++) { float c = k == 0 ? .021 : .009; vec2 q = p / c, id = floor(q), f = fract(q) - .5; float h = fract(sin(dot(id, vec2(12.9898, 78.233)) + float(k)) * 43758.5453), r = .16 + .26 * fract(h * 17.); f -= (vec2(fract(h * 7.), fract(h * 31.)) - .5) * .4; f.y *= .82; float l = length(f), m = step(.45, h) * smoothstep(r, r * .7, l) * smoothstep(6., 2. + 2. * float(1 - k), d); vGoutte = max(vGoutte, m); vBille += (T * f.x + B * f.y) / r * m; }
    roughnessFactor = clamp(roughnessFactor + vSale * .75, .04, 1.); }`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + (viewMatrix * vec4(vBille * 1.3, 0.)).xyz);')
        .replace('#include <opaque_fragment>', `float vF = pow(1. - clamp(abs(dot(normal, geometryViewDir)), 0., 1.), 4.); diffuseColor.a = clamp(diffuseColor.a * mix(.45, 1., vF) + vSale * .75 + vGoutte * .10 + vF * .25, .04, .92);
  outgoingLight = totalDiffuse * mix(vec3(.55), vec3(1.15, 1.1, 1.), clamp(vSale * 2.5, 0., 1.)) + min(totalSpecular, vec3(40.)) / diffuseColor.a;
#include <opaque_fragment>`); };
    v.customProgramCacheKey = () => 'site-verre'; }
  M.shard = site(std({ ...pbr('sandstone') }), { tint: [1.02, 1.0, .97, .82], drift: true, micro: 'pierre' });

  // Néons et ampoules : couleur de sommet × gain ; alpha de sommet < 1 = tube abîmé qui clignote.
  const emis = (gain, key) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); const G = { value: gain }; m.userData.gain = G;
    m.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.uniforms.uGain = G;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime, uGain;').replace('#include <color_fragment>', `
  float fl = 1.; if (vColor.a < .97) { float k = vColor.a * 97.; float s = floor(uTime * 13. + k * 11.); fl = step(.32, fract(sin(s * 12.9898 + k) * 43758.5)) * step(.18, fract(sin(floor(uTime * .7 + k) * 7.31 + k) * 9137.3)); fl = fl * .95 + .05; }
  diffuseColor.rgb = vColor.rgb * uGain * fl;`); };
    m.customProgramCacheKey = () => 'emis' + key; return m; };
  M.lamp = emis(5, 'a'); M.led = emis(3, 'b');

  // Vitrages de bureaux : pièces simulées en parallaxe derrière la vitre (uv = pièce, étage).
  M.window = std({ color: 0x0a0d0f, roughness: .07, metalness: 0, vertexColors: true, envMapIntensity: 1.5 });
  M.window.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; varying vec2 vRm;').replace('#include <project_vertex>', '#include <project_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = inverseTransformDirection(transformedNormal, viewMatrix); vRm = uv;').replace('#include <uv_vertex>', '#include <uv_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <color_pars_fragment>', `#include <color_pars_fragment>
varying vec3 vWP; varying vec3 vWN; varying vec2 vRm; uniform sampler2D uNoise; uniform float uLit, uDecay, uTime, uNight, uWet;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 room(vec2 q, vec3 V, vec3 N, out float glassy) {
  vec3 T = normalize(cross(vec3(0., 1., 0.), N)); vec3 S = vec3(3.2, 3.4, 5.5); vec2 id = floor(q); vec3 p = vec3(fract(q) * S.xy, 0.), d = vec3(dot(V, T), V.y, max(1e-3, -dot(V, N)));
  vec3 inv = 1. / (abs(d) + 1e-4); vec3 k = (mix(p, S - p, step(0., d))) * inv; k.z = S.z * inv.z; float t = min(k.x, min(k.y, k.z)); vec3 h = p + d * t;
  float r = h21(id), r2 = h21(id + 17.); float on = step(1. - uLit, r) * (vColor.a); 
  if (vColor.a < .9 && fract(sin(floor(uTime * 9. + r * 40.)) * 91.7) < .5) on *= .12;
  vec3 wall = mix(vec3(.42, .40, .36), vec3(.30, .34, .36), r2), c;
  if (t == k.y) { c = d.y > 0. ? wall * .9 + vec3(4.2, 4., 3.6) * smoothstep(.16, .12, abs(h.x - S.x * .5)) * step(.6, h.z) * step(h.z, 4.6) : wall * .32; }
  else if (t == k.z) { c = wall; float b = step(h.y, 2.1) * step(abs(h.x - 1.7 + r * .8), .9); c = mix(c, vec3(.11, .10, .09) * (.6 + h21(floor(h.xy * vec2(7., 3.)) + id)), b); }
  else { c = wall * .8; float sh = step(h.y, 1.05) * step(1.2, h.z) * step(h.z, 3.4); c = mix(c, vec3(.05), sh); }
  float dl = length(h - vec3(S.x * .5, S.y, 2.6)); c *= 1.5 / (1. + dl * dl * .35);
  // silhouette d'un bureau et d'un écran
  float tz = (1.5 - p.z) * inv.z; vec3 g = p + d * tz; if (tz < t && g.y < .78 && abs(g.x - 1.6) < 1.05) c = vec3(.035); if (tz < t && g.y > .8 && g.y < 1.22 && abs(g.x - 1.2 - r2 * .7) < .33) c = mix(vec3(.02), vec3(.25, .42, .5), step(.6, r2)) ;
  float store = step(r2, .38) * step(S.y - (0.6 + r * 1.6), p.y); vec3 st = vec3(.30, .29, .26) * (.55 + .45 * step(.35, fract(p.y * 9.))); // stores
  c = mix(c, st * .6, store);
  glassy = 1. - store * .3; return c * on * mix(vec3(1., .80, .58), vec3(.78, .92, 1.), step(.72, r2)); }`)
      .replace('#include <emissivemap_fragment>', `
  { vec3 V = normalize(vWP - cameraPosition); float gl; vec2 f = fract(vRm); float dirt = texture2D(uNoise, vWP.xy * .13 + vWP.z * .11).r;
    totalEmissiveRadiance += room(vRm, V, normalize(vWN), gl) * mix(.35, 1., uNight) * (1. - uDecay * .55 * dirt);
    diffuseColor.rgb += vec3(.05, .047, .04) * uDecay * smoothstep(.4, .9, dirt); roughnessFactor = mix(roughnessFactor, .55, uDecay * smoothstep(.35, .95, dirt) * .7); }`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb;');
  };
  M.window.customProgramCacheKey = () => 'sitewin';

  // Cœur : glace lumineuse
  M.core = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uGain: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'varying vec3 vN, vV, vP; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); vP = position; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 vN, vV, vP; uniform float uTime, uGain;
float n3(vec3 p){ return sin(p.x*3.1+uTime*1.3)*sin(p.y*2.7-uTime*1.1)*sin(p.z*3.3+uTime*.9); }
void main(){ float f = max(0., dot(normalize(vN), normalize(vV))); float n = n3(vP*1.6) + .5*n3(vP*3.7+2.); float a = pow(f, 2.2)*1.5 + pow(1.-f, 3.)*.5 + max(0., n)*.6*f; vec3 c = mix(vec3(.24,.62,.78), vec3(.86,.98,1.), clamp(pow(f,3.)+n*.3,0.,1.)); gl_FragColor = vec4(c*a*uGain, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  for (const [k, m] of Object.entries(M)) m.name = 'niveau:' + k;
  for (const lot of ['objets', 'rue', 'pots']) { let m = null; Object.defineProperty(M, 'ph_' + lot, { enumerable: false, get: () => m ??= Object.assign(matiereLot({ map: tx.load(`assets/world/ph-${lot}.webp`, { srgb: true, repeat: false }), rel: tx.load(`assets/world/ph-${lot}_n.webp`, { repeat: false }) }, lot === 'pots' ? 'feuille' : 'objet', { decor: true }), { name: 'niveau:ph_' + lot }) }); } // demandées seulement par les sites qui s'en servent
  brancherVille(M, { site, std, pbr, tx, U, MONDE });
  return { M, U, setWeather(weather, decay, time) {
    const w = WEATHER[weather] || WEATHER.clear; U.uDecay.value = decay; U.uSnow.value = w.snow; U.uWet.value = w.wet; U.uAsh.value = w.ash;
    const night = { night: 1, dusk: .75, noon: 0, winter: .3, morning: .4 }[time] ?? .5; U.uNight.value = night; U.uLit.value = { night: .34, dusk: .42, noon: .12, winter: .45, morning: .55 }[time] ?? .3;
    M.lamp.userData.gain.value = lerpGain(night); M.led.userData.gain.value = 1.5 + night * 2;
  }, dispose() { for (const m of Object.values(M)) m.dispose(); U.uNoise.value.dispose(); } };
}
const lerpGain = n => 1.1 + n * 5;
