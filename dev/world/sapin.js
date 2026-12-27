// Atlas des rameaux de sapin : de vraies aiguilles, rendues de dessus. Page pilotée par sapin.mjs, qui écrit fir.webp et fir_n.webp.
import * as THREE from 'three';
const S = 4096, rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// repère : x, y en unités d'image (0..1, y vers le bas), z vers l'œil. Un rameau de 3 m tient dans la largeur.
const seg = [], tige = []; let r = rng(7), ecr = null; // ecr : [axe, facteur] écrase la branche en hauteur, l'image est plus étroite que l'objet
const N = (a, b) => a + (b - a) * r();
/** Aiguille : lame à trois faces, du pied p vers d. */
function aiguille(p, d, l, w, c) { seg.push([p, d, l, w, c, ecr]); }
function brin(P, w0, w1, c) { for (let i = 0; i < P.length - 1; i++) { const a = i / (P.length - 1), b = (i + 1) / (P.length - 1); tige.push([P[i], P[i + 1], w0 + (w1 - w0) * a, w0 + (w1 - w0) * b, c, ecr]); } }
/** Pousse garnie d'aiguilles tout autour, plus serrées et plus claires au bout. */
function pousse(p, a, el, L, { ln = .0075, pas = .00062, vide = 0, teinte = 1, mort = 0, plie = 0, w = .00125 } = {}) {
  const n = Math.max(3, Math.round(L / .012)), P = [p]; let x = p[0], y = p[1], z = p[2], A = a, E = el; for (let i = 0; i < n; i++) { x += Math.cos(A) * Math.cos(E) * L / n; y += Math.sin(A) * Math.cos(E) * L / n; z += Math.sin(E) * L / n; A += plie / n + N(-.05, .05); E += N(-.05, .05); P.push([x, y, z]); }
  brin(P, w * 1.5, w * .6, mort > .8 ? [.17, .14, .11] : [.085, .058, .034]); const m = L / pas;
  for (let i = 0; i < m; i++) { const t = i / m; if (r() < vide || r() < mort) continue; const f = t * n, k = Math.min(n - 1, f | 0), g = f - k, q = [0, 1, 2].map(o => P[k][o] + (P[k + 1][o] - P[k][o]) * g), ax = Math.atan2(P[k + 1][1] - P[k][1], P[k + 1][0] - P[k][0]);
    let ph = i * 2.4 + N(-.5, .5); let s = Math.cos(ph), u = Math.sin(ph); if (u < -.2) u *= .5; const av = N(.55, .95) - .35 * t * t, c = Math.cos(av), e = Math.sin(av), l = ln * N(.72, 1.1) * (1 - .35 * t ** 4) * (.75 + .25 * Math.min(1, t * 6));
    const jeune = t > .72 ? (t - .72) / .28 : 0, v = teinte * N(.72, 1.22), sec = r() < .012; let col = [.042 + .034 * jeune, .094 + .062 * jeune, .032 + .01 * jeune]; if (sec) col = [.2, .12, .045]; else if (r() < .2) col = [col[0] * .85, col[1] * .95, col[2] * 1.25];
    aiguille(q, [Math.cos(ax) * c - Math.sin(ax) * e * s, Math.sin(ax) * c + Math.cos(ax) * e * s, e * u], l, .00075, col.map(o => o * v)); }
  if (mort < .5) for (let k = 0; k < 5; k++) aiguille(P[n], [Math.cos(A) * .8, Math.sin(A) * .8, .5], ln * .3, .0014, [.13, .075, .04]); // bourgeon
  return P;
}
/** Branche plate : tige maîtresse, pousses alternées, pousses de second rang. y0 : axe, h : demi-hauteur. */
function branche(y0, h, graine, { x0 = .004, x1 = .985, nb = 26, creux = 0, mort = 0, ln = .0112 } = {}) {
  r = rng(graine); ecr = [y0, mort ? 1 : .6]; h /= ecr[1]; const W = x1 - x0, n = 40, P = []; for (let i = 0; i <= n; i++) { const t = i / n; P.push([x0 + W * t, y0 + Math.sin(t * 3.4 + graine) * h * .07 * t, 0]); }
  brin(P, mort ? .0036 : .0042, .001, mort ? [.13, .11, .09] : [.075, .052, .034]);
  if (!mort) pousse(P[33].slice(), 0, 0, W * .165, { ln: ln * 1.1 });
  for (let i = 0; i < nb; i++) for (const s of [-1, 1]) {
    const t = .03 + (i + N(.1, .9) + (s > 0 ? .5 : 0)) / nb * .9; if (t > .97 || r() < creux * (1.2 - t)) continue; const k = Math.min(n, t * n | 0), p = P[k].slice(), prof = Math.sin(Math.min(1, t * 4 + .12) * 1.57) * Math.pow(1 - t, .5) * (mort ? 2.4 : 1.34);
    const l = h * prof * N(.72, 1.02) * .98, a = s * (1.12 - .42 * t + N(-.13, .13)), v = N(.62, 1.18), el = N(-.28, .3); if (l < .008) continue;
    const Q = pousse(p, a, el, l * 1.02, { ln, teinte: v, mort, vide: creux * .2, plie: -s * .22, w: .0014 }), nq = Q.length - 1;
    const m = Math.max(1, Math.round(l / .019)); for (let j = 1; j <= m; j++) for (const q of [-1, 1]) { const u = j / (m + 1); if (r() < .07 + creux * .4) continue; const b = Q[Math.min(nq, u * nq | 0)], ll = l * (1 - u) * N(.45, .8); if (ll < .008) continue; pousse(b.slice(), a - s * .22 * u + q * N(.62, .92), el + N(-.35, .35), ll, { ln: ln * .94, teinte: v * N(.82, 1.12), mort, vide: creux * .25, w: .001 }); }
  }
}
/** Rameau de bout de branche, vu de près : trois ordres, aiguilles plus grandes. */
function rameau(x0, y0, w, h, graine, o = {}) { r = rng(graine); ecr = null; const n = 14, P = pousse([x0 + .003, y0, 0], N(-.05, .05), 0, w * .9, { ln: .0165, pas: .0008, w: .002, ...o }), nq = P.length - 1; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const t = .06 + (i + (s > 0 ? .5 : 0)) / n * .78, l = h * .92 * Math.sin(Math.min(1, t * 3) * 1.57) * Math.pow(1 - t, .6) * N(.72, 1.05); if (r() < (o.creux || .04) || l < .02) continue; const a = s * (.98 - .25 * t + N(-.12, .12)), Q = pousse(P[Math.round(t * nq)].slice(), a, N(-.3, .3), l, { ln: .0155, pas: .0008, teinte: N(.7, 1.15), w: .0016, plie: -s * .2, ...o }); if (l > .055) for (const q of [-1, 1]) for (const u of [.32, .6]) if (r() > .15) pousse(Q[Math.round(u * (Q.length - 1))].slice(), a + q * N(.6, .85), N(-.4, .4), l * (1 - u) * N(.5, .75), { ln: .0145, pas: .0008, teinte: N(.75, 1.1), w: .0013, ...o }); } }
branche(.125, .118, 3, { nb: 29 }); branche(.37, .118, 11, { nb: 27, creux: .1 }); branche(.592, .094, 23, { nb: 23, creux: .28 }); branche(.727, .036, 31, { nb: 19, creux: .2, mort: .93, ln: .007 });
rameau(0, .885, .25, .105, 41); rameau(.25, .885, .25, .098, 57); rameau(.5, .885, .25, .092, 63, { vide: .12 }); rameau(.75, .885, .25, .085, 79, { vide: .3, creux: .25 });

