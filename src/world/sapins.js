// Vrais sapins (Poly Haven, CC0), préparés par dev/polyhaven/sapins.mjs : chaque arbre est la liste des poses de ses rameaux, montés ici en cartes pliées, plus son bois.
import * as THREE from 'three';
const V3 = THREE.Vector3;
/** charge(ctx) -> [{ pres, moyen, loin, ombre, ombreLoin, bois: [près, moyen, loin], h }], une entrée par variante d'arbre. Géométries avec aT : (part du tronc à la pointe, hauteur 0..1). */
export async function chargeSapins(ctx) {
  return lisSapins(await new THREE.FileLoader(ctx.loader).setResponseType('arraybuffer').loadAsync('assets/world/sapins.bin'));
}
export function lisSapins(buf) {
  const n0 = new DataView(buf).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n0))); let o = 4 + n0;
  const R = new DataView(buf, o, J.nr * 16); o += J.nr * 16; const P = new Int16Array(buf, o, J.nv * 4); o += J.nv * 8; const N = new Int8Array(buf, o, J.nv * 4); o += J.nv * 4; const U = new Int16Array(buf, o, J.nv * 2); o += J.nv * 4; const I = new Uint16Array(buf, o, J.ni);
  return J.arbres.map(a => arbre(J.modeles, R, a, { P, N, U, I }));
}
function arbre(modeles, R, { r: [d, n], v: [v0, nv], l, h }, B) {
  const poses = [], q = new THREE.Quaternion(), p = new V3(), rayon = new Float32Array(24).fill(.4); // rayon du houppier par tranche de hauteur
  for (let i = 0; i < n; i++) { const o = (d + i) * 16, g = k => R.getInt16(o + k * 2, true) / 32767, m = modeles[R.getUint8(o + 15)], x = { t: [g(0) * 24, g(1) * 24, g(2) * 24], q: [g(3), g(4), g(5), g(6)], s: R.getUint8(o + 14) / 80, m }; poses.push(x); const e = Math.hypot(x.t[0], x.t[2]) + m[0].w * x.s * .45, c = Math.max(0, Math.min(23, x.t[1] / h * 24 | 0)); for (const k of [c - 1, c, c + 1]) if (k >= 0 && k < 24) rayon[k] = Math.max(rayon[k], e); }
  const monte = (choix, cartes, pas, gros = 1) => { // pas : 2, carte pliée de 3 x 3 sommets ; 1, simple rectangle
    const L = poses.filter(choix), k = pas + 1, C = L.reduce((s, x) => s + cartes(x.m).length, 0), P = new Float32Array(C * k * k * 3), N = new Float32Array(P.length), T = new Float32Array(C * k * k * 2), A = new Float32Array(T.length), I = new (C * k * k > 65535 ? Uint32Array : Uint16Array)(C * pas * pas * 6), w = new V3(), nz = new V3(); let v = 0, j = 0;
    for (const x of L) { q.set(...x.q).normalize(); p.set(...x.t); const s = x.s;
      for (const c of cartes(x.m)) { const a = c.a, v1 = v; nz.set(a[6], a[7], a[8]).applyQuaternion(q); if (nz.y < 0) nz.negate();
        for (let y = 0; y < k; y++) for (let z = 0; z < k; z++) { const fx = z / pas, fy = y / pas, X = c.lo[0] + c.w * (.5 + (fx - .5) * gros), Y = c.lo[1] + c.h * (.5 + (fy - .5) * gros), Z = pas > 1 ? c.z[y * 3 + z] : 0;
          w.set(c.o[0] + a[0] * X + a[3] * Y + a[6] * Z, c.o[1] + a[1] * X + a[4] * Y + a[7] * Z, c.o[2] + a[2] * X + a[5] * Y + a[8] * Z).multiplyScalar(s).applyQuaternion(q).add(p); const e = Math.hypot(w.x, w.z), hh = Math.max(0, Math.min(1, w.y / h)), rr = rayon[Math.min(23, hh * 24 | 0)], ex = w.x / (e + .15), ez = w.z / (e + .15);
          P[v * 3] = w.x; P[v * 3 + 1] = w.y; P[v * 3 + 2] = w.z; let a1 = nz.x * .55 + ex * .55, a2 = nz.y * .55 + .32, a3 = nz.z * .55 + ez * .55; const m = Math.hypot(a1, a2, a3); N[v * 3] = a1 / m; N[v * 3 + 1] = a2 / m; N[v * 3 + 2] = a3 / m;
          T[v * 2] = c.uv[0] + fx * c.uv[2]; T[v * 2 + 1] = c.uv[1] + fy * c.uv[3]; A[v * 2] = Math.min(1, .12 + .88 * (e / rr) ** .8); A[v * 2 + 1] = hh; v++; }
        for (let y = 0; y < pas; y++) for (let z = 0; z < pas; z++) { const g = v1 + y * k + z; I[j++] = g; I[j++] = g + 1; I[j++] = g + k; I[j++] = g + 1; I[j++] = g + k + 1; I[j++] = g + k; } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setAttribute('aT', new THREE.BufferAttribute(A, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g; };
  const entier = m => [m[0]], tiges = m => m.length > 2 ? m.slice(1) : [m[0]]; poses.forEach((x, i) => { x.i = i; });
  const bp = new Float32Array(nv * 3), ba = new Float32Array(nv * 2), bu = new Float32Array(nv * 2); for (let i = 0; i < nv; i++) { for (let c = 0; c < 3; c++) bp[i * 3 + c] = B.P[(v0 + i) * 4 + c] / 32767 * 24; bu[i * 2] = B.U[(v0 + i) * 2] / 1000; bu[i * 2 + 1] = B.U[(v0 + i) * 2 + 1] / 1000; const y = Math.max(0, bp[i * 3 + 1] / h), e = Math.hypot(bp[i * 3], bp[i * 3 + 2]); ba[i * 2] = e > .35 ? Math.min(1, e / rayon[Math.min(23, y * 24 | 0)]) : 0; ba[i * 2 + 1] = Math.min(1, y); }
  const at = { position: new THREE.BufferAttribute(bp, 3), normal: new THREE.BufferAttribute(B.N.slice(v0 * 4, (v0 + nv) * 4), 4, true), uv: new THREE.BufferAttribute(bu, 2), aT: new THREE.BufferAttribute(ba, 2) }, bois = l.map(([a, c]) => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(B.I.slice(a, a + c), 1)); return g; });
  const grand = x => x.m[0].w > .5, clair = poses.filter(grand).length > 260 ? x => grand(x) && x.i % 5 < 3 : grand;
  return { h, bois, pres: monte(() => true, tiges, 2), moyen: monte(() => true, entier, 2), loin: monte(clair, entier, 1, 1.18), ombre: monte(grand, entier, 1), ombreLoin: monte(x => grand(x) && x.i % 2 === 0, entier, 1, 1.3) };
}
