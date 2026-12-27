// Ronde de la cible : position et cap, fonctions pures du chrono. Sans three ni navigateur : partagé par les personnages, le réseau et les fantômes violets.
import { TARGET_ROUTES } from '../world/layout.js';
export const SP = 1.3, WAITYAW = Math.PI; // vitesse de marche (m/s) ; cap pendant les longs arrêts
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
/** Tronçons { t, wait, walk, a, b, yaw } et durée T de la boucle. sqrt et non hypot : hypot change au dernier bit d'un moteur à l'autre, et l'heure du tir d'un violet en dépend. */
export function compile(route) { const S = []; let T = 0; const n = route.length; for (let i = 0; i < n; i++) { const a = route[i], b = route[(i + 1) % n], dx = b.p[0] - a.p[0], dz = b.p[2] - a.p[2], L = Math.sqrt(dx * dx + dz * dz), walk = L / SP + .5; S.push({ t: T, wait: a.wait, walk, a: a.p, b: b.p, yaw: Math.atan2(-dx, -dz) }); T += a.wait + walk; } return { S, T }; }
export const routes = Object.fromEntries(Object.entries(TARGET_ROUTES).map(([k, r]) => [k, compile(r)]));
/** out : { x,y,z, yaw, vx,vz, wait, i, k } à l'instant t ; i : tronçon, k : avancée sur ce tronçon (0 à 1). La position ne passe par aucune fonction trigonométrique. */
export function targetAt(id, t, out = {}) {
  const R = routes[id] ?? routes.nuit; t = Math.max(0, t) % R.T; let i = R.S.length - 1; while (i > 0 && R.S[i].t > t) i--; const s = R.S[i], u = t - s.t, prev = R.S[(i - 1 + R.S.length) % R.S.length].yaw;
  const tw = u - s.wait, W = s.walk, ac = .5, L = SP * (W - ac); let d = 0, v = 0; if (tw > 0) { if (tw < ac) { v = SP * tw / ac; d = .5 * SP * tw * tw / ac; } else if (tw < W - ac) { v = SP; d = SP * (tw - ac / 2); } else { const r = W - tw; v = SP * r / ac; d = L - .5 * SP * r * r / ac; } }
  const k = d / L, dx = (s.b[0] - s.a[0]) / L, dz = (s.b[2] - s.a[2]) / L; out.x = s.a[0] + (s.b[0] - s.a[0]) * k; out.y = s.a[1] + (s.b[1] - s.a[1]) * k; out.z = s.a[2] + (s.b[2] - s.a[2]) * k; out.vx = dx * v; out.vz = dz * v; out.i = i; out.k = k;
  const mid = s.wait > 1.6 ? WAITYAW : s.yaw, w1 = s.wait > 1.6 ? smooth(.1, 1.1, u) : smooth(-.2, .8, u + .2), w2 = smooth(s.wait - .7, s.wait + .3, u); let y = prev + wrap(mid - prev) * w1; y += wrap(s.yaw - y) * w2; out.yaw = y; out.wait = u < s.wait; return out;
}
/** Points de la ronde numérotés, un par mètre environ (n par tronçon) : les postes de tir disent lesquels ils voient. */
export const jalons = id => { let o = 0; return (routes[id] ?? routes.nuit).S.map(s => { const x = s.b[0] - s.a[0], z = s.b[2] - s.a[2], n = Math.max(1, Math.round(Math.sqrt(x * x + z * z))), r = { o, n }; o += n; return r; }); };
