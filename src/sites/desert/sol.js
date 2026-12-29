// Matières naturelles du Site 12 : sable ridé, croûte craquelée, cailloutis, grès lité, chaussée brûlée. Un seul nuancier pour le relief, les parois, les blocs et les routes.
// kind : 'terrain' (normales lues dans near/far-desert.webp), 'tas' (congères et langues de sable, normales du maillage), 'trace' (roues et pas : le même sol, creusé), 'paroi' (maillage des falaises, occlusion par sommet), 'bloc' (rochers instanciés), 'route' (rubans).
import * as THREE from 'three';
import { U, GLSL_MICRO } from '../../world/shared.js'; import { GLSL_GRAIN } from '../../world/groundmat.js'; import { GLSL_SCAN } from '../../world/roches.js'; import { pixels } from '../../core/ressources.js'; import { souffle } from '../../core/souffle.js'; import { rng } from '../../world/shared.js';

const NOMS = ['sable', 'croute', 'cailloux', 'bitume'], BANCS_Y = -32, BANCS_H = 128;
/** Bancs de grès communs à tout le site : [altitude du bas, épaisseur, dureté 0..1, couleur]. */
export const BANCS = (() => { const r = rng(1912), L = [], T = [[.40, .165, .085], [.47, .225, .120], [.35, .135, .070], [.55, .33, .20], [.44, .19, .10], [.62, .45, .31], [.30, .125, .072]]; let y = BANCS_Y, d = .5; while (y < BANCS_Y + BANCS_H) { d = d > .55 ? .08 + r() * .35 : .62 + r() * .38; const e = d > .55 ? .9 + r() ** 1.6 * 4.2 : .45 + r() * 1.7, k = .85 + r() * .3; L.push([y, e, d, T[r() * T.length | 0].map((v, i, a) => (v * .74 + .26 * (a[0] * .4 + a[1] * .4 + a[2] * .2)) * k * 1.06)]); y += e; } return L; })();
/** Gondolement des couches (m), le même dans le nuancier et dans les maillages. */
export const gondole = (x, z) => 1.6 * Math.sin(x * .013 + z * .021) + .9 * Math.sin(x * .037 - z * .029 + 1.3) + .35 * Math.sin(x * .11 + z * .09);
export function banc(y) { let a = 0, b = BANCS.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (BANCS[m][0] <= y) a = m; else b = m - 1; } return BANCS[a]; }
function texBancs() { const n = 512, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const B = banc(BANCS_Y + (i + .5) / n * BANCS_H); for (let k = 0; k < 3; k++) d[i * 4 + k] = B[3][k] * 255; d[i * 4 + 3] = B[2] * 255; } const t = new THREE.DataTexture(d, n, 1); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t; }

/** Range les quatre matières dans deux textures-tableaux (couleur ; normale + hauteur). */
async function empiler(renderer, taille, aniso) {
  const image = async url => { const p = await pixels(url, taille > 512); if (p) return p; const r = await fetch(url); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); };
  const cv = document.createElement('canvas'); cv.width = cv.height = taille; const g = cv.getContext('2d', { willReadFrequently: true }), out = [];
  for (const s of ['c', 'n']) { const t = new THREE.DataArrayTexture(new Uint8Array(taille * taille * 4 * NOMS.length), taille, taille, NOMS.length); t.colorSpace = s === 'c' ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso;
    for (let l = 0; l < NOMS.length; l++) { const im = await image(`assets/tex/d_${NOMS[l]}_${s}.webp`); await souffle(); g.drawImage(im, 0, 0, taille, taille); t.image.data.set(g.getImageData(0, 0, taille, taille).data, l * taille * taille * 4); im.close?.(); await souffle(true); } t.needsUpdate = true; renderer?.initTexture(t); out.push(t); await souffle(true); }
  return out;
}

