// Uniformes partagés par tout l'environnement (mêmes objets, donc une seule mise à jour par image), bruit tuilable,
// et brouillard en hauteur greffé dans les blocs « fog » de three : tous les matériaux de la scène en profitent.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 }, uSnow: { value: 0 }, uWet: { value: 0 }, uFlash: { value: 0 }, uCam: { value: new THREE.Vector3() },
  uWind: { value: new THREE.Vector3(1, 0, 0.3) }, // m/s
  uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uNoise: { value: null }, uHeight: { value: null }, uMask: { value: null }, uNear: { value: null }, uFar: { value: null },
  uGrassTint: { value: new THREE.Color(1, 1, 1) }, uGroundTint: { value: new THREE.Color(1, 1, 1) }, uRockTint: { value: new THREE.Color(1, 1, 1) }, uTreeTint: { value: new THREE.Color(1, 1, 1) },
};

// Objets simples (ni Vector ni Color) : UniformsUtils.clone les garde par référence, donc chaque matériau lit la même valeur.
export const FOG = { a: { x: 0, y: 0.04, z: 0, w: 0 }, sun: { x: 0, y: 1, z: 0 }, col: { x: 1, y: 1, z: 1 } };
const fogUniforms = { thFogA: { value: FOG.a }, thFogSun: { value: FOG.sun }, thFogCol: { value: FOG.col } };
/** À ajouter aux ShaderMaterial maison qui incluent les blocs fog. */
export const fogU = () => ({ fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 1000 }, fogDensity: { value: 0 }, ...fogUniforms });

let patched = false;
export function patchFog() {
  if (patched) return; patched = true;
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = `#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogView;\n#endif`;
  C.fog_vertex = `#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogView = mvPosition.xyz;\n#endif`;
  C.fog_pars_fragment = `#ifdef USE_FOG
    uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogView;
    #ifdef FOG_EXP2
      uniform float fogDensity;
    #else
      uniform float fogNear; uniform float fogFar;
    #endif
    uniform vec4 thFogA; uniform vec3 thFogSun; uniform vec3 thFogCol; // densité basse, décroissance, altitude, lueur
    vec4 thFog( vec3 viewPos ) {
      float d = length( viewPos ); vec3 w = ( vec4( viewPos, 0.0 ) * viewMatrix ).xyz, dir = w / max( d, 1e-3 );
      #ifdef FOG_EXP2
        float od = fogDensity * d;
      #else
        float od = 3.0 * smoothstep( fogNear, fogFar, d );
      #endif
      if ( thFogA.y > 0.0 ) { float k = thFogA.y * w.y, a = thFogA.x * exp( - thFogA.y * max( cameraPosition.y - thFogA.z, -30.0 ) ); od += a * d * ( abs( k ) > 1e-3 ? ( 1.0 - exp( - k ) ) / k : 1.0 ); }
      float s = max( dot( dir, thFogSun ), 0.0 ); vec3 c = fogColor + thFogCol * thFogA.w * ( 0.35 * s * s * s + 0.9 * pow( s, 24.0 ) );
      return vec4( c, 1.0 - exp( - max( od, 0.0 ) ) );
    }
  #endif`;
  C.fog_fragment = `#ifdef USE_FOG\n { vec4 thF = thFog( vFogView ); gl_FragColor.rgb = mix( gl_FragColor.rgb, thF.rgb, thF.a ); }\n#endif`;
  Object.assign(THREE.UniformsLib.fog, fogUniforms);
  for (const k of Object.keys(THREE.ShaderLib)) { const u = THREE.ShaderLib[k].uniforms; if (u?.fogColor) Object.assign(u, fogUniforms); }
}

/** Bruit tuilable 256² RGBA : R fbm doux, G fbm décalé, B cellules, A grain fin. */
export function makeNoise(n = 256) {
  const d = new Uint8Array(n * n * 4); let s = 91; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const fbm = (f0, oct) => {
    const o = new Float32Array(n * n); let amp = 0.5, tot = 0;
    for (let k = 0, f = f0; k < oct; k++, f *= 2, amp *= 0.5) {
      const g = new Float32Array(f * f).map(rnd); tot += amp;
      for (let j = 0; j < n; j++) { const v = j / n * f, J = v | 0; let w = v - J; w = w * w * w * (w * (w * 6 - 15) + 10); const a = J * f, b = ((J + 1) % f) * f; for (let i = 0; i < n; i++) { const u = i / n * f, I = u | 0, I2 = (I + 1) % f; let q = u - I; q = q * q * q * (q * (q * 6 - 15) + 10); const x = g[a + I] + (g[a + I2] - g[a + I]) * q, y = g[b + I] + (g[b + I2] - g[b + I]) * q; o[j * n + i] += (x + (y - x) * w) * amp; } }
    }
    let mi = 1e9, ma = -1e9; for (const v of o) { if (v < mi) mi = v; if (v > ma) ma = v; } return o.map(v => (v - mi) / (ma - mi));
  };
  const r = fbm(4, 6), g = fbm(5, 6), a = fbm(32, 3), c = 7, px = Array.from({ length: c * c }, () => [rnd(), rnd()]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i / n * c, y = j / n * c, X = x | 0, Y = y | 0; let m = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const P = px[((Y + q + c) % c) * c + (X + p + c) % c], e = Math.hypot(X + p + P[0] - x, Y + q + P[1] - y); if (e < m) m = e; }
    const k = j * n + i; d[k * 4] = r[k] * 255; d[k * 4 + 1] = g[k] * 255; d[k * 4 + 2] = Math.min(1, m) * 255; d[k * 4 + 3] = a[k] * 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

/** Altitude du sol dans un shader, identique au maillage jouable (même diagonale). */
export const GLSL_HEIGHT = /* glsl */`
  uniform sampler2D uHeight;
  float groundY( vec2 p ) {
    vec2 q = clamp( ( p + 240.0 ) / 1.5, vec2( 0.0 ), vec2( 319.999 ) ); ivec2 i = ivec2( q ); vec2 f = q - vec2( i );
    float a = texelFetch( uHeight, i, 0 ).r, b = texelFetch( uHeight, i + ivec2( 1, 0 ), 0 ).r, c = texelFetch( uHeight, i + ivec2( 0, 1 ), 0 ).r, d = texelFetch( uHeight, i + 1, 0 ).r;
    return f.x + f.y < 1.0 ? a + ( b - a ) * f.x + ( c - a ) * f.y : d + ( c - d ) * ( 1.0 - f.x ) + ( b - d ) * ( 1.0 - f.y );
  }`;

export const rng = seed => { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const LEVEL = { low: 0, medium: 1, high: 2, ultra: 3 };
