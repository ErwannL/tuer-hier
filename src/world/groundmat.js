// Matériau de sol et de roche : couches PBR rangées dans deux textures-tableaux, mélange selon pente, altitude, bruit et neige,
// roche en projection triplanaire, anti-répétition à deux échelles. Sert au terrain (plaine et lointain) et aux rochers instanciés.
import * as THREE from 'three';
import { pixels } from '../core/ressources.js'; import { souffle } from '../core/souffle.js';
import { U, GLSL_MICRO } from './shared.js'; import { GLSL_SCAN } from './roches.js';

const LAYERS = ['rock', 'mossrock', 'grassrock', 'forest', 'snow', 'sandstone'];

/** Assemble couleur+rugosité et normale+occlusion+hauteur (les images doivent être chargées). */
/** Assemble les couches du sol (albédo + rugosité, relief + occlusion + luminance). Les uniformes uA et uB sont partagés : agrandir() les remplace sans toucher aux matériaux. */
export async function packLayers(textures, size, anisotropy, renderer) {
  const vide = srgb => { const t = new THREE.DataArrayTexture(new Uint8Array(size * size * 4 * LAYERS.length), size, size, LAYERS.length); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; return t; };
  async function faire(size, grand, libre) {
    const n = size * size * 4, cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d', { willReadFrequently: true });
    const read = async t => { const im = await pixels(t.name, grand) ?? t.image; await souffle(); g.clearRect(0, 0, size, size); if (im) g.drawImage(im, 0, 0, size, size); const d = g.getImageData(0, 0, size, size).data; im?.close?.(); await souffle(); return d; };
    const T = [vide(true), vide(false)], [A, B] = T.map(t => t.image.data);
    for (let l = 0; l < LAYERS.length; l++) {
      const s = textures.pbr(LAYERS[l]), c = await read(s.map), m = await read(s.normalMap), o = await read(s.ormMap), k = l * n;
      for (let i = 0; i < n; i += 4) {
        if ((i & 0x7ffff) === 0) await souffle(); const lum = c[i] * 0.3 + c[i + 1] * 0.59 + c[i + 2] * 0.11;
        A[k + i] = c[i]; A[k + i + 1] = c[i + 1]; A[k + i + 2] = c[i + 2]; A[k + i + 3] = o[i + 1];
        B[k + i] = m[i]; B[k + i + 1] = 255 - m[i + 1]; B[k + i + 2] = o[i]; B[k + i + 3] = lum;
      }
      if (renderer) for (const t of T) { await libre?.(); t.addLayerUpdate(l); t.needsUpdate = true; renderer.initTexture(t); await souffle(true); } // une couche à la fois
    }
    for (const t of T) { if (renderer) t.image.data = null; else t.needsUpdate = true; } return T;
  }
  const [a, b] = await faire(size, size > 512), uA = { value: a }, uB = { value: b };
  return { uA, uB, taille: size, async agrandir(taille, libre) { await textures.micro?.agrandir(libre); if (taille <= this.taille) return; const v = [uA.value, uB.value]; size = this.taille = taille; const [a, b] = await faire(taille, true, libre); uA.value = a; uB.value = b; for (const t of v) t.dispose(); } };
}

/** Grain des sols et des roches vus de près : galets et sable au dixième de millimètre. À poser dans surface(), où p, N, gx, gy, dist, col et dn existent. mol : 0 roche, 1 sol meuble. */
export const GLSL_GRAIN = /* glsl */`
    if ( dist < 9.0 ) { bool pl = abs( N.y ) > 0.6, ax = abs( N.x ) > abs( N.z ); vec2 q = pl ? p.xz : ax ? p.zy : p.xy, dx = ( pl ? gx.xz : ax ? gx.zy : gx.xy ) * uNet, dy = ( pl ? gy.xz : ax ? gy.zy : gy.xy ) * uNet;
      vec4 a = micro( 5.0, q, dx, dy, 0.71 ) * ( 1.0 - smoothstep( 4.0, 9.0, dist ) ); if ( dist < 2.8 ) a += microR( 5.0, q, dx, dy, 0.13 ) * 0.85 * ( 1.0 - smoothstep( 1.4, 2.8, dist ) );
      col *= max( 0.2, 1.0 + a.z * GRAIN_T ); a.xy *= GRAIN_N; dn += pl ? vec3( a.x, 0.0, a.y ) : ax ? vec3( 0.0, a.y, a.x ) : vec3( a.x, a.y, 0.0 ); }`;