const PARS = /* glsl */`
  ${GLSL_MICRO}
  #define GRAIN_T 0.62
  #define GRAIN_N 1.0
  #ifdef SCAN
    #define SABLE_BLOC 0.3
  #else
    #define SABLE_BLOC 0.55
  #endif
  precision highp sampler2DArray;
  uniform sampler2DArray uAlb, uDet, uSolC, uSolN; uniform sampler2D uNoise, uBancs; uniform vec2 uMonde; uniform float uTime, uHaut, uMirage; uniform vec3 uCiel, uGroundTint, uRockTint;
  #ifdef SCAN
    varying vec2 vScan; uniform sampler2D uScan, uScanN;
    ${GLSL_SCAN}
  #endif
  #ifdef TERRAIN
    uniform sampler2D uNear, uLoin, uMask;
  #endif
  #ifdef PAROI
    uniform sampler2D uMask;
  #endif
  varying vec3 vWp;
  #if defined( PAROI ) || defined( TAS )
    varying float vO;
  #endif
  #if defined( ROUTE ) || defined( TRACE )
    varying vec4 vR;
  #endif
  float sRough, sAO, sChaud = 0.0; vec3 sN; vec3 gx, gy;
  struct S { vec4 c; vec3 n; }; // couleur (a : hauteur), normale dans le plan (xz)
  S tap( float l, vec2 uv, vec2 dx, vec2 dy ) { dx *= uNet; dy *= uNet; vec4 c = textureGrad( uSolC, vec3( uv, l ), dx, dy ), d = textureGrad( uSolN, vec3( uv, l ), dx, dy ); S s; s.c = vec4( c.rgb, d.b ); s.n = vec3( d.r * 2.0 - 1.0, 0.0, 1.0 - d.g * 2.0 ); return s; }
  S mixS( S a, S b, float t ) { a.c = mix( a.c, b.c, t ); a.n = mix( a.n, b.n, t ); return a; }
  /** Sol à plat, deux échelles tournées : plus de motif répété. */
  S sol2( float l, vec2 p, vec2 dx, vec2 dy, float sc, float k ) { const mat2 R = mat2( 0.8, 0.6, -0.6, 0.8 ); S a = tap( l, p * sc, dx * sc, dy * sc ), b = tap( l, R * p * sc * 0.41 + 0.31, R * dx * sc * 0.41, R * dy * sc * 0.41 ); vec2 q = b.n.xz; b.n.xz = vec2( 0.8 * q.x + 0.6 * q.y, -0.6 * q.x + 0.8 * q.y ); return mixS( a, b, k ); }
  /** Sable : les rides restent en travers du vent (vent d'ouest). */
  S sable( vec2 p, vec2 dx, vec2 dy, float k, float dist ) { p += 0.9 * vec2( sin( p.y * 0.07 + p.x * 0.031 ), 0.0 ); float s1 = 0.40, s2 = 0.115; S a = tap( 0.0, p.yx * s1, dx.yx * s1, dy.yx * s1 ), b = tap( 0.0, p.yx * s2 + 0.37, dx.yx * s2, dy.yx * s2 ); a.n.xz = a.n.zx; b.n.xz = b.n.zx; S r = mixS( a, b, 0.45 ); r.n = a.n * 0.75 * mix( 1.0, 0.45, k ) + b.n * 0.85; return r; }
  #ifdef TRACE
  /** Creux des traces (m, négatif dans le creux). p : écart à l'axe, abscisse ; genre 0 : quatre roues, 1 : deux roues, 2 : pas, 3 : camion. */
  float pas1( vec2 q ) { float a = length( ( q - vec2( 0.0, 0.048 ) ) / vec2( 0.056, 0.112 ) ), b = length( ( q + vec2( 0.0, 0.088 ) ) / vec2( 0.043, 0.066 ) ); float m = min( a, b ); return - 0.019 * ( 1.0 - smoothstep( 0.25, 1.15, m ) ) + 0.0022 * exp( - pow( ( m - 1.35 ) / 0.30, 2.0 ) ); }
  float creux( vec2 q, float g, float sculpte ) {
    if ( g > 1.5 && g < 2.5 ) { float c = floor( q.y / 0.74 ), s = mod( c, 2.0 ) * 2.0 - 1.0, h = fract( sin( c * 12.9 ) * 43758.5 ), a = s * ( 0.10 + 0.14 * h ); vec2 l = vec2( q.x - s * 0.115 - ( h - 0.5 ) * 0.05, ( fract( q.y / 0.74 ) - 0.5 ) * 0.74 - ( h - 0.5 ) * 0.10 ); l = vec2( l.x * cos( a ) - l.y * sin( a ), l.x * sin( a ) + l.y * cos( a ) ); return pas1( l ); }
    float e = g < 0.5 ? 0.76 : 0.92, w = g < 0.5 ? 0.115 : g < 1.5 ? 0.055 : 0.21, d = g > 0.5 && g < 1.5 ? q.x + 0.07 * sin( q.y * 0.9 ) : abs( q.x ) - e; float a = abs( d ), c = - ( g > 2.5 ? 0.050 : 0.034 ) * ( 1.0 - smoothstep( w * 0.72, w * 1.15, a ) ) + 0.014 * exp( - pow( ( a - w * 1.42 ) / ( w * 0.30 ), 2.0 ) );
    if ( sculpte > 0.01 && a < w ) c += sculpte * 0.0055 * smoothstep( -0.25, 0.25, sin( ( q.y + a * 0.9 ) * 6.2832 / ( g > 2.5 ? 0.17 : 0.105 ) ) ); return c;
  }
  #endif
  /** Grès lité, projeté selon les trois axes. */
  void gres( vec3 p, vec3 N, float dist, out vec3 col, out vec3 dn, out float rr, out float cav ) {
    vec4 n1 = texture2D( uNoise, p.xz * 0.0071 + p.y * 0.003 ), n2 = texture2D( uNoise, p.xz * 0.043 + p.y * 0.031 );
    vec3 bw = pow( abs( N ), vec3( 5.0 ) ); bw /= bw.x + bw.y + bw.z; dn = vec3( 0.0 ); float lum = 0.0, lg = 0.0; vec3 ph = vec3( 0.0 ); float far01 = smoothstep( 30.0, 170.0, dist );
    #define AXE( W, UV, DX, DY, SORTIE ) if ( W > 0.03 ) { vec2 u = UV, a1 = DX, a2 = DY; vec4 c1 = textureGrad( uAlb, vec3( u * 0.31, 5.0 ), a1 * 0.31, a2 * 0.31 ), d1 = textureGrad( uDet, vec3( u * 0.31, 5.0 ), a1 * 0.31, a2 * 0.31 ), d2 = textureGrad( uDet, vec3( u * 0.085 + 0.3, 0.0 ), a1 * 0.085, a2 * 0.085 ), d3 = textureGrad( uDet, vec3( u * 0.021 + 0.7, 0.0 ), a1 * 0.021, a2 * 0.021 ); \
      vec2 q = ( d1.xy - 0.5 ) * 1.7 * ( 1.0 - 0.6 * far01 ) + ( d2.xy - 0.5 ) * 2.6 + ( d3.xy - 0.5 ) * ( 0.7 + 1.8 * far01 ); lum += W * d2.a; lg += W * d3.a; ph += W * c1.rgb; dn += SORTIE * W; }
    AXE( bw.x, p.zy, gx.zy, gy.zy, vec3( 0.0, q.y, q.x ) )
    AXE( bw.y, p.xz, gx.xz, gy.xz, vec3( q.x, 0.0, q.y ) )
    AXE( bw.z, p.xy, gx.xy, gy.xy, vec3( q.x, q.y, 0.0 ) )
    if ( dist < 18.0 ) { float w = 1.0 - smoothstep( 6.0, 18.0, dist ); vec2 u = bw.y > 0.6 ? p.xz : bw.x > bw.z ? p.zy : p.xy; vec2 a1 = bw.y > 0.6 ? gx.xz : bw.x > bw.z ? gx.zy : gx.xy, a2 = bw.y > 0.6 ? gy.xz : bw.x > bw.z ? gy.zy : gy.xy; vec4 f = textureGrad( uDet, vec3( u * 1.17 + 0.2, 5.0 ), a1 * 1.17, a2 * 1.17 ); vec2 q = ( f.xy - 0.5 ) * 1.5 * w; dn += bw.y > 0.6 ? vec3( q.x, 0.0, q.y ) : bw.x > bw.z ? vec3( 0.0, q.y, q.x ) : vec3( q.x, q.y, 0.0 ); lum += ( f.a - 0.5 ) * 0.7 * w; }
    float yy = p.y + 1.6 * sin( p.x * 0.013 + p.z * 0.021 ) + 0.9 * sin( p.x * 0.037 - p.z * 0.029 + 1.3 ) + 0.35 * sin( p.x * 0.11 + p.z * 0.09 );
    vec4 B = texture2D( uBancs, vec2( ( yy - ${BANCS_Y.toFixed(1)} ) / ${BANCS_H.toFixed(1)}, 0.5 ) ); float haut01 = 1.0 - smoothstep( 0.6, 0.9, abs( N.y ) );
    float lam = texture2D( uNoise, vec2( yy * 0.21, n1.r * 0.4 + p.x * 0.0012 ) ).r, lam2 = texture2D( uNoise, vec2( yy * 0.83 + n2.g * 0.05, 0.4 + p.z * 0.002 ) ).g;
    col = B.rgb * mix( 1.0, ( 0.62 + 0.5 * lam + 0.32 * lam2 ), 0.35 + 0.65 * haut01 ) * ( 0.42 + 0.85 * lum + 0.35 * lg ) * mix( vec3( 1.0 ), ph / max( 0.05, dot( ph, vec3( 0.33 ) ) ), 0.35 ) * mix( 0.82, 1.18, n1.g );
    float joint = 0.0; { vec2 q = ( abs( N.x ) > abs( N.z ) ? p.zy : p.xy ) + ( n2.rg - 0.5 ) * 2.6; float c = texture2D( uNoise, vec2( q.x * 0.045, q.y * 0.012 ) ).b; joint = smoothstep( 0.62, 0.97, c ) * haut01 * ( 1.0 - smoothstep( 120.0, 320.0, dist ) ); }
    float cr = ( abs( N.x ) > abs( N.z ) ? p.z : p.x ), st = texture2D( uNoise, vec2( cr * 0.13, p.y * 0.011 + 0.2 ) ).g, st2 = texture2D( uNoise, vec2( cr * 0.034, p.y * 0.006 ) ).r;
    float ver = smoothstep( 0.50, 0.78, st * 0.55 + st2 * 0.55 ) * haut01 * ( 0.35 + 0.65 * B.a ); col = mix( col, col * vec3( 0.34, 0.30, 0.31 ), ver * 0.72 ); // vernis du désert
    if ( dist < 90.0 ) { float pr = 1.0 - smoothstep( 25.0, 90.0, dist ), cs = ( B.a > 0.5 ? 0.16 : -0.10 ) * ( p.x + p.z * 0.6 ), l3 = texture2D( uNoise, vec2( ( yy + cs * smoothstep( 0.4, 0.6, n1.b ) ) * 0.62 + n2.r * 0.16 + n1.a * 0.3, 0.17 + p.x * 0.021 + p.z * 0.017 ) ).b, l4 = texture2D( uNoise, vec2( yy * 2.1 + n2.b * 0.5, 0.63 + p.z * 0.043 - p.x * 0.037 ) ).r, ou = smoothstep( 0.38, 0.62, n2.a * 0.6 + n1.r * 0.45 ); // litage entrecroisé, puis feuillets
      float fe = smoothstep( 0.30, 0.46, l3 ), w = pr * haut01 * ( 0.25 + 0.75 * ou ), pf = 1.0 - smoothstep( 6.0, 26.0, dist ); col *= 1.0 - w * ( 0.30 * ( 1.0 - fe ) + 0.16 * ( 1.0 - smoothstep( 0.28, 0.52, l4 ) ) * pf ); dn.y += w * ( ( l3 - 0.5 ) * 0.9 + ( l4 - 0.5 ) * 0.45 * pf );
      float al = texture2D( uNoise, vec2( cr * 0.21 + p.y * 0.02, p.y * 0.23 ) ).a, tr = smoothstep( 0.70, 0.80, al * 0.75 + n2.a * 0.35 ) * w * ( 1.0 - B.a ) ; col *= 1.0 - 0.55 * tr; dn.y -= tr * 0.7; } // alvéoles des bancs tendres
    float pou = smoothstep( 0.34, 0.80, N.y + ( n2.g - 0.5 ) * 0.5 ) * 0.62; col = mix( col, vec3( 0.60, 0.40, 0.25 ) * ( 0.75 + 0.5 * lum ), pou ); // sable retenu sur les replats
    col *= 1.0 - 0.55 * joint; dn.y += ( lam - 0.5 ) * 1.1 * haut01 + ( lam2 - 0.5 ) * 0.5 * haut01; rr = 0.80 + 0.16 * lum - 0.14 * ver; cav = clamp( 0.45 + 0.9 * lum - joint * 0.5, 0.0, 1.0 ); col *= uRockTint;
  }
  void surface( inout vec3 albedo ) {
    vec3 p = vWp; gx = dFdx( p ); gy = dFdy( p ); float dist = length( p - cameraPosition ), far01 = smoothstep( 25.0, 160.0, dist );
    vec4 n1 = texture2D( uNoise, p.xz * 0.0071 ), n2 = texture2D( uNoise, p.xz * 0.043 ), n3 = texture2D( uNoise, p.zx * 0.0013 + 0.2 ); vec3 N; sAO = 1.0; float inN = 1.0; vec4 m = vec4( 0.0, 0.0, 0.85, 0.0 );
    #ifdef TERRAIN
      vec2 e = abs( p.xz ); inN = 1.0 - smoothstep( uMonde.x * 0.5 - 10.0, uMonde.x * 0.5 - 1.0, max( e.x, e.y ) ); vec3 t = texture2D( uLoin, p.xz / 3072.0 + 0.5 ).xyz; if ( inN > 0.0 ) t = mix( t, texture2D( uNear, p.xz / uMonde.x + 0.5 ).xyz, inN );
      N.xz = t.xy * 2.0 - 1.0; N.y = sqrt( max( 0.02, 1.0 - dot( N.xz, N.xz ) ) ); N = normalize( N ); sAO = pow( t.z, 1.1 );
      #ifdef TAS
        N = normalize( ( vec4( vNormal, 0.0 ) * viewMatrix ).xyz ); N *= sign( N.y + 1e-5 ); sAO = 1.0;
      #endif
      float gn = uMonde.x / uMonde.y; if ( inN > 0.0 ) m = mix( vec4( 0.0, 0.0, smoothstep( 0.45, 0.6, n1.g ), 0.6 ), texture2D( uMask, ( ( p.xz / uMonde.x + 0.5 ) * gn + 0.5 ) / ( gn + 1.0 ) ), inN );
      #ifdef TAS
        { float g = texture2D( uNoise, p.xz * 2.3 ).a, l = n2.g * 0.5 + texture2D( uNoise, p.zx * 0.19 ).r * 0.5; if ( vO < ( l - 0.34 ) * 0.62 + ( g - 0.5 ) * 0.10 ) discard; m = mix( m, vec4( 0.0, 0.0, 1.0, 0.0 ), smoothstep( 0.02, 0.28, vO + ( n2.g - 0.5 ) * 0.10 ) ); } // le bord s'effiloche en grains
      #endif
    #else
      { vec3 fl = normalize( cross( gx, gy ) ), vn = normalize( ( vec4( vNormal, 0.0 ) * viewMatrix ).xyz ); fl *= sign( dot( fl, vn ) + 1e-5 ); 
      #ifdef PAROI
       float dur = 0.2; /* maille large : à facettes franches, le pied des falaises paraissait taillé en triangles */
      #else
       #ifdef SCAN
       float dur = 0.0;
       #else
       float dur = 0.30;
       #endif
      #endif
      N = normalize( mix( vn, fl, dur * ( 1.0 - smoothstep( 40.0, 110.0, dist ) ) ) ); }
      #ifdef PAROI
        sAO = vO; { float gn = uMonde.x / uMonde.y; m = texture2D( uMask, ( ( p.xz / uMonde.x + 0.5 ) * gn + 0.5 ) / ( gn + 1.0 ) ); m.r = 0.0; } /* même sol que le plateau sur la lèvre */
      #else
        sAO = mix( 0.45, 1.0, smoothstep( -0.75, 0.5, N.y ) );
      #endif
    #endif
    float k = mix( smoothstep( 0.35, 0.65, n2.g ), 1.0, far01 * 0.75 ), rr = 0.94, cav = 1.0; vec3 col = vec3( 0.0 ), dn = vec3( 0.0 );
    float wob = ( n2.r - 0.5 ) * 0.22 + ( n1.a - 0.5 ) * 0.10;
    #if defined( TAS ) || defined( TRACE )
      float meuble = 1.0;
    #elif defined( TERRAIN )
      float meuble = smoothstep( 0.76, 0.87, N.y + wob );
    #elif defined( PAROI )
      float meuble = smoothstep( 0.80, 0.93, N.y + wob * 0.8 ) * 0.92;
    #elif defined( ROUTE )
      float meuble = 1.0;
    #else
      float meuble = smoothstep( 0.90, 1.02, N.y + wob ) * SABLE_BLOC;
    #endif
    if ( meuble < 0.99 ) gres( p, N, dist, col, dn, rr, cav );
    #ifdef SCAN
    { // vrai scan : sa photo et son relief ; le grès du site ne donne plus que la teinte des bancs et le grain rapproché
      vec4 pc = texture2D( uScan, vScan, -0.4 ), sr = texture2D( uScanN, vScan, -0.4 ); float sl = dot( pc.rgb, vec3( 0.3, 0.59, 0.11 ) ), cl = dot( col, vec3( 0.3, 0.59, 0.11 ) ), pres = 1.0 - smoothstep( 6.0, 22.0, dist );
      col = mix( pc.rgb, sl * vec3( 1.62, 0.86, 0.55 ), 0.62 ) * ( 0.80 + 0.4 * n2.r ) * mix( 1.0, 0.65 + 1.5 * cl, 0.4 * pres ) * uRockTint; { float pou = smoothstep( 0.45, 0.9, N.y + ( n2.g - 0.5 ) * 0.5 ) * 0.35; col = mix( col, vec3( 0.60, 0.40, 0.25 ) * ( 0.5 + 1.2 * sl ), pou ); }
      dn = dn * 0.3 * pres + reliefScan( N, ( sr.xy * 2.0 - 1.0 ) * 1.5, vScan, gx, gy ); rr = sr.b; cav = 0.5 + 0.6 * smoothstep( 0.02, 0.2, sl ); }
    #endif
    if ( meuble > 0.01 ) {
      float rid = 1.0 - smoothstep( 60.0, 260.0, dist ); S s = sable( p.xz, gx.xz, gy.xz, k, dist ); { float li = texture2D( uNoise, p.xz * vec2( 0.017, 0.029 ) + 0.4 ).b * 0.65 + texture2D( uNoise, p.zx * 0.083 ).r * 0.35, ri = smoothstep( 0.42, 0.62, li ); s.n *= mix( 0.22, 1.12, ri ); s.c.a = mix( 0.56, s.c.a, mix( 0.30, 1.0, ri ) ); s.c.rgb = mix( vec3( dot( s.c.rgb, vec3( 0.40, 0.40, 0.20 ) ) ) * vec3( 1.22, 0.96, 0.70 ), s.c.rgb, mix( 0.45, 1.0, ri ) ) * ( 0.93 + 0.14 * li ); } /* des plages lisses entre les rides */ s.n *= mix( 0.35, 1.0, rid ) * mix( 0.55, 1.0, m.b ); s.c.rgb *= mix( vec3( 0.95, 0.90, 0.86 ), vec3( 1.07, 1.02, 0.96 ), n1.g ) * mix( 1.0, 0.9 + 0.2 * n3.r, 0.8 );
      float roux = smoothstep( 0.38, 0.72, n3.g * 0.6 + n1.r * 0.45 ); s.c.rgb *= mix( vec3( 1.0 ), vec3( 1.02, 0.87, 0.75 ), roux * ( 1.0 - 0.7 * m.b ) ); // poussière de grès, plus rouge loin des dunes
      #if ( defined( TERRAIN ) || defined( PAROI ) ) && ! defined( LOWQ )
      float gc = m.a * ( 1.0 - m.b ) * ( 1.0 - m.g ); if ( gc > 0.02 ) { S c = sol2( 2.0, p.xz, gx.xz, gy.xz, 0.66, k * 0.8 ); c.c.rgb *= mix( vec3( 1.0 ), vec3( 1.03, 0.89, 0.79 ), roux ) * ( 0.85 + 0.3 * n1.a ); float b = smoothstep( 0.40, 0.55, gc * 0.66 + ( c.c.a - 0.46 ) * 1.15 + ( n2.r - 0.5 ) * 0.95 + ( n1.b - 0.5 ) * 0.5 ); c.c.rgb = mix( c.c.rgb, s.c.rgb, 0.30 ); /* pierres à demi enfouies, poudrées du sable voisin */ s = mixS( s, c, b ); s.n *= 1.0 + 0.25 * b; }
      if ( m.g > 0.02 ) { S c = sol2( 1.0, p.xz, gx.xz, gy.xz, 0.36, k * 0.6 ); c.c.rgb *= mix( vec3( 1.08, 1.02, 0.95 ), vec3( 0.95, 0.86, 0.78 ), n1.b ) * ( 0.9 + 0.2 * n2.a ); float b = smoothstep( 0.30, 0.60, m.g + ( n2.g - 0.5 ) * 0.7 + ( c.c.a - 0.6 ) * 0.25 ); s = mixS( s, c, b ); s.n *= 1.0 + 0.3 * b; }
      #endif
      if ( m.r > 0.01 ) { float b = smoothstep( 0.2, 0.75, m.r + ( n2.a - 0.5 ) * 0.4 ); vec3 tr = s.c.rgb * vec3( 0.86, 0.83, 0.80 ) * ( 0.9 + 0.2 * n2.b ); s.c.rgb = mix( s.c.rgb, tr, b ); s.n *= 1.0 - 0.55 * b; }
      float q = smoothstep( 0.25, 0.75, meuble + ( s.c.a - 0.5 ) * 0.3 ); col = mix( col, s.c.rgb * uGroundTint * ( 0.74 + 0.40 * s.c.a ), q ); dn = mix( dn, s.n * 1.25, q ); rr = mix( rr, 0.95, q ); cav = mix( cav, 0.72 + 0.45 * s.c.a, q );
      if ( dist < 16.0 ) { float sp = texture2D( uNoise, p.xz * 7.7 ).a * texture2D( uNoise, p.zx * 5.3 + 0.3 ).a; rr = mix( rr, 0.32, q * smoothstep( 0.60, 0.72, sp ) * ( 1.0 - dist / 16.0 ) ); } // paillettes de quartz
    }
    #ifdef TRACE
    { float g = vR.w, us = smoothstep( 0.30, 0.52, texture2D( uNoise, vec2( vR.y * 0.021, g * 0.31 + p.x * 0.003 ) ).g * 0.7 + n2.r * 0.35 ) * ( 1.0 - smoothstep( 70.0, 120.0, dist ) ) * smoothstep( 0.0, 3.0, vR.y ), sc = 1.0 - smoothstep( 3.0, 13.0, dist ); vec2 q = vec2( vR.x + ( n2.b - 0.5 ) * 0.10, vR.y ), T = vec2( sin( vR.z ), cos( vR.z ) ), D = vec2( - T.y, T.x ); const float E = 0.006;
      float h = creux( q, g, sc ), hu = creux( q + vec2( E, 0.0 ), g, sc ) - h, hl = sc > 0.0 ? creux( q + vec2( 0.0, E ), g, sc ) - h : 0.0; if ( us < 0.02 || abs( h ) < 0.0006 && abs( hu ) < 0.00002 ) discard; vec2 pen = - ( D * hu + T * hl ) / E * us; float fo = clamp( - h * ( g > 1.5 && g < 2.5 ? 60.0 : 26.0 ), 0.0, 1.0 ) * us; dn = mix( dn, dn * 0.35, fo ); dn.xz += clamp( pen, -1.6, 1.6 ) * 1.5; col *= 1.0 - 0.30 * fo; col *= 1.0 + clamp( h * 14.0, 0.0, 0.14 ) * us; cav *= 1.0 - 0.45 * fo; }
    #endif
    if ( dist < 14.0 ) { float w = 1.0 - smoothstep( 5.0, 14.0, dist ); vec4 q = texture2D( uNoise, ( abs( N.y ) > 0.6 ? p.xz : abs( N.x ) > abs( N.z ) ? p.zy : p.xy ) * 1.3 ); col *= 1.0 + ( q.a - 0.5 ) * 0.42 * w; }
    #ifndef LOWQ
    ${GLSL_GRAIN}
    #endif
    #ifdef ROUTE
    { // vR : écart à l'axe (m), abscisse (m), demi-largeur, genre (0 route, 1 piste d'aviation)
      vec2 uv = vec2( vR.x, vR.y ); float u = abs( vR.x ), l = vR.z, avion = step( 0.5, vR.w ) * step( vR.w, 1.5 ), aire = step( 1.5, vR.w ); S b = tap( 3.0, uv * 0.165, dFdx( uv ) * 0.165, dFdy( uv ) * 0.165 ), b2 = tap( 3.0, uv.yx * 0.047 + 0.4, dFdx( uv.yx ) * 0.047, dFdy( uv.yx ) * 0.047 ); vec2 tq = normalize( gx.xz * dFdy( uv.x ) - gy.xz * dFdx( uv.x ) + 1e-6 );
      vec3 c = b.c.rgb * mix( vec3( 1.0 ), b2.c.rgb / 0.19, 0.55 ) * ( 0.9 + 0.25 * n2.r ) * vec3( 1.06, 1.0, 0.92 ); float roul = exp( -pow( ( u - 1.05 ) / 0.42, 2.0 ) ) * ( 1.0 - avion ) + avion * exp( -pow( ( u - 2.2 ) / 1.6, 2.0 ) ); c *= 1.0 - 0.18 * roul;
      float us = smoothstep( 0.30, 0.62, n2.a * 0.55 + b.c.a * 0.6 ), pe = 0.0; float aa = max( 0.02, fwidth( vR.x ) );
      if ( aire > 0.5 ) { vec2 g = abs( fract( uv / 7.5 + 0.5 ) - 0.5 ) * 7.5, h = floor( uv / 7.5 + 0.5 ); float jo = 1.0 - smoothstep( 0.03, 0.03 + max( fwidth( uv.x ), fwidth( uv.y ) ), min( g.x, g.y ) ), hh = fract( sin( dot( h, vec2( 12.98, 78.23 ) ) ) * 43758.5 ); c = mix( c * 1.35, vec3( 0.40, 0.36, 0.30 ) * ( 0.7 + 0.5 * b.c.a ), 0.6 ) * ( 0.86 + 0.24 * hh ); c *= 1.0 - 0.6 * jo; float ta = smoothstep( 0.66, 0.8, n2.b ); c *= 1.0 - 0.35 * ta; }
      else if ( avion < 0.5 ) { pe = ( 1.0 - smoothstep( 0.06, 0.06 + aa, u ) ) * step( fract( vR.y / 9.0 ), 0.36 ); c = mix( c, vec3( 0.52, 0.36, 0.09 ), pe * us * 0.85 ); float br = 1.0 - smoothstep( 0.06, 0.06 + aa, abs( u - ( l - 0.42 ) ) ); c = mix( c, vec3( 0.52, 0.50, 0.45 ), br * us * 0.7 ); }
      else { float d = vR.y, D = 236.0; pe = ( 1.0 - smoothstep( 0.30, 0.30 + aa, u ) ) * step( fract( d / 22.0 ), 0.55 ) * step( 34.0, d ) * step( d, D - 34.0 ); float s0 = step( 5.0, min( d, D - d ) ) * step( min( d, D - d ), 24.0 ); pe = max( pe, s0 * step( 0.5, fract( u / 2.3 + 0.1 ) ) * step( u, l - 1.4 ) * step( 0.7, u ) ); pe = max( pe, 1.0 - smoothstep( 0.24, 0.24 + aa, abs( u - ( l - 0.9 ) ) ) ); c = mix( c, vec3( 0.58, 0.56, 0.50 ), pe * us * 0.8 ); float go = smoothstep( 0.42, 0.7, texture2D( uNoise, vec2( vR.x * 0.09, d * 0.004 ) ).g ) * exp( -u * u * 0.05 ) * smoothstep( 90.0, 20.0, abs( min( d, D - d ) - 45.0 ) ); c *= 1.0 - 0.5 * go; }
      float voile = texture2D( uNoise, vec2( p.x * 0.055 + p.z * 0.012, p.z * 0.021 ) ).r, bord = smoothstep( l - 2.2, l + 0.1, u + ( n2.r - 0.5 ) * 2.8 + ( voile - 0.5 ) * 2.4 ), nappe = smoothstep( 0.60, 0.80, voile * 0.7 + n1.g * 0.4 ) * 0.9; float sa = clamp( max( bord, nappe ) + ( 0.5 - b.c.a ) * 0.5 * step( 0.05, max( bord, nappe ) ), 0.0, 1.0 ); sa = smoothstep( 0.25, 0.7, sa );
      c = mix( c, col * 0.92, 0.10 + 0.08 * n1.r ); col = mix( c, col, sa ); dn = mix( vec3( b.n.x, 0.0, b.n.z ) * 1.1, dn, sa ); rr = mix( 0.84 - 0.10 * roul, rr, sa ); cav = mix( 0.75 + 0.4 * b.c.a, cav, sa ); sChaud = ( 1.0 - sa ); N = normalize( mix( N, vec3( 0.0, 1.0, 0.0 ), 0.5 ) );
      if ( u > l - 0.25 && fract( n2.a * 7.0 + n2.r * 3.0 ) > ( l - u ) * 4.0 && sa < 0.5 ) discard; }
    #endif
    dn *= 1.0 - 0.5 * smoothstep( 80.0, 500.0, dist );
    sN = normalize( N + ( dn - N * dot( dn, N ) ) * 0.72 ); sRough = clamp( rr, 0.05, 1.0 ); sAO *= mix( 1.0, cav, 0.75 ); albedo = clamp( col, 0.0, 0.92 ); sChaud = max( sChaud, smoothstep( 0.985, 0.998, N.y ) * 0.75 );
  }
  /** Mirage inférieur : aux angles rasants et loin, le sol brûlant renvoie le ciel, par nappes qui frémissent. */
  float mirage() { vec3 v = vWp - cameraPosition; float d = length( v ), r = - v.y / d, f = texture2D( uNoise, vec2( vWp.x * 0.004 + uTime * 0.012, vWp.z * 0.004 - uTime * 0.017 ) ).r, g = texture2D( uNoise, vWp.xz * 0.016 + vec2( uTime * 0.06, -uTime * 0.045 ) ).g; return uMirage * sChaud * smoothstep( 80.0, 190.0, d ) * smoothstep( 0.021, 0.006, r + ( f - 0.5 ) * 0.012 + ( g - 0.5 ) * 0.008 ) * step( 0.0, r ); }`;

