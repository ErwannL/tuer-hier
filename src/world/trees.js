// Forêt de sapins : 4 variantes (élancé, ample, dégarni, battu par le vent), trois niveaux de maillage puis imposteurs calculés au chargement.
// L'atlas des rameaux (fir.webp, fir_n.webp) vient de vraies aiguilles : dev/world/sapin.js.
import { occupied } from '../level/footprint.js';
import * as THREE from 'three';
import { Scatter } from './scatter.js';
import { U, rng, smooth } from './shared.js';
import { noise2, pathDistance, anyPadDistance, padDistance, edgeDistance } from './heightmap.js';
import { PADS, SPAWNS } from './layout.js';

const DP = 11, D0 = 26, D1 = 66, TREE_H = 17, VUES = 4, BANDS = [[0.125, 0.12], [0.37, 0.12], [0.592, 0.097], [0.727, 0.036]], RAMEAUX = { v: 0.885, h: 0.11 }, BAKE_W = 9.6, BAKE_H = 19.2;
const VARIANTS = [ // R : rayon des branches basses, base : début du houppier, gap : rameaux manquants, arc : courbure du tronc (m), vent : houppier déporté
  { seed: 5, R: 2.9, base: 0.07, whorls: 29, per: 6, gap: 0.09, bands: [0, 1], pow: 0.8, arc: [0.25, -0.12], vent: 0.10 },
  { seed: 19, R: 4.1, base: 0.04, whorls: 26, per: 7, gap: 0.1, bands: [0, 1, 2], pow: 0.92, arc: [-0.18, 0.22], vent: 0.14 },
  { seed: 37, R: 2.5, base: 0.2, whorls: 25, per: 5, gap: 0.3, bands: [2, 3, 3], pow: 0.66, arc: [0.5, 0.3], vent: 0.22 },
  { seed: 71, R: 3.5, base: 0.1, whorls: 25, per: 6, gap: 0.16, bands: [0, 1, 1, 2], pow: 1.05, arc: [0.62, -0.2], vent: 0.32 },
];
/** Le tronc n'est jamais droit : une courbe lente, plus une reprise vers la cime. h : 0..1. */
const arcX = (v, h) => v.arc[0] * h * h * Math.sin(1.1 + h * 3.1), arcZ = (v, h) => v.arc[1] * h * h * Math.sin(0.7 + h * 3.9);