const PARS = /* glsl */`
  ${GLSL_MICRO}
  #ifdef SCAN
    #define SCAN_PLAT 0.0
  #else
    #define SCAN_PLAT 0.5
  #endif
  #define SCAN_CLAIR 1.15
  #define GRAIN_T 0.85
  #define GRAIN_N 1.5
  precision highp sampler2DArray;
  uniform sampler2DArray uAlb, uDet; uniform sampler2D uNoise, uNear, uFar, uMask, uPied; uniform vec2 uMonde;
  uniform float uSnow, uWet, uTime, uMirror, uHaut; float sMir = 0.0; uniform vec3 uGrassTint, uGroundTint, uRockTint;
  varying vec3 vWp;
  #ifdef SCAN
    varying vec2 vScan; uniform sampler2D uScan, uScanN;
    ${GLSL_SCAN}
  #endif
  float sRough, sAO; vec3 sN;
  vec3 gx, gy;
  struct S { vec4 c; vec4 d; };
  S tap( float l, vec2 uv, vec2 dx, vec2 dy ) { S s; dx *= uNet; dy *= uNet; s.c = textureGrad( uAlb, vec3( uv, l ), dx, dy ); s.d = textureGrad( uDet, vec3( uv, l ), dx, dy ); return s; }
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
      vec2 e = abs( p.xz ); float inN = 1.0 - smoothstep( uMonde.x * 0.5 - 12.0, uMonde.x * 0.5 - 1.0, max( e.x, e.y ) );
      vec3 t = texture2D( uFar, p.xz / 3072.0 + 0.5 ).xyz;
      if ( inN > 0.0 ) t = mix( t, texture2D( uNear, p.xz / uMonde.x + 0.5 ).xyz, inN );
      N.xz = t.xy * 2.0 - 1.0; N.y = sqrt( max( 0.02, 1.0 - dot( N.xz, N.xz ) ) ); N = normalize( N ); sAO = pow( t.z, 1.15 );
      if ( inN > 0.0 ) { vec4 m = texture2D( uMask, ( p.xz / uMonde.x + 0.5 ) * 320.0 / 321.0 + 0.5 / 321.0 ); path = m.r * inN; pad = m.g * inN; trees = m.b * inN; field = m.a; }
      else trees = smoothstep( 0.45, 0.6, n1.g ) * ( 1.0 - smoothstep( 150.0, 230.0, p.y ) ) * 0.8;
    #else
      { vec3 fl = normalize( cross( gx, gy ) ), vn = normalize( ( vec4( vNormal, 0.0 ) * viewMatrix ).xyz ); fl *= sign( dot( fl, vn ) + 1e-5 ); N = normalize( mix( vn, fl, SCAN_PLAT * ( 1.0 - smoothstep( 20.0, 60.0, dist ) ) ) ); } sAO = mix( 0.45, 1.0, smoothstep( -0.75, 0.5, N.y ) ) ;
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
    #ifndef SCAN
    { // fissures et blocs : cellules étirées, projetées selon la face dominante, à deux tailles
      vec2 q = abs( N.x ) > abs( N.z ) ? p.zy : p.xy; if ( N.y > 0.72 ) q = p.xz; q += ( n2.rg - 0.5 ) * 5.0; q.x += q.y * 0.22;
      vec2 e = vec2( 0.0045, 0.0 ), u1 = q * vec2( 0.034, 0.019 ), u2 = q * vec2( 0.0072, 0.0043 );
      float a1 = texture2D( uNoise, u1 ).b, a2 = texture2D( uNoise, u2 ).b, w1 = 1.0 - smoothstep( 90.0, 260.0, dist ), w2 = smoothstep( 40.0, 140.0, dist ) * 0.8;
      vec2 g1 = vec2( texture2D( uNoise, u1 + e.xy ).b - a1, texture2D( uNoise, u1 + e.yx ).b - a1 ) * 5.0 * w1 + vec2( texture2D( uNoise, u2 + e.xy ).b - a2, texture2D( uNoise, u2 + e.yx ).b - a2 ) * 5.0 * w2;
      dn += N.y > 0.72 ? vec3( - g1.x, 0.0, - g1.y ) : abs( N.x ) > abs( N.z ) ? vec3( 0.0, - g1.y, - g1.x ) : vec3( - g1.x, - g1.y, 0.0 );
      rock *= mix( 1.12, 0.42, smoothstep( 0.42, 0.95, a1 ) * w1 ) * mix( 1.1, 0.6, smoothstep( 0.4, 0.95, a2 ) * w2 ); }
    #else // vrai scan : sa photo et son relief portent la forme, la matière triplanaire ne garde que le grain rapproché
      vec4 pc = texture2D( uScan, vScan, -0.4 ), sr = texture2D( uScanN, vScan, -0.4 ); float sl = dot( pc.rgb, vec3( 0.3, 0.59, 0.11 ) ), pres = 1.0 - smoothstep( 6.0, 22.0, dist );
      rock = mix( vec3( sl ), pc.rgb, 0.5 ) * SCAN_CLAIR * mix( vec3( 0.9, 0.96, 1.02 ), vec3( 1.06, 1.0, 0.94 ), n1.g ) * uRockTint * ( 0.82 + 0.36 * n2.r ) * mix( 1.0, 0.62 + 1.1 * lum / 0.32, 0.45 * pres );
      dn = dn * 0.4 * pres + reliefScan( N, ( sr.xy * 2.0 - 1.0 ) * 1.25, vScan, gx, gy ); r.c.a = sr.b; r.d.b = 0.55 + 0.45 * smoothstep( 0.02, 0.16, sl ); r.d.a = sl * 2.0;
    #endif
    #ifdef TERRAIN
    float fh = 0.5, cou = 0.5, vire = 0.0, w4 = uHaut * smoothstep( 110.0, 280.0, dist ); // lointains : la même roche relue à l'échelle d'une paroi, sinon la montagne paraît peinte
    if ( w4 > 0.0 ) {
      vec2 q = abs( N.x ) > abs( N.z ) ? p.zy : p.xy, dx = abs( N.x ) > abs( N.z ) ? gx.zy : gx.xy, dy = abs( N.x ) > abs( N.z ) ? gy.zy : gy.xy; q.x += p.y * 0.21;
      S a = tap( 0.0, q * 0.0105, dx * 0.0105, dy * 0.0105 ), b = tap( 5.0, q * 0.0031 + 0.37, dx * 0.0031, dy * 0.0031 );
      { // couloirs : ravines qui suivent la pente, à deux tailles ; elles retiennent la neige et creusent l'ombre
        vec2 k1 = vec2( q.x * 0.0115 + n1.r * 0.09, p.y * 0.0016 + n3.g ), k2 = vec2( q.x * 0.043 + n2.r * 0.10, p.y * 0.0062 ); const vec2 e = vec2( 0.006, 0.0 ); float c1 = texture2D( uNoise, k1 ).r, c2 = texture2D( uNoise, k2 ).g, rav = smoothstep( 0.30, 0.62, N.y ) * smoothstep( 0.97, 0.80, N.y );
        cou = mix( 0.5, c1 * 0.55 + c2 * 0.45, 0.35 + 0.65 * rav ); float dk = ( texture2D( uNoise, k1 + e ).r - c1 ) * 3.4 + ( texture2D( uNoise, k2 + e ).g - c2 ) * 2.4; dn -= w4 * dk * ( abs( N.x ) > abs( N.z ) ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ) ); }
      vire = texture2D( uNoise, vec2( q.x * 0.0068, p.y * 0.0175 + q.x * 0.0021 ) ).b + texture2D( uNoise, vec2( q.x * 0.019, p.y * 0.034 ) ).b * 0.6 - 0.62; // barres et vires : cellules couchées, à arêtes nettes
      fh = a.d.a * 0.6 + b.d.a * 0.5; vec2 g = ( a.d.xy - 0.5 ) * 2.6 + ( b.d.xy - 0.5 ) * 2.2;
      dn += w4 * ( abs( N.x ) > abs( N.z ) ? vec3( 0.0, g.y, g.x ) : vec3( g.x, g.y, 0.0 ) ); rock = mix( rock, mix( vec3( dot( rock, vec3( 0.33 ) ) ) * vec3( 0.95, 1.0, 1.06 ), rock, 0.45 ) * ( 0.20 + 1.0 * fh ) * ( 0.70 + 0.6 * cou ), w4 ); }
    #endif
    #ifdef TERRAIN
    { // entre le pas de la porte et la paroi lointaine : la roche relue à l'échelle du bloc, lits et fentes ; sans elle, les pentes ont l'air coulées dans la cire
      float w3 = uHaut * smoothstep( 14.0, 48.0, dist ) * ( 1.0 - 0.85 * smoothstep( 170.0, 320.0, dist ) ) * smoothstep( 0.97, 0.86, N.y );
      if ( w3 > 0.01 ) { bool ax = abs( N.x ) > abs( N.z ); vec2 q = ax ? p.zy : p.xy, dx = ax ? gx.zy : gx.xy, dy = ax ? gy.zy : gy.xy; q += ( n2.rg - 0.5 ) * 3.0; q.x += q.y * 0.31;
        S a = tap( 0.0, q * vec2( 0.047, 0.062 ), dx * 0.055, dy * 0.055 ), b = tap( 5.0, q * vec2( 0.014, 0.021 ) + 0.37, dx * 0.018, dy * 0.018 );
        float lit = texture2D( uNoise, vec2( q.x * 0.006 + n1.r * 0.05, q.y * 0.052 ) ).b, fente = smoothstep( 0.56, 0.9, lit ), h3 = a.d.a * 0.62 + b.d.a * 0.5; vec2 g = ( a.d.xy - 0.5 ) * 3.0 + ( b.d.xy - 0.5 ) * 2.4;
        dn += w3 * ( ax ? vec3( 0.0, g.y, g.x ) : vec3( g.x, g.y, 0.0 ) ); rock = mix( rock, mix( vec3( dot( rock, vec3( 0.33 ) ) ) * vec3( 0.98, 1.0, 1.02 ), rock, 0.7 ) * ( 0.30 + 1.15 * h3 ) * mix( 1.06, 0.5, fente ), w3 ); r.d.b *= 1.0 - 0.45 * fente * w3; } }
    #endif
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
      if ( inN > 0.0 ) { float pm = smoothstep( 0.1, 0.8, texture2D( uPied, p.xz / uMonde.x + 0.5 ).r + ( n2.r - 0.5 ) * 0.5 ); // terre battue et humide le long des murs
        col = mix( col, mix( vec3( 0.085, 0.07, 0.05 ), vec3( 0.05, 0.055, 0.028 ), n2.g ) * ( 0.8 + 0.5 * n1.a ), pm * 0.8 ); rr = mix( rr, 0.85, pm ); sAO *= 1.0 - 0.3 * pm; }
      col *= 1.0 - 0.35 * trees * inN; sAO *= 1.0 - 0.3 * trees * inN;
      float shore = smoothstep( 2.2, 0.35, p.y ) * step( 150.0, p.z ); col *= 1.0 - 0.45 * shore; rr = mix( rr, 0.35, shore );
    #endif
    // --- grain rapproché
    if ( dist < 14.0 ) { float w = 1.0 - smoothstep( 5.0, 14.0, dist ); vec4 q = texture2D( uNoise, ( abs( N.y ) > 0.6 ? p.xz : abs( N.x ) > abs( N.z ) ? p.zy : p.xy ) * 0.9 ); col *= 1.0 + ( q.a - 0.5 ) * 0.7 * w; }
    #ifndef LOWQ
    ${GLSL_GRAIN}
    #endif
    // --- pluie : assombrit, lustre, flaques sur les replats
    if ( uWet > 0.0 ) {
      col *= 1.0 - 0.42 * uWet; rr = mix( rr, rr * 0.5 + 0.15, uWet * smoothstep( -0.2, 0.6, N.y ) );
      #ifdef TERRAIN
        float pud = uWet * smoothstep( 0.972, 0.992, N.y ) * smoothstep( 0.50, 0.60, n2.r * 0.55 + n1.a * 0.2 + 0.28 * path + 0.1 * pad ) * inN;
        vec2 rp = p.xz * 2.2; float rip = 0.0;
        if ( pud > 0.0 && dist < 30.0 ) { vec2 c = floor( rp ), f2 = fract( rp ) - 0.5; float h = fract( sin( dot( c, vec2( 12.99, 78.2 ) ) ) * 43758.5 ), ph = fract( uTime * 1.3 + h ); float d = length( f2 ) - ph * 0.5; rip = sin( d * 50.0 ) * smoothstep( 0.09, 0.0, abs( d ) ) * ( 1.0 - ph ); dn.xz = mix( dn.xz, normalize( f2 + 1e-4 ) * rip * 0.35, pud ); }
        else dn *= 1.0 - pud;
        sMir = pud;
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
        if ( w4 > 0.0 ) { float s2 = 0.55 + ( N.y - 0.58 ) * 1.35 + ( fh - 0.5 ) * 0.62 + ( cou - 0.5 ) * 0.95 + vire * 0.34 + ( sn - 1.0 ) * 0.42; w = mix( w, smoothstep( 0.50, 0.565, s2 ), w4 ); sMir *= 1.0 - w; } // bord net : la neige tient sur les vires, la roche perce
      #endif
      #ifdef TERRAIN
        w *= 1.0 - 0.35 * path * smoothstep( 0.45, 0.7, n2.g ); w *= 1.0 - smoothstep( 0.9, 0.2, p.y ) * step( 150.0, p.z ) * ( 1.0 - uSnow );
      #endif
      S s = tap2( 4.0, p.xz, gx.xz, gy.xz, 0.21, k );
      vec3 sc3 = mix( vec3( 0.66, 0.72, 0.80 ), vec3( 0.88, 0.9, 0.93 ), smoothstep( 0.2, 0.7, n2.r * 0.6 + n1.g * 0.4 ) );
      #ifdef TERRAIN
        sc3 *= mix( 1.0, 0.72 + 0.5 * cou, w4 );
      #endif 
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
export function groundMaterial(layers, kind, quality, scan = null) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: false });
  m.defines = { STANDARD: '', ...(kind === 'terrain' ? { TERRAIN: '' } : {}), ...(quality === 'low' ? { LOWQ: '' } : {}), ...(scan ? { SCAN: '' } : {}) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uAlb: layers.uA, uDet: layers.uB, uNoise: U.uNoise, uNear: U.uNear, uFar: U.uFar, uMask: U.uMask, uPied: U.uPied, uMonde: U.uMonde, uSnow: U.uSnow, uWet: U.uWet, uTime: U.uTime, uMirror: U.uMirror, uHaut: U.uHaut, tMic: U.tMic, uNet: U.uNet, uGrassTint: U.uGrassTint, uGroundTint: U.uGroundTint, uRockTint: U.uRockTint, ...(scan && { uScan: scan.uScan, uScanN: scan.uScanN }) });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;' + (scan ? '\nvarying vec2 vScan;' : '')).replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wpT = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        wpT = instanceMatrix * wpT;
      #endif
      vWp = ( modelMatrix * wpT ).xyz;${scan ? ' vScan = uv;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + PARS)
      .replace('#include <map_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = 1.0;')
      .replace('#include <normal_fragment_maps>', 'surface( diffuseColor.rgb ); roughnessFactor = sRough; normal = normalize( ( viewMatrix * vec4( sN, 0.0 ) ).xyz );')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= sAO; reflectedLight.indirectSpecular *= sAO * sAO;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a = 1.0 - uMirror * sMir;');
  };
  m.customProgramCacheKey = () => 'th-sol-' + kind + quality + (scan ? 'S' : '');
  return m;
}
