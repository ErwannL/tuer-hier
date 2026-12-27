// Pièces communes : corps en combinaison, mains gantées, bottes, matières.
import { BONES, B, flipBone } from '../../../src/actors/rig.js'; import { Model, V, sm, clamp, noise, fbm, rbox, cbox, sphere, ell, sell, cyl, ring, torus, cap, loft, at, frame, mirror, sym, grow, inter, shell } from './sdf.mjs';
export { B, flipBone }; export const J = Object.fromEntries(BONES.map(b => [b.name, b.p]));
export const M = { FAB: 0, FAB2: 1, RUB: 2, PLATE: 3, METAL: 4, WEB: 5, GLASS: 6, EMIT: 7, BONE: 8, GLOVE: 9, COAT: 10, GUN: 11, POLY: 12, DARK: 13 };
export const TORSO = (g = 0) => loft([[.87, .13, .095, .01], [.92, .163, .112, .012], [.98, .170, .116, .012], [1.06, .154, .104, .004], [1.12, .146, .098, 0], [1.20, .154, .106, -.002], [1.30, .172, .120, .002], [1.38, .178, .121, .01], [1.44, .160, .102, .016], [1.485, .108, .080, .018], [1.53, .066, .068, .014], [1.62, .060, .064, .004]].map(([y, a, b, c]) => [y, a + g, b + g, c]), 2.35);
// repère du bras droit : y le long de l'os, z vers l'avant opposé (arrière), x extérieur
export const armU = frame(J.uarmR, J.farmR, [0, 0, 1]), armF = frame(J.farmR, J.handR, [0, 0, 1]);
export const handF = (() => { const y = V.norm(V.sub(J.handR, J.farmR)); let x = [0, 0, -1]; x = V.norm(V.sub(x, V.mul(y, V.dot(x, y)))); return { x, y, z: V.cross(x, y) }; })();
export const legU = frame(J.thighR, J.shinR, [0, 0, 1]), legF = frame(J.shinR, J.footR, [0, 0, 1]); // z arrière, y descend, x = y×z
const L = (o, f, p) => V.add(o, V.add(V.add(V.mul(f.x, p[0]), V.mul(f.y, p[1])), V.mul(f.z, p[2])));
export const local = (o, f) => (x, y, z) => { x -= o[0]; y -= o[1]; z -= o[2]; return [x * f.x[0] + y * f.x[1] + z * f.x[2], x * f.y[0] + y * f.y[1] + z * f.y[2], x * f.z[0] + y * f.z[1] + z * f.z[2]]; };
export { L as place };
const jointP = J, both = (m, p, mat, k) => { m.add(p, mat, k); m.add(mirror(p), mat, k); };
const ha = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Plis d'étoffe autour d'un tube : bourrelets arrondis séparés par des creux nets, chacun mourant sur un côté. t : position le long (m), th : angle, f : plis par mètre, sp : biais. Renvoie 0 (creux) à 1. */
export function plis(t, th, f, sp = .5, s = 0, e = f > 20 ? 1.05 : 1.8) { // e : creux net sous 1, vallée douce au-dessus
  const p = t * f + sp * Math.sin(th - s * 1.7) + .9 * noise(t * f * .45 + s, Math.cos(th) * .9 + s, Math.sin(th) * .9), i = Math.floor(p), u = p - i; let d = Math.abs(th - ha(i, s) * 6.2832) % 6.2832; if (d > Math.PI) d = 6.2832 - d;
  return Math.sin(Math.PI * u) ** e * (.16 + .84 * Math.exp(-((d / (.75 + ha(i, s + 3) * .95)) ** 2))) * (.45 + .55 * ha(i, s + 7)); }
