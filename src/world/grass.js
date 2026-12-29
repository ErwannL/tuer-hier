// Herbe rase autour de la caméra : touffes instanciées qui « tournent » avec le joueur, posées et filtrées dans le shader.
import * as THREE from 'three';
import { U, GLSL_HEIGHT, rng } from './shared.js';

/** T : { uHeight } du site (relief où pousse l'herbe). */
export function buildGrass(ctx, mask, T = U) {
  const MAX = 38000, L = 46, LARGE = 321, blades = 11, r = rng(31), P = [], N = [], A = [], I = [], J = [];
  for (let b = 0; b < blades; b++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 0.24, x = Math.cos(a) * d, z = Math.sin(a) * d, f = r() * 6.28, h = 0.35 + r() * 0.65, w = 0.006 + r() * 0.005, lean = 0.12 + r() * 0.55, dx = Math.cos(f), dz = Math.sin(f), o = P.length / 3;
    for (const [t, k] of [[0, 0.8], [0.34, 1], [0.7, 0.66], [1, 0]]) for (const s of k ? [-1, 1] : [0]) { P.push(x - dz * w * s * k + dx * lean * t * t, h * t * (1 - 0.32 * lean * t * t), z + dx * w * s * k + dz * lean * t * t); N.push(dx * 0.25 - dz * s * 0.5, 1, dz * 0.25 + dx * s * 0.5); A.push(t, r()); }
    I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4, o + 3, o + 5, o + 4, o + 4, o + 5, o + 6); if (b < 8) J.push(o, o + 1, o + 4, o + 1, o + 5, o + 4, o + 4, o + 5, o + 6);
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I);
  const tout = new Float32Array(MAX * 4), ia = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage), ip = ia.array; for (let i = 0; i < MAX; i++) tout.set([r() * L, r() * L, r() * 6.283, r()], i * 4); g.setAttribute('iP', ia); g.instanceCount = 0;
  // au-delà de 8 m, huit brins à trois triangles au lieu de onze à cinq
  const gl = new THREE.InstancedBufferGeometry(); for (const a of ['position', 'normal', 'aT']) gl.setAttribute(a, g.attributes[a]); gl.setIndex(J); const la = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage), lp = la.array; gl.setAttribute('iP', la); gl.instanceCount = 0; const R = { value: L * 0.49 };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uHeight: U.uHeight, uMonde: U.uMonde, uMask: U.uMask, uNoise: U.uNoise, uCam: U.uCam, uTime: U.uTime, uWind: U.uWind, uSnow: U.uSnow, uWet: U.uWet, uGrassTint: U.uGrassTint, uSunDir: U.uSunDir, uRay: R });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 iP; attribute vec2 aT; uniform sampler2D uMask, uNoise; uniform vec3 uCam, uWind; uniform float uTime, uSnow, uRay; varying vec3 vC, vVue; varying float vHt, vRa;\n${GLSL_HEIGHT}`)
      .replace('#include <begin_vertex>', `
        vec2 c = iP.xy + ${L.toFixed(1)} * floor( ( uCam.xz - iP.xy ) / ${L.toFixed(1)} + 0.5 ); float dst = distance( c, uCam.xz );
        vec4 mk = texture2D( uMask, ( c / uMonde.y + 160.5 ) / 321.0 ), n1 = texture2D( uNoise, c * 0.043 ), n2 = texture2D( uNoise, c * 0.0071 );
        float dens = mk.a * ( 1.0 - step( 238.0, max( abs( c.x ), abs( c.y ) ) ) ) * smoothstep( 0.15, 0.5, n1.g * 0.7 + n2.g * 0.45 ), sc = ( iP.w < dens ? 1.0 : 0.0 ) * ( 1.0 - smoothstep( uRay * 0.7, uRay, dst ) );
        float hgt = ( 0.16 + 0.34 * n2.g * iP.w + 0.22 * fract( iP.w * 17.0 ) ) * sc * ( 1.0 - 0.45 * uSnow ) * mix( 0.42, 1.0, smoothstep( 0.1, 0.65, dens ) ), cr = cos( iP.z ), sr = sin( iP.z );
        vec3 transformed = vec3( position.x * cr - position.z * sr, position.y, position.x * sr + position.z * cr ); float wd = 1.0 + smoothstep( 4.0, 20.0, dst ) * 1.6; hgt *= mix( 0.62, 1.0, smoothstep( 0.6, 3.2, dst ) ); // sous le regard, la touffe reste rase
        transformed *= vec3( min( 1.0, sc * 3.0 ) * ( 0.7 + hgt ) * wd, hgt, min( 1.0, sc * 3.0 ) * ( 0.7 + hgt ) * wd );
        float gu = texture2D( uNoise, c * 0.02 - uWind.xz * uTime * 0.012 ).r; transformed.xz += uWind.xz * aT.x * aT.x * hgt * ( 0.02 + 0.13 * gu ) + aT.x * aT.x * 0.02 * sin( uTime * 5.0 + iP.w * 40.0 ) * gu * hgt * 3.0;
        { float ra = smoothstep( 0.42, 0.72, gu ); transformed.xz += uWind.xz * aT.x * aT.x * hgt * 0.05 * ra; transformed.y *= 1.0 - 0.10 * ra * aT.x; vRa = ra * min( 1.0, length( uWind.xz ) * 0.3 ); } vHt = aT.x; transformed += vec3( c.x, sc > 0.0 ? groundY( c ) - 0.02 : -999.0, c.y );
        vC = mix( vec3( 0.03, 0.045, 0.015 ), mix( vec3( 0.115, 0.132, 0.046 ), vec3( 0.21, 0.19, 0.092 ), smoothstep( 0.45, 0.95, fract( iP.w * 7.0 ) * 0.6 + n1.r * 0.6 ) ), aT.x ) * ( 0.75 + 0.5 * aT.y ); vVue = transformed - uCam;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC, vVue; varying float vHt, vRa; uniform float uSnow, uWet; uniform vec3 uGrassTint, uSunDir;').replace('#include <map_fragment>', 'diffuseColor.rgb = mix( vC * uGrassTint, vec3( 0.75, 0.79, 0.84 ), uSnow * 0.55 ) * ( 1.0 - 0.3 * uWet ) * ( 1.0 + 0.45 * vRa * vHt );')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ), nonPerturbedNormal = normal;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( 0.85, 0.5, uWet );')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { float c = max( dot( normalize( vVue ), uSunDir ), 0.0 ), l = ( 0.35 + 3.2 * c * c * c ) * vHt * ( 1.0 - 0.7 * uSnow ), pied = mix( 0.42, 1.0, vHt ); // la lame laisse passer le soleil : vert jaune à contre-jour, pied dans l'ombre
          reflectedLight.directDiffuse *= pied * ( 1.0 + l * vec3( 1.15, 1.0, 0.25 ) ); reflectedLight.indirectDiffuse *= pied; reflectedLight.directSpecular *= 0.35; reflectedLight.indirectSpecular *= 0.35 * vHt; }`); };
  m.customProgramCacheKey = () => 'th-herbe';
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.name = 'herbe'; const loin = new THREE.Mesh(gl, m); loin.frustumCulled = false; loin.receiveShadow = true; loin.matrixAutoUpdate = false; mesh.add(loin);
  // Tri par image : ni touffe hors champ, ni touffe là où rien ne pousse (dalles, sentiers, bâtiments).
  let nb = MAX;
  function couper(vue) {
    if (!nb) return; const cx = vue.x, cz = vue.z, r2 = R.value * R.value; let n = 0, l = 0;
    for (let i = 0; i < nb; i++) {
      const k = i * 4, x = tout[k] + L * Math.floor((cx - tout[k]) / L + 0.5), z = tout[k + 1] + L * Math.floor((cz - tout[k + 1]) / L + 0.5), dx = x - cx, dz = z - cz; if (dx * dx + dz * dz > r2) continue;
      const u = (x + 240) / 1.5, v = (z + 240) / 1.5; if (u < 0 || v < 0 || u >= LARGE - 1 || v >= LARGE - 1) continue; const a = ((v | 0) * LARGE + (u | 0)) * 4 + 3, w = tout[k + 3] * 255; if (mask[a] <= w && mask[a + 4] <= w && mask[a + LARGE * 4] <= w && mask[a + LARGE * 4 + 4] <= w) continue;
      const y = solY(u | 0, v | 0); if (!vue.test(x, y + 0.3, z, 1.2)) continue; const pres = dx * dx + dz * dz < 64, t = pres ? ip : lp, o = (pres ? n++ : l++) * 4; t[o] = tout[k]; t[o + 1] = tout[k + 1]; t[o + 2] = tout[k + 2]; t[o + 3] = tout[k + 3];
    }
    g.instanceCount = n; gl.instanceCount = l; loin.visible = l > 0; mesh.visible = n + l > 0; if (l) { la.clearUpdateRanges(); la.addUpdateRange(0, l * 4); la.needsUpdate = true; } if (n) { ia.clearUpdateRanges(); ia.addUpdateRange(0, n * 4); ia.needsUpdate = true; }
  }
  const solY = (i, j) => T.uHeight.value.image.data[j * LARGE + i];
  return { mesh, couper, setQuality(q) { [nb, R.value] = { low: [3500, 13], medium: [8000, 18], high: [27000, 22.5], ultra: [MAX, 22.5] }[q] ?? [27000, 22.5]; mesh.visible = false; } };
}
