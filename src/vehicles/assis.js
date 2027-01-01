// Conducteur assis : pose complète écrite dans l'animateur d'un personnage (src/actors/anim.js), mains sur le volant ou le guidon, pieds aux pédales.
// L'origine du corps est celle de l'engin ; tout suit son orientation.
import * as THREE from 'three';
import { B } from '../actors/rig.js'; import { MEMBRES, clamp, damp } from '../actors/anim.js';
const V = () => new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), c = V(), g = V(), n = V(), yw = V(), fi = V(), pa = V(), po = V(), t = V(), w = V();
/** Tour des mains sur le volant, en radians, quand il est à fond. */
const TOUR = .95, ls = V(), fb = V(), pb = V();
/** Où la main tient : point du volant, normale vers le conducteur (n), haut du volant (yw), dans le repère de l'engin. */
export function prise(T, sd, braque, out) {
  const [x, y, z, r, i] = T.volant, s = sd === 'R' ? 1 : -1; if (T.deux || T.glisse) { const a = -braque * T.braque * .8; return out.set(x + s * r * Math.cos(a), y, z - s * r * Math.sin(a)); }
  const a = (s > 0 ? .3 : Math.PI - .3) - clamp(braque, -1, 1) * TOUR; yw.set(0, Math.cos(i), -Math.sin(i)); return out.set(x + Math.cos(a) * r, y, z).addScaledVector(yw, Math.sin(a) * r);
}
/**
 * an : animateur ; T : fiche de l'engin ; o : { q, braque, regard (direction du monde ou null), arme (direction du monde ou null), pousse: { x, z } accélérations ressenties, tete: false pour la cacher }.
 */
