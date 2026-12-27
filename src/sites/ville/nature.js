// Nature de la ville : relief et falaises boisées, montagnes lointaines creusées d'un lac, eau, sapins des pentes, et l'Institut au loin sur sa montagne.
import { createVie } from './vie.js';
import * as THREE from 'three';
import { Scatter } from '../../world/scatter.js'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../../level/builder.js';
import { IMAGES } from './matieres.js';
import { sol, METRO, OUEST, EST, NORD, QUAI } from './relief.js';
const lisse = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const ICI = [-34, 196, -452]; // épaule où l'on voit l'Institut
/** Les parois de l'Institut, vues de la ville, se hachaient en lames : on les érode, davantage près de nous que sur les crêtes lointaines. */
function adoucir(O) {
  let A = Float32Array.from(O), B = new Float32Array(A.length); const N = 512; for (let n = 0; n < 5; n++) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; if (!i || !j || i === N - 1 || j === N - 1) { B[k] = A[k]; continue; } const m = (A[k] * 4 + (A[k - 1] + A[k + 1] + A[k - N] + A[k + N]) * 2 + A[k - N - 1] + A[k - N + 1] + A[k + N - 1] + A[k + N + 1]) / 16, s = Math.max(Math.abs(i - 255.5), Math.abs(j - 255.5)) * 6, w = .95 - .55 * lisse(500, 1200, s); B[k] = A[k] + (m - A[k]) * w; } [A, B] = [B, A]; } return A;
}
/** Montagnes de l'Institut, avec une cuvette au sud : le lac s'ouvre devant les quais et se referme au loin. */
function cuvette(bin) {
  const F = new Int16Array(bin.slice(0)), O = adoucir(new Int16Array(bin)); for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) {
    const x = (i + .5) * 6 - 1536, z = (j + .5) * 6 - 1536, k = j * 512 + i, y = O[k] / 10, b = 60 * Math.sin(x * .011 + z * .004) + 34 * Math.sin(x * .027 - 1), e = Math.hypot(x / (760 + b), (z - 640) / 470), lac = 1 - lisse(.82, 1.12, e), s = Math.max(Math.abs(x), Math.abs(z)), pres = 1 - lisse(330, 520, s);
    let h = y; if (z < 300) h = Math.max(h, (sol(Math.max(z, -292)) + 26 + (s - 292) * .62) * pres * lisse(300, 180, z)); h = h + (-9 - h) * lac; h += (ICI[1] - h) * (1 - lisse(52, 120, Math.hypot(x - ICI[0], z - ICI[2]))); F[k] = Math.max(-90, h * 10);
  } return F.buffer;
}
/** Normales et occlusion du relief jouable, pour le sol proche. */
function proche(h, S, n = 384) { const d = new Uint8Array(n * n * 4), c = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) * c - S / 2, z = (j + .5) * c - S / 2, a = h(x - 1, z) - h(x + 1, z), b = h(x, z - 1) - h(x, z + 1), l = 1 / Math.hypot(a, 2, b), k = (j * n + i) * 4, m = (h(x - 5, z) + h(x + 5, z) + h(x, z - 5) + h(x, z + 5)) / 4 - h(x, z); d[k] = (a * l * .5 + .5) * 255; d[k + 1] = (b * l * .5 + .5) * 255; d[k + 2] = 255 * Math.min(1, Math.max(.45, 1 - m * .09)); d[k + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

/** Sapin vu de loin : jupes de branches dentelées, claires au bout, sombres au cœur. et : étages ; n : branches par étage (moins, mais plus larges, pour les arbres du lointain). */
function sapin(seed, et = 7, n = 9) {
  const r = rng(seed), P = [], C = [], N = [], H = 13; for (let e = 0; e < et; e++) { const f = e / et, y = 1.2 + f * (H - 2.6), R = (1 - f) ** .85 * 3 + .35, h = (2.9 - f * 1.1) * (et < 7 ? 6.2 / et : 1), a0 = r() * 6; for (let i = 0; i < n; i++) { const a = a0 + i * 6.2832 / n, b = a + 3.1416 / n * 1.15, c = a - 3.1416 / n * 1.15, q = R * r.r(.78, 1.18), y0 = y - r() * .5, g = r.r(.8, 1.2); const T = [[0, y + h, 0, .35], [Math.sin(c) * q * .55, y + .5, Math.cos(c) * q * .55, .55], [Math.sin(a) * q, y0, Math.cos(a) * q, 1], [0, y + h, 0, .35], [Math.sin(a) * q, y0, Math.cos(a) * q, 1], [Math.sin(b) * q * .55, y + .5, Math.cos(b) * q * .55, .55]]; for (const v of T) { P.push(v[0], v[1], v[2]); N.push(Math.sin(a) * .8, .55, Math.cos(a) * .8); C.push(.030 * v[3] * g, .056 * v[3] * g, .030 * v[3] * g); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
function foret(ctx, terrain, U) {
  const r = rng(4242), L = [], m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), h = terrain.meshY, F = terrain.farAt, S = 320; const poser = (x, z, y, s) => { e.set(r.s(.05), r() * 6.28, r.s(.05)); L.push({ x, y: y - .7, z, v: r.i(0, 3), m: m4.compose(p3.set(x, y - .7, z), q4.setFromEuler(e), s3.set(s, s * r.r(.9, 1.25), s)).clone(), ref: 1, h: 6.5 * s, r: 9 * s }); };
  for (let i = 0; i < 3400; i++) { const c = r(), u = r.r(-S, S); let x, z; if (c < .36) { x = -r.r(OUEST * -1 + 4, S); z = u; } else if (c < .7) { x = r.r(EST + 4, S); z = u; } else { x = u; z = -r.r(-NORD + 4, S); } if (z > 226) continue; const y = h(x, z); if (terrain.slopeAt(x, z) < .3) continue; poser(x, z, y, r.r(.55, 1.05)); }
  const nf = { low: 1400, medium: 3600, high: 7600, ultra: 11000 }[ctx.settings.quality] ?? 7600; for (let i = 0, q = 0; q < nf && i < nf * 7; i++) { const a = r() * 6.2832, d = 326 + r() ** 1.6 * 720, m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), x = Math.cos(a) / m * d, z = Math.sin(a) / m * d, y = F(x, z); if (Math.hypot(x - ICI[0], z - ICI[2]) < 62 || y < 1.5 || y > 215 + 60 * Math.sin(x * .013 + z * .009)) continue; const nx = F(x - 6, z) - F(x + 6, z), nz = F(x, z - 6) - F(x, z + 6); if (12 / Math.hypot(nx, 12, nz) < .40) continue; if (Math.sin(x * .021 + z * .013) + Math.sin(z * .031 - x * .017) < -.75) continue; poser(x, z, y, r.r(.6, 1.3)); q++; }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide, envMapIntensity: .7 }); mat.onBeforeCompile = s => { s.uniforms.uTreeTint = U.uTreeTint; s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n { vec2 q = fract( instanceMatrix[ 3 ].xz * vec2( 0.371, 0.293 ) ); vColor.rgb *= vec3( 0.75 + 0.45 * q.x, 0.85 + 0.3 * fract( q.x * 7.0 + q.y ), 0.7 + 0.35 * q.y ); }'); /* chaque arbre sa teinte */ s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTreeTint;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= uTreeTint;'); };
  const [g0, g1, g2] = [[7, 9], [5, 6], [4, 4]].map(([a, b]) => [11, 23, 57].map(k => sapin(k, a, b))), n = (geo, from, to) => ({ meshes: [{ geo, mat }], from, to, hard: true });
  const sc = new Scatter(L, g0.map((a, v) => [n(a, 0, 110), n(g1[v], 110, 300), n(g2[v], 300, 1e5)]), { step: 6 }); sc.group.name = 'sapins'; sc.group.traverse(o => { o.receiveShadow = false; }); return sc;
}
/** L'Institut Lété vu de la ville : socle, couronne, tour et câbles du téléphérique, sur son épaule de montagne. */
function institut(F) {
  const [x, , z] = ICI, y = F(x, z) - 2, M = (g, a, b, c) => g.translate(a, b, c), cyl = (r0, r1, h, a, b, c, n = 28) => M(new THREE.CylinderGeometry(r0, r1, h, n), a, b + h / 2, c), box = (sx, sy, sz, a, b, c) => M(new THREE.BoxGeometry(sx, sy, sz), a, b + sy / 2, c), beton = [cyl(38, 44, 22, 0, -6, 0), cyl(30, 34, 5, 0, 16, 0), cyl(24, 21, 4, 0, 26, 0), cyl(7.5, 9.5, 58, 0, 18, 0), cyl(14, 10, 5, 0, 58, 0), cyl(14, 14, 2.4, 0, 63, 0), cyl(5, 5, 9, 0, 70, 0), cyl(.5, .9, 22, 0, 79, 0, 6), box(44, 11, 16, -46, 4, 10), box(30, 8, 14, 44, 2, 16), box(12, 20, 12, -66, 0, 4)];
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; beton.push(box(2, 12, 2, Math.sin(a) * 26, 16, Math.cos(a) * 26)); } const corps = new THREE.Mesh(mergeGeometries(beton), new THREE.MeshStandardMaterial({ color: 0x8a8880, roughness: .9 })), feu = [], bande = (R, h, b, n, p) => { for (let i = 0; i < n; i++) if ((i * 7 % 11) / 11 < p) { const a = i / n * 6.2832; const g = new THREE.PlaneGeometry(R * 6.2832 / n * .62, h); g.rotateY(a); g.translate(Math.sin(a) * R, b, Math.cos(a) * R); feu.push(g); } };
  bande(14.15, 1.3, 64.3, 40, .9); bande(41.2, 1.6, 9.5, 64, .5); bande(42.6, 1.6, 3.5, 64, .35); bande(34.3, 1.2, 18, 50, .6); for (let i = 0; i < 9; i++) feu.push(new THREE.PlaneGeometry(2.6, 1.4).translate(-64 + i * 4.4, 10, 18.2));
  const fen = new THREE.Mesh(mergeGeometries(feu), new THREE.MeshBasicMaterial({ color: 0xffffff })), bal = new THREE.Mesh(mergeGeometries([new THREE.SphereGeometry(1.1, 8, 6).translate(0, 102, 0), new THREE.SphereGeometry(.7, 8, 6).translate(14, 67, 0), new THREE.SphereGeometry(.7, 8, 6).translate(-14, 67, 0)]), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const g = new THREE.Group(); g.add(corps, fen, bal); g.position.set(x, y, z); g.scale.setScalar(1.12); g.name = 'institut-au-loin'; return { g, regler(L) { const n = L.sun.power < 3; fen.material.color.setRGB(...(n ? [9, 6.2, 3.2] : [1.5, .95, .5])); bal.material.color.setRGB(...(n ? [26, 1.6, .8] : [5, .5, .3])); }, t: (T) => { bal.visible = T % 2.4 < 1.5; } };
}