export async function matieres(ctx, { layers, textures, scans }) {
  const q = ctx.settings.quality, [c, n] = await empiler(ctx.renderer, q === 'low' ? 512 : 1024, Math.min(ctx.renderer.capabilities.getMaxAnisotropy(), { low: 2, medium: 4, high: 8, ultra: 16 }[q] ?? 8));
  const near = textures.load('assets/world/near-desert.webp', { repeat: false }), loin = textures.load('assets/world/far-desert.webp', { repeat: false }); await textures.ready();
  const V = { uAlb: layers.uA, uDet: layers.uB, uSolC: { value: c }, uSolN: { value: n }, uNoise: U.uNoise, uBancs: { value: texBancs() }, uNear: { value: near }, uLoin: { value: loin }, uMask: U.uMask, uMonde: U.uMonde, tMic: U.tMic, uNet: U.uNet, uTime: U.uTime, uHaut: U.uHaut, uMirage: { value: 0 }, uCiel: { value: new THREE.Color() }, uGroundTint: U.uGroundTint, uRockTint: U.uRockTint };
  const faire = (kind, opt = {}) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...opt }); m.defines = { STANDARD: '', ...({ terrain: { TERRAIN: '' }, paroi: { PAROI: '' }, route: { ROUTE: '' }, tas: { TERRAIN: '', TAS: '' }, trace: { TERRAIN: '', TRACE: '' }, bloc: { SCAN: '' } }[kind]), ...(q === 'low' ? { LOWQ: '' } : {}) }; m.name = 'desert:' + kind;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, V, kind === 'bloc' && { uScan: scans.uScan, uScanN: scans.uScanN });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;\n#ifdef SCAN\nvarying vec2 vScan;\n#endif\n#if defined( PAROI ) || defined( TAS )\nattribute float aO; varying float vO;\n#endif\n#if defined( ROUTE ) || defined( TRACE )\nattribute vec4 aR; varying vec4 vR;\n#endif`).replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wpT = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          wpT = instanceMatrix * wpT;
        #endif
        vWp = ( modelMatrix * wpT ).xyz;
        #ifdef SCAN
          vScan = uv;
        #endif
        #if defined( PAROI ) || defined( TAS )
          vO = aO;
        #endif
        #if defined( ROUTE ) || defined( TRACE )
          vR = aR;
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + PARS).replace('#include <map_fragment>', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = 1.0;')
        .replace('#include <normal_fragment_maps>', 'surface( diffuseColor.rgb ); roughnessFactor = sRough; normal = normalize( ( viewMatrix * vec4( sN, 0.0 ) ).xyz );')
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= sAO; reflectedLight.indirectSpecular *= sAO * sAO; reflectedLight.directDiffuse *= mix( 1.0, sAO, 0.25 );')
        .replace('#include <opaque_fragment>', 'if ( uMirage > 0.0 ) outgoingLight = mix( outgoingLight, uCiel, mirage() );\n #include <opaque_fragment>'); };
    m.customProgramCacheKey = () => 'desert-' + kind + (q === 'low' ? 'L' : ''); return m; };
  return { V, reserve: [c, n, V.uBancs.value, scans.uScan.value, scans.uScanN.value], terrain: faire('terrain'), paroi: faire('paroi'), bloc: faire('bloc'), tas: faire('tas'), trace: faire('trace', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), route: faire('route', { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }) };
}
