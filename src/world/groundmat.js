// Matériau de sol et de roche : couches PBR rangées dans deux textures-tableaux, mélange selon pente, altitude, bruit et neige,
// roche en projection triplanaire, anti-répétition à deux échelles. Sert au terrain (plaine et lointain) et aux rochers instanciés.
import * as THREE from 'three';
import { U } from './shared.js';

const LAYERS = ['rock', 'mossrock', 'grassrock', 'forest', 'snow', 'sandstone'];

/** Assemble couleur+rugosité et normale+occlusion+hauteur (les images doivent être chargées). */
export function packLayers(textures, size, anisotropy) {
  const n = size * size * 4, A = new Uint8Array(n * LAYERS.length), B = new Uint8Array(n * LAYERS.length);
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d', { willReadFrequently: true });
  const read = t => { g.clearRect(0, 0, size, size); if (t.image) g.drawImage(t.image, 0, 0, size, size); return g.getImageData(0, 0, size, size).data; };
  LAYERS.forEach((name, l) => {
    const s = textures.pbr(name), c = read(s.map), m = read(s.normalMap), o = read(s.ormMap), k = l * n;
    for (let i = 0; i < n; i += 4) {
      const lum = c[i] * 0.3 + c[i + 1] * 0.59 + c[i + 2] * 0.11;
      A[k + i] = c[i]; A[k + i + 1] = c[i + 1]; A[k + i + 2] = c[i + 2]; A[k + i + 3] = o[i + 1];
      B[k + i] = m[i]; B[k + i + 1] = 255 - m[i + 1]; B[k + i + 2] = o[i]; B[k + i + 3] = lum;
    }
  });
  const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, size, size, LAYERS.length); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; };
  return { albedo: mk(A, true), detail: mk(B, false) };
}