export async function nature(ctx, { site, U, ground, textures, far, buildTerrain, bord, pause, creerEau }) {
  const g = new THREE.Group(), T = { uHeight: { value: null }, uMask: { value: null } }; g.name = 'nature:' + site.id; await textures.preload(IMAGES);
  const terrain = await buildTerrain(ctx, ground, cuvette(far), T, site); await pause(); const uNear = proche(site.height, site.size); await pause();
  const sapins = foret(ctx, terrain, U), loin = institut(terrain.farAt), water = creerEau(); water.mesh.geometry.dispose(); water.mesh.geometry = new THREE.PlaneGeometry(1900, 960, 1, 1).rotateX(-Math.PI / 2).translate(0, site.waterY, QUAI - 1 + 480); // le lac va du quai aux montagnes du sud
  water.mesh.material.fragmentShader = water.mesh.material.fragmentShader.replace('> 239.5', '> 319.0').replace('dep = 9.0', 'dep = 9.0'); let t = 0; const vie = createVie(ctx); g.add(terrain.group, sapins.group, loin.g, water.mesh, vie.group);
  const surf = (x, z) => x > OUEST && x < EST && z > NORD && z < QUAI ? 'concrete' : z >= QUAI ? 'dirt' : 'grass';
  return { site, group: g, terrain, water, sol: terrain.sol, colliders: [terrain.collider, bord(site.size, -30, 190)], hauteur: T.uHeight.value, masque: T.uMask.value, uNear, capture: [4, 26, 6], reflet: [0, 3, 262], cache: [], cacheReflet: [water.mesh],
    solPied: (x, z) => x > OUEST && x < EST && z > NORD && z < QUAI && !(x > METRO[0] && x < METRO[2] && z > METRO[1] && z < METRO[3]) ? sol(z) : terrain.meshY(x, z),
    update(c, dt) { t += dt; loin.t(t); sapins.update(c); vie.update(c, dt); }, couper(v) { sapins.couper(v); }, couperTout(v) { sapins.couper(v); }, couperOmbre() {}, qualite() {},
    epoque(L) { vie.epoque(L); water.set(L); loin.regler(L); terrain.collider.userData.surface = 'dirt'; terrain.collider.userData.surfaceAt = surf; }, surfaceAt: surf };
}
