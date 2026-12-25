// Matières du site. Une même matière porte toutes les époques : l'usure, la neige, la pluie et la cendre sont des uniformes
// partagés (setWeather), mélangés en espace monde pour casser la répétition des textures.
import * as THREE from 'three';
import { rng } from './builder.js';
import { MAZE, COVERED } from './zones/labyrinthe.js';

// Volumes couverts [xmin, ymin, zmin, xmax, ymax, zmax, lumière ambiante restante] : au sec, sans neige, plus sombres.
const ROOFED = [[100.1, 11, 103.18, 149.85, 26.5, 140.82, .34], ...COVERED.map(([i, j, a, b]) => [MAZE.x0 + i * 4, 13.5, MAZE.z0 + j * 4, MAZE.x0 + (i + a) * 4, 20.2, MAZE.z0 + (j + b) * 4, .42])];
const f3 = v => v.map(n => n.toFixed(3)).join(', ');
const ROOF_GLSL = `float sAmb = 1.;
float roofed(vec3 p) { float c = 1.; ${ROOFED.map(b => `if (all(greaterThan(p, vec3(${f3(b.slice(0, 3))}))) && all(lessThan(p, vec3(${f3(b.slice(3, 6))})))) { c = 0.; sAmb = ${b[6].toFixed(2)}; }`).join('\n  ')}
  if (p.y > 19.9 && p.y < 24.1) { float r = length(p.xz); if (r > 36.3 && r < 44.7 && p.z < 0. && atan(p.x, -p.z) > -.66 && atan(p.x, -p.z) < 1.08) { c = 0.; sAmb = mix(1., .5, smoothstep(0., 1.6, min(r - 36.3, 44.7 - r))); } }
  return c; }`;

