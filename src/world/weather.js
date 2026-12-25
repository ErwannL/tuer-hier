// Météo : particules autour de la caméra (pluie, neige, cendre et braises, poussière), éclaboussures, bancs de brume, foudre.
// Une carte de hauteur vue de dessus (niveau) empêche la pluie de traverser les toits.
import * as THREE from 'three';
import { U, GLSL_HEIGHT, fogU, rng } from './shared.js';
import { terrainHeight } from './heightmap.js';

const KIND = { //  type, nombre, boîte (m), hauteur, vitesse de chute, taille, couleur, dérive
  rain: { t: 0, n: 9000, box: 34, h: 20, fall: 21, size: 0.0075, len: 0.7, col: [0.62, 0.74, 0.9], a: 0.3, drift: 0.02 },
  snow: { t: 1, n: 9000, box: 44, h: 22, fall: 1.7, size: 0.026, len: 0, col: [0.95, 0.97, 1.0], a: 0.95, drift: 0.55 },
  ash: { t: 2, n: 3400, box: 44, h: 22, fall: 0.55, size: 0.024, len: 0, col: [0.20, 0.17, 0.16], a: 0.8, drift: 0.9 },
  dust: { t: 3, n: 1500, box: 26, h: 12, fall: 0.03, size: 0.007, len: 0, col: [1.0, 0.86, 0.6], a: 0.55, drift: 0.7 },
};