const PARS = /* glsl */`
  precision highp sampler2DArray;
  uniform sampler2DArray uAlb, uDet; uniform sampler2D uNoise, uNear, uFar, uMask;
  uniform float uSnow, uWet, uTime; uniform vec3 uGrassTint, uGroundTint, uRockTint;
  varying vec3 vWp;
  float sRough, sAO; vec3 sN;
  vec3 gx, gy;
  struct S { vec4 c; vec4 d; };
  S tap( float l, vec2 uv, vec2 dx, vec2 dy ) { S s; s.c = textureGrad( uAlb, vec3( uv, l ), dx, dy ); s.d = textureGrad( uDet, vec3( uv, l ), dx, dy ); return s; }
  S mixS( S a, S b, float t ) { a.c = mix( a.c, b.c, t ); a.d = mix( a.d, b.d, t ); return a; }
  // deux échelles tournées, mêlées par un bruit large : plus de motif répété
  S tap2( float l, vec2 p, vec2 dx, vec2 dy, float sc, float k ) {
    const mat2 R = mat2( 0.8, 0.6, -0.6, 0.8 );
    S a = tap( l, p * sc, dx * sc, dy * sc ), b = tap( l, R * p * sc * 0.37 + 0.31, R * dx * sc * 0.37, R * dy * sc * 0.37 );
    vec2 n = b.d.xy - 0.5; b.d.xy = 0.5 + vec2( 0.8 * n.x + 0.6 * n.y, -0.6 * n.x + 0.8 * n.y ); // normale ramenée dans le repère d'origine
    return mixS( a, b, k );
  }
  void surface( inout vec3 albedo ) {
    vec3 p = vWp; gx = dFdx( p ); gy = dFdy( p );
    float dist = length( p - cameraPosition );
    vec4 n1 = texture2D( uNoise, p.xz * 0.0071 ), n2 = texture2D( uNoise, p.xz * 0.043 + p.y * 0.01 ), n3 = texture2D( uNoise, p.zx * 0.0013 );
    float path = 0.0, trees = 0.0, pad = 0.0, field = 0.0; vec3 N; sAO = 1.0;
    #ifdef TERRAIN
      vec2 e = abs( p.xz ); float inN = 1.0 - smoothstep( 228.0, 239.0, max( e.x, e.y ) );
      vec3 t = texture2D( uFar, p.xz / 3072.0 + 0.5 ).xyz;
      if ( inN > 0.0 ) t = mix( t, texture2D( uNear, p.xz / 480.0 + 0.5 ).xyz, inN );
      N.xz = t.xy * 2.0 - 1.0; N.y = sqrt( max( 0.02, 1.0 - dot( N.xz, N.xz ) ) ); N = normalize( N ); sAO = pow( t.z, 1.15 );
      if ( inN > 0.0 ) { vec4 m = texture2D( uMask, ( p.xz / 480.0 + 0.5 ) * 320.0 / 321.0 + 0.5 / 321.0 ); path = m.r * inN; pad = m.g * inN; trees = m.b * inN; field = m.a; }
      else trees = smoothstep( 0.45, 0.6, n1.g ) * ( 1.0 - smoothstep( 150.0, 230.0, p.y ) ) * 0.8;
    #else
      { vec3 fl = normalize( cross( gx, gy ) ), vn = normalize( ( vec4( vNormal, 0.0 ) * viewMatrix ).xyz ); fl *= sign( dot( fl, vn ) + 1e-5 ); N = normalize( mix( vn, fl, 0.5 * ( 1.0 - smoothstep( 20.0, 60.0, dist ) ) ) ); } sAO = mix( 0.45, 1.0, smoothstep( -0.75, 0.5, N.y ) ) ;
    #endif
    // --- roche (triplanaire)
    float wob = ( n2.r - 0.5 ) * 0.5 + ( n1.a - 0.5 ) * 0.2;
    vec3 bw = pow( abs( N ), vec3( 5.0 ) ); bw /= bw.x + bw.y + bw.z;
    float k = smoothstep( 0.35, 0.65, n2.g ), far01 = smoothstep( 25.0, 160.0, dist );
    float sc = 0.22; k = mix( k, 1.0, far01 * 0.75 );
    S r = S( vec4( 0.0 ), vec4( 0.0 ) ); vec3 dn = vec3( 0.0 );
    #define AXIS( W, UV, DX, DY, OUTN ) if ( W > 0.03 ) { S a = tap2( 0.0, UV, DX, DY, sc, k ); S b = tap( 5.0, UV * 0.09 + 0.2, DX * 0.09, DY * 0.09 ); \
        vec2 q = ( a.d.xy - 0.5 ) * 2.0 + ( b.d.xy - 0.5 ) * 1.6; a.c.rgb *= 0.55 + 0.9 * b.d.a; r.c += a.c * W; r.d += a.d * W; dn += OUTN * W; }
    AXIS( bw.x, p.zy, gx.zy, gy.zy, vec3( 0.0, q.y, q.x ) )
    AXIS( bw.y, p.xz, gx.xz, gy.xz, vec3( q.x, 0.0, q.y ) )
    AXIS( bw.z, p.xy, gx.xy, gy.xy, vec3( q.x, q.y, 0.0 ) )
    // ardoise : on neutralise le brun de la photo, puis strates et coulures
    float lum = dot( r.c.rgb, vec3( 0.3, 0.59, 0.11 ) );
    float strat = texture2D( uNoise, vec2( p.y * 0.035 + n1.r * 0.35, n3.r + p.y * 0.002 ) ).r;
    vec3 rock = mix( vec3( lum ), r.c.rgb, 0.28 ) * ( 0.62 + 0.62 * mix( strat, 0.5, far01 * 0.45 ) ) * mix( vec3( 0.86, 0.93, 1.02 ), vec3( 1.08, 1.0, 0.9 ), n1.g ) * uRockTint;
    rock *= 0.72 + 0.6 * n2.r;
    { // fissures et blocs : cellules étirées, projetées selon la face dominante, à deux tailles
      vec2 q = abs( N.x ) > abs( N.z ) ? p.zy : p.xy; if ( N.y > 0.72 ) q = p.xz; q += ( n2.rg - 0.5 ) * 5.0; q.x += q.y * 0.22;
      vec2 e = vec2( 0.0045, 0.0 ), u1 = q * vec2( 0.034, 0.019 ), u2 = q * vec2( 0.0072, 0.0043 );
      float a1 = texture2D( uNoise, u1 ).b, a2 = texture2D( uNoise, u2 ).b, w1 = 1.0 - smoothstep( 90.0, 260.0, dist ), w2 = smoothstep( 40.0, 140.0, dist ) * 0.8;
      vec2 g1 = vec2( texture2D( uNoise, u1 + e.xy ).b - a1, texture2D( uNoise, u1 + e.yx ).b - a1 ) * 5.0 * w1 + vec2( texture2D( uNoise, u2 + e.xy ).b - a2, texture2D( uNoise, u2 + e.yx ).b - a2 ) * 5.0 * w2;
      dn += N.y > 0.72 ? vec3( - g1.x, 0.0, - g1.y ) : abs( N.x ) > abs( N.z ) ? vec3( 0.0, - g1.y, - g1.x ) : vec3( - g1.x, - g1.y, 0.0 );
      rock *= mix( 1.12, 0.42, smoothstep( 0.42, 0.95, a1 ) * w1 ) * mix( 1.1, 0.6, smoothstep( 0.4, 0.95, a2 ) * w2 ); }
    float rr = r.c.a, rao = r.d.b, rh = r.d.a; vec3 col = rock; float lichen = 0.0;
    #ifndef LOWQ
    if ( N.y > 0.25 && dist < 90.0 ) { // lichens sur les faces qui voient le ciel
      S m = tap2( 1.0, p.xz, gx.xz, gy.xz, 0.3, k ); lichen = smoothstep( 0.45, 0.75, N.y + n2.r * 0.35 - 0.12 ) * smoothstep( 0.40, 0.62, n1.b * 0.4 + n2.g * 0.6 ) * ( 1.0 - smoothstep( 60.0, 90.0, dist ) ) * 0.75;
      vec3 mc = mix( vec3( dot( m.c.rgb, vec3( 0.33 ) ) ), m.c.rgb, 0.6 ); col = mix( col, mc * uRockTint, lichen ); dn += vec3( m.d.x - 0.5, 0.0, m.d.y - 0.5 ) * 1.6 * lichen;
    }
    #endif
    // --- sol meuble : herbe rase, aiguilles, terre
    #ifdef TERRAIN
      float slope = N.y + wob * 0.34, soil = smoothstep( 0.74, 0.86, slope ) * ( 1.0 - 0.75 * smoothstep( 105.0, 190.0, p.y + n1.r * 60.0 ) );
      soil = max( soil, path * smoothstep( 0.55, 0.7, N.y ) );
      if ( soil > 0.01 ) {
        S g = tap2( 2.0, p.xz, gx.xz, gy.xz, 0.17, k ); S f = tap2( 3.0, p.xz, gx.xz, gy.xz, 0.28, 1.0 - k );
        float dirt = clamp( path * 1.15 + smoothstep( 0.35, 0.8, trees + ( n2.g - 0.5 ) * 0.7 ) + smoothstep( 0.5, 0.75, n1.r ) * 0.45, 0.0, 1.0 );
        vec3 gc = mix( vec3( dot( g.c.rgb, vec3( 0.33, 0.5, 0.17 ) ) ), g.c.rgb, 0.62 ) * vec3( 0.92, 1.0, 0.95 ) * uGrassTint * ( 0.65 + 0.75 * n1.g );
        vec3 fc = mix( vec3( dot( f.c.rgb, vec3( 0.33 ) ) ), f.c.rgb, 0.7 ) * vec3( 0.46, 0.48, 0.47 ) * uGroundTint * ( 0.75 + 0.5 * n2.r );
        fc = mix( fc, vec3( dot( fc, vec3( 0.33 ) ) ) * 1.1, path * 0.6 );
        float hg = g.d.a + ( 1.0 - dirt ) * 0.9, hf = f.d.a * 0.8 + dirt * 0.9, tt = smoothstep( -0.22, 0.22, hf - hg );
        S s = mixS( g, f, tt ); vec3 sc2 = mix( gc, fc, tt );
        float b = smoothstep( 0.32, 0.68, soil + ( s.d.a - rh ) * 0.35 );
        col = mix( col, sc2, b ); rr = mix( rr, 0.93, b ); rao = mix( rao, s.d.b, b ); dn = mix( dn, vec3( s.d.x - 0.5, 0.0, s.d.y - 0.5 ) * 2.0, b );
      }
      col *= 1.0 - 0.35 * trees * inN; sAO *= 1.0 - 0.3 * trees * inN;
      float shore = smoothstep( 2.2, 0.35, p.y ) * step( 150.0, p.z ); col *= 1.0 - 0.45 * shore; rr = mix( rr, 0.35, shore );
    #endif
    // --- grain rapproché
    if ( dist < 14.0 ) { float w = 1.0 - smoothstep( 5.0, 14.0, dist ); vec4 q = texture2D( uNoise, ( abs( N.y ) > 0.6 ? p.xz : abs( N.x ) > abs( N.z ) ? p.zy : p.xy ) * 0.9 ); col *= 1.0 + ( q.a - 0.5 ) * 0.7 * w; }
    // --- pluie : assombrit, lustre, flaques sur les replats
    if ( uWet > 0.0 ) {
      col *= 1.0 - 0.42 * uWet; rr = mix( rr, rr * 0.5 + 0.15, uWet * smoothstep( -0.2, 0.6, N.y ) );
      #ifdef TERRAIN
        float pud = uWet * smoothstep( 0.972, 0.992, N.y ) * smoothstep( 0.50, 0.60, n2.r * 0.55 + n1.a * 0.2 + 0.28 * path + 0.1 * pad ) * inN;
        vec2 rp = p.xz * 2.2; float rip = 0.0;
        if ( pud > 0.0 && dist < 30.0 ) { vec2 c = floor( rp ), f2 = fract( rp ) - 0.5; float h = fract( sin( dot( c, vec2( 12.99, 78.2 ) ) ) * 43758.5 ), ph = fract( uTime * 1.3 + h ); float d = length( f2 ) - ph * 0.5; rip = sin( d * 50.0 ) * smoothstep( 0.09, 0.0, abs( d ) ) * ( 1.0 - ph ); dn.xz = mix( dn.xz, normalize( f2 + 1e-4 ) * rip * 0.35, pud ); }
        else dn *= 1.0 - pud;
        rr = mix( rr, 0.04, pud ); col *= 1.0 - 0.55 * pud; N = normalize( mix( N, vec3( 0.0, 1.0, 0.0 ), pud ) );
      #endif
    }
    // --- neige : saison + neiges éternelles
    float cap = 0.0;
    #ifdef TERRAIN
      cap = smoothstep( 225.0, 330.0, p.y + ( n1.r - 0.5 ) * 150.0 + ( n2.r - 0.5 ) * 90.0 ) * 0.9;
    #endif
    float sn = max( uSnow, cap );
    if ( sn > 0.0 ) {
      float w = smoothstep( 0.42, 0.66, N.y + ( n2.r - 0.5 ) * 0.42 + ( rh - 0.5 ) * 0.22 + ( sn - 1.0 ) * 0.5 + 0.03 * uSnow ) * smoothstep( 0.0, 0.35, sn );
      #ifdef TERRAIN
        w *= 1.0 - 0.35 * path * smoothstep( 0.45, 0.7, n2.g ); w *= 1.0 - smoothstep( 0.9, 0.2, p.y ) * step( 150.0, p.z );
      #endif
      S s = tap2( 4.0, p.xz, gx.xz, gy.xz, 0.21, k );
      vec3 sc3 = mix( vec3( 0.66, 0.72, 0.80 ), vec3( 0.88, 0.9, 0.93 ), smoothstep( 0.2, 0.7, n2.r * 0.6 + n1.g * 0.4 ) ); 
      float drift = texture2D( uNoise, p.xz * vec2( 0.15, 0.085 ) + n1.rg * 0.3 ).r;
      col = mix( col, sc3 * ( 0.9 + 0.16 * drift ), w ); rr = mix( rr, 0.62, w ); rao = mix( rao, 1.0, w );
      dn = mix( dn, vec3( s.d.x - 0.5, 0.0, s.d.y - 0.5 ) * 1.5, w );
      { vec2 dp = p.xz * vec2( 0.15, 0.085 ) + n1.rg * 0.3; float e2 = 0.006; dn += w * ( 1.0 - smoothstep( 30.0, 120.0, dist ) ) * vec3( drift - texture2D( uNoise, dp + vec2( e2, 0.0 ) ).r, 0.0, drift - texture2D( uNoise, dp + vec2( 0.0, e2 ) ).r ) * 1.9; }
      if ( dist < 20.0 ) { float sp = texture2D( uNoise, p.xz * 7.3 ).a * texture2D( uNoise, p.zx * 5.1 + 0.3 ).a; rr = mix( rr, 0.12, w * smoothstep( 0.62, 0.7, sp ) * ( 1.0 - dist / 20.0 ) ); }
    }
    dn *= 1.0 - 0.55 * smoothstep( 60.0, 400.0, dist );
    sN = normalize( N + ( dn - N * dot( dn, N ) ) * 0.85 );
    sRough = clamp( rr, 0.04, 1.0 ); sAO *= mix( 1.0, rao, 0.8 ); albedo = clamp( col, 0.0, 0.95 );
  }`;

