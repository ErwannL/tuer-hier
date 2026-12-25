// Forêt de sapins : 3 variantes (élancé, ample, dégarni), deux niveaux de maillage puis imposteurs calculés au chargement.
import { occupied } from '../level/footprint.js';
import * as THREE from 'three';
import { Scatter } from './scatter.js';
import { U, rng, smooth } from './shared.js';
import { noise2, pathDistance, anyPadDistance, padDistance, edgeDistance } from './heightmap.js';
import { PADS, SPAWNS } from './layout.js';

const TREE_H = 17, BANDS = [[0.145, 0.135], [0.43, 0.132], [0.70, 0.115], [0.918, 0.075]], BAKE_W = 9.6, BAKE_H = 19.2;
const VARIANTS = [ // R : rayon des branches basses, base : début du houppier, gap : rameaux manquants
  { seed: 5, R: 2.9, base: 0.07, whorls: 30, per: 6, gap: 0.05, bands: [0, 1], pow: 0.8 },
  { seed: 19, R: 4.1, base: 0.04, whorls: 27, per: 7, gap: 0.05, bands: [0, 1, 2], pow: 0.92 },
  { seed: 37, R: 2.5, base: 0.2, whorls: 25, per: 5, gap: 0.3, bands: [2, 3, 3], pow: 0.66 },
];

/** lod 0 : complet ; 1 : branches regroupées, tronc intégré. */
function firGeometry(v, lod) {
  const r = rng(v.seed), P = [], N = [], T = [], A = [], I = [];
  const vert = (x, y, z, nx, ny, nz, u, w, t, h) => { const l = Math.hypot(nx, ny, nz) || 1; P.push(x, y, z); N.push(nx / l, ny / l, nz / l); T.push(u, w); A.push(t, h); return P.length / 3 - 1; };
  const whorls = lod ? Math.round(v.whorls * (lod > 1 ? 0.45 : 0.62)) : v.whorls, per = lod ? v.per - lod : v.per, segs = lod ? 1 : 2, fat = lod > 1 ? 1.7 : lod ? 1.3 : 1;
  for (let w = 0; w < whorls; w++) {
    const f = w / (whorls - 1), h = v.base + (0.985 - v.base) * Math.pow(f, 0.9), a0 = r() * 6.28;
    for (let b = 0; b < per; b++) {
      if (r() < v.gap * (1 - f)) continue;
      const a = a0 + (b + (r() - 0.5) * 0.7) / per * 6.283, L = Math.max(0.32, v.R * Math.pow(1 - f, v.pow) * (0.78 + r() * 0.36) * (f < 0.1 ? 0.75 + f * 2.5 : 1));
      const cx = Math.cos(a), cz = Math.sin(a), y0 = h * TREE_H + (r() - 0.5) * 0.3, pitch = -0.42 + f * 1.05 + (r() - 0.5) * 0.18, droop = (1 - f) * 0.34 * L, band = BANDS[v.bands[r() * v.bands.length | 0]];
      const half = Math.min(0.95, L * 0.27) * fat * (0.9 + r() * 0.25), fold = 0.42;
      const rows = []; for (let s = 0; s <= segs; s++) {
        const t = s / segs, d = L * t * Math.cos(pitch) + 0.05, y = y0 + L * t * Math.sin(pitch) - droop * Math.sin(t * 2.2) * 0.75 + droop * 0.35 * t * t, row = [];
        for (let k = -1; k <= 1; k++) { const o = k * half; row.push(vert(cx * d - cz * o, y - Math.abs(k) * half * fold, cz * d + cx * o, cx * 0.62 - cz * k * 0.42, 0.62 + f * 0.1, cz * 0.62 + cx * k * 0.42, 0.004 + t * 0.99, 1 - (band[0] + k * band[1]), t, h)); }
        rows.push(row);
      }
      for (let s = 0; s < segs; s++) for (let k = 0; k < 2; k++) { const p = rows[s][k], q = rows[s][k + 1], m = rows[s + 1][k], n = rows[s + 1][k + 1]; I.push(p, q, m, q, n, m); }
    }
  }
  if (lod) for (let s = 0; s < 2; s++) { // tronc réduit : trois faces sur le brun de la tige
    const y0 = s * TREE_H * 0.4, y1 = y0 + TREE_H * 0.4, r0 = 0.24 - s * 0.1, r1 = r0 - 0.1; for (let k = 0; k < 4; k++) { const a = k * 1.571, b = a + 1.571, q = [[a, y0, r0], [b, y0, r0], [a, y1, r1], [b, y1, r1]].map(([c, y, R]) => vert(Math.cos(c) * R, y, Math.sin(c) * R, Math.cos(c), 0, Math.sin(c), 0.012, 1 - 0.145, 0.12, y / TREE_H)); I.push(q[0], q[2], q[1], q[1], q[2], q[3]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('aT', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); return g;
}
function trunkGeometry(seed) {
  const g = new THREE.CylinderGeometry(0.03, 0.27, TREE_H, 9, 8, true).translate(0, TREE_H / 2 - 0.3, 0), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.9 * Math.exp(-Math.max(0, y + 0.2) * 2.4) * (0.7 + 0.5 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 3 + seed)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); uv.setXY(i, uv.getX(i) * 1, uv.getY(i) * 9); }
  g.computeVertexNormals(); const a = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) a[i * 2 + 1] = p.getY(i) / TREE_H; g.setAttribute('aT', new THREE.BufferAttribute(a, 2)); return g;
}

