// Forêt de sapins : 4 vrais arbres (jeune et large, grand, dégarni, moyen ; src/world/sapins.js), trois niveaux de maillage puis imposteurs calculés au chargement.
import { occupied } from '../level/footprint.js';
import * as THREE from 'three';
import { Scatter } from './scatter.js';
import { U, rng, smooth } from './shared.js';
import { noise2, pathDistance, anyPadDistance, padDistance, edgeDistance } from './heightmap.js';
import { PADS, SPAWNS } from './layout.js';

const DP = 11, D0 = 26, D1 = 66, VUES = 4, FORMES = 4, BAKE_W = 9.6, BAKE_H = 19.2;

const SWAY = /* glsl */`
  { vec3 o = instanceMatrix[3].xyz; float h = aT.y * aT.y, w = length( uWind.xz ), ph = dot( o.xz, vec2( 0.07, 0.05 ) );
    float gust = 0.55 + 0.45 * sin( uTime * 0.7 + ph ) * sin( uTime * 0.31 + ph * 2.3 );
    vec3 wl = ( vec4( uWind.x, 0.0, uWind.z, 0.0 ) * instanceMatrix ).xyz / max( 0.2, dot( instanceMatrix[1].xyz, instanceMatrix[1].xyz ) );
    transformed += wl * h * 0.055 * gust + wl * h * 0.018 * sin( uTime * 1.9 + ph * 5.0 );
    transformed.y += aT.x * aT.x * ( 0.02 + 0.012 * w ) * sin( uTime * ( 1.6 + w * 0.12 ) + ph * 7.0 + position.x * 1.7 + position.z * 1.3 ); }`;
const FADE = `float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }`;