export function buildWeather(ctx, env) {
  const group = new THREE.Group(); group.name = 'meteo'; const r = rng(77), MAX = 9000;
  // --- hauteur des toits
  const RS = 80, roof = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), rc = new THREE.OrthographicCamera(-RS / 2, RS / 2, RS / 2, -RS / 2, 1, 260), roofC = { value: new THREE.Vector4(0, 0, RS, 0) };
  const rm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `varying float vY; void main() { vec4 w = vec4( position, 1.0 );\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n w = modelMatrix * w; vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: 'varying float vY; void main() { gl_FragColor = vec4( vY, 0.0, 0.0, 1.0 ); }' });
  rc.rotation.x = -Math.PI / 2; const roofAt = new THREE.Vector3(1e9, 0, 0), cc = new THREE.Color();
  function updateRoof(force) {
    const lv = ctx.level?.group, cam = ctx.camera.position; if (!lv || (!force && Math.hypot(cam.x - roofAt.x, cam.z - roofAt.z) < 14)) return; roofAt.copy(cam);
    const R = ctx.renderer, old = R.getRenderTarget(), ca = R.getClearAlpha(), sh = R.shadowMap.autoUpdate; R.getClearColor(cc);
    rc.position.set(cam.x, 200, cam.z); rc.updateMatrixWorld(); roofC.value.set(cam.x, cam.z, RS, 1);
    lv.updateWorldMatrix(true, true); const holder = roofScene; holder.overrideMaterial = rm; R.shadowMap.autoUpdate = false; R.setRenderTarget(roof); R.setClearColor(0x000000, 1); R.clear();
    // rendu du groupe sans le détacher : three accepte un Object3D comme racine de scène
    holder.children[0] = lv; const mw = holder.matrixWorldAutoUpdate; holder.matrixWorldAutoUpdate = false; R.render(holder, rc); holder.children.length = 0; holder.matrixWorldAutoUpdate = mw;
    R.setRenderTarget(old); R.setClearColor(cc, ca); R.shadowMap.autoUpdate = sh;
  }
  const roofScene = new THREE.Scene();
  const GR = `uniform sampler2D uRoof; uniform vec4 uRoofC; float roofY( vec2 p ) { vec2 q = ( p - uRoofC.xy ) / uRoofC.z; if ( uRoofC.w < 0.5 || max( abs( q.x ), abs( q.y ) ) > 0.49 ) return -99.0; float y = texture2D( uRoof, vec2( q.x + 0.5, 0.5 - q.y ) ).r; return y == 0.0 ? -99.0 : y; }`;
  const base = { ...fogU(), uTime: U.uTime, uCam: U.uCam, uWind: U.uWind, uHeight: U.uHeight, uFlash: U.uFlash, uRoof: { value: roof.texture }, uRoofC: roofC, uAmb: { value: new THREE.Vector3(1, 1, 1) } };

  // --- particules
  const quad = new THREE.InstancedBufferGeometry(); quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
  const seeds = new Float32Array(MAX * 4).map(() => r()); quad.setAttribute('iS', new THREE.InstancedBufferAttribute(seeds, 4));
  const pu = { ...base, uT: { value: 0 }, uBox: { value: new THREE.Vector2() }, uFall: { value: 0 }, uSize: { value: 0 }, uLen: { value: 0 }, uDrift: { value: 0 }, uCol: { value: new THREE.Vector4() }, uOff: { value: new THREE.Vector3() } };
  const pm = new THREE.ShaderMaterial({ uniforms: pu, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: true,
    vertexShader: /* glsl */`attribute vec4 iS; uniform vec3 uCam, uWind, uOff; uniform vec2 uBox; uniform float uTime, uT, uFall, uSize, uLen, uDrift; varying vec2 vU; varying float vA, vE;\n${GR}\n${GLSL_HEIGHT}\n#include <fog_pars_vertex>
      void main() { vU = position.xy; vec3 B = vec3( uBox.x, uBox.y, uBox.x ); float sp = 0.75 + 0.5 * iS.w;
        vec3 p = iS.xyz * B + uOff * vec3( 1.0, sp, 1.0 ); p += uDrift * vec3( sin( uTime * ( 0.6 + iS.x ) + iS.y * 40.0 ), 0.35 * sin( uTime * 0.9 + iS.z * 30.0 ), cos( uTime * ( 0.5 + iS.z ) + iS.x * 50.0 ) );
        vec3 c = uCam + vec3( 0.0, uBox.y * 0.12, 0.0 ); p = mod( p - c + B * 0.5, B ) - B * 0.5 + c;
        vec3 dc = p - cameraPosition; float d = length( dc ); vA = smoothstep( uBox.x * 0.5, uBox.x * 0.34, d ) * smoothstep( 0.25, 1.4, d ); vE = step( 0.93, iS.w ) * step( 1.5, uT ) * step( uT, 2.5 );
        float rf = roofY( p.xz ); if ( p.y < rf || p.y < groundY( p.xz ) - 0.1 ) vA = 0.0;
        vec4 mvPosition;
        if ( uT < 0.5 ) { vec3 v = normalize( vec3( uWind.x, - uFall * sp, uWind.z ) ), s = normalize( cross( v, dc ) ); p += v * position.y * uLen * 0.5 * sp + s * position.x * uSize * ( 0.6 + d * 0.075 ); mvPosition = viewMatrix * vec4( p, 1.0 ); }
        else { mvPosition = viewMatrix * vec4( p, 1.0 ); float an = iS.x * 6.28 + uTime * ( iS.y - 0.5 ) * 4.0; vec2 q = position.xy * vec2( 1.0, uT > 1.5 && uT < 2.5 ? 0.35 + 0.65 * abs( sin( uTime * 2.0 + iS.z * 9.0 ) ) : 1.0 ); q = mat2( cos( an ), sin( an ), - sin( an ), cos( an ) ) * q; mvPosition.xy += q * uSize * ( 0.55 + iS.y * 0.9 ) * ( 1.0 + d * 0.06 ) * mix( 1.0, 0.55, vE ); }
        if ( vA <= 0.0 ) mvPosition = vec4( 0.0, 0.0, 9.0, 1.0 );
        gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: /* glsl */`varying vec2 vU; varying float vA, vE; uniform vec4 uCol; uniform vec3 uAmb; uniform float uT, uFlash, uTime;\n#include <common>\n#include <fog_pars_fragment>
      void main() { float a; if ( uT < 0.5 ) a = ( 1.0 - vU.x * vU.x ) * smoothstep( 1.0, 0.2, abs( vU.y ) ); else a = smoothstep( 1.0, uT > 1.5 && uT < 2.5 ? 0.55 : 0.05, length( vU ) );
        vec3 c = uCol.rgb * uAmb * ( 1.0 + uFlash * 4.0 ); c = mix( c, vec3( 9.0, 2.1, 0.35 ) * ( 0.6 + 0.4 * sin( uTime * 9.0 + vA * 50.0 ) ), vE );
        gl_FragColor = vec4( c, a * vA * uCol.a );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` });
  const parts = new THREE.Mesh(quad, pm); parts.frustumCulled = false; parts.renderOrder = 6; parts.matrixAutoUpdate = false; group.add(parts);

  // --- éclaboussures au sol et sur les toits
  const sq = new THREE.InstancedBufferGeometry(); sq.setAttribute('position', quad.attributes.position); sq.setIndex([0, 1, 2, 0, 2, 3]); sq.setAttribute('iS', new THREE.InstancedBufferAttribute(seeds.slice(0, 1400 * 4), 4)); sq.instanceCount = 1400;
  const sm = new THREE.ShaderMaterial({ uniforms: base, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: true,
    vertexShader: `attribute vec4 iS; uniform vec3 uCam; uniform float uTime; varying vec2 vU; varying float vP, vA;\n${GR}\n${GLSL_HEIGHT}\n#include <fog_pars_vertex>
      void main() { vU = position.xy; float t = uTime * ( 2.2 + iS.w ) + iS.z * 7.0, n = floor( t ); vP = fract( t ); vec2 q = fract( iS.xy + vec2( n * 0.6180339, n * 0.7548776 ) ) * 22.0; q = mod( q - uCam.xz + 11.0, 22.0 ) - 11.0 + uCam.xz;
        float y = max( max( groundY( q ), roofY( q ) ), max( abs( q.x ), abs( q.y - 225.0 ) * 2.4 ) < 128.0 ? 0.0 : -99.0 ); vec3 p = vec3( q.x, y + 0.012, q.y ); float d = distance( p, cameraPosition ); vA = smoothstep( 11.0, 5.0, d ) * smoothstep( 0.4, 1.2, d ); float s = 0.018 + 0.05 * vP;
        vec3 rt = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] ); if ( iS.w > 0.5 ) p += vec3( position.x, 0.0, position.y ) * s * 1.2; else p += rt * position.x * s * 0.8 + vec3( 0.0, ( position.y + 1.0 ) * s * 0.75, 0.0 );
        vP = iS.w > 0.5 ? vP : vP + 2.0; vec4 mvPosition = viewMatrix * vec4( p, 1.0 ); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `varying vec2 vU; varying float vP, vA; uniform vec3 uAmb; uniform float uFlash;\n#include <common>\n#include <fog_pars_fragment>\nvoid main() { float a; if ( vP < 1.5 ) { float l = length( vU ); a = smoothstep( 0.28, 0.0, abs( l - 0.72 ) ) * ( 1.0 - vP ); } else { float t = vP - 2.0; vec2 q = vec2( abs( vU.x ), vU.y * 0.5 + 0.5 ); float arc = abs( q.y - ( 0.9 - t * 0.5 ) * ( 1.0 - ( q.x - 0.55 ) * ( q.x - 0.55 ) * 3.2 ) ); a = smoothstep( 0.22, 0.0, arc ) * ( 1.0 - t ) * step( q.x, 0.98 ); }
      gl_FragColor = vec4( vec3( 0.7, 0.82, 0.95 ) * uAmb * ( 1.0 + uFlash * 4.0 ), a * vA * 0.5 );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` });
  const splash = new THREE.Mesh(sq, sm); splash.frustumCulled = false; splash.renderOrder = 5; splash.matrixAutoUpdate = false; group.add(splash);

  // --- bancs de brume posés dans les creux (disparaissent en douceur contre le sol et près de l'œil)
  const spots = []; for (let i = 0; i < 4000 && spots.length < 70; i++) { const x = r() * 440 - 220, z = r() * 460 - 220, y = terrainHeight(x, z); if (y > 24 + r() * 14) continue; if (Math.hypot(x, z) < 54) continue; spots.push([x, Math.max(0, y) + 1.5 + r() * 4, z, 16 + r() * 26]); }
  const mg = new THREE.InstancedBufferGeometry(); mg.setAttribute('position', quad.attributes.position); mg.setIndex([0, 1, 2, 0, 2, 3]); mg.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(spots.flat()), 4)); mg.instanceCount = spots.length;
  const mu = { ...base, uNoise: U.uNoise, uMist: { value: 0 }, uMCol: { value: new THREE.Vector3() }, uSun: U.uSunDir, uMGlow: { value: new THREE.Vector3() } };
  const mm = new THREE.ShaderMaterial({ uniforms: mu, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 iP; uniform vec3 uCam, uWind; uniform float uTime; varying vec2 vU; varying vec3 vW; varying float vS;
      void main() { vU = position.xy; vec3 c = iP.xyz + vec3( uWind.x, 0.0, uWind.z ) * 4.0 * sin( uTime * 0.02 + iP.x ); vec3 f = normalize( vec3( cameraPosition.x - c.x, 0.0, cameraPosition.z - c.z ) ), s = vec3( f.z, 0.0, - f.x ); vS = iP.x * 0.13 + iP.z * 0.07; vW = c + s * position.x * iP.w + vec3( 0.0, position.y * iP.w * 0.26, 0.0 ); gl_Position = projectionMatrix * viewMatrix * vec4( vW, 1.0 ); }`,
    fragmentShader: `varying vec2 vU; varying vec3 vW; varying float vS; uniform sampler2D uNoise; uniform vec3 uMCol, uMGlow, uSun; uniform float uTime, uMist, uFlash;\n${GLSL_HEIGHT}
      void main() { float d = distance( vW, cameraPosition ), g = vW.y - groundY( vW.xz ); vec2 q = vU * vec2( 0.16, 0.05 ) + vS; float n = texture2D( uNoise, q + uTime * 0.003 ).r * 0.65 + texture2D( uNoise, q * 3.1 - uTime * 0.005 ).g * 0.35;
        float a = smoothstep( 1.0, 0.1, length( vU ) ) * smoothstep( 0.36, 0.78, n ) * smoothstep( 0.0, 3.5, g ) * smoothstep( 9.0, 34.0, d ) * ( 1.0 - smoothstep( 260.0, 420.0, d ) ); a *= 1.0 - smoothstep( 0.18, 0.5, abs( normalize( vW - cameraPosition ).y ) ); if ( a < 0.004 ) discard;
        float s = max( dot( normalize( vW - cameraPosition ), uSun ), 0.0 ); gl_FragColor = vec4( uMCol + uMGlow * ( 0.3 * s * s * s + 0.7 * pow( s, 20.0 ) ) + uFlash * 0.05, a * uMist );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const mist = new THREE.Mesh(mg, mm); mist.frustumCulled = false; mist.renderOrder = 4; mist.matrixAutoUpdate = false; group.add(mist);

  // --- foudre : ruban ramifié, reconstruit à chaque impact dans un tampon fixe
  const BN = 220, bp = new Float32Array(BN * 12), ba = new Float32Array(BN * 4), bi = []; for (let i = 0; i < BN; i++) bi.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3).setUsage(THREE.DynamicDrawUsage)); bg.setAttribute('aE', new THREE.BufferAttribute(ba, 1).setUsage(THREE.DynamicDrawUsage)); bg.setIndex(bi);
  const bm = new THREE.ShaderMaterial({ uniforms: { uI: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'attribute float aE; varying float vE; void main() { vE = aE; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: 'varying float vE; uniform float uI; void main() { float c = 1.0 - abs( vE ); gl_FragColor = vec4( mix( vec3( 0.35, 0.5, 1.0 ), vec3( 1.0 ), c * c ) * uI * ( c * c * c * c * 22.0 + c * 0.35 ), 1.0 ); }' });
  const bolt = new THREE.Mesh(bg, bm); bolt.frustumCulled = false; bolt.visible = false; bolt.renderOrder = 3; bolt.matrixAutoUpdate = false; group.add(bolt);
  let seg = 0;
  function line(x, y, z, dx, dy, dz, n, w, sx, sz, branch) {
    for (let i = 0; i < n && seg < BN; i++) {
      const jx = (Math.random() - 0.5) * 26 * (branch ? 0.7 : 1), jy = (Math.random() - 0.5) * 8, jz = (Math.random() - 0.5) * 26, X = x + dx + jx, Y = y + dy + jy, Z = z + dz + jz, k = seg * 12, W = w * (1 - i / n * 0.5);
      bp[k] = x - sx * W; bp[k + 1] = y; bp[k + 2] = z - sz * W; bp[k + 3] = x + sx * W; bp[k + 4] = y; bp[k + 5] = z + sz * W; bp[k + 6] = X - sx * W; bp[k + 7] = Y; bp[k + 8] = Z - sz * W; bp[k + 9] = X + sx * W; bp[k + 10] = Y; bp[k + 11] = Z + sz * W;
      const e = seg * 4; ba[e] = -1; ba[e + 1] = 1; ba[e + 2] = -1; ba[e + 3] = 1; seg++;
      if (branch < 2 && Math.random() < 0.2) line(X, Y, Z, dx + (Math.random() - 0.5) * 34, dy * 0.75, dz + (Math.random() - 0.5) * 34, 4 + Math.random() * 7 | 0, W * 0.45, sx, sz, branch + 1);
      x = X; y = Y; z = Z;
    }
  }
  let kind = null;
  return {
    group, mist, updateRoof, roof,
    set(L, amb) { const K = KIND[L.weather.kind]; kind = K; const q = { low: 0.35, medium: 0.65, high: 1, ultra: 1 }[ctx.settings.quality] ?? 1; quad.instanceCount = Math.round(K.n * L.weather.count * q); pu.uT.value = K.t; pm.blending = K.t === 0 ? THREE.AdditiveBlending : THREE.NormalBlending; pu.uBox.value.set(K.box, K.h); pu.uFall.value = K.fall; pu.uSize.value = K.size; pu.uLen.value = K.len; pu.uDrift.value = K.drift; pu.uCol.value.set(...K.col, K.a); base.uAmb.value.fromArray(amb); if (K.t === 0) base.uAmb.value.addScalar(0.16);
      splash.visible = K.t === 0 && q > 0.4; mu.uMist.value = L.mist; mist.visible = L.mist > 0; mu.uMCol.value.fromArray(L.fog.color).multiplyScalar(1.35); mu.uMGlow.value.fromArray(L.fog.glowColor).multiplyScalar(L.fog.glow); roofAt.x = 1e9; },
    strike(cam, dir, far) { seg = 0; const x = cam.x + dir.x * far, z = cam.z + dir.z * far, w = far * 0.0055; line(x, 430, z, (Math.random() - 0.5) * 14, -21, (Math.random() - 0.5) * 14, 22, w, -dir.z, dir.x, 0); ba.fill(2, seg * 4); bp.fill(0, seg * 12); bg.attributes.position.needsUpdate = bg.attributes.aE.needsUpdate = true; bg.setDrawRange(0, seg * 6); bolt.visible = true; },
    boltLevel(v) { bm.uniforms.uI.value = v; if (v <= 0.01) bolt.visible = false; },
    update(dt) { if (kind) { const o = pu.uOff.value, w = U.uWind.value, k = kind.t === 0 ? 1 : 0.6; o.x += w.x * dt * k; o.z += w.z * dt * k; o.y -= kind.fall * dt; } updateRoof(false); },
  };
}