const SWAY = /* glsl */`
  { vec3 o = instanceMatrix[3].xyz; float h = aT.y * aT.y, w = length( uWind.xz ), ph = dot( o.xz, vec2( 0.07, 0.05 ) );
    float gust = 0.55 + 0.45 * sin( uTime * 0.7 + ph ) * sin( uTime * 0.31 + ph * 2.3 );
    vec3 wl = ( vec4( uWind.x, 0.0, uWind.z, 0.0 ) * instanceMatrix ).xyz / max( 0.2, dot( instanceMatrix[1].xyz, instanceMatrix[1].xyz ) );
    transformed += wl * h * 0.055 * gust + wl * h * 0.018 * sin( uTime * 1.9 + ph * 5.0 );
    transformed.y += aT.x * aT.x * ( 0.02 + 0.012 * w ) * sin( uTime * ( 1.6 + w * 0.12 ) + ph * 7.0 + position.x * 1.7 + position.z * 1.3 ); }`;
const FADE = `float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }`;

export function buildForest(ctx, terrain, firTex, textures, { far = true } = {}) {
  const T0 = { value: 27 }, T1 = { value: 74 }, items = [], farItems = [], r = rng(909), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const foret = PADS.find(p => p.id === 'foret');
  const clearLine = (x, z) => !occupied(x, z, 2.5) && pathDistance(x, z) > 5.2 && anyPadDistance(x, z) > 5 && Object.values(SPAWNS).every(s => Math.hypot(s.pos[0] - x, s.pos[2] - z) > 9);
  for (let j = -58; j < 58; j++) for (let i = -58; i < 58; i++) {
    const x = (i + r()) * 4.1, z = (j + r()) * 4.1; if (Math.abs(x) > 238 || Math.abs(z) > 238) continue;
    const y = terrain.meshY(x, z), ny = terrain.slopeAt(x, z); if (y < 1.6 || ny < 0.76 || !clearLine(x, z)) continue;
    const core = Math.hypot(x, z), near = 1 - smooth(20, 75, padDistance(foret, x, z));
    const dens = smooth(-0.12, 0.3, noise2(x * 0.017 + 21, z * 0.017 + 4)) * 0.52 * smooth(52, 120, core) + near * 0.36 + 0.04 + 0.3 * smooth(170, 205, edgeDistance(x, z)); if (r() > dens) continue;
    const s = (0.55 + r() * 0.65) * (0.85 + 0.25 * near), v = r() < 0.5 ? 0 : r() < 0.8 ? 1 : 2; e.set((r() - 0.5) * 0.06, r() * 6.28, (r() - 0.5) * 0.06);
    items.push({ x, y: y - 0.12, z, v, s, ref: 1, m: m4.compose(new THREE.Vector3(x, y - 0.12, z), q.setFromEuler(e), new THREE.Vector3(s, s * (0.92 + r() * 0.2), s)).clone() });
  }
  const nf = far ? { low: 2500, medium: 6000, high: 11000, ultra: 15000 }[ctx.settings.quality] || 11000 : 0;
  for (let i = 0; i < nf * 9 && farItems.length < nf; i++) {
    const a = r() * 6.283, d = 236 + r() ** 1.5 * 780, x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d * 1.15; if (Math.max(Math.abs(x), Math.abs(z)) < 240) continue;
    const y = terrain.farAt(x, z), nx = terrain.farAt(x - 6, z) - terrain.farAt(x + 6, z), nz = terrain.farAt(x, z - 6) - terrain.farAt(x, z + 6), ny = 12 / Math.hypot(nx, 12, nz);
    if (ny < 0.66 || y < 1.5) continue; const alt = 1 - smooth(120, 225, y + noise2(x * 0.01, z * 0.01) * 60); if (r() > alt * (0.25 + smooth(-0.15, 0.25, noise2(x * 0.009 + 5, z * 0.009)))) continue;
    farItems.push({ x, y: y - 0.7, z, v: r() < 0.62 ? 0 : r() < 0.85 ? 1 : 2, s: 0.6 + r() * 0.75 });
  }

  // --- matériaux
  const common = { uTime: U.uTime, uWind: U.uWind, uSnow: U.uSnow, uWet: U.uWet, uTreeTint: U.uTreeTint, uNoise: U.uNoise, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uCam: U.uCam };
  const leaf = (inT, outT, key) => {
    const m = new THREE.MeshStandardMaterial({ map: firTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.82, metalness: 0, shadowSide: THREE.DoubleSide });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, common, { uIn: inT, uOut: outT });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aT; uniform float uTime; uniform vec3 uWind, uCam; varying vec2 vT; varying float vD; varying float vR; varying vec3 vWp;`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = aT; vD = distance( instanceMatrix[3].xyz, uCam ); vR = fract( sin( dot( instanceMatrix[3].xz, vec2( 12.98, 78.23 ) ) ) * 4375.85 );\n' + SWAY)
        .replace('#include <project_vertex>', '#include <project_vertex>\n vWp = ( instanceMatrix * vec4( transformed, 1.0 ) ).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uSnow, uWet, uIn, uOut; uniform vec3 uTreeTint, uSunDir, uSunCol; uniform sampler2D uNoise; varying vec2 vT; varying float vD, vR; varying vec3 vWp;\n${FADE}`)
        .replace('#include <map_fragment>', `
          float fi = uIn > 0.0 ? smoothstep( uIn - 4.0, uIn, vD ) : 1.0, fo = 1.0 - smoothstep( uOut - 4.0, uOut, vD ), dth = ign( gl_FragCoord.xy );
          if ( dth > fo || 1.0 - dth > fi + 0.001 ) discard;
          vec4 tx = texture2D( map, vMapUv ); vec2 tdx = dFdx( vMapUv * 1024.0 ), tdy = dFdy( vMapUv * 1024.0 ); float mip = max( 0.0, 0.5 * log2( max( dot( tdx, tdx ), dot( tdy, tdy ) ) ) );
          tx.a *= 1.0 + mip * 0.13; diffuseColor = tx; diffuseColor.rgb *= uTreeTint * mix( vec3( 0.95, 1.05, 0.92 ), vec3( 1.42, 1.25, 0.95 ), vR ) * mix( 0.30, 1.15, vT.x ) * mix( 0.62, 1.05, vT.y );
          float snw = 0.0;`)
        .replace('#include <normal_fragment_begin>', `vec3 normal = normalize( vNormal ), nonPerturbedNormal = normal; float faceDirection = gl_FrontFacing ? 1.0 : -1.0;
          if ( uSnow > 0.0 ) { float up = ( vec4( normal, 0.0 ) * viewMatrix ).y; vec3 vdir = normalize( vWp - cameraPosition ); float nn = texture2D( uNoise, vWp.xz * 0.31 + vWp.y * 0.13 ).r;
            snw = uSnow * smoothstep( 0.42, 0.72, up * 0.55 + nn * 0.5 + vT.x * 0.18 ) * mix( 0.22, 1.0, smoothstep( 0.45, -0.1, vdir.y ) );
            diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.86, 0.9, 0.95 ) * mix( 0.6, 1.0, vT.x ), snw ); }
          diffuseColor.rgb *= 1.0 - 0.3 * uWet;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness - 0.32 * uWet;')
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
          float tao = mix( 0.22, 1.0, vT.x ) * mix( 0.55, 1.0, vT.y ); reflectedLight.indirectDiffuse *= tao; reflectedLight.indirectSpecular *= tao * 0.5;
          { float bl = pow( max( dot( normalize( vWp - cameraPosition ), uSunDir ), 0.0 ), 5.0 ); reflectedLight.directDiffuse += diffuseColor.rgb * uSunCol * bl * vT.x * 0.22 * ( 1.0 - snw * 0.6 ); }`); };
    m.customProgramCacheKey = () => 'th-sapin' + key; return m;
  };
  const NO = { value: 0 }, mat0 = leaf(NO, T0, 0), mat1 = leaf(T0, T1, 1);
  const depth = () => { const d = new THREE.MeshDepthMaterial({ map: firTex, alphaTest: 0.42, side: THREE.DoubleSide }); d.onBeforeCompile = s => { Object.assign(s.uniforms, common); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aT; uniform float uTime; uniform vec3 uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY); }; d.customProgramCacheKey = () => 'th-sapin-ombre'; return d; };
  const bs = textures.pbr('bark'), bark = new THREE.MeshStandardMaterial({ map: bs.map, normalMap: bs.normalMap, roughnessMap: bs.ormMap, roughness: 1, metalness: 0, color: 0xb9a998 });
  bark.onBeforeCompile = s => { Object.assign(s.uniforms, common, { uOut: T0 });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aT; uniform float uTime; uniform vec3 uWind, uCam; varying vec2 vT; varying float vD; varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = aT; vD = distance( instanceMatrix[3].xyz, uCam ); vNw = mat3( instanceMatrix ) * objectNormal;\n' + SWAY);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uSnow, uWet, uOut; uniform vec3 uWind; uniform sampler2D uNoise; varying vec2 vT; varying float vD; varying vec3 vNw;\n${FADE}`)
      .replace('#include <map_fragment>', `if ( ign( gl_FragCoord.xy ) > 1.0 - smoothstep( uOut - 4.0, uOut, vD ) ) discard;\n#include <map_fragment>\n diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.33 ) ) ), diffuseColor.rgb, 0.55 ) * mix( 0.62, 0.35, smoothstep( 0.08, 0.3, vT.y ) ) * ( 1.0 - 0.35 * uWet );
        float sw = uSnow * smoothstep( 0.35, 0.7, dot( normalize( vNw ).xz, normalize( uWind.xz + 1e-3 ) ) * -0.55 + texture2D( uNoise, vMapUv * vec2( 0.8, 0.35 ) ).r ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.85, 0.89, 0.94 ), sw );`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= mix( 0.75, 0.3, smoothstep( 0.05, 0.3, vT.y ) );'); };
  bark.customProgramCacheKey = () => 'th-tronc';

  const g0 = VARIANTS.map(v => firGeometry(v, 0)), g1 = VARIANTS.map(v => firGeometry(v, 1)), g2 = VARIANTS.map(v => firGeometry(v, 2)), gt = VARIANTS.map(v => trunkGeometry(v.seed));
  const sc = new Scatter(items, VARIANTS.map((_, v) => [
    { meshes: [{ geo: g0[v], mat: mat0, cast: false }, { geo: gt[v], mat: bark, cast: true }], from: 0, to: 27 },
    { meshes: [{ geo: g1[v], mat: mat1, cast: false }], from: 27, to: 74, pre: 4 }, { meshes: [{ geo: g2[v], mat: mat1, cast: true, shadowOnly: true }], from: 0, to: 82 }]), { step: 3 });
  const dm = depth(); sc.group.traverse(o => { if (o.isMesh && o.material !== bark) o.customDepthMaterial = dm; });

  // --- imposteurs : rendu orthographique de chaque variante (couleur, puis normales)
  const cell = 256, mk = () => { const t = new THREE.WebGLRenderTarget(cell * 4, cell * 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); return t; };
  const rtC = mk(), rtN = mk();
  function bake(renderer) {
    const sceneB = new THREE.Scene(), cam = new THREE.OrthographicCamera(-BAKE_W / 2, BAKE_W / 2, BAKE_H - 0.6, -0.6, 0.1, 40); cam.position.set(0, 0, 20);
    const vs = 'attribute vec2 aT; varying vec2 vU, vT; varying vec3 vN; void main() { vU = uv; vT = aT; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
    const frag = n => `uniform sampler2D map; uniform float uBark; varying vec2 vU, vT; varying vec3 vN; void main() { vec4 t = texture2D( map, vU ); if ( uBark < 0.5 && t.a < 0.35 ) discard; ${n ? 'gl_FragColor = vec4( normalize( vN ) * 0.5 + 0.5, 1.0 );' : 'vec3 c = uBark > 0.5 ? vec3( 0.045, 0.036, 0.028 ) : t.rgb * mix( 0.3, 1.15, vT.x ) * mix( 0.62, 1.05, vT.y ); gl_FragColor = vec4( sqrt( c ), 1.0 );'} }`;
    const mats = [0, 1].map(n => [0, 1].map(b => new THREE.ShaderMaterial({ uniforms: { map: { value: firTex }, uBark: { value: b } }, vertexShader: vs, fragmentShader: frag(n), side: THREE.DoubleSide })));
    const ms = VARIANTS.map((_, v) => { const a = new THREE.Mesh(g0[v]), b = new THREE.Mesh(gt[v]); sceneB.add(a, b); return [a, b]; });
    const old = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), ac = renderer.autoClear, sh = renderer.shadowMap.autoUpdate; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
    [rtC, rtN].forEach((rt, n) => { rt.scissorTest = false; rt.viewport.set(0, 0, cell * 4, cell * 2); renderer.setRenderTarget(rt); renderer.setClearColor(n ? 0x80c080 : 0x141a10, 0); renderer.clear();
      ms.forEach((p, v) => { ms.forEach((o, w) => o.forEach((x, b) => { x.visible = v === w; x.material = mats[n][b]; })); rt.viewport.set(v * cell, 0, cell, cell * 2); renderer.setRenderTarget(rt); renderer.render(sceneB, cam); }); });
    renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sh; renderer.setClearColor(cc, ca); renderer.setRenderTarget(old); mats.flat().forEach(m => m.dispose());
  }
  const all = items.concat(farItems), ig = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0); ig.index = pl.index; ig.setAttribute('position', pl.attributes.position); ig.setAttribute('normal', pl.attributes.normal); ig.setAttribute('uv', pl.attributes.uv);
  const ia = new Float32Array(all.length * 4), iv = new Float32Array(all.length); all.forEach((t, i) => { ia.set([t.x, t.y, t.z, t.s], i * 4); iv[i] = t.v; }); ig.setAttribute('iP', new THREE.InstancedBufferAttribute(ia, 4)); ig.setAttribute('iV', new THREE.InstancedBufferAttribute(iv, 1)); ig.instanceCount = all.length;
  const im = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, alphaTest: 0.4 });
  im.onBeforeCompile = s => { Object.assign(s.uniforms, common, { uIn: T1, tC: { value: rtC.texture }, tN: { value: rtN.texture } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iP; attribute float iV; uniform vec3 uCam; varying vec2 vU; varying float vD, vR; varying vec3 vRight, vFwd, vWp; varying float vNear;')
      .replace('#include <begin_vertex>', `vec2 df = uCam.xz - iP.xz; vD = distance( iP.xyz, uCam ); vec2 fw = df / max( length( df ), 0.01 ); vFwd = vec3( fw.x, 0.0, fw.y ); vRight = vec3( fw.y, 0.0, -fw.x );
        vec3 transformed = iP.xyz + ( vRight * position.x * ${BAKE_W.toFixed(1)} + vec3( 0.0, position.y * ${BAKE_H.toFixed(1)} - 0.6, 0.0 ) ) * iP.w; if ( vD < uIn - 4.5 && max( abs( iP.x ), abs( iP.z ) ) < 240.0 ) transformed = vec3( 0.0, -999.0, 0.0 );
        vNear = max( abs( iP.x ), abs( iP.z ) ) < 240.0 ? 1.0 : 0.0; vU = vec2( ( uv.x + iV ) * 0.25, uv.y ); vR = fract( sin( dot( iP.xz, vec2( 12.98, 78.23 ) ) ) * 4375.85 ); vWp = transformed;`)
      .replace('attribute float iV;', 'attribute float iV; uniform float uIn;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tC, tN, uNoise; uniform float uSnow, uWet, uIn; uniform vec3 uTreeTint, uSunDir, uSunCol; varying vec2 vU; varying float vD, vR, vNear; varying vec3 vRight, vFwd, vWp;\n${FADE}`)
      .replace('#include <map_fragment>', `if ( vNear > 0.5 && 1.0 - ign( gl_FragCoord.xy ) > smoothstep( uIn - 4.0, uIn, vD ) + 0.001 ) discard;
        vec4 tx = texture2D( tC, vU ); vec2 dd = fwidth( vU ) * vec2( 1024.0, 512.0 ); tx.a *= 1.0 + 0.35 * max( 0.0, log2( max( dd.x, dd.y ) ) ); diffuseColor = vec4( tx.rgb * tx.rgb * uTreeTint * mix( vec3( 0.95, 1.05, 0.92 ), vec3( 1.42, 1.25, 0.95 ), vR ) * 1.25, tx.a );`)
      .replace('#include <normal_fragment_begin>', `vec3 nt = texture2D( tN, vU ).xyz * 2.0 - 1.0, nw = normalize( vRight * nt.x + vec3( 0.0, nt.y, 0.0 ) + vFwd * nt.z ), normal = normalize( ( viewMatrix * vec4( nw, 0.0 ) ).xyz ), nonPerturbedNormal = normal;
        if ( uSnow > 0.0 ) { float nn = texture2D( uNoise, vWp.xy * 0.21 + vWp.z * 0.1 ).r; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.82, 0.87, 0.93 ), uSnow * smoothstep( 0.40, 0.75, nt.y * 0.5 + nn * 0.55 ) * 0.85 ); } diffuseColor.rgb *= 1.0 - 0.3 * uWet; float hh = vU.y;`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= mix( 0.6, 1.0, hh ); reflectedLight.indirectSpecular *= 0.3;`); };
  im.customProgramCacheKey = () => 'th-imposteur';
  const imp = new THREE.Mesh(ig, im); imp.frustumCulled = false; imp.matrixAutoUpdate = false; imp.name = 'imposteurs';

  const group = new THREE.Group(); group.name = 'foret'; group.add(sc.group, imp);
  // --- collision des troncs
  const P = new Float32Array(items.length * 12 * 3), I = new Uint32Array(items.length * 36); let a = 0, b = 0;
  for (const t of items) { const o = a / 3; for (let k = 0; k < 6; k++) { const c = k * 1.0472, R = 0.26 * t.s; P[a++] = t.x + Math.cos(c) * R; P[a++] = t.y - 0.5; P[a++] = t.z + Math.sin(c) * R; P[a++] = t.x + Math.cos(c) * R * 0.75; P[a++] = t.y + 7 * t.s; P[a++] = t.z + Math.sin(c) * R * 0.75; } for (let k = 0; k < 6; k++) { const p = o + k * 2, n = o + (k + 1) % 6 * 2; I[b++] = p; I[b++] = p + 1; I[b++] = n; I[b++] = n; I[b++] = p + 1; I[b++] = n + 1; } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(P, 3)); cg.setIndex(new THREE.BufferAttribute(I, 1));
  const collider = new THREE.Mesh(cg, new THREE.MeshBasicMaterial()); collider.name = 'col-troncs'; collider.visible = false; collider.userData.surface = 'wood';
  return { group, collider, items, bake, impostors: imp, update: cam => sc.update(cam), setQuality(qy) { const k = { low: 0.55, medium: 0.8, high: 1, ultra: 1.5 }[qy] || 1; T0.value = 27 * k; T1.value = 74 * k; sc.setScale(k); } };
}