const R = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, antialias: false }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 1, 0, -1, -2, 2); cam.position.z = 0;
let E = null; const P = [], Nn = [], C = [], add = (v, n, c) => { P.push(v[0], E ? -(E[0] + (v[1] - E[0]) * E[1]) : -v[1], v[2]); Nn.push(n[0], -n[1], n[2]); C.push(...c); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nz = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
function fut(a, b, wa, wb, ca, cb, nb = 4) { const d = nz([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = nz(cross(d, Math.abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), u = cross(s, d); for (let k = 0; k < nb; k++) { const q = [k, k + 1].map(i => { const t = i / nb * Math.PI * 2, c = Math.cos(t), e = Math.sin(t); return [0, 1, 2].map(o => s[o] * c + u[o] * e); }), v = (p, w, n) => [0, 1, 2].map(o => p[o] + n[o] * w); const A = v(a, wa, q[0]), B = v(a, wa, q[1]), D = v(b, wb, q[0]), E = v(b, wb, q[1]); for (const [x, n, c] of [[A, q[0], ca], [B, q[1], ca], [E, q[1], cb], [A, q[0], ca], [E, q[1], cb], [D, q[0], cb]]) add(x, n, c); } }
for (const [p, d, l, w, c, e] of seg) { E = e; const n = nz(d); fut(p, p.map((v, o) => v + n[o] * l), w, w * .35, c.map(v => v * .8), c.map(v => v * 1.18), 3); }
for (const [a, b, wa, wb, c, e] of tige) E = e, fut(a, b, wa, wb, c, c, 6);
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
const mk = f => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'attribute vec3 color; varying vec3 n, c; varying float z; void main() { n = normal; c = color; z = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec3 n, c; varying float z; void main() { ' + f + ' }' });
// couleur : dessous de la branche plus sombre (les aiguilles du dessus lui font de l'ombre), arête claire sur la lame
const m = new THREE.Mesh(g, null); m.frustumCulled = false; sc.add(m); const M = [mk('vec3 q = normalize( n ); float o = mix( .42, 1.1, smoothstep( -.016, .012, z ) ) * mix( .72, 1.1, smoothstep( -.2, .9, q.z ) ); gl_FragColor = vec4( pow( c * o, vec3( 1. / 2.2 ) ), 1. );'), mk('vec3 q = normalize( n ); if ( q.z < 0. ) q.z = -q.z; q = normalize( vec3( q.xy * .8, q.z + .35 ) ); gl_FragColor = vec4( q * .5 + .5, 1. );')];
const T = 1024, rt = new THREE.WebGLRenderTarget(T, T); window.ready = Promise.resolve();
/** Tuile (i, j) de la passe k, en base64 (RVBA, ligne du bas d'abord). */
window.tuile = (k, i, j) => { m.material = M[k]; cam.setViewOffset(S, S, i * T, j * T, T, T); cam.updateProjectionMatrix(); R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(sc, cam); const b = new Uint8Array(T * T * 4); R.readRenderTargetPixels(rt, 0, 0, T, T, b); let s = ''; for (let q = 0; q < b.length; q += 32768) s += String.fromCharCode.apply(null, b.subarray(q, q + 32768)); return btoa(s); };
window.bilan = () => ({ aiguilles: seg.length, tri: P.length / 9 });
