// Grande carte : le lieu entier en maquette 3D, taillée dans le même relief que la mini-carte. On la tourne, on la penche, on s'en approche.
// Dessinée par le moteur du jeu par-dessus l'image finie, dans le cadre de la carte ; les repères et les noms sont posés dessus en 2D par minicarte.js.
import * as THREE from 'three';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
/** Au-delà de MARCHE mètres d'une case à l'autre, c'est un mur, pas une pente. */
const MARCHE = 1.7;
/** Sols naturels : pentes et falaises restent d'un seul tenant, sans marches. Ordre de SURFACES (player/physics.js) : roche, herbe, neige, eau, terre. */
const NATUREL = new Set([4, 5, 6, 7, 8]), PEAU = [[150, 148, 142], [126, 138, 146], [120, 160, 176], [150, 112, 74], [132, 124, 112], [92, 106, 76], [214, 224, 234], [30, 66, 84], [150, 126, 92]], DESERT = { 4: [176, 116, 74], 5: [198, 158, 106], 8: [204, 160, 106] };
/** Couleurs de la maquette : la matière du sol, éclairée comme la carte à plat. T : teintes de relief.js, F : matière de chaque case. */
export function colorer(T, F, neige, lieu) { const o = new Uint8ClampedArray(T.length); for (let k = 0; k < F.length; k++) { const f = F[k] & 15, i = k * 4, eau = T[i] === 26 && T[i + 1] === 48, c = eau ? PEAU[7] : neige && f !== 2 ? PEAU[6] : (lieu === 'desert' && DESERT[f]) || PEAU[f] || PEAU[0], L = eau ? 1 : .62 + T[i + 1] / 255 * .62; for (let j = 0; j < 3; j++) o[i + j] = c[j] * L; o[i + 3] = T[i + 3]; } return o; }
/** Hauteurs (n × n cases de pas mètres) et teintes de la carte à plat -> maille : dessus lissés, murs droits, tranche au bord. Essayé par relief.test.js. */
export function tailler(H, n, pas, teintes, F = null) {
  const R = n * pas / 2, P = [], C = [], I = []; let bas = Infinity; for (const y of H) if (y < bas) bas = y; bas = (Number.isFinite(bas) ? bas : 0) - 10; const h = (i, j) => i < 0 || j < 0 || i >= n || j >= n ? NaN : H[j * n + i], coins = new Float32Array(n * n * 4), doux = (i, j) => NATUREL.has(F[j * n + i] & 15);
  // coin (a, b) d'une case : la moyenne des voisines qui sont au même étage qu'elle
  const coin = (i, j, a, b) => { const y = h(i, j); let s = y, k = 1; for (const [u, v] of [[a, 0], [0, b], [a, b]]) { const q = h(i + u, j + v); if (Math.abs(q - y) < (F && doux(i, j) && doux(i + u, j + v) ? 60 : MARCHE)) { s += q; k++; } } return s / k; };
  const pt = (x, y, z, r, g, b) => { P.push(x, y, z); C.push(r, g, b); return P.length / 3 - 1; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4; if (!Number.isFinite(h(i, j))) { coins[o] = NaN; continue; } coins[o] = coin(i, j, -1, -1); coins[o + 1] = coin(i, j, 1, -1); coins[o + 2] = coin(i, j, 1, 1); coins[o + 3] = coin(i, j, -1, 1);
    const x = i * pas - R, z = j * pas - R, c = [teintes[o], teintes[o + 1], teintes[o + 2]], a = pt(x, coins[o], z, ...c), b = pt(x + pas, coins[o + 1], z, ...c), d = pt(x + pas, coins[o + 2], z + pas, ...c), e = pt(x, coins[o + 3], z + pas, ...c); I.push(a, e, d, a, d, b); }
  const mur = (x0, z0, x1, z1, a0, a1, b0, b1, t) => { const m = pt(x0, a0, z0, ...t), q = pt(x1, a1, z1, ...t), r = pt(x1, b1, z1, ...t), s = pt(x0, b0, z0, ...t); I.push(m, s, r, m, r, q); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4; if (!Number.isFinite(coins[o])) continue; const x = i * pas - R, z = j * pas - R, t = [0, 1, 2].map(k => teintes[o + k] * .8 + 14), f = (u, v, p, q, X, Z, X1, Z1, a, b) => { const w = ((j + v) * n + i + u) * 4, vide = i + u < 0 || j + v < 0 || i + u >= n || j + v >= n || !Number.isFinite(coins[w]), y0 = vide ? bas : coins[w + a], y1 = vide ? bas : coins[w + b]; if (coins[o + p] - y0 > .02 || coins[o + q] - y1 > .02) mur(X, Z, X1, Z1, coins[o + p], coins[o + q], Math.min(y0, coins[o + p]), Math.min(y1, coins[o + q]), vide ? [30, 33, 38] : t); };
    f(0, -1, 1, 0, x + pas, z, x, z, 2, 3); f(0, 1, 3, 2, x, z + pas, x + pas, z + pas, 0, 1); f(-1, 0, 0, 3, x, z, x, z + pas, 1, 2); f(1, 0, 2, 1, x + pas, z + pas, x + pas, z, 3, 0); }
  return { P: new Float32Array(P), C: new Uint8Array(C.map(v => clamp(v, 0, 255))), I: new Uint32Array(I), bas };
}
export function createMaquette(ctx) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 2, 4000), v = new THREE.Vector3(), d = new THREE.Vector3(), oeil = new THREE.Vector3(), taille = new THREE.Vector2(); let maille = null, X = null, cadre = null;
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uS: { value: new THREE.Vector3(-.5, .74, -.45).normalize() }, uO: { value: new THREE.Vector3() }, uR: { value: 400 } }, vertexColors: true, toneMapped: false,
    vertexShader: 'varying vec3 c, w; void main(){ c = color; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 c, w; uniform vec3 uS, uO; uniform float uR; void main(){ vec3 n = normalize(cross(dFdx(w), dFdy(w))); if (dot(n, cameraPosition - w) < 0.) n = -n; float l = max(0., dot(n, uS)), s = .5 + .5 * n.y; vec3 k = c * (.46 + .22 * s) + c * vec3(1.12, 1.02, .86) * l * .62 + vec3(.02, .035, .05) * (1. - l); float e = length(w.xz - uO.xz); k *= 1. - .34 * smoothstep(uR * .35, uR * 1.15, e); float a = abs(fract(w.y / 10. + .5) - .5) * 10. / max(fwidth(w.y), 1e-4); k *= n.y > .5 && n.y < .995 ? mix(.86, 1., smoothstep(0., 1.3, a)) : 1.; gl_FragColor = vec4(k, 1.); }' });
  const vue = { lacet: 0, pente: .86, loin: 260, cx: 0, cy: 0, cz: 0, l: 0, p: .86, d: 300 };
  /** Hauteur de la maquette sous (x, z). */
  const sol = (x, z) => { const n = X.n, i = (x / X.pas + n / 2) | 0, j = (z / X.pas + n / 2) | 0; return i < 0 || j < 0 || i >= n || j >= n ? NaN : X.H[j * n + i]; };
  return {
    vue, cam, get prete() { return !!maille && !!X; },
    /** Relief d'une époque, tel que minicarte.js l'a creusé. */
    charge(Y) { if (X === Y) return; X = Y; maille?.geometry.dispose(); maille?.removeFromParent(); const q = tailler(Y.H, Y.n, Y.pas, Y.teinte(), Y.F), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q.P, 3)); g.setAttribute('color', new THREE.BufferAttribute(q.C, 3, true)); g.setIndex(new THREE.BufferAttribute(q.I, 1)); maille = new THREE.Mesh(g, mat); maille.frustumCulled = false; scene.add(maille); },
    /** Ouverte : derrière le joueur, penchée, lui au centre. */
    ouvre(P) { const t = X?.S.size ?? 400; Object.assign(vue, { lacet: P.yaw, pente: .8, loin: Math.min(230, t * .55), l: P.yaw - .35, p: 1.25, d: t * 1.1, cx: P.pos.x, cy: P.pos.y, cz: P.pos.z }); },
    tourne(dx, dy) { vue.lacet -= dx; vue.pente = clamp(vue.pente + dy, .22, 1.5); }, approche(k) { vue.loin = clamp(vue.loin * k, 60, (X?.S.size ?? 400) * 1.5); },
    /** r : rectangle à l'écran (CSS). Le regard glisse vers sa place, jamais de saut. */
    place(P, dt, r, W, H) { cadre = { r, W, H }; const e = 1 - Math.exp(-9 * dt); vue.l += (vue.lacet - vue.l) * e; vue.p += (vue.pente - vue.p) * e; vue.d += (vue.loin - vue.d) * e; vue.cx += (P.pos.x - vue.cx) * e; vue.cy += (P.pos.y - vue.cy) * e; vue.cz += (P.pos.z - vue.cz) * e; const c = Math.cos(vue.p) * vue.d; cam.position.set(vue.cx + Math.sin(vue.l) * c, vue.cy + Math.sin(vue.p) * vue.d, vue.cz + Math.cos(vue.l) * c); cam.up.set(0, 1, 0); cam.lookAt(vue.cx, vue.cy, vue.cz); cam.aspect = r.width / r.height; cam.near = Math.max(1, vue.d * .05); cam.far = vue.d + X.S.size * 1.6; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); mat.uniforms.uO.value.set(vue.cx, vue.cy, vue.cz); mat.uniforms.uR.value = X.S.size / 2; },
    /** Du monde au cadre, 0..1 ; z : derrière l'œil si > 1. */
    projette(x, y, z, o) { v.set(x, y, z).project(cam); o.x = v.x * .5 + .5; o.y = .5 - v.y * .5; o.z = v.z; return o; },
    /** Ce point est-il caché par un bâtiment ? */
    cache(x, y, z) { oeil.set(x, y, z); d.subVectors(cam.position, oeil); const L = d.length(); d.divideScalar(L); for (let s = X.pas * 1.4; s < Math.min(L, 260); s += X.pas * .8) { v.copy(oeil).addScaledVector(d, s); if (v.y > X.haut) return false; if (sol(v.x, v.z) > v.y + .6) return true; } return false; },
    dessine() {
      if (!maille || !cadre) return; const r = ctx.renderer, { r: q, W, H } = cadre, t = r.getSize(taille), x = q.left / W * t.x, y = (H - q.bottom) / H * t.y, w = q.width / W * t.x, h = q.height / H * t.y, a = r.autoClear, ombres = r.shadowMap.autoUpdate; r.setRenderTarget(null); r.autoClear = false; r.shadowMap.autoUpdate = false; r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.setScissorTest(true); const ca = r.getClearAlpha(), cc = r.getClearColor(new THREE.Color()); r.setClearColor(0x0d1116, 1); r.clear(true, true, false); r.render(scene, cam); r.setClearColor(cc, ca); r.setScissorTest(false); r.setViewport(0, 0, t.x, t.y); r.autoClear = a; r.shadowMap.autoUpdate = ombres;
    },
  };
}