export function buildForest(ctx, terrain, firTex, textures, sapins, { far = true } = {}) {
  const TP = { value: DP }, T0 = { value: D0 }, T1 = { value: D1 }, items = [], farItems = [], r = rng(909), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const varie = (v, x) => v < 2 && Math.abs(x * 7.31) % 1 > 0.68 ? 3 : v; // quatrième forme, sans toucher au tirage (les troncs de collision en dépendent)
  const foret = PADS.find(p => p.id === 'foret');
  const clearLine = (x, z) => !occupied(x, z, 2.5) && pathDistance(x, z) > 5.2 && anyPadDistance(x, z) > 5 && Object.values(SPAWNS).filter(s => s.site === 'institut').every(s => Math.hypot(s.pos[0] - x, s.pos[2] - z) > 9);
  for (let j = -58; j < 58; j++) for (let i = -58; i < 58; i++) {
    const x = (i + r()) * 4.1, z = (j + r()) * 4.1; if (Math.abs(x) > 238 || Math.abs(z) > 238) continue;
    const y = terrain.meshY(x, z), ny = terrain.slopeAt(x, z); if (y < 1.6 || ny < 0.76 || !clearLine(x, z)) continue;
    const core = Math.hypot(x, z), near = 1 - smooth(20, 75, padDistance(foret, x, z));
    const dens = smooth(-0.12, 0.3, noise2(x * 0.017 + 21, z * 0.017 + 4)) * 0.52 * smooth(52, 120, core) + near * 0.36 + 0.04 + 0.3 * smooth(170, 205, edgeDistance(x, z)); if (r() > dens) continue;
    const s = (0.55 + r() * 0.65) * (0.85 + 0.25 * near), v = r() < 0.5 ? 0 : r() < 0.8 ? 1 : 2; e.set((r() - 0.5) * 0.06, r() * 6.28, (r() - 0.5) * 0.06);
    items.push({ x, y: y - 0.12, z, v: varie(v, x), s, ref: 1, h: 8.6 * s, r: 9.8 * s, m: m4.compose(new THREE.Vector3(x, y - 0.12, z), q.setFromEuler(e), new THREE.Vector3(s, s * (0.92 + r() * 0.2), s)).clone() });
  }
  const nf = far ? { low: 2500, medium: 6000, high: 11000, ultra: 15000 }[ctx.settings.quality] || 11000 : 0;
  for (let i = 0; i < nf * 9 && farItems.length < nf; i++) {
    const a = r() * 6.283, d = 236 + r() ** 1.5 * 780, x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d * 1.15; if (Math.max(Math.abs(x), Math.abs(z)) < 240) continue;
    const y = terrain.farAt(x, z), nx = terrain.farAt(x - 6, z) - terrain.farAt(x + 6, z), nz = terrain.farAt(x, z - 6) - terrain.farAt(x, z + 6), ny = 12 / Math.hypot(nx, 12, nz);
    if (ny < 0.66 || y < 1.5) continue; const alt = 1 - smooth(120, 225, y + noise2(x * 0.01, z * 0.01) * 60); if (r() > alt * (0.25 + smooth(-0.15, 0.25, noise2(x * 0.009 + 5, z * 0.009)))) continue;
    farItems.push({ x, y: y - 0.7, z, v: varie(r() < 0.62 ? 0 : r() < 0.85 ? 1 : 2, x), s: 0.6 + r() * 0.75 });
  }

  // --- matériaux
  const common = { uTime: U.uTime, uWind: U.uWind, uSnow: U.uSnow, uWet: U.uWet, uTreeTint: U.uTreeTint, uNoise: U.uNoise, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uCam: U.uCam, uHaut: U.uHaut };
  const nor = textures.load?.('assets/world/sapins_n.webp', { repeat: false }) ?? null, leaf = (inT, outT, key) => {
    const m = new THREE.MeshStandardMaterial({ map: firTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.78, metalness: 0, shadowSide: THREE.DoubleSide }); if (key !== 1) m.defines.RELIEF = 1;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, common, { uIn: inT, uOut: outT, tNor: { value: nor } });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aT; uniform float uTime; uniform vec3 uWind, uCam; varying vec2 vT; varying float vD; varying float vR; varying vec3 vWp, vNm;`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = aT; vD = distance( instanceMatrix[3].xyz, uCam ); vR = fract( sin( dot( instanceMatrix[3].xz, vec2( 12.98, 78.23 ) ) ) * 4375.85 );\n' + SWAY)
        .replace('#include <project_vertex>', '#include <project_vertex>\n vWp = ( instanceMatrix * vec4( transformed, 1.0 ) ).xyz; vNm = normalize( mat3( instanceMatrix ) * objectNormal );');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uSnow, uWet, uIn, uOut, uTime, uHaut; uniform vec3 uTreeTint, uSunDir, uSunCol; uniform sampler2D uNoise, tNor; varying vec2 vT; varying float vD, vR; varying vec3 vWp, vNm;\n${FADE}`)
        .replace('#include <map_fragment>', `
          float fi = uIn > 0.0 ? smoothstep( uIn - 4.0, uIn, vD ) : 1.0, fo = 1.0 - smoothstep( uOut - 4.0, uOut, vD ), dth = ign( gl_FragCoord.xy );
          if ( dth > fo || 1.0 - dth > fi + 0.001 ) discard;
          vec4 tx = texture2D( map, vMapUv ); vec2 tdx = dFdx( vMapUv * 2048.0 ), tdy = dFdy( vMapUv * 2048.0 ); float mip = max( 0.0, 0.5 * log2( max( dot( tdx, tdx ), dot( tdy, tdy ) ) ) ), dens = textureLod( map, vMapUv, max( mip, 4.6 ) ).a;
          tx.a *= 1.0 + mip * ( 0.06 + 0.12 * smoothstep( 0.6, 0.9, vT.y ) ); // la moyenne des aiguilles fines ne doit pas dégarnir l'arbre
          // neige : un coussin posé au creux du rameau, jamais jusqu'au bout des aiguilles
          float ns = texture2D( uNoise, vWp.xz * 1.7 + vWp.y * 0.7 ).a, nf = texture2D( uNoise, vWp.xz * 6.3 + vWp.y * 2.1 ).a, ng = texture2D( uNoise, vWp.xz * 0.23 + vWp.y * 0.11 ).r, dessous = smoothstep( 0.0, 0.4, normalize( vWp - cameraPosition ).y );
          float amas = dens * 0.95 + ( ns - 0.5 ) * 0.75 + ( ng - 0.5 ) * 0.8 + ( nf - 0.5 ) * 0.35 + ( tx.a - 0.5 ) * 0.1, coussin = uSnow * smoothstep( mix( 0.40, 0.28, min( 1.0, mip * 0.5 ) ), 0.50, amas ) * smoothstep( 0.02, 0.12, vT.x ); tx.a = max( tx.a, coussin * smoothstep( 0.26, 0.42, dens ) * ( 1.0 - dessous ) );
          tx.a += ( ign( gl_FragCoord.xy + 5.588 * floor( mod( uTime * 60.0, 64.0 ) ) * uHaut ) - 0.5 ) * min( 0.5, mip * 0.2 ); // bord fondu par l'anticrénelage temporel
          diffuseColor = tx; diffuseColor.rgb *= 0.52 * uTreeTint * mix( vec3( 0.92, 1.04, 0.92 ), vec3( 1.2, 1.12, 0.92 ), vR ) * mix( 0.42, 1.18, vT.x ) * mix( 0.74, 1.0, vT.y );
          float snw = 0.0;`)
        .replace('#include <normal_fragment_begin>', `vec3 nw = normalize( vNm ); float faceDirection = gl_FrontFacing ? 1.0 : -1.0;
          #ifdef RELIEF
          { vec3 q0 = dFdx( vWp ), q1 = dFdy( vWp ); vec2 s0 = dFdx( vMapUv ), s1 = dFdy( vMapUv ); float dt = s0.x * s1.y - s1.x * s0.y; vec3 T = normalize( ( q0 * s1.y - q1 * s0.y ) * sign( dt ) + 1e-6 ), B = normalize( ( q1 * s0.x - q0 * s1.x ) * sign( dt ) + 1e-6 ), n2 = texture2D( tNor, vMapUv ).xyz * 2.0 - 1.0; nw = normalize( nw * max( 0.25, n2.z ) + ( T * n2.x + B * n2.y ) * 0.85 ); }
          #endif
          if ( uSnow > 0.0 ) { float e = 0.05; // vue d'en dessous, la neige est cachée par le rameau
            snw = coussin * ( 1.0 - 0.85 * dessous ); vec2 q = vWp.xz * 0.9 + vWp.y * 0.37; float g0 = texture2D( uNoise, q ).r; nw = normalize( mix( nw, normalize( vec3( g0 - texture2D( uNoise, q + vec2( e, 0.0 ) ).r, 0.0, g0 - texture2D( uNoise, q + vec2( 0.0, e ) ).r ) * 5.0 + vec3( 0.0, 0.85, 0.0 ) + vNm * 0.5 ), snw ) );
            diffuseColor.rgb = mix( diffuseColor.rgb * mix( 1.0, 0.8, uSnow ), vec3( 0.80, 0.85, 0.92 ) * mix( 0.55, 1.0, vT.x ), snw ); diffuseColor.rgb += vec3( 0.10, 0.11, 0.12 ) * uSnow * ( 1.0 - snw ) * smoothstep( 0.4, 0.7, nf ) * ( 1.0 - dessous ); } // givre sur les aiguilles
          vec3 normal = normalize( ( viewMatrix * vec4( nw, 0.0 ) ).xyz ), nonPerturbedNormal = normal;
          diffuseColor.rgb *= 1.0 - 0.3 * uWet;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness - 0.32 * uWet;')
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
          float tao = mix( 0.42, 1.1, vT.x ) * mix( 0.72, 1.0, vT.y ); reflectedLight.directDiffuse *= 1.0 + 0.45 * vT.x * vec3( 1.0, 1.0, 0.45 ) * ( 1.0 - snw ); // aiguilles minces : une part de la lumière les traverse
          reflectedLight.indirectDiffuse *= tao; reflectedLight.indirectSpecular *= tao * 0.18; reflectedLight.directSpecular *= 0.2 + 0.4 * uWet; // des aiguilles, pas une feuille vernie
          { float bl = pow( max( dot( normalize( vWp - cameraPosition ), uSunDir ), 0.0 ), 5.0 ); reflectedLight.directDiffuse += diffuseColor.rgb * uSunCol * bl * vT.x * mix( vec3( 0.55, 0.55, 0.18 ) * ( 1.0 - 0.65 * uSnow ), vec3( 0.14 ), snw ); }`); };
    m.customProgramCacheKey = () => 'th-sapin' + key; return m;
  };
  const NO = { value: 0 }, matP = leaf(NO, TP, 2), mat0 = leaf(TP, T0, 0), mat1 = leaf(T0, T1, 1);
  const depth = f => { const d = new THREE.MeshDepthMaterial(f ? { map: firTex, alphaTest: 0.45, side: THREE.DoubleSide } : {}); d.onBeforeCompile = s => { Object.assign(s.uniforms, common); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aT; uniform float uTime; uniform vec3 uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY); }; d.customProgramCacheKey = () => 'th-sapin-ombre' + f; return d; };
  const bs = textures.pbr('bark');
  const tronc = uOut => { const bark = new THREE.MeshStandardMaterial({ map: bs.map, normalMap: bs.normalMap, roughnessMap: bs.ormMap, roughness: 1, metalness: 0, color: 0xb9a998 }); bark.onBeforeCompile = s => { Object.assign(s.uniforms, common, { uOut });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aT; uniform float uTime; uniform vec3 uWind, uCam; varying vec2 vT; varying float vD; varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = aT; vD = distance( instanceMatrix[3].xyz, uCam ); vNw = mat3( instanceMatrix ) * objectNormal;\n' + SWAY);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uSnow, uWet, uOut; uniform vec3 uWind; uniform sampler2D uNoise; varying vec2 vT; varying float vD; varying vec3 vNw;\n${FADE}`)
      .replace('#include <map_fragment>', `if ( ign( gl_FragCoord.xy ) > 1.0 - smoothstep( uOut - 4.0, uOut, vD ) ) discard;\n#include <map_fragment>\n diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.33 ) ) ), diffuseColor.rgb, 0.55 ) * mix( 0.62, 0.35, smoothstep( 0.08, 0.3, vT.y ) ) * ( 1.0 - 0.35 * uWet );
        float sw = uSnow * smoothstep( 0.80, 1.0, dot( normalize( vNw ).xz, normalize( uWind.xz + 1e-3 ) ) * -0.42 + texture2D( uNoise, vMapUv * vec2( 1.0, 0.35 ) ).r * 0.55 + texture2D( uNoise, vMapUv * vec2( 6.0, 2.0 ) ).a * 0.45 ) * 0.9; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.85, 0.89, 0.94 ), sw );`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= mix( 0.75, 0.3, smoothstep( 0.05, 0.3, vT.y ) );'); };
  bark.customProgramCacheKey = () => 'th-tronc'; return bark; }, bark = tronc(T0), barkL = tronc(T1);

  const riche = /high|ultra/.test(ctx.settings.quality), g0 = sapins.map(a => a.moyen), gt = sapins.map(a => a.bois[1]), un = (geo, mat, from, to, o) => ({ meshes: [{ geo, mat }], from, to, ...o });
  const sc = new Scatter(items, sapins.map(a => [
    un(riche ? a.pres : a.moyen, matP, 0, DP), un(a.moyen, mat0, DP, D0, { pre: 4 }), un(a.bois[0], bark, 0, DP), un(a.bois[1], bark, DP, D0), un(a.loin, mat1, D0, D1, { pre: 4 }), un(a.bois[2], barkL, D0, D1, { pre: 4 }),
    un(a.ombre, mat1, 0, 70, { ombre: 0 }), un(a.bois[2], barkL, 0, 70, { ombre: 0 }), un(a.ombreLoin, mat1, 0, 130, { ombre: 1 }), un(a.bois[2], barkL, 0, 130, { ombre: 1 })]), { step: 3 });
  // jeunes sapins du sous-bois : la même forme basse et large, en petit ; ni tronc à percuter ni imposteur
  const jeunes = [], r4 = rng(515), nj = { low: 120, medium: 260, high: 480, ultra: 640 }[ctx.settings.quality] || 480;
  for (let i = 0; i < nj * 14 && jeunes.length < nj; i++) { const x = r4() * 460 - 230, z = r4() * 460 - 230, c = smooth(-0.12, 0.3, noise2(x * 0.017 + 21, z * 0.017 + 4)) * 0.6 * smooth(52, 120, Math.hypot(x, z)) + (1 - smooth(20, 75, padDistance(foret, x, z))) * 0.45; if (r4() > c * smooth(-.05, .25, noise2(x * .06 + 11, z * .06)) || terrain.slopeAt(x, z) < .8 || terrain.meshY(x, z) < 1.6 || !clearLine(x, z)) continue; const s = .07 + r4() ** 2 * .2, y = terrain.meshY(x, z) - .04; e.set((r4() - .5) * .1, r4() * 6.28, (r4() - .5) * .1); jeunes.push({ x, y, z, v: 0, ref: 1, h: 6 * s, r: 7 * s, m: m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e), new THREE.Vector3(s, s, s)).clone() }); }
  const TJ = { value: 42 }, A0 = sapins[0], matJ = leaf(NO, TJ, 2), boisJ = tronc(TJ), petits = new Scatter(jeunes, [[un(A0.moyen, matJ, 0, 12), un(A0.loin, matJ, 12, 42), un(A0.bois[1], boisJ, 0, 12), un(A0.bois[2], boisJ, 12, 42), un(A0.ombre, mat1, 0, 26, { ombre: 0 })]], { step: 3 }); petits.sets[0].forEach(s => { s.hard = true; });
  const dm = depth(true), db = depth(false); for (const S of [sc, petits]) S.group.traverse(o => { if (o.isMesh && o.castShadow) o.customDepthMaterial = o.material === barkL ? db : dm; });

  // --- imposteurs : rendu orthographique de chaque variante (couleur, puis normales)
  const NV = FORMES * VUES, cw = 320, ch = 640, mk = () => { const t = new THREE.WebGLRenderTarget(cw * NV / 2, ch * 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); return t; };
  const rtC = mk(), rtN = mk();
  function bake(renderer) {
    const sceneB = new THREE.Scene(), cam = new THREE.OrthographicCamera(-BAKE_W / 2, BAKE_W / 2, BAKE_H - 0.6, -0.6, 0.1, 40); cam.position.set(0, 0, 20);
    const vs = 'attribute vec2 aT; varying vec2 vU, vT; varying vec3 vN; void main() { vU = uv; vT = aT; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
    const frag = n => `uniform sampler2D map; uniform float uBark, uA; varying vec2 vU, vT; varying vec3 vN; void main() { vec3 q = normalize( vN ); q = vec3( q.x * cos( uA ) - q.z * sin( uA ), q.y, q.x * sin( uA ) + q.z * cos( uA ) ); vec4 t = texture2D( map, vU ); if ( uBark < 0.5 && t.a < 0.35 ) discard; ${n ? 'gl_FragColor = vec4( q * 0.5 + 0.5, 1.0 );' : 'vec3 c = uBark > 0.5 ? vec3( 0.045, 0.036, 0.028 ) : t.rgb * 0.52 * mix( 0.3, 1.15, vT.x ) * mix( 0.62, 1.05, vT.y ); gl_FragColor = vec4( sqrt( c ), 1.0 );'} }`;
    const mats = [0, 1].map(n => [0, 1].map(b => new THREE.ShaderMaterial({ uniforms: { map: { value: firTex }, uBark: { value: b }, uA: { value: 0 } }, vertexShader: vs, fragmentShader: frag(n), side: THREE.DoubleSide })));
    const ms = sapins.map((_, v) => { const a = new THREE.Mesh(g0[v]), b = new THREE.Mesh(gt[v]); sceneB.add(a, b); return [a, b]; });
    // chaque case est rendue en double, puis rangée multipliée par l'alpha (fond à zéro) : les petites tailles ne se mêlent plus au fond, sinon un liseré sombre cernait chaque arbre au loin
    const gros = new THREE.WebGLRenderTarget(cw * 2, ch * 2, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: gros.texture } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: `uniform sampler2D t; varying vec2 u; void main() { vec4 s = vec4( 0.0 ); for ( int j = 0; j < 2; j++ ) for ( int i = 0; i < 2; i++ ) { vec4 c = texture2D( t, u + ( vec2( i, j ) - 0.5 ) / vec2( ${cw * 2}.0, ${ch * 2}.0 ) ); s += vec4( c.rgb * c.a, c.a ); } gl_FragColor = s * 0.25; }` })), sq = new THREE.Scene().add(quad); quad.frustumCulled = false;
    const old = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), ac = renderer.autoClear, sh = renderer.shadowMap.autoUpdate; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
    [rtC, rtN].forEach((rt, n) => { rt.scissorTest = false; rt.viewport.set(0, 0, cw * NV / 2, ch * 2); renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(rt); renderer.clear();
      for (let k = 0; k < NV; k++) { ms.forEach((o, w) => o.forEach((x, b) => { x.visible = w === (k / VUES | 0); x.material = mats[n][b]; })); const a = k % VUES * 1.5708 + 0.3; cam.position.set(Math.sin(a) * 20, 0, Math.cos(a) * 20); cam.rotation.set(0, a, 0); mats[n].forEach(m => { m.uniforms.uA.value = a; }); renderer.setRenderTarget(gros); renderer.clear(); renderer.render(sceneB, cam); rt.viewport.set(k % (NV / 2) * cw, (k / (NV / 2) | 0) * ch, cw, ch); renderer.setRenderTarget(rt); renderer.render(sq, cam); } });
    gros.dispose(); quad.geometry.dispose(); quad.material.dispose();
    renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sh; renderer.setClearColor(cc, ca); renderer.setRenderTarget(old); mats.flat().forEach(m => m.dispose());
  }
  const all = items.concat(farItems), ig = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0); ig.index = pl.index; ig.setAttribute('position', pl.attributes.position); ig.setAttribute('normal', pl.attributes.normal); ig.setAttribute('uv', pl.attributes.uv);
  const ia = new THREE.InstancedBufferAttribute(new Float32Array(all.length * 4), 4).setUsage(THREE.DynamicDrawUsage), iv = new THREE.InstancedBufferAttribute(new Float32Array(all.length), 1).setUsage(THREE.DynamicDrawUsage); ig.setAttribute('iP', ia); ig.setAttribute('iV', iv); ig.instanceCount = 0;
  const vu = { x: 1e9, y: 0, z: 0, fx: 0, fy: 0, fz: 0, p: 0, tout: false };
  /** Imposteurs : retriés seulement quand la vue a vraiment bougé, avec une marge. */
  function couperImp(vue) {
    const e = vue.cam.matrixWorld.elements, p = vue.tout ? 1 : vue.cam.projectionMatrix.elements[0]; if (!vue.tout && !vu.tout && Math.abs(p - vu.p) < p * 0.03 && Math.hypot(vue.x - vu.x, vue.y - vu.y, vue.z - vu.z) < 2.5 && e[8] * vu.fx + e[9] * vu.fy + e[10] * vu.fz > 0.9988) return;
    vu.x = vue.x; vu.y = vue.y; vu.z = vue.z; vu.fx = e[8]; vu.fy = e[9]; vu.fz = e[10]; vu.p = p; vu.tout = vue.tout; const A = ia.array, B = iv.array, near = T1.value - 9, N0 = items.length; let n = 0;
    for (let i = 0; i < all.length; i++) { const t = all[i], d = Math.hypot(t.x - vue.x, t.y - vue.y, t.z - vue.z); if (t.abattu || !vue.tout && (i < N0 && d < near || !vue.test(t.x, t.y + 9 * t.s, t.z, 11 * t.s + 3 + d * 0.09))) continue; const k = n * 4; A[k] = t.x; A[k + 1] = t.y; A[k + 2] = t.z; A[k + 3] = t.s; B[n++] = t.v; }
    ig.instanceCount = n; for (const [a, w] of [[ia, 4], [iv, 1]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; }
  }
  const im = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, alphaTest: 0.4 });
  im.onBeforeCompile = s => { Object.assign(s.uniforms, common, { uIn: T1, tC: { value: rtC.texture }, tN: { value: rtN.texture } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iP; attribute float iV; uniform vec3 uCam; varying vec2 vU; varying float vD, vR; varying vec3 vRight, vFwd, vWp; varying float vNear, vM, vH;')
      .replace('#include <begin_vertex>', `vec2 df = uCam.xz - iP.xz; vD = distance( iP.xyz, uCam ); vec2 fw = df / max( length( df ), 0.01 ); vFwd = vec3( fw.x, 0.0, fw.y ); vRight = vec3( fw.y, 0.0, -fw.x );
        vec3 transformed = iP.xyz + ( vRight * position.x * ${BAKE_W.toFixed(1)} + vec3( 0.0, position.y * ${BAKE_H.toFixed(1)} - 0.6, 0.0 ) ) * iP.w; if ( vD < uIn - 4.5 && max( abs( iP.x ), abs( iP.z ) ) < 240.0 ) transformed = vec3( 0.0, -999.0, 0.0 );
        vNear = max( abs( iP.x ), abs( iP.z ) ) < 240.0 ? 1.0 : 0.0; vR = fract( sin( dot( iP.xz, vec2( 12.98, 78.23 ) ) ) * 4375.85 ); { float r2 = fract( vR * 57.31 ), k = iV * ${VUES}.0 + floor( r2 * ${VUES}.0 ), m = fract( r2 * 91.7 ) > 0.5 ? 1.0 : 0.0; vM = 1.0 - 2.0 * m; vU = vec2( ( mix( uv.x, 1.0 - uv.x, m ) + mod( k, ${NV / 2}.0 ) ) / ${NV / 2}.0, ( uv.y + floor( k / ${NV / 2}.0 ) ) * 0.5 ); vH = uv.y; } vWp = transformed;`)
      .replace('attribute float iV;', 'attribute float iV; uniform float uIn;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tC, tN, uNoise; uniform float uSnow, uWet, uIn, uTime, uHaut; uniform vec3 uTreeTint, uSunDir, uSunCol; varying vec2 vU; varying float vD, vR, vNear, vM, vH; varying vec3 vRight, vFwd, vWp;\n${FADE}`)
      .replace('#include <map_fragment>', `if ( vNear > 0.5 && 1.0 - ign( gl_FragCoord.xy ) > smoothstep( uIn - 4.0, uIn, vD ) + 0.001 ) discard;
        vec4 tx = texture2D( tC, vU ); tx.rgb /= max( tx.a, 0.02 ); vec2 dd = fwidth( vU ) * vec2( ${cw * NV / 2}.0, ${ch * 2}.0 ); float mp = max( 0.0, log2( max( dd.x, dd.y ) ) ), nc = tx.a; tx.a *= 1.0 + 0.24 * mp; tx.a += ( ign( gl_FragCoord.xy + 5.588 * floor( mod( uTime * 60.0, 64.0 ) ) * uHaut ) - 0.5 ) * 0.55; diffuseColor = vec4( tx.rgb * tx.rgb * uTreeTint * mix( vec3( 0.90, 1.04, 0.92 ), vec3( 1.26, 1.14, 0.92 ), vR ) * 0.98, tx.a );`)
      .replace('#include <normal_fragment_begin>', `vec4 tn = texture2D( tN, vU ); vec3 nt = tn.xyz / max( tn.a, 0.02 ) * 2.0 - 1.0; nt.x *= vM; vec3 nw = normalize( vRight * nt.x + vec3( 0.0, nt.y, 0.0 ) + vFwd * nt.z ), normal = normalize( ( viewMatrix * vec4( nw, 0.0 ) ).xyz ), nonPerturbedNormal = normal;
        if ( uSnow > 0.0 ) { float nn = texture2D( uNoise, vWp.xy * 0.21 + vWp.z * 0.1 ).r * 0.5 + texture2D( uNoise, vec2( vWp.x + vWp.z, vWp.y * 1.6 ) * 0.42 ).a * 0.5; diffuseColor.rgb = mix( diffuseColor.rgb * 0.85, vec3( 0.80, 0.85, 0.92 ), uSnow * smoothstep( 0.46, 0.66, nt.y * 0.42 + nn * 0.62 ) * 0.88 ); } diffuseColor.rgb *= 1.0 - 0.3 * uWet; float hh = vH;`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= mix( 0.6, 1.0, hh ); reflectedLight.indirectSpecular *= 0.3;`); };
  im.customProgramCacheKey = () => 'th-imposteur';
  const imp = new THREE.Mesh(ig, im); imp.frustumCulled = false; imp.matrixAutoUpdate = false; imp.name = 'imposteurs';

  const group = new THREE.Group(); group.name = 'foret'; group.add(sc.group, petits.group, imp);
  // --- collision des troncs
  const P = new Float32Array(items.length * 12 * 3), I = new Uint32Array(items.length * 36); let a = 0, b = 0;
  for (const t of items) { const o = a / 3; for (let k = 0; k < 6; k++) { const c = k * 1.0472, R = 0.26 * t.s; P[a++] = t.x + Math.cos(c) * R; P[a++] = t.y - 0.5; P[a++] = t.z + Math.sin(c) * R; P[a++] = t.x + Math.cos(c) * R * 0.75; P[a++] = t.y + 7 * t.s; P[a++] = t.z + Math.sin(c) * R * 0.75; } for (let k = 0; k < 6; k++) { const p = o + k * 2, n = o + (k + 1) % 6 * 2; I[b++] = p; I[b++] = p + 1; I[b++] = n; I[b++] = n; I[b++] = p + 1; I[b++] = n + 1; } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(P, 3)); cg.setIndex(new THREE.BufferAttribute(I, 1));
  const collider = new THREE.Mesh(cg, new THREE.MeshBasicMaterial()); collider.name = 'col-troncs'; collider.visible = false; collider.userData.surface = 'wood';
  // troncs que les gros engins couchent (level/casse.js) : plus le sapin est grand, plus il résiste
  const cassables = items.map((t, i) => { const R = .26 * t.s; return { genre: 'arbre', o: { tenue: 30000 * t.s ** 2.2, masse: 900 * t.s ** 2, haut: 15 * t.s, houppier: .16 }, lots: [], lamps: [], vifs: [], feux: [], mobiles: [], cols: [{ mesh: collider, s: i * 12, n: 12 }], boite: { x: t.x, z: t.z, y0: t.y, y1: t.y + 7 * t.s, hx: R, hz: R, yaw: 0 }, lie(q, base, p) { sc.abat(t, q, base, p); vu.x = 1e9; } }; });
  return { group, collider, items, cassables, cibles: [rtC, rtN], bake, impostors: imp, update: cam => { sc.update(cam); petits.update(cam); }, couper(v) { sc.couper(v); petits.couper(v); couperImp(v); }, couperOmbre(c, v) { sc.couperOmbre(c, v); petits.couperOmbre(c, v); }, setQuality(k) { TP.value = DP * k; T0.value = D0 * k; T1.value = D1 * k; TJ.value = 42 * k; vu.x = 1e9; sc.setScale(k); petits.setScale(k); } };
}