/** lod -1 : tout près, tiges pleines et rameaux hors du plan ; 0 : complet ; 1 à 3 : branches regroupées, tronc intégré. */
function firGeometry(v, lod) {
  const r = rng(v.seed), r2 = rng(v.seed + 500), P = [], N = [], T = [], A = [], I = [], pres = lod < 0, L0 = Math.max(0, lod);
  const vert = (x, y, z, nx, ny, nz, u, w, t, h) => { const l = Math.hypot(nx, ny, nz) || 1; P.push(x, y, z); N.push(nx / l, ny / l, nz / l); T.push(u, w); A.push(t, h); return P.length / 3 - 1; };
  const whorls = Math.round(v.whorls * [1.2, 0.72, 0.45, 0.3][L0]), per = Math.max(3, v.per - L0), segs = pres ? 4 : L0 ? 1 : 2, fat = [1, 1.35, 1.8, 2.5][L0], ph = v.seed * 1.7;
  /** Branche de longueur L partant de la hauteur h, dans la direction a. */
  const branche = (a, h, f, L, band, { pitch, droop, courbe, half, fold, roule, y0, mort }) => {
    const cx = Math.cos(a), cz = Math.sin(a), ax = arcX(v, h), az = arcZ(v, h), axe = t => [L * t * Math.cos(pitch) + 0.05, y0 + L * t * Math.sin(pitch) - droop * Math.sin(t * 2.2) * 0.8 + droop * 0.62 * t * t, courbe * t * t], rows = []; // retombe puis se relève au bout
    for (let s = 0; s <= segs; s++) { const t = s / segs, [d, y, dev] = axe(t), row = [], creux = pres ? Math.sin(t * 5 + a * 3) * half * 0.07 : 0;
      for (let k = -1; k <= 1; k++) { const o = k * half + dev; row.push(vert(ax + cx * d - cz * o, y - Math.abs(k) * half * fold + k * half * roule + creux, az + cz * d + cx * o, cx * 0.62 - cz * k * 0.42, 0.62 + f * 0.1, cz * 0.62 + cx * k * 0.42, 0.004 + t * 0.99, 1 - (band[0] + k * band[1]), t, h)); }
      rows.push(row); }
    for (let s = 0; s < segs; s++) for (let k = 0; k < 2; k++) { const p = rows[s][k], q = rows[s][k + 1], m = rows[s + 1][k], n = rows[s + 1][k + 1]; I.push(p, q, m, q, n, m); }
    if (!pres) return;
    // tige pleine, puis rameaux de part et d'autre, au-dessus et au-dessous du plan
    const R = 0.012 + L * 0.0085, tg = []; for (let s = 0; s <= 3; s++) { const t = s / 3 * 0.82, [d, y, dev] = axe(t), row = []; for (let k = 0; k < 4; k++) { const q = k % 3 * 2.094, c = Math.cos(q), e = Math.sin(q), w = R * (1 - t * 0.85); row.push(vert(ax + cx * d - cz * (dev + c * w), y + e * w, az + cz * d + cx * (dev + c * w), -cz * c, e, cx * c, 0.05 + t * 0.4, 1 - 0.7265 + (k % 2 - 0.5) * 0.0035, 0.12 + t * 0.4, h)); } tg.push(row); }
    for (let s = 0; s < 3; s++) for (let k = 0; k < 3; k++) I.push(tg[s][k], tg[s][k + 1], tg[s + 1][k], tg[s][k + 1], tg[s + 1][k + 1], tg[s + 1][k]);
    if (mort) return;
    const nr = Math.min(9, Math.max(2, Math.round(L * 2.7)));
    for (let j = 0; j < nr; j++) {
      const t = 0.16 + (j + r2() * 0.8) / nr * 0.8, cote = j % 2 ? 1 : -1, [d, y, dev] = axe(t), ang = a + cote * (0.95 - t * 0.55 + (r2() - 0.5) * 0.4), l = Math.min(1.15, (0.42 + L * 0.17) * (0.75 + r2() * 0.5)) * (1.1 - t * 0.35), monte = 0.12 + (r2() - 0.55) * 0.75, dx = Math.cos(ang), dz = Math.sin(ang), w = l * 0.4, tors = (r2() - 0.5) * 1.1, qx = r2() * 4 | 0, ox = ax + cx * d - cz * dev, oz = az + cz * d + cx * dev, g = [];
      for (let s = 0; s <= 2; s++) { const u = s / 2, dd = l * u, yy = y + Math.sin(monte) * dd - l * 0.22 * u * u; for (let k = -1; k <= 1; k++) { const o = k * w; g.push(vert(ox + dx * dd - dz * o, yy + k * w * tors - Math.abs(k) * w * 0.22, oz + dz * dd + dx * o, cx * 0.5 + dx * 0.25 - dz * k * 0.3, 0.72, cz * 0.5 + dz * 0.25 + dx * k * 0.3, qx * 0.25 + 0.003 + u * 0.243, 1 - (RAMEAUX.v + k * RAMEAUX.h), Math.min(1, t + u * 0.25), h)); } }
      for (let s = 0; s < 2; s++) for (let k = 0; k < 2; k++) { const p = g[s * 3 + k], q = g[s * 3 + k + 1], m = g[s * 3 + 3 + k], n = g[s * 3 + 4 + k]; I.push(p, q, m, q, n, m); }
    }
  };
  for (let w = 0; w < whorls; w++) {
    const f = w / (whorls - 1), h = v.base + (0.985 - v.base) * Math.pow(f, 0.9), a0 = r() * 6.28, vigueur = 0.86 + 0.28 * r();
    for (let b = 0, nb = per + (f > 0.55 ? 1 : 0); b < nb; b++) {
      if (r() < v.gap * (1 - f * 0.7)) continue;
      const a = a0 + (b + (r() - 0.5) * 0.95) / nb * 6.283, lobe = 1 + 0.17 * Math.sin(a * 2 + ph + f * 5) + 0.12 * Math.sin(a * 3 - f * 9 + ph * 2) + v.vent * Math.cos(a); // silhouette bosselée, houppier déporté
      const L = Math.max(0.3, v.R * Math.pow(1 - f, v.pow) * (0.68 + r() * 0.5) * lobe * vigueur * (f < 0.1 ? 0.7 + f * 3 : 1)), vieux = 1 - f, band = BANDS[v.bands[r() * v.bands.length | 0]];
      branche(a, h, f, L, band, { y0: h * TREE_H + (r() - 0.5) * 0.62, pitch: -0.42 + f * 1.1 + (r() - 0.5) * 0.3, droop: vieux * (0.3 + r() * 0.24) * L, courbe: (r() - 0.5) * 0.5 * L, half: Math.min(0.95, L * (band === BANDS[3] ? 0.09 : 0.24)) * fat * (1 - 0.3 * f) * (0.82 + r() * 0.42), fold: 0.24 + r() * 0.3, roule: (r() - 0.5) * 0.7, mort: band === BANDS[3] });
    }
  }
  // chicots et branches mortes sous le houppier
  if (!L0) for (let i = 0; i < 9; i++) { const h = 0.05 + r2() * (v.base + 0.1), L = 0.35 + r2() * 1.3; branche(r2() * 6.28, h, 0.05, L, BANDS[3], { y0: h * TREE_H, pitch: -0.15 - r2() * 0.35, droop: 0.12 * L, courbe: (r2() - 0.5) * 0.4 * L, half: L * 0.09, fold: 0.2, roule: (r2() - 0.5) * 1.6, mort: true }); }
  if (lod > 0) for (let s = 0; s < (lod > 1 ? 2 : 3); s++) { // tronc réduit : quatre faces sur le brun de la tige morte
    const y0 = [0, 0.4, 0.8][s] * TREE_H, y1 = [0.4, 0.8, 1][s] * TREE_H, r0 = [0.24, 0.15, 0.075][s], r1 = [0.15, 0.075, 0.02][s]; for (let k = 0; k < 4; k++) { const a = k * 1.571, b = a + 1.571, q = [[a, y0, r0], [b, y0, r0], [a, y1, r1], [b, y1, r1]].map(([c, y, R]) => vert(arcX(v, y / TREE_H) + Math.cos(c) * R, y, arcZ(v, y / TREE_H) + Math.sin(c) * R, Math.cos(c), 0, Math.sin(c), 0.06, 1 - 0.727, 0.2, y / TREE_H)); I.push(q[0], q[2], q[1], q[1], q[2], q[3]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('aT', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); return g;
}
function trunkGeometry(v) {
  const seed = v.seed;
  const g = new THREE.CylinderGeometry(0.03, 0.27, TREE_H, 14, 14, true).translate(0, TREE_H / 2 - 0.3, 0), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.9 * Math.exp(-Math.max(0, y + 0.2) * 2.4) * (0.7 + 0.5 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 3 + seed)); const h = Math.max(0, y / TREE_H); p.setX(i, p.getX(i) * k + arcX(v, h)); p.setZ(i, p.getZ(i) * k + arcZ(v, h)); uv.setXY(i, uv.getX(i) * 1, uv.getY(i) * 9); }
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
  const nor = textures.load?.('assets/world/fir_n.webp', { repeat: false }) ?? null, leaf = (inT, outT, key) => {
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
          float amas = dens * 0.55 + ( ns - 0.5 ) * 0.75 + ( ng - 0.5 ) * 0.8 + ( nf - 0.5 ) * 0.35 + ( tx.a - 0.5 ) * 0.1, coussin = uSnow * smoothstep( mix( 0.44, 0.34, min( 1.0, mip * 0.5 ) ), 0.54, amas ) * smoothstep( 0.02, 0.12, vT.x ); tx.a = max( tx.a, coussin * smoothstep( 0.42, 0.56, dens ) * ( 1.0 - dessous ) );
          tx.a += ( ign( gl_FragCoord.xy + 5.588 * floor( mod( uTime * 60.0, 64.0 ) ) * uHaut ) - 0.5 ) * min( 0.5, mip * 0.2 ); // bord fondu par l'anticrénelage temporel
          diffuseColor = tx; diffuseColor.rgb *= uTreeTint * mix( vec3( 0.92, 1.04, 0.92 ), vec3( 1.2, 1.12, 0.92 ), vR ) * mix( 0.42, 1.18, vT.x ) * mix( 0.74, 1.0, vT.y );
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
  const depth = () => { const d = new THREE.MeshDepthMaterial({ map: firTex, alphaTest: 0.62, side: THREE.DoubleSide }); d.onBeforeCompile = s => { Object.assign(s.uniforms, common); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aT; uniform float uTime; uniform vec3 uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY); }; d.customProgramCacheKey = () => 'th-sapin-ombre'; return d; };
  const bs = textures.pbr('bark'), bark = new THREE.MeshStandardMaterial({ map: bs.map, normalMap: bs.normalMap, roughnessMap: bs.ormMap, roughness: 1, metalness: 0, color: 0xb9a998 });
  bark.onBeforeCompile = s => { Object.assign(s.uniforms, common, { uOut: T0 });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aT; uniform float uTime; uniform vec3 uWind, uCam; varying vec2 vT; varying float vD; varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = aT; vD = distance( instanceMatrix[3].xyz, uCam ); vNw = mat3( instanceMatrix ) * objectNormal;\n' + SWAY);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uSnow, uWet, uOut; uniform vec3 uWind; uniform sampler2D uNoise; varying vec2 vT; varying float vD; varying vec3 vNw;\n${FADE}`)
      .replace('#include <map_fragment>', `if ( ign( gl_FragCoord.xy ) > 1.0 - smoothstep( uOut - 4.0, uOut, vD ) ) discard;\n#include <map_fragment>\n diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.33 ) ) ), diffuseColor.rgb, 0.55 ) * mix( 0.62, 0.35, smoothstep( 0.08, 0.3, vT.y ) ) * ( 1.0 - 0.35 * uWet );
        float sw = uSnow * smoothstep( 0.80, 1.0, dot( normalize( vNw ).xz, normalize( uWind.xz + 1e-3 ) ) * -0.42 + texture2D( uNoise, vMapUv * vec2( 1.0, 0.35 ) ).r * 0.55 + texture2D( uNoise, vMapUv * vec2( 6.0, 2.0 ) ).a * 0.45 ) * 0.9; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.85, 0.89, 0.94 ), sw );`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= mix( 0.75, 0.3, smoothstep( 0.05, 0.3, vT.y ) );'); };
  bark.customProgramCacheKey = () => 'th-tronc';

  const gp = VARIANTS.map(v => firGeometry(v, -1)), g0 = VARIANTS.map(v => firGeometry(v, 0)), g1 = VARIANTS.map(v => firGeometry(v, 1)), g2 = VARIANTS.map(v => firGeometry(v, 2)), g3 = VARIANTS.map(v => firGeometry(v, 3)), gt = VARIANTS.map(trunkGeometry);
  const sc = new Scatter(items, VARIANTS.map((_, v) => [
    { meshes: [{ geo: gp[v], mat: matP }], from: 0, to: DP }, { meshes: [{ geo: g0[v], mat: mat0 }], from: DP, to: D0, pre: 4 }, { meshes: [{ geo: gt[v], mat: bark }], from: 0, to: D0 }, { meshes: [{ geo: g1[v], mat: mat1 }], from: D0, to: D1, pre: 4 },
    { meshes: [{ geo: g2[v], mat: mat1 }], from: 0, to: 70, ombre: 0 }, { meshes: [{ geo: g3[v], mat: mat1 }], from: 0, to: 130, ombre: 1 }]), { step: 3 });
  const dm = depth(); sc.group.traverse(o => { if (o.isMesh && o.castShadow) o.customDepthMaterial = dm; });

  // --- imposteurs : rendu orthographique de chaque variante (couleur, puis normales)
  const NV = 4 * VUES, cw = 320, ch = 640, mk = () => { const t = new THREE.WebGLRenderTarget(cw * NV / 2, ch * 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); return t; };
  const rtC = mk(), rtN = mk();
  function bake(renderer) {
    const sceneB = new THREE.Scene(), cam = new THREE.OrthographicCamera(-BAKE_W / 2, BAKE_W / 2, BAKE_H - 0.6, -0.6, 0.1, 40); cam.position.set(0, 0, 20);
    const vs = 'attribute vec2 aT; varying vec2 vU, vT; varying vec3 vN; void main() { vU = uv; vT = aT; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
    const frag = n => `uniform sampler2D map; uniform float uBark, uA; varying vec2 vU, vT; varying vec3 vN; void main() { vec3 q = normalize( vN ); q = vec3( q.x * cos( uA ) - q.z * sin( uA ), q.y, q.x * sin( uA ) + q.z * cos( uA ) ); vec4 t = texture2D( map, vU ); if ( uBark < 0.5 && t.a < 0.35 ) discard; ${n ? 'gl_FragColor = vec4( q * 0.5 + 0.5, 1.0 );' : 'vec3 c = uBark > 0.5 ? vec3( 0.045, 0.036, 0.028 ) : t.rgb * mix( 0.3, 1.15, vT.x ) * mix( 0.62, 1.05, vT.y ); gl_FragColor = vec4( sqrt( c ), 1.0 );'} }`;
    const mats = [0, 1].map(n => [0, 1].map(b => new THREE.ShaderMaterial({ uniforms: { map: { value: firTex }, uBark: { value: b }, uA: { value: 0 } }, vertexShader: vs, fragmentShader: frag(n), side: THREE.DoubleSide })));
    const ms = VARIANTS.map((_, v) => { const a = new THREE.Mesh(g0[v]), b = new THREE.Mesh(gt[v]); sceneB.add(a, b); return [a, b]; });
    // chaque case est rendue en double, puis réduite en pesant par l'alpha : contours nets et sans liseré
    const gros = new THREE.WebGLRenderTarget(cw * 2, ch * 2, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: gros.texture } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: `uniform sampler2D t; varying vec2 u; void main() { vec4 s = vec4( 0.0 ); vec3 f = vec3( 0.0 ); for ( int j = 0; j < 2; j++ ) for ( int i = 0; i < 2; i++ ) { vec4 c = texture2D( t, u + ( vec2( i, j ) - 0.5 ) / vec2( ${cw * 2}.0, ${ch * 2}.0 ) ); s += vec4( c.rgb * c.a, c.a ); f += c.rgb; } gl_FragColor = vec4( s.a > 0.0 ? s.rgb / s.a : f * 0.25, s.a * 0.25 ); }` })), sq = new THREE.Scene().add(quad); quad.frustumCulled = false;
    const old = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), ac = renderer.autoClear, sh = renderer.shadowMap.autoUpdate; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
    [rtC, rtN].forEach((rt, n) => { rt.scissorTest = false; rt.viewport.set(0, 0, cw * NV / 2, ch * 2); renderer.setClearColor(n ? 0x80c080 : 0x2a3a20, 0); renderer.setRenderTarget(rt); renderer.clear();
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
        vec4 tx = texture2D( tC, vU ); vec2 dd = fwidth( vU ) * vec2( ${cw * NV / 2}.0, ${ch * 2}.0 ); float mp = max( 0.0, log2( max( dd.x, dd.y ) ) ), nc = tx.a; tx.a *= 1.0 + 0.24 * mp; tx.a += ( ign( gl_FragCoord.xy + 5.588 * floor( mod( uTime * 60.0, 64.0 ) ) * uHaut ) - 0.5 ) * 0.55; diffuseColor = vec4( tx.rgb * tx.rgb * uTreeTint * mix( vec3( 0.90, 1.04, 0.92 ), vec3( 1.26, 1.14, 0.92 ), vR ) * 1.25, tx.a );`)
      .replace('#include <normal_fragment_begin>', `vec3 nt = texture2D( tN, vU ).xyz * 2.0 - 1.0; nt.x *= vM; vec3 nw = normalize( vRight * nt.x + vec3( 0.0, nt.y, 0.0 ) + vFwd * nt.z ), normal = normalize( ( viewMatrix * vec4( nw, 0.0 ) ).xyz ), nonPerturbedNormal = normal;
        if ( uSnow > 0.0 ) { float nn = texture2D( uNoise, vWp.xy * 0.21 + vWp.z * 0.1 ).r * 0.5 + texture2D( uNoise, vec2( vWp.x + vWp.z, vWp.y * 1.6 ) * 0.42 ).a * 0.5; diffuseColor.rgb = mix( diffuseColor.rgb * 0.85, vec3( 0.80, 0.85, 0.92 ), uSnow * smoothstep( 0.46, 0.66, nt.y * 0.42 + nn * 0.62 ) * 0.88 ); } diffuseColor.rgb *= 1.0 - 0.3 * uWet; float hh = vH;`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= mix( 0.6, 1.0, hh ); reflectedLight.indirectSpecular *= 0.3;`); };
  im.customProgramCacheKey = () => 'th-imposteur';
  const imp = new THREE.Mesh(ig, im); imp.frustumCulled = false; imp.matrixAutoUpdate = false; imp.name = 'imposteurs';

  const group = new THREE.Group(); group.name = 'foret'; group.add(sc.group, imp);
  // --- collision des troncs
  const P = new Float32Array(items.length * 12 * 3), I = new Uint32Array(items.length * 36); let a = 0, b = 0;
  for (const t of items) { const o = a / 3; for (let k = 0; k < 6; k++) { const c = k * 1.0472, R = 0.26 * t.s; P[a++] = t.x + Math.cos(c) * R; P[a++] = t.y - 0.5; P[a++] = t.z + Math.sin(c) * R; P[a++] = t.x + Math.cos(c) * R * 0.75; P[a++] = t.y + 7 * t.s; P[a++] = t.z + Math.sin(c) * R * 0.75; } for (let k = 0; k < 6; k++) { const p = o + k * 2, n = o + (k + 1) % 6 * 2; I[b++] = p; I[b++] = p + 1; I[b++] = n; I[b++] = n; I[b++] = p + 1; I[b++] = n + 1; } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(P, 3)); cg.setIndex(new THREE.BufferAttribute(I, 1));
  const collider = new THREE.Mesh(cg, new THREE.MeshBasicMaterial()); collider.name = 'col-troncs'; collider.visible = false; collider.userData.surface = 'wood';
  // troncs que les gros engins couchent (level/casse.js) : plus le sapin est grand, plus il résiste
  const cassables = items.map((t, i) => { const R = .26 * t.s; return { genre: 'arbre', o: { tenue: 30000 * t.s ** 2.2, masse: 900 * t.s ** 2, haut: 15 * t.s, houppier: .16 }, lots: [], lamps: [], vifs: [], feux: [], mobiles: [], cols: [{ mesh: collider, s: i * 12, n: 12 }], boite: { x: t.x, z: t.z, y0: t.y, y1: t.y + 7 * t.s, hx: R, hz: R, yaw: 0 }, lie(q, base, p) { sc.abat(t, q, base, p); vu.x = 1e9; } }; });
  return { group, collider, items, cassables, cibles: [rtC, rtN], bake, impostors: imp, update: cam => sc.update(cam), couper(v) { sc.couper(v); couperImp(v); }, couperOmbre(c, v) { sc.couperOmbre(c, v); }, setQuality(k) { TP.value = DP * k; T0.value = D0 * k; T1.value = D1 * k; vu.x = 1e9; sc.setScale(k); } };
}