/** Corps souple. o : { loose (m), leg (ampleur du pantalon), fold (amplitude des plis) } */
export function body(o = {}) {
  const m = new Model(), g = o.loose ?? .004, lg = o.leg ?? 0, F = M.FAB; m.add(TORSO(g), F);
  m.add(sym(at(ell(.10, .085, .055), [.075, 1.345, -.075], [.1, 0, 0])), F, .05); // pectoraux
  m.add(sym(at(ell(.09, .10, .075), [.078, .935, .058])), F, .05); // fessiers
  both(m, cap([.05, 1.50, .02], [.165, 1.462, .018], .045, .05), F, .06); // trapèzes
  const s = J.uarmR, e = J.farmR, w = J.handR, h = J.thighR, k = J.shinR, a = J.footR;
  both(m, at(ell(.066 + g, .078 + g, .068 + g), V.add(s, [.012, -.012, 0]), armU), F, .05);
  both(m, cap(s, e, .056 + g, .045 + g), F, .035); both(m, at(ell(.03, .085, .04), L(s, armU, [0, .14, -.022]), armU), F, .03); both(m, at(ell(.032, .09, .04), L(s, armU, [0, .13, .024]), armU), F, .03);
  both(m, cap(e, V.mix(e, w, .96), .044 + g, .033 + g), F, .025); both(m, at(ell(.046 + g, .085, .043 + g), L(e, armF, [.004, .075, 0]), armF), F, .03);
  both(m, cap(h, k, .083 + g + lg * .5, .061 + g + lg), F, .05); both(m, at(ell(.075, .16, .078), L(h, legU, [-.008, .15, -.02]), legU), F, .04); both(m, at(ell(.06, .16, .06), L(h, legU, [.0, .20, .035]), legU), F, .04);
  both(m, cap(k, V.mix(k, a, .95), .056 + g + lg, .044 + g + lg * .8), F, .035); both(m, at(ell(.053 + lg, .12, .058 + lg), L(k, legF, [.002, .115, .026]), legF), F, .04);
  m.cut({ b: [-.01, .1, -.25, .01, .845, .25], f: (x, y, z) => Math.max(Math.abs(x) - .0035 - Math.max(0, .84 - y) * .02, y - .84) }, F, .012);
  // plis : crêtes orientées en travers des membres, concentrées aux articulations
  const A = o.fold ?? .0045, seg = [[s, e, armU, 1], [e, w, armF, 1], [h, k, legU, 1.25], [k, a, legF, 1.25]].map(([a, b, f, q]) => ({ a, f, q, l: V.len(V.sub(b, a)), loc: local(a, f) }));
  const ridge = n => { const t = 1 - Math.min(1, Math.abs(n) * 2.6); return t * t; };
  m.disp((x, y, z, d) => { if (Math.abs(d) > .02) return 0;
    const sx = x < 0 ? 31.7 : 0, ax = Math.abs(x); let best = null, bd = .13; // segment le plus proche
    for (const q of seg) { const p = q.loc(ax, y, z), t = clamp(p[1], 0, q.l), r = Math.hypot(p[0], p[1] - t, p[2]); if (r < bd) { bd = r; best = [q, p]; } }
    const torso = ax < .15 && y > .95; let hgt;
    if (best && !torso) { const [q, p] = best, t = p[1], th = Math.atan2(p[0], p[2]), je = Math.exp(-(((t - q.l) / .085) ** 2)), js = Math.exp(-((t / .08) ** 2)), w = .10 + 1.0 * Math.max(je, js) * q.q, calm = .45 + .55 * sm(-.3, .3, noise(x * 5 + sx, y * 5 + 2, z * 5));
      hgt = 1.15 * plis(t, th, 25, .9, 1 + sx) * w * calm + .55 * plis(t, th, 11, 1.9, 4 + sx) * (.35 + w * .4) + .30 * plis(t, th, 58, 1.4, 8 + sx) * w * calm + (noise(t * 7 + sx, p[0] * 9, p[2] * 9) + .1) * .4;
    } else { const th = Math.atan2(x, -z), w = .12 + .95 * Math.exp(-(((y - 1.11) / .07) ** 2)) + .6 * Math.exp(-(((y - .93) / .05) ** 2)); hgt = plis(y, th, 27, .8, 2) * w + .5 * plis(y, th, 10, 2.1, 5) * (.3 + .5 * w) + .25 * plis(y, th, 60, 1.2, 9) * w; }
    return -A * hgt + A * .35; }, [-.75, .1, -.25, .75, 1.52, .25]);
  return m;
}
const chain = (y, stops) => { // stops : [[os, début, demi-largeur]...]
  const r = []; let w = 1; for (let i = stops.length - 1; i >= 0; i--) { const [b, c, h] = stops[i]; const s = i ? sm(c - h, c + h, y) : 1; r.push([b, w * s]); w *= 1 - s; } return r; };