/** kind : 'terrain' (normales du relief lues dans une texture) ou 'rock' (normales du maillage, instances). */
export function groundMaterial(layers, kind, quality) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: false });
  m.defines = { STANDARD: '', ...(kind === 'terrain' ? { TERRAIN: '' } : {}), ...(quality === 'low' ? { LOWQ: '' } : {}) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uAlb: { value: layers.albedo }, uDet: { value: layers.detail }, uNoise: U.uNoise, uNear: U.uNear, uFar: U.uFar, uMask: U.uMask, uSnow: U.uSnow, uWet: U.uWet, uTime: U.uTime, uGrassTint: U.uGrassTint, uGroundTint: U.uGroundTint, uRockTint: U.uRockTint });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wpT = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        wpT = instanceMatrix * wpT;
      #endif
      vWp = ( modelMatrix * wpT ).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + PARS)
      .replace('#include <map_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = 1.0;')
      .replace('#include <normal_fragment_maps>', 'surface( diffuseColor.rgb ); roughnessFactor = sRough; normal = normalize( ( viewMatrix * vec4( sN, 0.0 ) ).xyz );')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= sAO; reflectedLight.indirectSpecular *= sAO * sAO;');
  };
  m.customProgramCacheKey = () => 'th-sol-' + kind + quality;
  return m;
}
