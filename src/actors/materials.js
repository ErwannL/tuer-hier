// Matières des personnages : tissu et plaques cuits (avec micro-trame), spectre bleu glace, échos de positions passées, visière-miroir.
import * as THREE from 'three';
import { NB } from './rig.js';
export const ICE = 0x9fd8e6, BLOOD = 0xff4b1f;
/** Matière opaque d'un personnage cuit. Les uniformes par acteur : uFlash (impact), uShield (bouclier), uGlow (émission), uStasis. */
export function litMaterial(ch, fabric, { emit = 3, envMapIntensity = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: ch.map, normalMap: ch.normalMap, roughnessMap: ch.ormMap, metalnessMap: ch.ormMap, aoMap: ch.ormMap, roughness: 1, metalness: 1, envMapIntensity });
  const u = m.userData.u = { uFab: { value: fabric }, uFlash: { value: 0 }, uShield: { value: 0 }, uGlow: { value: emit }, uTime: { value: 0 }, uStasis: { value: 0 } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vB; uniform sampler2D uFab; uniform float uFlash, uShield, uGlow, uTime, uStasis;`)
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat emi = saturate((1. - sampledDiffuseColor.a) * 2.); diffuseColor.a = opacity;')
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', `mapN.xy *= normalScale;
        { float cloth = smoothstep(.62, .80, roughnessFactor) * (1. - metalnessFactor); vec2 fb = texture2D(uFab, vNormalMapUv * 26.).xy * 2. - 1.; mapN.xy += fb * (.10 + .55 * cloth); }`))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * emi * uGlow; diffuseColor.rgb *= 1. - emi * .8;
        { float fr = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 2.4);
          totalEmissiveRadiance += vec3(1., .42, .22) * uFlash * (.08 + fr * 1.5);
          float hx = smoothstep(.90, 1., sin(vB.y * 150. - uTime * 11.)) * .5 + smoothstep(.985, 1., sin(vB.y * 5. - uTime * 6.)) * 1.2; totalEmissiveRadiance += vec3(1., .24, .06) * uShield * (fr * 2.4 + .22 * hx);
          totalEmissiveRadiance += vec3(.35, .70, .80) * uStasis * (fr * 1.3 + .05); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.35, .55, .62), uStasis * .45); }`); };
  m.customProgramCacheKey = () => 'th-lit'; return m;
}
const N3 = /* glsl */`
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
const GV = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
varying vec3 vB, vW, vV, vN; varying vec2 vU;
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vB = position; vU = uv; vN = normalMatrix * objectNormal; vec4 wp = modelMatrix * vec4(transformed, 1.); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; vV = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;
  #include <logdepthbuf_vertex>
  #include <fog_vertex>
}`;
const DISS = /* glsl */`float dn = n3(vB * 22.) * .6 + n3(vB * 61.) * .4; float cut = uDissolve * 1.25 - .1; if (dn < cut) discard;`;
/** Spectre : { depth, color } deux matières partageant leurs uniformes. */
export function ghostMaterials(ch, color = ICE) {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uCol: { value: new THREE.Color(color) }, uDissolve: { value: 0 }, uTime: { value: 0 }, uFlash: { value: 0 }, uAlpha: { value: 1 }, uStasis: { value: 0 }, uSeed: { value: Math.random() * 50 } }]); u.normalMap = { value: ch.normalMap }; u.map = { value: ch.map }; u.ormMap = { value: ch.ormMap };
  const depth = new THREE.ShaderMaterial({ uniforms: u, vertexShader: GV, fragmentShader: `#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform float uDissolve; varying vec3 vB;${N3}\nvoid main(){\n#include <logdepthbuf_fragment>\n${DISS} gl_FragColor = vec4(0.); }`, colorWrite: false, transparent: true, fog: false });
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: GV, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, fog: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fragmentShader: /* glsl */`
#include <common>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
uniform vec3 uCol; uniform float uDissolve, uTime, uFlash, uAlpha, uSeed, uStasis; uniform sampler2D normalMap, map, ormMap;
varying vec3 vB, vW, vV, vN; varying vec2 vU; ${N3}
void main() {
  #include <logdepthbuf_fragment>
  ${DISS}
  vec3 V = normalize(vV), Ng = normalize(vN); vec3 q0 = dFdx(-vV), q1 = dFdy(-vV); vec2 s0 = dFdx(vU), s1 = dFdy(vU);
  vec3 a = cross(q1, Ng), b = cross(Ng, q0), T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float d = max(dot(T, T), dot(B, B)); vec3 mn = texture2D(normalMap, vU).xyz * 2. - 1.; mn.xy *= 1.25;
  vec3 N = normalize(mat3(T * inversesqrt(max(d, 1e-20)), B * inversesqrt(max(d, 1e-20)), Ng) * mn);
  float nv = saturate(dot(N, V)), fr = pow(1. - nv, 2.3), dist = length(vV); vec4 alb = texture2D(map, vU); vec3 orm = texture2D(ormMap, vU).rgb;
  float up = .5 + .5 * dot(N, normalize((viewMatrix * vec4(.25, 1., .15, 0.)).xyz)), emi = saturate((1. - alb.a) * 2.), lum = dot(alb.rgb, vec3(.33));
  float py = vW.y * 210. - uTime * 11., scan = .5 + .5 * sin(py), sf = saturate(1.4 - fwidth(py) * .55); scan = mix(.5, scan, sf);
  float sweep = pow(saturate(1. - abs(fract(vB.y * .42 - uTime * .33 + uSeed) - .5) * 2.), 22.);
  float flow = n3(vec3(vB.xz * 7., vB.y * 5. - uTime * .9) + uSeed);
  vec3 deep = uCol * uCol * vec3(.10, .16, .22), body = mix(deep, uCol * .20, up * up * (.25 + .75 * orm.r)) * (.55 + .9 * lum + .35 * flow);
  float spec = pow(saturate(dot(reflect(-V, N), normalize((viewMatrix * vec4(-.4, .8, -.3, 0.)).xyz))), mix(60., 8., orm.g)) * (1. - orm.g * .7);
  vec3 c = body * (.72 + .28 * scan) + uCol * uCol * (fr * 1.45 + sweep * .4) + uCol * spec * .9 + mix(uCol, vec3(1.), .35) * emi * 2.6;
  float al = saturate(.50 + .22 * orm.r * up + fr * .45 + emi) * (.86 + .14 * scan);
  float feet = smoothstep(-.02, .42, vB.y + (flow - .5) * .22); al *= mix(.30, 1., feet); c *= mix(.45, 1., feet);
  float edge = smoothstep(.10, .0, dn - cut) * step(.001, uDissolve); c += mix(uCol, vec3(1.), .5) * edge * 4.; al = max(al, edge);
  c += vec3(1., .95, .9) * uFlash * (.25 + fr * 2.); c = mix(c, vec3(.8, .95, 1.) * (.25 + fr), uStasis * .6);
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
