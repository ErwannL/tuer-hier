// Vrais rochers scannés (Poly Haven, CC0), préparés par dev/polyhaven/roches.mjs : formes à cinq paliers de détail, une image couleur et une image relief + rugosité par lot.
import * as THREE from 'three';
export const PALIERS = 5;
/** charge(ctx, textures, 'foret' | 'desert') -> { formes: [{ h, l: [BufferGeometry x 5] }], uScan, uScanN }. Les paliers d'une forme partagent leurs sommets. */
export async function chargeRoches(ctx, textures, lot) {
  const b = `assets/world/roches-${lot}`, uScan = { value: textures.load(b + '.webp', { srgb: true, repeat: false }) }, uScanN = { value: textures.load(b + '_n.webp', { repeat: false }) };
  return { formes: lisRoches(await new THREE.FileLoader(ctx.loader).setResponseType('arraybuffer').loadAsync(b + '.bin')), uScan, uScanN };
}
export function lisRoches(buf) {
  const n0 = new DataView(buf).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n0))); let o = 4 + n0;
  const P = new Int16Array(buf, o, J.n * 4); o += J.n * 8; const N = new Int8Array(buf, o, J.n * 4); o += J.n * 4; const T = new Uint16Array(buf, o, J.n * 2); o += J.n * 4; const I = new Uint16Array(buf, o, J.i);
  return J.V.map(({ v: [a, n], h, l }) => { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) p[i * 3 + c] = P[(a + i) * 4 + c] / 32767 * 2;
    const pos = new THREE.BufferAttribute(p, 3), nor = new THREE.BufferAttribute(N.slice(a * 4, (a + n) * 4), 4, true), uv = new THREE.BufferAttribute(T.slice(a * 2, (a + n) * 2), 2, true);
    return { h, l: l.map(([d, k]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setAttribute('uv', uv); g.setIndex(new THREE.BufferAttribute(I.slice(d, d + k), 1)); return g; }) }; });
}
/** Maillage de collision compact d'un palier : seulement les sommets utilisés. */
export function compacte(g) { const I = g.index.array, p = g.attributes.position, vu = new Map(), P = [], J = new Uint32Array(I.length); for (let i = 0; i < I.length; i++) { let k = vu.get(I[i]); if (k === undefined) { vu.set(I[i], k = vu.size); P.push(p.getX(I[i]), p.getY(I[i]), p.getZ(I[i])); } J[i] = k; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(P), 3)); o.setIndex(new THREE.BufferAttribute(J, 1)); return o; }
/** Repère d'image sans tangentes (dérivées), pour lire le relief d'un scan en coordonnées monde. Suppose gx, gy : dérivées de la position monde. */
export const GLSL_SCAN = /* glsl */`
  vec3 reliefScan( vec3 N, vec2 r, vec2 uv, vec3 gx, vec3 gy ) { vec2 a = dFdx( uv ), b = dFdy( uv ); vec3 q1 = cross( gy, N ), q0 = cross( N, gx ), T = q1 * a.x + q0 * b.x, B = q1 * a.y + q0 * b.y; float d = max( dot( T, T ), dot( B, B ) ), k = d == 0.0 ? 0.0 : inversesqrt( d ); return ( T * r.x + B * r.y ) * k; }`;
