// Lac : reflet d'une cubemap prise au ras de l'eau à chaque époque, normales animées, Fresnel, berge transparente, glace en hiver.
import * as THREE from 'three';
import { U, GLSL_HEIGHT, fogU } from './shared.js';
import { LAKE, MAP } from './layout.js';

export function buildWater() {
  const cube = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const u = { ...fogU(), uTime: U.uTime, uNoise: U.uNoise, uHeight: U.uHeight, uMonde: U.uMonde, uSun: U.uSunDir, uSunCol: U.uSunCol, uWet: U.uWet, uFlash: U.uFlash, uWind: U.uWind, uCube: { value: cube.texture }, uDeep: { value: new THREE.Vector3() }, uRough: { value: 1 }, uIce: { value: 0 }, uAmb: { value: new THREE.Vector3() } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, fog: true, depthWrite: true,
    vertexShader: `varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: /* glsl */`
      varying vec3 vW; uniform sampler2D uNoise; uniform samplerCube uCube; uniform float uTime, uRough, uIce, uWet, uFlash; uniform vec3 uSun, uSunCol, uDeep, uAmb, uWind;
      #include <common>
      #include <fog_pars_fragment>
      ${GLSL_HEIGHT}
      vec2 wv( vec2 p, float s ) { vec2 e = vec2( 0.004, 0.0 ); float a = texture2D( uNoise, p ).r; return vec2( texture2D( uNoise, p + e.xy ).r - a, texture2D( uNoise, p + e.yx ).r - a ) * s; }
      void main() {
        vec3 V = cameraPosition - vW; float d = length( V ); V /= d; vec2 p = vW.xz, wd = normalize( uWind.xz );
        float t = uTime * 0.012; float dep = max( 0.0, - groundY( p ) ); if ( max( abs( p.x ), abs( p.y ) ) > 239.5 ) dep = 9.0;
        float gust = texture2D( uNoise, p * 0.006 - wd * t * 0.8 ).g;
        vec2 n = wv( p * 0.021 + wd * t, 1.5 ) + wv( p * 0.055 - wd.yx * t * 1.6, 1.2 ) + wv( p * 0.17 + wd * t * 4.0 + 0.3, 0.8 ) * ( 1.0 - smoothstep( 60.0, 200.0, d ) ) + wv( p * 0.45 - t * 6.0, 0.55 ) * ( 1.0 - smoothstep( 12.0, 60.0, d ) ) + ( wv( p * vec2( 1.1, 1.4 ) + wd * t * 14.0, 0.42 ) + wv( p.yx * 2.3 - wd * t * 19.0, 0.26 ) ) * ( 1.0 - smoothstep( 5.0, 30.0, d ) ); // clapot de près
        n *= uRough * ( 0.35 + 1.1 * gust ) * ( 1.0 - 0.65 * smoothstep( 40.0, 300.0, d ) );
        if ( uWet > 0.5 && d < 45.0 ) { vec2 q = p * 1.6; for ( int k = 0; k < 2; k++ ) { vec2 c = floor( q ), f = fract( q ) - 0.5; float h = fract( sin( dot( c, vec2( 12.99, 78.2 ) ) + float( k ) ) * 43758.5 ), ph = fract( uTime * 1.1 + h ), l = length( f ) - ph * 0.5; n += normalize( f + 1e-4 ) * sin( l * 45.0 ) * smoothstep( 0.1, 0.0, abs( l ) ) * ( 1.0 - ph ) * 0.16 * ( 1.0 - d / 45.0 ); q = q * 1.37 + 5.3; } }
        // glace : plaques claires séparées de chenaux d'eau noire
        float ice = 0.0; vec3 iceC = vec3( 0.0 );
        if ( uIce > 0.0 ) { float a = texture2D( uNoise, p * 0.0125 ).b * 0.6 + texture2D( uNoise, p * 0.031 + 0.2 ).b * 0.4 + texture2D( uNoise, p * 0.1 ).r * 0.12; float shoreI = smoothstep( 4.5, 0.5, dep );
          ice = uIce * smoothstep( 0.60, 0.565, a - shoreI * 0.35 ); float sn = texture2D( uNoise, p * 0.05 ).r, cr = smoothstep( 0.035, 0.0, abs( texture2D( uNoise, p * 0.09 + sn * 0.04 ).g - 0.5 ) );
          iceC = mix( vec3( 0.20, 0.31, 0.38 ), vec3( 0.80, 0.85, 0.90 ), smoothstep( 0.32, 0.62, sn + shoreI * 0.2 ) ); iceC = mix( iceC, vec3( 0.72, 0.82, 0.88 ), cr * 0.5 ); n = mix( n, wv( p * 0.21, 0.10 ), ice ); }
        vec3 N = normalize( vec3( - n.x, 1.0, - n.y ) ), R = reflect( - V, N ); R.y = abs( R.y );
        float ro = mix( 0.12 + 0.1 * uRough, 0.4, ice ), F = 0.02 + 0.98 * pow( 1.0 - max( dot( N, V ), 0.0 ), 5.0 ); F = min( F, 0.85 ); F = mix( F, F * 0.35, ice );
        vec3 refl = textureLod( uCube, R, ro * 6.0 + smoothstep( 80.0, 300.0, d ) ).rgb * ( 1.0 + uFlash * 3.0 );
        vec3 H = normalize( V + uSun ); float nh = max( dot( N, H ), 0.0 ), sp = pow( nh, mix( 420.0, 60.0, max( ice, smoothstep( 50.0, 300.0, d ) * 0.8 ) ) );
        float lit = max( uSun.y, 0.0 ); vec3 body = uDeep * ( uAmb + uSunCol * lit * 0.2 ); body = mix( body * 1.0 + vec3( 0.040, 0.046, 0.034 ) * ( uAmb + uSunCol * lit * 0.2 ), body, smoothstep( 0.0, 3.2, dep ) );
        body = mix( body, iceC * ( uAmb * 1.25 + uSunCol * lit * 0.32 ), ice );
        vec3 c = mix( body, refl, F ) + uSunCol * sp * mix( 1.6, 0.12, ice );
        float foam = smoothstep( 0.28, 0.0, dep + ( texture2D( uNoise, p * 0.4 + t * 3.0 ).r - 0.5 ) * 0.35 + 0.05 * sin( uTime * 1.2 + p.x * 0.6 ) ) * ( 1.0 - ice ); c = mix( c, ( uAmb + uSunCol * lit * 0.3 ) * 0.7, foam * 0.4 );
        gl_FragColor = vec4( c, max( smoothstep( 0.0, 0.75, dep ), max( ice * smoothstep( 0.0, 0.02, dep ), F * smoothstep( 0.0, 0.15, dep ) ) ) );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const g = new THREE.PlaneGeometry(LAKE.rx * 2 + 56, LAKE.rz * 2 + 34, 1, 1).rotateX(-Math.PI / 2).translate(LAKE.x, MAP.waterY, LAKE.z + 2);
  const mesh = new THREE.Mesh(g, mat); mesh.matrixAutoUpdate = false; mesh.renderOrder = 1; mesh.name = 'lac';
  return { mesh, cube, uniforms: u, set(L) { u.uDeep.value.fromArray(L.water.deep); u.uRough.value = L.water.rough; u.uIce.value = L.ice; } };
}
