// Tuyaux d'air de l'agent : du dosseret au casque. Leurs deux bouts sont vissés (l'un au buste, l'autre à la tête) et le milieu suit une courbe de longueur constante :
// il se tend quand la tête s'éloigne et fait une boucle quand elle se rapproche. Portés par les os du manteau, que seule la cible utilise (6 par tuyau).
// Partagé avec la cuisson (dev/actors/bake/agent.mjs) : même courbe au repos.
import * as THREE from 'three';
import { B, REST } from './rig.js';
export const TUYAU = { n: 6, a: [.075, 1.436, .177], da: [.20, .72, .66], b: [.036, 1.602, .128], db: [.30, -.22, .93], h: .088 };
/** Point (et tangente dans d) de la courbe de Bézier P0..P3 en t. */
export function bezier(P, t, o, d) { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t, x = 3 * u * u, y = 6 * u * t, z = 3 * t * t; for (let k = 0; k < 3; k++) { const i = P[k], j = P[3 + k], l = P[6 + k], m = P[9 + k]; o[k] = a * i + b * j + c * l + e * m; if (d) d[k] = x * (j - i) + y * (l - j) + z * (m - l); } return o; }
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, DA = unit(TUYAU.da), DB = unit(TUYAU.db);
/** Points de contrôle au repos du tuyau droit (s = 1) ou gauche (s = -1). */
export const repos = s => { const { a, b, h } = TUYAU, m = v => [v[0] * s, v[1], v[2]]; return [...m(a), ...m(a.map((v, i) => v + DA[i] * h)), ...m(b.map((v, i) => v + DB[i] * h)), ...m(b)]; };
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, N = TUYAU.n, C = new Float64Array(12), o = [0, 0, 0], d = [0, 0, 0], a = new V3(), b = new V3(), da = new V3(), db = new V3(), v = new V3(), t0 = new V3(), q = new Q4();
const G = [1, -1].map(s => { const P = repos(s), J = []; for (let i = 0; i < N; i++) { const p = [0, 0, 0], t = [0, 0, 0]; bezier(P, i / (N - 1), p, t); J.push({ p: new V3(...p), t: new V3(...t).normalize() }); } return { a: new V3(TUYAU.a[0] * s, TUYAU.a[1], TUYAU.a[2]), b: new V3(TUYAU.b[0] * s, TUYAU.b[1], TUYAU.b[2]), da: new V3(DA[0] * s, DA[1], DA[2]), db: new V3(DB[0] * s, DB[1], DB[2]), J, L: long(P), lb: new V3(.118 * s, 1.375, .292), ld: new V3(.10 * s, .97, .22).normalize() }; });
function long(P) { let L = 0, x = P[0], y = P[1], z = P[2]; for (let i = 1; i <= 10; i++) { bezier(P, i / 10, o); L += Math.hypot(o[0] - x, o[1] - y, o[2] - z); x = o[0]; y = o[1]; z = o[2]; } return L; }
const R = i => t0.set(REST[i * 3], REST[i * 3 + 1], REST[i * 3 + 2]), pt = (h) => { C[0] = a.x; C[1] = a.y; C[2] = a.z; C[3] = a.x + da.x * h; C[4] = a.y + da.y * h; C[5] = a.z + da.z * h; C[6] = b.x + db.x * h; C[7] = b.y + db.y * h; C[8] = b.z + db.z * h; C[9] = b.x; C[10] = b.y; C[11] = b.z; return C; };
/** Pose les os des tuyaux. an.debranche : 0 vissés au casque, 1 pendants derrière le dosseret (scène où il s'habille). */
export function tuyaux(an) {
  const P = an.p, Q = an.q, cache = an.hide[B.chest] || an.hide[B.head] ? 1 : 0, f = an.debranche ?? 0;
  for (let k = 0; k < 2 * N; k++) an.hide[B.coat00 + k] = cache; if (cache) return;
  for (let s = 0; s < 2; s++) { const g = G[s], k0 = B.coat00 + s * N, qc = Q[B.chest], qh = Q[B.head];
    a.copy(g.a).sub(R(B.chest)).applyQuaternion(qc).add(P[B.chest]); da.copy(g.da).applyQuaternion(qc);
    if (f < 1) { b.copy(g.b).sub(R(B.head)).applyQuaternion(qh).add(P[B.head]); db.copy(g.db).applyQuaternion(qh); v.copy(g.db).applyQuaternion(qc); db.addScaledVector(v, .35 + .75 * Math.max(0, .9 - db.dot(v))).normalize(); } /* le raccord pivote : la tête renversée, il ne se plante pas dans le dosseret */
    if (f > 0) { v.copy(g.lb).sub(R(B.chest)).applyQuaternion(qc).add(P[B.chest]); if (f < 1) { b.lerp(v, f); v.copy(g.ld).applyQuaternion(qc); db.lerp(v, f).normalize(); } else { b.copy(v); db.copy(g.ld).applyQuaternion(qc); } }
    let lo = .015, hi = .125; for (let i = 0; i < 6; i++) { const h = (lo + hi) / 2; if (long(pt(h)) < g.L) lo = h; else hi = h; } pt((lo + hi) / 2);
    for (let i = 0; i < N; i++) { const t = i / (N - 1), J = g.J[i], bo = k0 + i; bezier(C, t, o, d); Q[bo].slerpQuaternions(qc, qh, f >= 1 ? 0 : t * (1 - f)); v.copy(J.t).applyQuaternion(Q[bo]); da.set(d[0], d[1], d[2]).normalize(); Q[bo].premultiply(q.setFromUnitVectors(v, da)); P[bo].copy(R(bo)).sub(J.p).applyQuaternion(Q[bo]); P[bo].x += o[0]; P[bo].y += o[1]; P[bo].z += o[2]; } }
}