export function asseoir(an, T, o, dt) {
  const P = an.p, Q = an.q, q = o.q, moto = !!(T.deux || T.glisse), S = T.siege, k = (n2, v, r = 9) => { an[n2] = damp(an[n2] ?? 0, v, r, dt); return an[n2]; };
  an.time += dt; an.init = false; an.hide[B.weapon] = 1; const px = k('sx', clamp(o.pousse?.x ?? 0, -14, 14)), pz = k('sz', clamp(o.pousse?.z ?? 0, -16, 16)), dos = (moto ? -.5 : T.volant[4] > .8 ? -.02 : .02) + pz * .006, cote = -px * (moto ? .004 : .012), resp = Math.sin(an.time * 1.5) * .006;
  for (let h = Math.max(1, Math.ceil(dt / .02)), d = dt / h; h > 0; h--) { an.recV += (-an.recoil * 420 - an.recV * 26) * d; an.recoil += an.recV * d; an.hitV.addScaledVector(an.hitQ, -150 * d).multiplyScalar(Math.exp(-11 * d)); an.hitQ.addScaledVector(an.hitV, d).clampLength(0, .5); }
  // le bassin avance sur l'assise et le buste se penche juste assez pour que les deux mains tiennent vraiment le volant, coudes pliés
  let manque = 0; if (!moto) { const y = .46, z = S[2] - .07 + .02; for (const sd of ['L', 'R']) { const m = MEMBRES[sd]; prise(T, sd, o.braque, c); c.z += .085; c.y += .035; manque = Math.max(manque, Math.hypot(c.x - S[0] - m.g * .185, c.y - S[1] - y, c.z - z) - (m.lu + m.lf) * .93); } }
  const av = k('sav', clamp(manque, 0, .30), 10), penche = -Math.max(0, av - .05) * 2.1, glisse = -.07 - Math.min(av, .05);
  const pen = (a, r) => q2.setFromEuler(e.set(a, 0, r)); Q[0].copy(q).multiply(pen((dos + penche) * .55, cote * .3)); Q[B.spine].copy(q).multiply(pen((dos + penche) * .95 + resp, cote * .7)); Q[B.chest].copy(q).multiply(pen((dos + penche) * 1.1 + resp - an.hitQ.z * .3, cote)); P[0].fromArray(S); if (!moto) P[0].z += glisse; P[0].applyQuaternion(q);
  // regard : la tête tourne d'abord, jusqu'à 75 degrés
  let ry = 0, rp = moto ? .05 : 0; if (o.regard) { w.copy(o.regard).applyQuaternion(q1.copy(q).invert()); ry = clamp(Math.atan2(-w.x, -w.z), -1.2, 1.2); rp = clamp(Math.asin(clamp(w.y, -1, 1)), -.6, .6); } else ry = -clamp(o.braque, -1, 1) * .35;
  const ly = k('sry', ry, 12), lp = k('srp', rp, 12); Q[B.neck].copy(q).multiply(q2.setFromEuler(e.set(lp * .5, ly * .4, cote * .3))); Q[B.head].copy(q).multiply(q2.setFromEuler(e.set(lp, ly, -cote * .5))); an.fk(); an.hide[B.head] = o.tete === false ? 2 + B.neck : 0; an.hide[B.mask] = an.hide[B.head];
  for (const sd of ['L', 'R']) {
    const m = MEMBRES[sd], s = m.g, D = T.pedales; // jambes
    t.set(moto ? s * (T.glisse ? .27 : .19) : D[0] + s * .1, D[1] - (moto ? 0 : 0) + .09, D[2] + (moto ? .02 : s > 0 && (o.gaz ?? 0) > .1 ? -.03 : .04)).applyQuaternion(q); po.set(moto ? s * .55 : s * .22, 1, moto ? -1.1 : -.55).applyQuaternion(q); an.ik2(m.tg, m.sh, m.ft, m.lt, m.ls, m.it, m.is, t, po);
    Q[m.ft].copy(q).multiply(q2.setFromAxisAngle(X, moto ? -.12 : .55)); P[m.to].copy(m.oToe).applyQuaternion(Q[m.ft]).add(P[m.ft]); Q[m.to].copy(Q[m.ft]); const f = an.feet[sd]; f.fx = undefined; f.was = false;
    // bras
    const tir = sd === 'R' ? k('stir', o.arme ? 1 : 0, 9) : 0; if (o.arme) (an.dtir ??= V()).copy(o.arme);
    prise(T, sd, o.braque, c); if (moto) { fi.set(-s * .12, -.35, -1); pa.set(0, -1, .25); t.copy(c); t.y += .078; t.z += .080; t.x -= s * .012; po.set(s * .9, -.25, .45); }
    else { const i = T.volant[4]; n.set(0, Math.sin(i), Math.cos(i)); yw.set(0, Math.cos(i), -Math.sin(i)); const a = (s > 0 ? .3 : Math.PI - .3) - clamp(o.braque, -1, 1) * TOUR, ca = Math.cos(a), sa = Math.sin(a); g.set(-sa, 0, 0).addScaledVector(yw, ca).multiplyScalar(s); fi.copy(g).multiplyScalar(.42).addScaledVector(n, -.9); pa.set(-ca, 0, 0).addScaledVector(yw, -sa); t.copy(c).addScaledVector(n, .082).addScaledVector(g, -.04).addScaledVector(pa, -.02); po.set(s * .5, -1, .25); }
    t.applyQuaternion(q); fi.normalize().applyQuaternion(q); pa.normalize().applyQuaternion(q); po.applyQuaternion(q);
    if (tir > .01) { const u = tir * tir * (3 - 2 * tir); ls.copy(P[m.ua]).addScaledVector(an.dtir, .5 - an.recoil * .3); ls.y -= .06; ls.addScaledVector(g.set(-.06, 0, 0).applyQuaternion(q), 1); t.lerp(ls, u); t.y += Math.sin(Math.PI * u) * .05; fi.lerp(an.dtir, u); pa.lerp(pb.set(-1, .1, 0).applyQuaternion(q), u); po.lerp(pb.set(.5, -1, .3).applyQuaternion(q), u); } // il lâche le volant et vise, sans saut
    fb.subVectors(t, P[m.ua]); const lg = (m.lu + m.lf) * .985; if (fb.lengthSq() > lg * lg) t.copy(P[m.ua]).add(fb.setLength(lg)); an.hand(sd, t, fi, pa, po, 1.35, 1.45, .7);
  }
}
/** Le personnage se relève : l'animation ordinaire reprend. */
export function debout(an) { an.hide[B.weapon] = an.weapon ? 0 : 1; an.hide[B.head] = 0; an.hide[B.mask] = 0; an.reset(); }
