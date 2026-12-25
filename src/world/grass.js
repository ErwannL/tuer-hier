// Herbe rase autour de la caméra : touffes instanciées qui « tournent » avec le joueur, posées et filtrées dans le shader.
import * as THREE from 'three';
import { U, GLSL_HEIGHT, rng } from './shared.js';

export function buildGrass(ctx) {
  const MAX = 15000, L = 46, blades = 6, r = rng(31), P = [], N = [], A = [], I = [];
  for (let b = 0; b < blades; b++) {
    const a = r() * 6.28, d = r() * 0.13, x = Math.cos(a) * d, z = Math.sin(a) * d, f = r() * 6.28, h = 0.55 + r() * 0.45, w = 0.008 + r() * 0.007, lean = 0.12 + r() * 0.42, dx = Math.cos(f), dz = Math.sin(f), o = P.length / 3;
    for (const [t, k] of [[0, 1], [0.45, 0.85], [1, 0]]) for (const s of k ? [-1, 1] : [0]) { P.push(x - dz * w * s * k + dx * lean * t * t, h * t, z + dx * w * s * k + dz * lean * t * t); N.push(dx * 0.25, 1, dz * 0.25); A.push(t, r()); }
    I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I);
  const ip = new Float32Array(MAX * 4); for (let i = 0; i < MAX; i++) ip.set([r() * L, r() * L, r() * 6.283, r()], i * 4); g.setAttribute('iP', new THREE.InstancedBufferAttribute(ip, 4)); g.instanceCount = MAX;
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uHeight: U.uHeight, uMask: U.uMask, uNoise: U.uNoise, uCam: U.uCam, uTime: U.uTime, uWind: U.uWind, uSnow: U.uSnow, uWet: U.uWet, uGrassTint: U.uGrassTint });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 iP; attribute vec2 aT; uniform sampler2D uMask, uNoise; uniform vec3 uCam, uWind; uniform float uTime, uSnow; varying vec3 vC;\n${GLSL_HEIGHT}`)
      .replace('#include <begin_vertex>', `
        vec2 c = iP.xy + ${L.toFixed(1)} * floor( ( uCam.xz - iP.xy ) / ${L.toFixed(1)} + 0.5 ); float dst = distance( c, uCam.xz );
        vec4 mk = texture2D( uMask, ( c / 1.5 + 160.5 ) / 321.0 ), n1 = texture2D( uNoise, c * 0.043 ), n2 = texture2D( uNoise, c * 0.0071 );
        float dens = mk.a * ( 1.0 - step( 238.0, max( abs( c.x ), abs( c.y ) ) ) ) * smoothstep( 0.15, 0.5, n1.g * 0.7 + n2.g * 0.45 ), sc = ( iP.w < dens ? 1.0 : 0.0 ) * ( 1.0 - smoothstep( ${(L * 0.36).toFixed(1)}, ${(L * 0.49).toFixed(1)}, dst ) );
        float hgt = ( 0.16 + 0.34 * n2.g * iP.w + 0.22 * fract( iP.w * 17.0 ) ) * sc * ( 1.0 - 0.45 * uSnow ), cr = cos( iP.z ), sr = sin( iP.z );
        vec3 transformed = vec3( position.x * cr - position.z * sr, position.y, position.x * sr + position.z * cr ); float wd = 1.0 + smoothstep( 4.0, 20.0, dst ) * 1.6;
        transformed *= vec3( min( 1.0, sc * 3.0 ) * ( 0.7 + hgt ) * wd, hgt, min( 1.0, sc * 3.0 ) * ( 0.7 + hgt ) * wd );
        float gu = texture2D( uNoise, c * 0.02 - uWind.xz * uTime * 0.012 ).r; transformed.xz += uWind.xz * aT.x * aT.x * hgt * ( 0.02 + 0.13 * gu ) + aT.x * aT.x * 0.02 * sin( uTime * 5.0 + iP.w * 40.0 ) * gu * hgt * 3.0;
        transformed += vec3( c.x, sc > 0.0 ? groundY( c ) - 0.02 : -999.0, c.y );
        vC = mix( vec3( 0.03, 0.045, 0.015 ), mix( vec3( 0.13, 0.17, 0.05 ), vec3( 0.30, 0.26, 0.12 ), smoothstep( 0.45, 0.95, fract( iP.w * 7.0 ) * 0.6 + n1.r * 0.6 ) ), aT.x ) * ( 0.75 + 0.5 * aT.y );`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; uniform float uSnow, uWet; uniform vec3 uGrassTint;').replace('#include <map_fragment>', 'diffuseColor.rgb = mix( vC * uGrassTint, vec3( 0.75, 0.79, 0.84 ), uSnow * 0.55 ) * ( 1.0 - 0.3 * uWet );')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ), nonPerturbedNormal = normal;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( 0.85, 0.5, uWet );'); };
  m.customProgramCacheKey = () => 'th-herbe';
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.name = 'herbe';
  return { mesh, setQuality(q) { g.instanceCount = { low: 0, medium: 6000, high: 9500, ultra: MAX }[q] ?? 9500; mesh.visible = g.instanceCount > 0; } };
}