const WEATHER = {
  storm: { snow: 0, wet: 1, ash: 0 }, ash: { snow: 0, wet: .12, ash: .55 }, clear: { snow: 0, wet: 0, ash: 0 }, snow: { snow: 1, wet: .1, ash: 0 }, mist: { snow: 0, wet: .35, ash: 0 },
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

export function createMaterials(ctx) {
  const U = { uNoise: { value: noiseTexture() }, uDecay: { value: 1 }, uSnow: { value: 0 }, uWet: { value: 0 }, uAsh: { value: 0 }, uTime: { value: 0 }, uLit: { value: 1 }, uNight: { value: 1 } };
  const tx = ctx.textures, pbr = n => { const s = tx?.pbr(n); return s ? { map: s.map, normalMap: s.normalMap, roughnessMap: s.ormMap, metalnessMap: s.ormMap, aoMap: s.ormMap, roughness: 1, metalness: 1 } : {}; };
  const low = ctx.settings?.quality === 'low';

  /** Greffe : usure mêlée, taches larges, neige, eau, cendre. */
  function site(m, { dirty = null, metal = false, tint = null, drift = false } = {}) {
    m.vertexColors = true;
    const D = dirty && !low ? tx?.pbr(dirty) : null;
    m.defines = { ...(m.defines || {}), ...(D ? { SITE_DIRTY: 1 } : {}), ...(metal ? { SITE_METAL: 1 } : {}), ...(drift ? { SITE_DRIFT: 1 } : {}) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); if (D) { s.uniforms.mapD = { value: D.map }; s.uniforms.nrmD = { value: D.normalMap }; }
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
varying vec3 vWP; varying vec3 vWN; uniform sampler2D uNoise; uniform float uDecay, uSnow, uWet, uAsh, uTime; uniform vec4 uTint;
#ifdef SITE_DIRTY
uniform sampler2D mapD, nrmD;
#endif
${ROOF_GLSL}
float sWear = 0., sSnow = 0., sWet = 0., sPud = 0.; vec4 sN;`)
        .replace('#include <map_fragment>', `
  vec3 sG = normalize(vWN); vec2 sT = abs(sG.y) > .7 ? vWP.xz : vec2(vWP.x * sG.z - vWP.z * sG.x, vWP.y);
  sN = texture2D(uNoise, sT * .021 + vWP.y * .003); vec4 sN2 = texture2D(uNoise, sT * .11 + .37);
  float sExp = 1.;
#ifdef USE_COLOR_ALPHA
  sExp = vColor.a;
#endif
  sExp *= roofed(vWP);
#ifdef USE_MAP
  vec4 sC = texture2D(map, vMapUv);
  #ifdef SITE_DIRTY
    sWear = smoothstep(.0, .22, sN.r * .7 + sN2.g * .3 + uDecay * .92 - 1.02) * uDecay;
    if (sWear > .003) sC.rgb = mix(sC.rgb, texture2D(mapD, vMapUv).rgb, sWear);
  #endif
  #ifdef SITE_METAL
    float sRu = clamp((sC.r - sC.b) * 7., 0., 1.); sC.rgb = mix(sC.rgb, vec3(.36, .375, .375), sRu * (1. - uDecay) * .95);
  #endif
  sC.rgb = mix(sC.rgb, vec3(dot(sC.rgb, vec3(.3, .6, .1))), uTint.a) * uTint.rgb;
  diffuseColor *= sC;
#endif
  diffuseColor.rgb *= mix(.80, 1.13, sN.g) * mix(.92, 1.06, sN2.b);
  if (abs(sG.y) < .5) { float st = texture2D(uNoise, vec2(sT.x * .19, sT.y * .012)).b; diffuseColor.rgb *= 1. - smoothstep(.52, .95, st) * (.16 + .30 * uDecay) * sExp; }`)
        .replace('#include <color_fragment>', `
#if defined(USE_COLOR_ALPHA) || defined(USE_COLOR)
  diffuseColor.rgb *= vColor.rgb;
#endif
  { float up = sG.y;
    sSnow = smoothstep(.50, .62, up * .86 + (sN2.r - .5) * .34 + (sN.a - .5) * .22) * uSnow * smoothstep(.45, .6, sExp);
    sWet = uWet * sExp * (up > .5 ? 1. : .72 + .28 * sN.b);
    sPud = smoothstep(.6, .68, sN.b * .75 + sN2.a * .25) * step(.985, up) * smoothstep(.2, .5, uWet) * sExp;
    float a = uAsh * smoothstep(.45, .8, up) * smoothstep(.25, .8, sN2.r * .6 + sN.a * .4) * sExp;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.105, .10, .097), a * .8);
    diffuseColor.rgb *= mix(1., .60, sWet) * mix(1., .55, sPud);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .84, .90) * (.93 + .12 * sN2.g), sSnow); }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(roughnessFactor, roughnessFactor * .6, sWet); roughnessFactor = mix(roughnessFactor, .045, sPud); roughnessFactor = mix(roughnessFactor, .86, sSnow);`)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor *= 1. - sSnow;')
        .replace('#include <normal_fragment_maps>', (D ? THREE.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv ).xyz', 'mix( texture2D( normalMap, vNormalMapUv ).xyz, texture2D( nrmD, vNormalMapUv ).xyz, sWear )') : '#include <normal_fragment_maps>') + `
  normal = normalize(mix(normal, nonPerturbedNormal, max(sPud * .97, sSnow * .75)));`)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n  reflectedLight.indirectDiffuse *= sAmb; reflectedLight.indirectSpecular *= sAmb;');
      if (!/nonPerturbedNormal/.test(THREE.ShaderChunk.normal_fragment_begin)) s.fragmentShader = s.fragmentShader.replace('nonPerturbedNormal, max', 'normal, max');
    };
    m.customProgramCacheKey = () => 'site' + (D ? 'D' : '') + (metal ? 'M' : '') + (drift ? 'I' : '');
    return m;
  }
  const std = p => new THREE.MeshStandardMaterial(p);
  const M = {
    concrete: site(std({ ...pbr('concrete'), normalScale: new THREE.Vector2(.65, .65) }), { dirty: 'concrete_dirty' }),
    floor: site(std({ ...pbr('concrete_floor') })),
    asphalt: site(std({ ...pbr('asphalt') })),
    rubble: site(std({ ...pbr('sandstone') }), { tint: [1.02, 1.0, .97, .82] }),
    panel: site(std({ ...pbr('panel') }), { metal: true }),
    corrug: site(std({ ...pbr('corrug') }), { metal: true }),
    grating: site(std({ ...pbr('grating'), alphaTest: .24, side: THREE.DoubleSide }), { metal: true }),
    steel: site(std({ color: 0x8a8d8e, roughness: .42, metalness: .85, normalMap: tx?.pbr('metal').normalMap ?? null, roughnessMap: tx?.pbr('metal').ormMap ?? null })),
    rust: site(std({ ...pbr('rust'), color: 0xa89890 })),
    wood: site(std({ ...pbr('planks') })),
    bark: site(std({ ...pbr('bark') })),
    dark: site(std({ color: 0x1b1c1d, roughness: .7, metalness: .1 })),
    paint: site(std({ color: 0xffffff, roughness: .5, metalness: .15 })),
    sack: site(std({ color: 0xffffff, normalMap: tx?.pbr('fabric').normalMap ?? null, roughness: .95 })),
    glass: std({ color: 0x9fb4b8, roughness: .06, metalness: 0, transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 }),
    decal: std({ map: tx?.load?.('assets/tex/decals_c.webp', { srgb: true, repeat: false }) ?? null, vertexColors: true, transparent: true, depthWrite: false, roughness: .75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  };
  M.shard = site(std({ ...pbr('sandstone') }), { tint: [1.02, 1.0, .97, .82], drift: true });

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
  return { M, U, setWeather(weather, decay, time) {
    const w = WEATHER[weather] || WEATHER.clear; U.uDecay.value = decay; U.uSnow.value = w.snow; U.uWet.value = w.wet; U.uAsh.value = w.ash;
    const night = { night: 1, dusk: .75, noon: 0, winter: .3, morning: .4 }[time] ?? .5; U.uNight.value = night; U.uLit.value = { night: .34, dusk: .42, noon: .12, winter: .45, morning: .55 }[time] ?? .3;
    M.lamp.userData.gain.value = lerpGain(night); M.led.userData.gain.value = 1.5 + night * 2;
  }, dispose() { for (const m of Object.values(M)) m.dispose(); U.uNoise.value.dispose(); } };
}
const lerpGain = n => 1.1 + n * 5;
