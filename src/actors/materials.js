// Matières des personnages : tissu et plaques cuits (avec micro-trame), spectre bleu glace, échos de positions passées, visière-miroir.
import * as THREE from 'three';
import { NB } from './rig.js'; import { U as MONDE } from '../world/shared.js'; import { DETAIL } from './detail.js'; import { ENNEMI, FANTOME } from '../world/couleurs.js';
export const ICE = FANTOME, BLOOD = 0xff4b1f;
/** Lueurs repeintes au rouge ENNEMI : l'atlas des gardes et des machines est orange, trop près de la cible. xyz couleur, w part. */
const HOSTILE = new Set(['guard', 'kit_heavy', 'kit_scout', 'drone', 'turret']), lueur = n => new THREE.Vector4(...new THREE.Color(ENNEMI).toArray(), HOSTILE.has(n) ? 1 : 0);
/** Matière opaque d'un personnage cuit. Les uniformes par acteur : uFlash (impact), uShield (bouclier), uGlow (émission), uStasis. */
export function litMaterial(ch, detail, { emit = 3, envMapIntensity = 1, share = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: ch.map, normalMap: ch.normalMap, roughnessMap: ch.ormMap, metalnessMap: ch.ormMap, aoMap: ch.ormMap, roughness: 1, metalness: 1, envMapIntensity });
  const u = m.userData.u = share ? { ...share, uTile: { value: ch.tile ?? 39 }, uPlate: { value: new THREE.Color(1, 1, 1) }, uCloth: { value: new THREE.Color(1, 1, 1) } } : { uPlate: { value: new THREE.Color(1, 1, 1) }, uCloth: { value: new THREE.Color(1, 1, 1) }, uDet: { value: detail }, uTile: { value: ch.tile ?? 39 }, uFlash: { value: 0 }, uShield: { value: 0 }, uGlow: { value: emit }, uTime: { value: 0 }, uStasis: { value: 0 }, uLueur: { value: lueur(ch.name) } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u, { uPluie: MONDE.uWet });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aFib; varying vec3 vB; varying vec2 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = position; vF = aFib * 1e-4;');
    // une seule lecture de _orm (occlusion, rugosité, métal, famille), deux lectures du microrelief
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vB; varying vec2 vF; uniform highp sampler2DArray uDet; uniform vec3 uPlate, uCloth; uniform vec4 uLueur; uniform float uTile, uFlash, uShield, uGlow, uTime, uStasis, uPluie; float eclat = 0., sale = 0., eau = 0.;
      const float DN[9] = float[9](.26, .62, .66, .62, .30, .24, 0., .55, .34), DT[9] = float[9](.38, .85, .85, .60, .38, .28, .10, .80, .55), DR[9] = float[9](.20, .20, .25, .34, .24, .22, .20, .20, .26), DS[9] = float[9](${DETAIL.parMetre.map(v => v.toFixed(1)).join(', ')});
      vec2 tourne(vec2 n, vec2 u, vec2 f) { vec2 a = normalize(u + 1e-9), b = normalize(f + 1e-9); float c = dot(a, b), s = a.x * b.y - a.y * b.x; return vec2(c * n.x + s * n.y, c * n.y - s * n.x); } // pente lue dans le repère du tissage, rendue dans celui de l'atlas`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float emi = smoothstep(.40, .95, (1. - sampledDiffuseColor.a) * 2.); diffuseColor.a = opacity;
        vec4 orm = texture2D(roughnessMap, vRoughnessMapUv); int fam = clamp(int((1. - orm.a) * 15.94 + .5), 0, 8);
        vec4 dt = texture(uDet, vec3(vF * DS[fam], fam == 8 ? 9. : float(fam))) * 2. - 1., gr = texture(uDet, vec3(vF * 2.03 + .31, 8.)) * 2. - 1.; dt.xy = tourne(dt.xy, dFdx(vMapUv), dFdx(vF));
        bool glass = fam == 6; if (emi < .5) { if (fam == 0) diffuseColor.rgb *= uPlate; else if (fam < 3 || fam == 7) diffuseColor.rgb *= uCloth; } float wash = glass ? .12 : .34; diffuseColor.rgb *= (1. + dt.b * DT[fam]) * (1. + gr.b * wash);
        { // arêtes : la courbure lue dans la carte de normales use la peinture, lustre le tissu ; poussière dans les creux et sur le bas du corps ; pluie qui fonce la toile
          vec2 gx = dFdx(vMapUv), gy = dFdy(vMapUv), e = 1.6 / vec2(textureSize(normalMap, 0)); float pres = 1. - smoothstep(9., 15., length(vViewPosition)), cv = 0.;
          if (pres > 0. && fam != 6) { cv = textureGrad(normalMap, vMapUv + vec2(e.x, 0.), gx, gy).x - textureGrad(normalMap, vMapUv - vec2(e.x, 0.), gx, gy).x + textureGrad(normalMap, vMapUv + vec2(0., e.y), gx, gy).y - textureGrad(normalMap, vMapUv - vec2(0., e.y), gx, gy).y; cv *= pres; }
          float dur = fam == 0 || fam == 4 || fam == 5 ? 1. : 0., bas = smoothstep(.62, .04, vB.y + gr.b * .12), frot = smoothstep(.10, .34, cv + dt.a * .09 + gr.a * .10);
          eclat = frot * dur * step(emi, .5); diffuseColor.rgb = mix(diffuseColor.rgb, fam == 0 ? vec3(.30, .30, .29) : diffuseColor.rgb * 2.1 + .02, eclat * (fam == 0 ? .62 : .4)); diffuseColor.rgb *= 1. + frot * (1. - dur) * .30;
          // poussière : en nappe sur le bas du corps et par plaques, presque rien dans les creux d'une étoffe (sinon chaque pli se dessine au crayon)
          sale = clamp(((1. - orm.r) * .55 * (.6 + gr.b) + max(0., -cv) * 1.3) * mix(.22, 1., dur) + bas * (.55 + gr.b * .7), 0., 1.) * (glass || emi > .5 ? 0. : 1.); diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * .55 + vec3(.068, .058, .045), vec3(.030, .026, .021), uPluie), sale * mix(.40, .55, dur) * smoothstep(.02, .30, orm.r)); if (dur < .5) diffuseColor.rgb *= mix(.72, 1., smoothstep(.10, .65, orm.r)) * (1. - .16 * smoothstep(.06, .35, -cv));
          eau = uPluie * (glass ? .3 : 1.); diffuseColor.rgb *= 1. - eau * (1. - dur) * .38; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(orm.g + dt.a * DR[fam] + gr.a * (glass ? .05 : .13) * (1. - .5 * orm.b) - eclat * .16 + sale * .30, .03, 1.); roughnessFactor = mix(roughnessFactor, max(.16, roughnessFactor * .55), eau * (1. - sale * .4) * smoothstep(-.35, .5, gr.a + .25));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(orm.b, .75, fam == 0 ? eclat * .7 : 0.) * (1. - sale * .7); // fin matiere')
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'if (glass) mapN.xy *= .3; mapN.xy += dt.xy * DN[fam] + gr.xy * (glass ? 0. : .10);') + `
        roughnessFactor = max(roughnessFactor, min(.75, 1.5 * length(mapN.xy) - .15)); // pentes raides : pas d'étincelles
        if (glass) { float nv = saturate(dot(normalize(vViewPosition), normal)), k = (1. - nv) * (1. - nv); diffuseColor.rgb *= mix(vec3(.75, .95, 1.25), vec3(2.6, 1.75, 1.15), k); }`)
      .replace('#include <aomap_fragment>', THREE.ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r', 'orm.r') + '\n{ float fond = mix(.30, 1., smoothstep(.0, .38, orm.r)); reflectedLight.directDiffuse *= fond; reflectedLight.directSpecular *= fond * fond; }\nif (fam == 1 || fam == 2 || fam == 7) { float duv = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.) * (fam == 7 ? 1. : .5) * orm.r; reflectedLight.indirectDiffuse += (diffuseColor.rgb * 1.4 + .006) * irradiance * RECIPROCAL_PI * duv; reflectedLight.directDiffuse *= 1. + duv * .7; reflectedLight.directSpecular *= .55; reflectedLight.indirectSpecular *= .55; } // duvet de l\'étoffe')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += mix(diffuseColor.rgb, uLueur.rgb * max(diffuseColor.r, diffuseColor.b), uLueur.a) * emi * uGlow; diffuseColor.rgb *= 1. - emi * .8;
        { float fr = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 2.4);
          totalEmissiveRadiance += vec3(1., .42, .22) * uFlash * (.08 + fr * 1.5);
          float hx = smoothstep(.90, 1., sin(vB.y * 150. - uTime * 11.)) * .5 + smoothstep(.985, 1., sin(vB.y * 5. - uTime * 6.)) * 1.2; totalEmissiveRadiance += vec3(1., .24, .06) * uShield * (fr * 2.4 + .22 * hx);
          totalEmissiveRadiance += vec3(.35, .70, .80) * uStasis * (fr * 1.3 + .05); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.35, .55, .62), uStasis * .45); }`); };
  m.customProgramCacheKey = () => 'th-lit'; return m;
}
const N3 = /* glsl */`
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
const HD = /* glsl */`float hd(float n){ n = fract(n * .1031); n *= n + 33.33; n *= n + n; return fract(n); }`;
const GV = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
varying vec3 vB, vW, vV, vN; varying vec2 vU; varying float vT; uniform float uDefaut, uTime, uSeed; ${HD}
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vB = position; vU = uv; vN = normalMatrix * objectNormal; vec4 wp = modelMatrix * vec4(transformed, 1.); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; vT = 0.;
  if (uDefaut > 0.) { // fantôme violet : des tranches du corps décrochent de côté, douze fois par seconde
    float k = floor(uTime * 12.), b = floor(transformed.y * 8. + hd(k + uSeed) * 4.), s = hd(b * 7.3 + k * 1.7 + uSeed * 3.); vT = step(.90 - .30 * max(0., uDefaut - .35), s) * (hd(s * 317. + b) - .5) * 2.; mvPosition.x += vT * (.04 + .20 * uDefaut); }
  vV = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;
  #include <logdepthbuf_vertex>
  #include <fog_vertex>
}`;
const DISS = /* glsl */`float dn = n3(vB * 22.) * .6 + n3(vB * 61.) * .4; float cut = uDissolve * 1.25 - .1; if (dn < cut) discard;`;
/** Spectre : { depth, color } deux matières partageant leurs uniformes. uDefaut : 0 trace saine, au-delà trace défaillante (violette). */
export function ghostMaterials(ch, color = ICE, detail = null) {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uCol: { value: new THREE.Color(color) }, uDissolve: { value: 0 }, uTime: { value: 0 }, uFlash: { value: 0 }, uAlpha: { value: 1 }, uStasis: { value: 0 }, uSeed: { value: Math.random() * 50 }, uCrack: { value: 0 }, uDefaut: { value: 0 }, uTile: { value: ch.tile ?? 39 } }]); u.uDet = { value: detail }; u.normalMap = { value: ch.normalMap }; u.map = { value: ch.map }; u.ormMap = { value: ch.ormMap };
  const depth = new THREE.ShaderMaterial({ uniforms: u, vertexShader: GV, fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform float uDissolve; varying vec3 vB;${N3}\nvoid main(){\n#include <logdepthbuf_fragment>\n${DISS} gl_FragColor = vec4(0.); }`, colorWrite: false, transparent: true, fog: false });
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: GV, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, fog: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fragmentShader: /* glsl */`
#include <common>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
uniform vec3 uCol; uniform float uDissolve, uTime, uFlash, uAlpha, uSeed, uStasis; uniform float uCrack, uTile, uDefaut; uniform highp sampler2DArray uDet; uniform sampler2D normalMap, map, ormMap;
varying vec3 vB, vW, vV, vN; varying vec2 vU; varying float vT; ${N3} ${HD}
void main() {
  #include <logdepthbuf_fragment>
  ${DISS}
  vec3 V = normalize(vV), Ng = normalize(vN); vec3 q0 = dFdx(-vV), q1 = dFdy(-vV); vec2 s0 = dFdx(vU), s1 = dFdy(vU);
  vec3 a = cross(q1, Ng), b = cross(Ng, q0), T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float d = max(dot(T, T), dot(B, B)); vec3 mn = texture2D(normalMap, vU).xyz * 2. - 1.; mn.xy *= 1.25; vec4 ormA = texture2D(ormMap, vU); vec4 dt = texture(uDet, vec3(vU * uTile * 1.8, float(clamp(int((1. - ormA.a) * 15.94 + .5), 0, 7)))) * 2. - 1.; float grain = smoothstep(7., 1.5, length(vV)); mn.xy += dt.xy * .55 * grain;
  vec3 N = normalize(mat3(T * inversesqrt(max(d, 1e-20)), B * inversesqrt(max(d, 1e-20)), Ng) * mn);
  float nv = saturate(dot(N, V)), fr = pow(1. - nv, 2.3), dist = length(vV); vec4 alb = texture2D(map, vU); vec3 orm = ormA.rgb;
  float up = .5 + .5 * dot(N, normalize((viewMatrix * vec4(.25, 1., .15, 0.)).xyz)), emi = saturate((1. - alb.a) * 2.), lum = dot(alb.rgb, vec3(.33));
  float py = vW.y * 210. - uTime * 11., scan = .5 + .5 * sin(py), sf = saturate(1.4 - fwidth(py) * .55); scan = mix(.5, scan, sf);
  float sweep = pow(saturate(1. - abs(fract(vB.y * .42 - uTime * .33 + uSeed) - .5) * 2.), 22.);
  float flow = n3(vec3(vB.xz * 7., vB.y * 5. - uTime * .9) + uSeed);
  vec3 cc = uDefaut > 0. ? uCol * vec3(1.1, .75, .85) : uCol * uCol; // le violet au carré virerait au bleu
  vec3 deep = cc * (uDefaut > 0. ? vec3(.10, .16, .22) : vec3(.05, .20, .40)), body = mix(deep, uCol * .20, up * up * (.25 + .75 * orm.r)) * (.55 + .9 * lum + .35 * flow) * (1. + dt.b * .8 * grain);
  float spec = pow(saturate(dot(reflect(-V, N), normalize((viewMatrix * vec4(-.4, .8, -.3, 0.)).xyz))), mix(60., 8., orm.g)) * (1. - orm.g * .7);
  vec3 c = body * (.72 + .28 * scan) + cc * (fr * 1.45 + sweep * .4) + uCol * spec * .9 + mix(uCol, vec3(1.), .35) * emi * 2.6;
  float al = saturate((uDefaut > 0. ? .50 : .62) + .22 * orm.r * up + fr * .45 + emi) * (.86 + .14 * scan);
  float feet = smoothstep(-.02, .42, vB.y + (flow - .5) * .22); al *= mix(.30, 1., feet); c *= mix(.45, 1., feet);
  float edge = smoothstep(.10, .0, dn - cut) * step(.001, uDissolve); c += mix(uCol, vec3(1.), .5) * edge * 4.; al = max(al, edge);
  c += vec3(1., .95, .9) * uFlash * (.25 + fr * 2.); c = mix(c, vec3(.8, .95, 1.) * (.25 + fr), uStasis * .6);
  if (uDefaut > 0.) { // défaillance : second liseré qui flotte à côté du premier, lignes perdues, tranches décrochées surexposées
    float trou = step(.90 - .22 * uDefaut, hd(floor(vW.y * 46.) * 1.9 + floor(uTime * 12.) * 5.1 + uSeed)), at = abs(vT), f2 = pow(1. - saturate(dot(normalize(N + vec3(.55 * sin(uTime * 3.1 + uSeed), .12, 0.)), V)), 3.);
    c = c * (1.35 + at * 1.4) + mix(uCol, vec3(1., .8, 1.), .4) * at * .35 + vec3(1., .42, .95) * f2 * (.22 + .5 * uDefaut); c *= 1. - .55 * trou; al = max(al * (1. - .65 * trou), at * .5); }
  if (uCrack > .01) { vec3 cp = vB * 5.5 + uSeed; cp += .6 * n3(cp * 2.3); float ck = min(abs(n3(cp) - .5), abs(n3(cp * 1.7 + 5.) - .5) + step(uCrack, .5)), w = max(fwidth(ck), .0015) * (.7 + uCrack), l = smoothstep(w * .9, w * .1, ck) * uCrack; c += mix(uCol, vec3(1.), .55) * l * 1.5; al = max(al, l * .8); } // la glace se fêle avant de céder
  float near = smoothstep(.35, 1.5, dist); float A = uAlpha * mix(.12, 1., near); vec4 o = vec4(c * A, al * A);
  #ifdef USE_FOG
    ${THREE.ShaderChunk.fog_pars_fragment.includes('thFog(') ? 'vec4 tf = thFog(vFogView); vec3 fc = tf.rgb; float ff = tf.a;' : `vec3 fc = fogColor;
    #ifdef FOG_EXP2
      float ff = 1. - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      float ff = smoothstep(fogNear, fogFar, vFogDepth);
    #endif`}
    o.rgb = mix(o.rgb, fc * o.a, ff * .75); // la brume mange un peu moins les fantômes : ils restent lisibles de loin
  #endif
  gl_FragColor = o;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  return { depth, mat, u };
}
/** Échos : silhouettes des positions passées, une seule instance de dessin. Chaque ligne de la texture = une pose complète en monde. */
export class Echoes {
  constructor(geo, color, rows = 4) {
    this.rows = rows; this.data = new Float32Array(NB * 4 * rows * 4); this.tex = new THREE.DataTexture(this.data, NB * 4, rows, THREE.RGBAFormat, THREE.FloatType); this.age = new Float32Array(rows).fill(9); this.i = 0; this.next = 0;
    const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.instanceCount = rows; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.u = { uT: { value: this.tex }, uAge: { value: this.age }, uCol: { value: new THREE.Color(color) }, uLife: { value: .42 }, uAlpha: { value: 1 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `uniform sampler2D uT; uniform float uAge[${rows}]; uniform float uLife; attribute vec4 skinIndex, skinWeight; varying float vA; varying vec3 vN, vV; varying float vY;
      mat4 bm(float i, int r){ int x = int(i) * 4; return mat4(texelFetch(uT, ivec2(x, r), 0), texelFetch(uT, ivec2(x + 1, r), 0), texelFetch(uT, ivec2(x + 2, r), 0), texelFetch(uT, ivec2(x + 3, r), 0)); }
      void main(){ int r = gl_InstanceID; mat4 m = bm(skinIndex.x, r) * skinWeight.x + bm(skinIndex.y, r) * skinWeight.y + bm(skinIndex.z, r) * skinWeight.z + bm(skinIndex.w, r) * skinWeight.w; vA = 1. - uAge[r] / uLife; vec4 p = viewMatrix * vec4((m * vec4(position, 1.)).xyz, 1.); vN = (viewMatrix * vec4(mat3(m) * normal, 0.)).xyz; vV = -p.xyz; vY = position.y; gl_Position = vA <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * p; }`, fragmentShader: `uniform vec3 uCol; uniform float uAlpha; varying float vA, vY; varying vec3 vN, vV; void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.2); gl_FragColor = vec4(uCol * (f * .20 + .006) * vA * vA * uAlpha * smoothstep(.4, 1.6, length(vV)), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.mesh.matrixAutoUpdate = false; this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  update(dt, bones, pos, moving) { for (let i = 0; i < this.rows; i++) this.age[i] += dt; this.next -= dt; if (this.next <= 0 && moving) { this.next = .075; this.i = (this.i + 1) % this.rows; const o = this.i * NB * 16, d = this.data; for (let k = 0; k < NB * 16; k += 16) { for (let j = 0; j < 16; j++) d[o + k + j] = bones[k + j]; d[o + k + 12] += pos.x; d[o + k + 13] += pos.y; d[o + k + 14] += pos.z; } this.age[this.i] = 0; this.tex.needsUpdate = true; } }
  clear() { this.age.fill(9); }
}
