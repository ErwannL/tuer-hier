// Vrais objets et plantes (Poly Haven, CC0) réunis par lot (dev/polyhaven/lots.mjs) : formes nommées à trois paliers, une seule matière par lot.
import * as THREE from 'three';
import { U } from './shared.js'; import { GLSL_SCAN } from './roches.js';
/** lisLot(tampon) -> { nom: { nom, d: [largeur, hauteur, profondeur], l: [près, moyen, loin] } } ; pied de l'objet à l'origine, mètres. */
export function lisLot(buf) {
  const n0 = new DataView(buf).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n0))); let o = 4 + n0;
  const P = new Int16Array(buf, o, J.n * 4); o += J.n * 8; const N = new Int8Array(buf, o, J.n * 4); o += J.n * 4; const T = new Uint16Array(buf, o, J.n * 2); o += J.n * 4; const I = new Uint16Array(buf, o, J.i);
  return Object.fromEntries(J.V.map(({ nom, v: [a, n], s, d, l }) => { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) p[i * 3 + c] = P[(a + i) * 4 + c] / 32767 * s;
    const at = { position: new THREE.BufferAttribute(p, 3), normal: new THREE.BufferAttribute(N.slice(a * 4, (a + n) * 4), 4, true), uv: new THREE.BufferAttribute(T.slice(a * 2, (a + n) * 2), 2, true) };
    return [nom, { nom, d, l: l.map(([d, k]) => { const g = new THREE.BufferGeometry(); for (const c in at) g.setAttribute(c, at[c]); g.setIndex(new THREE.BufferAttribute(I.slice(d, d + k), 1)); return g; }) }]; }));
}
export async function chargeLot(ctx, textures, lot) {
  const b = `assets/world/ph-${lot}`, map = textures.load(b + '.webp', { srgb: true, repeat: false }), rel = textures.load(b + '_n.webp', { repeat: false });
  return { formes: lisLot(await new THREE.FileLoader(ctx.loader).setResponseType('arraybuffer').loadAsync(b + '.bin')), map, rel };
}
/** Matière d'un lot. genre : 'feuille' (alpha = découpe, deux faces, balancement) ou 'objet' (alpha = métal). teinte : uniforme de saison, facultatif. */
export function matiereLot({ map, rel }, genre, { neige = 1, vent = 0, decor = false } = {}) {
  const f = genre === 'feuille', m = new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: f ? 0 : 1, side: f ? THREE.DoubleSide : THREE.FrontSide, vertexColors: decor, ...(f && { alphaTest: .42 }) }); m.name = 'ph:' + genre;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { tRel: { value: rel }, uSnow: U.uSnow, uWet: U.uWet, uNoise: U.uNoise, uTime: U.uTime, uWind: U.uWind });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp, vNm; uniform float uTime; uniform vec3 uWind;').replace('#include <project_vertex>', `
      vec4 wpT = vec4( transformed, 1.0 ); vNm = normal;
      #ifdef USE_INSTANCING
        wpT = instanceMatrix * wpT; vNm = mat3( instanceMatrix ) * vNm;
      #endif
      vNm = mat3( modelMatrix ) * vNm; vWp = ( modelMatrix * wpT ).xyz;
      ${vent ? `{ float h = max( 0.0, position.y ) * ${vent.toFixed(2)}, ph = vWp.x * 0.9 + vWp.z * 0.7; transformed.xz += uWind.xz * h * ( 0.012 + 0.02 * sin( uTime * 2.3 + ph ) + 0.01 * sin( uTime * 5.1 + ph * 3.0 ) ); }` : ''}
      #include <project_vertex>`);
    if (decor) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb;').replace('#include <aomap_fragment>', '{ float a = mix( 0.34, 1.0, vColor.a ); reflectedLight.indirectDiffuse *= a; reflectedLight.indirectSpecular *= a; }'); // décor bâti : teinte de sommet, alpha = part de ciel vue
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp, vNm; uniform sampler2D tRel, uNoise; uniform float uSnow, uWet; float gMetal = 0.0, gRug = 1.0, gNeige = 0.0;\n${GLSL_SCAN}`)
      .replace('#include <map_fragment>', `vec4 tx = texture2D( map, vMapUv, -0.4 ), re = texture2D( tRel, vMapUv, -0.4 ); ${f ? '{ vec2 a = dFdx( vMapUv * 4096.0 ); tx.a *= 1.0 + 0.18 * max( 0.0, 0.5 * log2( dot( a, a ) + 1e-4 ) ); } diffuseColor = tx;' : 'gMetal = tx.a; diffuseColor = vec4( tx.rgb, 1.0 );'} gRug = re.b;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( gRug, 0.06, 1.0 );').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
      .replace('#include <normal_fragment_begin>', `vec3 nw = normalize( vNm ); ${f ? 'if ( ! gl_FrontFacing ) nw = -nw;' : ''} nw = normalize( nw + reliefScan( nw, ( re.xy * 2.0 - 1.0 ), vMapUv, dFdx( vWp ), dFdy( vWp ) ) ); ${f ? 'nw = normalize( nw + vec3( 0.0, 0.25, 0.0 ) );' : ''}
        { float ns = texture2D( uNoise, vWp.xz * 1.3 + vWp.y * 0.4 ).a, eau = uWet${decor ? ' * vColor.a' : ''}, w = uSnow * ${neige.toFixed(2)}${decor ? ' * vColor.a' : ''} * smoothstep( 0.42, 0.70, nw.y + ( ns - 0.5 ) * 0.5 ); gNeige = w; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.80, 0.85, 0.92 ), w ); roughnessFactor = mix( mix( roughnessFactor, roughnessFactor * 0.55 + 0.05, eau * smoothstep( -0.2, 0.6, nw.y ) ), 0.7, w ); metalnessFactor *= 1.0 - w; diffuseColor.rgb *= 1.0 - 0.32 * eau * ( 1.0 - metalnessFactor ); }
        vec3 normal = normalize( ( viewMatrix * vec4( nw, 0.0 ) ).xyz ), nonPerturbedNormal = normal;`)
      .replace('#include <normal_fragment_maps>', ''); };
  m.customProgramCacheKey = () => 'ph-' + genre + neige + vent + decor; return m;
}