const tor = TORSO(), arm = [cap(J.uarmR, J.farmR, .06, .048), cap(J.farmR, J.handR, .046, .033)];
const lu = local(J.uarmR, armU), lt = local(J.thighR, legU), bis = (a, b, c) => V.norm(V.add(V.norm(V.sub(b, a)), V.norm(V.sub(c, b)))), nE = bis(J.uarmR, J.farmR, J.handR), nK = bis(J.thighR, J.shinR, J.footR), dot3 = (n, o, x, y, z) => n[0] * (x - o[0]) + n[1] * (y - o[1]) + n[2] * (z - o[2]);
/** Poids du corps souple. */
export function bodyWeights(x, y, z) {
  const L_ = x < 0, ax = Math.abs(x), f = i => L_ ? flipBone(i) : i;
  const out = chain(y, [[B.hips, 0, 0], [B.spine, 1.09, .05], [B.chest, 1.21, .055], [B.neck, 1.505, .025], [B.head, 1.60, .02]]).map(a => [...a]);
  // bras
  const da = Math.min(arm[0].f(ax, y, z), arm[1].f(ax, y, z)), t = lu(ax, y, z)[1]; const sA = sm(-.028, .028, tor.f(ax, y, z) - da + sm(.0, .06, t) * .01) * sm(-.05, .045, t) ;
  const sC = sm(.05, .14, ax) * sm(1.30, 1.40, y) * (1 - sm(1.50, 1.54, y)) * .75;
  for (const o of out) o[1] *= (1 - sA) * (1 - sC); out.push([f(B.clavR), sC * (1 - sA)]);
  if (sA > 0) { const te = dot3(nE, J.farmR, ax, y, z), e = sm(-.032, .032, te), tw = sm(-.02, .015, dot3(armF.y, J.handR, ax, y, z)); out.push([f(B.uarmR), sA * (1 - e)], [f(B.farmR), sA * e * (1 - tw)], [f(B.handR), sA * e * tw]); }
  // jambes
  if (y < 1.05 && sA < 1) { const n = V.norm([.42, -.9, 0]), tt = dot3(n, [.07, .93, 0], ax, y, z), sL = sm(-.06, .05, tt) * (1 - sA); if (sL > 0) { for (const o of out) if (o[0] <= 4) o[1] *= 1 - sL; const k = sm(-.045, .045, dot3(nK, J.shinR, ax, y, z)), ft = sm(-.02, .03, dot3(legF.y, J.footR, ax, y, z)), mw = .003 + .02 * sm(.80, .90, y), mid = sm(-mw, mw, x), P = [[B.thighR, 1 - k], [B.shinR, k * (1 - ft)], [B.footR, k * ft]]; for (const [b, w] of P) { out.push([b, sL * w * mid], [flipBone(b), sL * w * (1 - mid)]); } } }
  const mp = new Map(); for (const [b, w] of out) mp.set(b, (mp.get(b) || 0) + w); return [...mp];
}
export const rigid = b => () => [[b, 1]];
/** Main droite gantée. */
export function hand(o = {}) {
  const m = new Model(), f = handF, O = J.handR, p = (x, y, z) => L(O, f, [x, y, z]), G = M.GLOVE, C = (a, b, r, r2) => cap(p(...a), p(...b), r, r2);
  m.add(at(rbox(.040, .043, .0145, .013), p(0, .055, 0), f), G); m.add(C([.012, -.045, 0], [.004, .02, 0], .031, .028), G, .02); m.add(at(ell(.019, .034, .017), p(.027, .042, .011), f), G, .015); m.add(at(ell(.016, .034, .014), p(-.026, .045, .011), f), G, .012);
  const fg = [[.0305, .092, .046, .029, .0098], [.0102, .097, .050, .031, .0102], [-.0102, .094, .047, .030, .0098], [-.0295, .086, .037, .025, .0088]];
  for (const [x, y, l1, l2, r] of fg) { const z1 = l1 * .16, y2 = y + l1 * .985, z2 = z1 + l2 * .30, y3 = y2 + l2 * .95, k = x * .06; m.add(C([x, y - .012, 0], [x + k, y2, z1], r * 1.08, r), G, .006); m.add(C([x + k, y2, z1], [x + k * 1.6, y3, z2], r, r * .86), G, .003); m.add(at(sphere(r * 1.09), p(x + k, y2, z1 - .0008)), G, .004);
    if (o.armor !== false) { m.add(at(cbox(.0074, .0135, .0035, .003), p(x + k * .4, y + l1 * .45, -r * .95 + z1 * .5), f), M.PLATE, .001); m.add(at(cbox(.0068, .009, .003, .0025), p(x + k * 1.3, y2 + l2 * .42, z1 - r * .86 + .004), f), M.PLATE, .001); } }
  m.add(C([.030, .028, .006], [.049, .062, .021], .0145, .0125), G, .012); m.add(C([.049, .062, .021], [.056, .094, .029], .0118, .0098), G, .004);
  if (o.armor !== false) { m.add(at(cbox(.034, .027, .006, .005), p(.001, .058, -.0145), [0, 0, 0].length && f), M.PLATE, .002); for (const [x, y] of fg) m.add(at(ell(.0092, .011, .008), p(x, y + .001, -.0085), f), M.PLATE, .002); const q = local(O, f); m.line((x, y, z) => q(x, y, z)[1] - .058, .0014, .0018, { only: M.PLATE }); }
  m.add(at(ring(.0365, .017, .005, .010), p(.003, -.022, 0), f), M.WEB, .003); m.add(at(cbox(.013, .012, .005, .002), p(.004, -.022, -.036), f), M.POLY, .001);
  const q = local(O, f); m.line((x, y, z) => { const a = q(x, y, z); return a[0] + .041 + Math.sin(a[1] * 30) * .001; }, .0011, .001, { only: G });
  for (const k of [-.0195, 0, .0195]) m.line((x, y, z) => { const a = q(x, y, z); return a[2] > 0 || a[1] > .080 || a[1] < .012 ? 1 : a[0] - k * (1 - (.08 - a[1]) * 3.5); }, .0016, -.0014, { only: G }); m.line((x, y, z) => { const a = q(x, y, z); return a[1] < .02 || a[1] > .2 ? 1 : a[2] - .0035 - Math.max(0, a[1] - .09) * .16; }, .0010, .0011, { only: G });
  m.disp((x, y, z, d) => { const a = q(x, y, z); return -.0011 * Math.max(0, 1 - Math.abs(noise(a[1] * 75, a[0] * 24, a[2] * 24 + 7)) * 3) * (a[2] > 0 ? 1.5 : .8); }); return m;
}
const lh = local(J.handR, handF); export function handWeights(x, y, z) {
  const a = lh(x, y, z); if (a[1] < -.03) { const t = sm(-.06, -.02, a[1]); return [[B.farmR, 1 - t], [B.handR, t]]; }
  const th = sm(.030, .040, a[0] + (a[2] - .01) * .6) * sm(.026, .046, a[1]) * (1 - sm(.088, .1, a[1] - Math.max(0, a[2] - .012) * 2.2)); if (th > 0 && a[1] < .1) return [[B.thumbR, th], [B.handR, 1 - th]];
  const f1 = sm(.084, .100, a[1]), f2 = sm(.131, .147, a[1]); return [[B.handR, 1 - f1], [B.fingAR, f1 * (1 - f2)], [B.fingBR, f1 * f2]];
}
/** Botte droite. */
export function boot(o = {}) {
  const m = new Model(), s = o.shaft ?? .27, U = M.GLOVE, yaw = -.08, P = (x, y, z) => [.126 + x * Math.cos(yaw) + (z - .02) * Math.sin(yaw), y, .02 + (z - .02) * Math.cos(yaw) - x * Math.sin(yaw)], f = { x: [Math.cos(yaw), 0, -Math.sin(yaw)], y: [0, 1, 0], z: [Math.sin(yaw), 0, Math.cos(yaw)] }, C = (a, b, r, r2) => cap(P(...a), P(...b), r, r2), loc = local([.126, 0, .02], f);
  m.add(C([0, .062, -.075], [0, .105, .018], .043, .05), U); m.add(at(ell(.0475, .040, .078), P(.002, .046, -.118), f), U, .03); m.add(at(ell(.042, .05, .045), P(0, .055, .042), f), U, .03); m.add(C([0, .11, .022], [-.006, s, .012], .049, .058), U, .03); m.add(at(torus(.056, .008), P(-.006, s, .012), f), M.FAB2, .006);
  const o2 = (x, z) => { const h = clamp((.05 - z) / .185, 0, 1), cz = .05 - h * .185, cx = .004 * h; return Math.hypot(x - cx, z - cz) - (.041 + .0105 * sm(.25, .85, h)); };
  const sole = (g, y0, y1, mat) => m.add({ b: [.03, y0 - .002, -.24, .24, y1 + .002, .13], f: (x, y, z) => { const a = loc(x, y, z), d = o2(a[0], a[2] + .02) - g, v = Math.max(y0 - y, y - y1), e = .003; return Math.min(Math.max(d, v) + e, 0) + Math.hypot(Math.max(d + e, 0), Math.max(v + e, 0)) - e; } }, mat, .002);
  sole(.0045, .003, .027, M.RUB); sole(.0015, .027, .036, M.POLY); m.cut({ b: [.03, -.01, -.25, .24, .012, .13], f: (x, y, z) => { const a = loc(x, y, z), t = Math.abs(((a[2] + 9) / .021) % 1 - .5) * .021; return Math.max(t - .0032, y - .010); } }, M.RUB); m.cut({ b: [.03, -.01, .02, .24, .014, .06], f: (x, y, z) => { const a = loc(x, y, z); return Math.max(Math.abs(a[2] - .012) - .008, y - .012); } }, M.RUB);
  m.add(inter(at(ell(.0515, .046, .083), P(.002, .047, -.119), f), { b: [0, 0, 0, 0, 0, 0], f: (x, y, z) => loc(x, y, z)[2] + .135 + y * .25 }), o.cap ?? M.POLY, .002); // coque
  m.add(inter(at(ell(.0465, .055, .05), P(0, .06, .042), f), { b: [0, 0, 0, 0, 0, 0], f: (x, y, z) => .035 - loc(x, y, z)[2] + Math.abs(y - .06) * .3 }), o.cap ?? M.POLY, .002);
  for (let i = 0; i < 6; i++) { const t = i / 5, y = .092 + t * (s - .13), z = -.067 + t * .029 + (t > .3 ? 0 : -(.3 - t) * .09); const q = P(0, y, z + .01); m.add(cap(V.add(q, V.mul(f.x, -.022)), V.add(q, V.mul(f.x, .022)), .0042), M.WEB, .003); for (const k of [-1, 1]) m.add(at(sphere(.0058), V.add(q, V.add(V.mul(f.x, .024 * k), [0, 0, .004]))), M.METAL, .001); }
  for (const y of [.125, s - .045]) { m.add(at(cyl(.0605, .0095, .002), P(-.002, y, .018 + (y < .15 ? .002 : -.003)), { x: f.x, y: V.norm([0, 1, .12]), z: V.norm(V.cross(f.x, V.norm([0, 1, .12]))) }), M.WEB, .003); m.add(at(cbox(.005, .013, .013, .003), P(.060, y, .02), f), M.POLY, .001); }
  m.line((x, y, z) => { const a = loc(x, y, z); return y - .062 - Math.sin(a[2] * 22) * .012; }, .0013, .0012, { only: U }); m.disp((x, y, z) => -.0028 * Math.exp(-(((y - .125) / .035) ** 2)) * Math.max(0, 1 - Math.abs(noise(y * 48 + x * 8, x * 12, z * 12)) * 2.6)); return m;
}
export const bootWeights = (x, y, z) => { const a = sm(.09, .15, y), t = sm(-.075, -.115, z) * (1 - a); return [[B.shinR, a], [B.toeR, t], [B.footR, Math.max(0, 1 - a - t)]]; };
/** Genouillère articulée. */
export function knee(o = {}) {
  const m = new Model(), K = J.shinR, f = legF, p = (x, y, z) => L(K, f, [x, y, z]), G = o.g ?? 0; // y descend, z arrière
  const base = at(ell(.078 + G, .098, .082 + G), p(0, .012, 0), f), lc = local(K, f), front = { b: [0, 0, 0, 0, 0, 0], f: (x, y, z) => { const a = lc(x, y, z); return Math.max(a[2] + .022 + Math.abs(a[0]) * .1, Math.abs(a[0]) - .052 + Math.max(0, Math.abs(a[1] - .005) - .03) * .6); } };
  m.add(inter(base, front, grow({ b: base.b, f: (...a) => -base.f(...a) }, .014)), M.POLY); m.add(inter(at(ell(.083 + G, .080, .090 + G), p(0, .004, 0), f), { b: front.b, f: (...a) => front.f(...a) + .012 }), M.PLATE, .002);
  m.line((x, y, z) => { const a = lc(x, y, z); return Math.abs(a[1] - .004) - .030; }, .002, .003, { only: M.PLATE }); m.zone((x, y, z) => { const a = lc(x, y, z); return Math.max(Math.abs(a[1] - .004) - .018, Math.abs(a[0]) - .022); }, .0025, -1, { only: M.PLATE });
  for (const [y, r] of [[-.052, .069], [.062, .062]]) m.add(at(ring(r + G + (o.leg ?? 0), .010, .002, .036), p(0, y, y < 0 ? .002 : .008), f), M.WEB, .002); return m;
}
export const kneeWeights = (x, y, z) => { const t = sm(-.05, .0, dot3(legF.y, J.shinR, Math.abs(x), y, z)); return [[B.thighR, (1 - t) * .7], [B.shinR, 1 - (1 - t) * .7]]; };
/** Coudière : sa coque suit la bissectrice du coude (elle reste sur la pointe, plié ou tendu), le reste tient à l'avant-bras. */
const lfa = local(J.farmR, armF); export const coudiere = (x, y, z) => { const w = .5 * sm(.062, .036, lfa(Math.abs(x), y, z)[1]); return w > .002 ? [[B.uarmR, w], [B.farmR, 1 - w]] : [[B.farmR, 1]]; };
/** Droit fil du tissu à un endroit du corps : le long du bras ou de l'avant-bras, vertical ailleurs. */
export const grain = (x, y, z) => { const a = Math.abs(x); if (a < .2 || y < .8) return [0, 1, 0]; const g = lu(a, y, z)[1] > V.len(V.sub(J.farmR, J.uarmR)) ? armF.y : armU.y; return [g[0] * Math.sign(x), g[1], g[2]]; };
// ---- matières
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; export const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => (v / 255) ** 2.2);
/** Ombrage de cuisson : pal[mat] = { c, r, m, wear, e } ; usure des arêtes, crasse des creux, poussière basse. */
export const shader = (pal, o = {}) => (mat, h) => {
  const p = pal[mat] || pal[0], n = fbm(h.x * 9 + 5, h.y * 9, h.z * 9, 4), n2 = fbm(h.x * 60, h.y * 60, h.z * 60 + 3, 3); let c = p.c, r = p.r, m = p.m || 0;
  if (p.pat) { const q = p.pat(h, n); if (q) { c = q.c ?? c; r = q.r ?? r; m = q.m ?? m; } }
  c = mixc(c, V.mul(c, .62), sm(0, .5, n)); r += n * .10 + n2 * .06;
  const chip = noise(h.x * 210, h.y * 210, h.z * 210), wear = (p.wear ?? 0) * sm(.34, .62, (h.edge ?? h.curv) * .62 + n * .55 + n2 * .35 + chip * .22) * sm(.02, .30, h.curv); // éclats sur les vraies arêtes, pas de liseré continu
  if (wear > 0) { c = mixc(c, p.wc || V.add(V.mul(c, 2.2), [.03, .03, .03]), wear); r += wear * (p.wr ?? .1); m += wear * (p.wm ?? 0); }
  if (h.n && (mat === M.PLATE || mat === M.POLY)) { const run = sm(.12, .5, noise(h.x * 95, h.y * 5, h.z * 95) + n * .35) * (1 - Math.abs(h.n[1])) * (p.run ?? .5); c = mixc(c, V.mul(c, .5), run * .55); r += run * .1; }
  const dirt = (p.dirt ?? .5) * clamp(sm(.55, .1, h.ao) * .8 + sm(-.12, -.6, h.curv) * .6, 0, 1) * (.7 + n * .8); c = mixc(c, V.mul(mixc(c, hex(0x1b1815), .6), .5), clamp(dirt, 0, 1)); r = r + dirt * .15;
  const dust = (o.dust ?? .35) * sm(.55, .02, h.y) * (.5 + n) * (h.part === 'weapon' || p.e ? 0 : 1); c = mixc(c, hex(0x5a5248), clamp(dust, 0, .6)); r = clamp(r + dust * .3, .04, 1);
  return { c, r, m: clamp(m, 0, 1), e: p.e || 0 };
};
