// Corps rigide à pas fixe : suspension par rayons, pneus, moteur, coque en boules contre le décor, assistances. Aucun rendu, aucun événement :
// le pas de simulation ne dépend jamais du nombre d'images par seconde ; l'affichage interpole entre les deux derniers pas.
import * as THREE from 'three';
import { TYPES, SOLS, MOUILLE } from './types.js';
export const PAS = 1 / 120, G = 13.5;
const V = () => new THREE.Vector3(), clamp = (x, a, b) => x < a ? a : x > b ? b : x, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), o = V(), d = V(), f = V(), s = V(), n = V(), p = V(), v = V(), r = V(), w = V(), t1 = V(), t2 = V(), q = new THREE.Quaternion(), hit = { point: V(), normal: V(), distance: 0, surface: '', object: null, mover: null };

/** Commandes d'un engin : gaz -1..1 (négatif : frein puis marche arrière), braque -1..1 (positif : à droite), main : frein à main. */
export const commandes = () => ({ gaz: 0, braque: 0, main: false, pique: 0 });

export class Corps {
  constructor(type) {
    const T = this.T = TYPES[type]; this.type = type; this.pos = V(); this.quat = new THREE.Quaternion(); this.vel = V(); this.rot = V(); // rot : vitesse de rotation, repère du monde
    this.pPrec = V(); this.qPrec = new THREE.Quaternion(); this.vuePos = V(); this.vueQuat = new THREE.Quaternion(); this.reste = 0; this.cmd = commandes(); this.dort = false; this.calme = 0;
    this.haut = V(); this.av = V(); this.dr = V(); this.cg = V(); this.inv = [1 / T.inertie[0] ** 2, 1 / T.inertie[1] ** 2, 1 / T.inertie[2] ** 2]; // tangage, lacet, roulis
    this.roues = T.roues.map(R => ({ x: R[0], y: R[1], z: R[2], r: R[3], braque: R[4], tire: R[5], main: R[6], sol: false, c: 0, cPrec: 0, angle: 0, tour: 0, omega: 0, glisse: 0, point: V(), normal: new THREE.Vector3(0, 1, 0), surface: 'concrete', mv: null, charge: 0 }));
    this.nTire = this.roues.reduce((a, R) => a + R.tire, 0); this.raide = (2 * Math.PI * T.ressort) ** 2 / T.roues.length; this.mou = 2 * T.amorti * 2 * Math.PI * T.ressort / T.roues.length; this.affaisse = G / T.roues.length / this.raide;
    this.empat = Math.max(...T.roues.map(R => R[2])) - Math.min(...T.roues.map(R => R[2]));
    this.rayon = Math.max(...T.coque.map(c => Math.hypot(c[0], c[2]) + c[3])); this.hautMax = Math.max(...T.coque.map(c => c[1] + c[3])); this.poser([0, 0, 0], 0);
  }
  poser(P, yaw = 0) {
    if (Array.isArray(P)) this.pos.fromArray(P); else this.pos.copy(P); this.quat.setFromAxisAngle(UP, yaw); this.vel.set(0, 0, 0); this.rot.set(0, 0, 0); this.reste = 0; this.dort = false; this.calme = 0; Object.assign(this.cmd, { gaz: 0, braque: 0, main: true, pique: 0 });
    this.direction = 0; this.regime = 0; this.rapport = 1; this.passe = 0; this.nSol = 0; this.enAir = 0; this.derape = 0; this.choc = 0; this.chocN = V(); this.chocP = V(); this.frotte = 0; this.frotteP = V(); this.coince = 0; this.bond = 0; this.bondS = 1; (this.fixe ??= V()).copy(this.pos); this.fixeT = 0; this.retourne = 0; this.immerge = 0; this.lache = 1; this.surface = 'concrete'; this.recule = false; this.saute = 0; this.atterri = 0; this.vitesse = 0; this.glisseA = 0; this.mur = 0;
    for (const R of this.roues) { R.c = R.cPrec = this.affaisse; R.omega = R.glisse = R.angle = 0; R.sol = false; } this.axes(); this.fige();
  }
  fige() { this.pPrec.copy(this.pos); this.qPrec.copy(this.quat); this.vuePos.copy(this.pos); this.vueQuat.copy(this.quat); }
  axes() { this.haut.set(0, 1, 0).applyQuaternion(this.quat); this.av.set(0, 0, -1).applyQuaternion(this.quat); this.dr.set(1, 0, 0).applyQuaternion(this.quat); this.cg.copy(this.haut).multiplyScalar(this.T.cdg).add(this.pos); }
  get yaw() { return Math.atan2(-this.av.x, -this.av.z); }
  local(x, y, z, out) { return out.set(x, y, z).applyQuaternion(this.quat).add(this.pos); }
  vitesseEn(P, out) { r.subVectors(P, this.cg); return out.crossVectors(this.rot, r).add(this.vel); }
  /** Inverse d'inertie appliqué à un moment (repère du monde). */
  tourne(m) { const x = m.dot(this.dr) * this.inv[0], y = m.dot(this.haut) * this.inv[1], z = m.dot(this.av) * this.inv[2]; return m.copy(this.dr).multiplyScalar(x).addScaledVector(this.haut, y).addScaledVector(this.av, z); }
  /** Impulsion J (m/s) au point P. */
  pousse(P, J) { this.vel.add(J); r.subVectors(P, this.cg); this.rot.add(this.tourne(w.crossVectors(r, J))); this.dort = false; }
  /** Même chose, retenue jusqu'à verse() : les roues lisent toutes la même vitesse, l'engin ne tire pas d'un côté. */
  garde(P, J) { dV.add(J); r.subVectors(P, this.cg); dL.add(w.crossVectors(r, J)); }
  verse() { this.vel.add(dV); this.rot.add(this.tourne(dL)); dV.set(0, 0, 0); dL.set(0, 0, 0); }
  /** Masse apparente inverse au point P dans la direction N. */
  souplesse(P, N) { r.subVectors(P, this.cg); w.crossVectors(r, N); t2.copy(w); return 1 + this.tourne(w).dot(t2); }
  /** Fait avancer de dt ; monde : { physics, mouille, eau(x, z) → hauteur ou null, sol(surface, x, z) → surface }. */
  avance(dt, M) {
    if (this.dort) { if (Math.abs(this.cmd.gaz) < .01 && !this.percute(M.physics)) return; this.dort = false; this.calme = 0; } this.choc = 0; this.frotte = 0; this.atterri = 0; this.reste = Math.min(this.reste + dt, .2);
    while (this.reste >= PAS) { this.reste -= PAS; this.pPrec.copy(this.pos); this.qPrec.copy(this.quat); this.pas(PAS, M); }
    const k = this.reste / PAS; this.vuePos.lerpVectors(this.pPrec, this.pos, k); this.vueQuat.slerpQuaternions(this.qPrec, this.quat, k);
    for (const R of this.roues) R.tour += R.omega * dt;
  }

  /** Garé sur une voie : un mobile du décor (tram) arrive dessus, il se réveille et se fait pousser. */
  percute(ph) { const L = ph.movers, P = this.pos, R = this.rayon; if (L) for (let i = 0; i < L.length; i++) { const m = L[i]; if (m.src.engin || m.src.off || m.vel.lengthSq() < 1) continue; const b = m.box; if (P.x + R > b.min.x && P.x - R < b.max.x && P.z + R > b.min.z && P.z - R < b.max.z && P.y + this.hautMax > b.min.y && P.y + .2 < b.max.y) return true; } return false; }

  pas(h, M) {
    const T = this.T, C = this.cmd, ph = M.physics; this.axes(); const vAv = this.vel.dot(this.av), vDr = this.vel.dot(this.dr), vit = this.vel.length(); this.vitesse = vAv; const deux = !!T.deux;
    // ---------- direction : vive à l'arrêt, posée à grande vitesse, toujours suffisante pour redresser une glissade
    const vmaxB = Math.max(Math.abs(vAv), 1), prise = T.adh * G * 1.02, utile = Math.atan(this.empat * prise / (vmaxB * vmaxB)) * 1.15, max = Math.min(T.braque, utile + Math.min(.5, Math.abs(this.glisseA) * .9));
    let vise = C.braque * max; if (this.nSol && vAv > 6 && Math.abs(this.glisseA) > .12) vise += clamp(this.glisseA, -.6, .6) * (C.main ? .25 : .55); // contre-braquage léger, sans qu'on le demande
    vise = clamp(vise, -T.braque * 1.1, T.braque * 1.1); const vb = (Math.abs(vise) > Math.abs(this.direction) ? 3.6 : 5.5) * h; this.direction += clamp(vise - this.direction, -vb, vb);
    // ---------- suspension
    let nSol = 0, glisseMax = 0; n.set(0, 0, 0); let eauMax = 0; const top = .34;
    for (const R of this.roues) {
      R.cPrec = R.c; this.local(R.x, R.y + top, R.z, o); d.copy(this.haut).negate(); const portee = top + R.r + this.affaisse; ph.sans = true; const H = ph.raycast(o, d, portee + .001, hit); ph.sans = null;
      if (H && H.normal.dot(this.haut) > .25) { R.sol = true; nSol++; R.c = Math.min(portee - H.distance, T.course + top * .6); R.point.copy(H.point); R.normal.copy(H.normal); R.surface = M.sol ? M.sol(H.surface, H.point.x, H.point.z) : H.surface; R.mv = H.mover ? ph.movers.find(m => m.src === H.mover) ?? null : null; n.add(H.normal); }
      else { R.sol = false; R.c = Math.max(0, R.c - 2.4 * h); R.mv = null; R.charge = 0; }
    }
    if (nSol) { n.normalize(); if (!this.nSol && this.enAir > .22) { this.atterri = Math.max(this.atterri, -this.vel.y); this.saute = this.enAir; } this.enAir = 0; } else this.enAir += h; this.nSol = nSol;
    this.vel.y -= G * h;
    // ---------- moteur : courbe de couple, passages de rapport, frein puis marche arrière
    const mainOn = C.main, gaz = C.gaz; let acc = 0, frein = 0; this.recule = gaz < 0 && vAv < 1.2;
    if (gaz > 0) { if (vAv < -1.5) frein = T.frein * gaz; else acc = T.a * gaz * Math.max(0, 1 - (Math.max(0, vAv) / T.vmax) ** 2.4) * (this.passe > 0 ? .35 : 1); } else if (gaz < 0) { if (vAv > 1.2) frein = -gaz * T.frein; else acc = gaz * T.a * .75 * Math.max(0, 1 + vAv / T.arriere); }
    if (this.immerge > .9) acc *= .15; this.passe -= h;
    // ---------- pneus
    if (nSol) {
      const lacher = C.main ? .34 : 1; this.lache += clamp(lacher - this.lache, -9 * h, 1.5 * h); // le grip revient en un peu plus d'une demi-seconde : la glissade se tient
      for (const R of this.roues) {
        if (!R.sol) continue; const sol = SOLS[R.surface] ?? SOLS.concrete, propre = T.surf?.[R.surface] ?? 1, mu = sol.mu * propre * T.adh * (M.mouille ? 1 - (1 - (MOUILLE[R.surface] ?? 1)) * M.mouille : 1), N = R.normal;
        // charge portée par la roue : ressort, amortisseur, butée
        const cv = (R.c - R.cPrec) / h; let F = this.raide * R.c + this.mou * clamp(cv, -4, 7); if (R.c > T.course) F += this.raide * 5 * (R.c - T.course); F = clamp(F, 0, G * 2.2); R.charge = F;
        J.copy(this.haut).lerp(N, .5).normalize().multiplyScalar(F * h); if (deux) { J.copy(N).multiplyScalar(F * h); } this.local(R.x, T.cdg * (deux ? 1 : .55), R.z, p); this.garde(p, J);
        // repère de la roue posé sur le sol
        const a = R.braque * this.direction; R.angle = a; f.copy(this.av).multiplyScalar(Math.cos(a)).addScaledVector(this.dr, Math.sin(a)); f.addScaledVector(N, -f.dot(N)).normalize(); s.crossVectors(f, N).normalize();
        this.vitesseEn(R.point, v); if (R.mv) v.sub(R.mv.vel); const vf = v.dot(f), vs = v.dot(s), part = 1 / this.roues.length, charge = Math.max(F, G * part * .55), arriere = R.z > 0, lim = mu * charge * (arriere ? this.lache : 1);
        let Fs = clamp(-vs * part * .2 / h, -lim, lim), Fl = 0; if (Math.abs(vs * part * .2 / h) > lim) R.glisse = Math.min(1, Math.abs(vs) / 7); else R.glisse *= .92;
        if (R.tire) Fl += acc / this.nTire * Math.min(1, .35 + mu * .75); if (frein) Fl -= clamp(vf * part * .3 / h, -Math.min(frein * part, mu * charge * 1.15), Math.min(frein * part, mu * charge * 1.15));
        if (mainOn && arriere) { const b = Math.min(8 * part, mu * charge * .8); Fl -= clamp(vf * part * .3 / h, -b, b); if (Math.abs(vf) > 2) R.glisse = Math.max(R.glisse, .5); }
        const roul = sol.roul * (propre > 1 ? .45 : 1); Fl -= vf * roul * part + (gaz === 0 ? clamp(vf * 2, -1.1, 1.1) * part : 0); if (gaz === 0 && Math.abs(vAv) < 1.2 || !this.pilote) Fl -= clamp(vf * part * .25 / h, -3.5 * part, 3.5 * part);
        if (R.tire && gaz > 0 && Math.abs(Fl) > mu * charge * .95 && vAv < 9) R.glisse = Math.max(R.glisse, .55); // patinage au départ
        J.copy(s).multiplyScalar(Fs * h).addScaledVector(f, Fl * h); const hc = deux ? T.cdg : T.cdg * (1 - T.roulis * .55); p.copy(R.point).addScaledVector(this.haut, hc); this.garde(p, J); // forces remontées vers le centre de masse : elle prend du roulis, elle ne se couche pas
        R.omega = mainOn && arriere ? 0 : (vf + (R.tire && gaz > 0 && R.glisse > .4 && vAv < 14 ? 9 * gaz : 0)) / R.r; glisseMax = Math.max(glisseMax, R.glisse); this.surface = R.surface;
      }
      this.verse();
      // ---------- lacet : ce que le volant demande, borné par l'adhérence ; le frein à main ouvre l'angle
      const mu = (SOLS[this.surface]?.mu ?? 1) * (T.surf?.[this.surface] ?? 1) * T.adh, allure = Math.abs(vAv), borne = Math.min(3.1, (mu * G * .95) / Math.max(allure, 2.5)); this.glisseA = vit > 3 && vAv > 0 ? Math.atan2(vDr, vAv) : 0;
      let veut = clamp(-vAv * Math.tan(this.direction) / this.empat, -borne, borne); if (this.lache < .75 && allure > 4) veut = veut * 1.25 - C.braque * (deux ? .7 : 1.55) * Math.min(1, allure / 12); const axe = deux ? UP : this.haut, lac = this.rot.dot(axe);
      let kY = this.lache < .75 ? 5 : 8.5; const ga = Math.abs(this.glisseA), seuil = deux ? .45 : .72; if (ga > seuil && vAv > 0) { veut -= Math.sign(this.glisseA) * (ga - seuil) * 5; kY = 9; } // au-delà de 41 degrés on retient l'arrière : jamais de tête-à-queue subi
      this.rot.addScaledVector(axe, (veut - lac) * (1 - Math.exp(-kY * h)) * Math.min(1, nSol / this.roues.length + .3));
      if (ga > .1 && gaz > 0 && this.lache < 1) this.vel.addScaledVector(this.av, T.a * .42 * gaz * Math.min(1, ga * 2) * h); // la glissade garde son élan tant qu'on accélère
      this.derape = damp(this.derape, ga > .16 && vit > 6 ? Math.min(1, ga * 1.6) : glisseMax * .6, 10, h);
    } else { this.derape = damp(this.derape, 0, 8, h); this.glisseA = 0; for (const R of this.roues) { R.angle = R.braque * this.direction; if (R.tire && gaz > 0) R.omega = Math.min(R.omega + 60 * h, T.vmax / R.r); else R.omega *= 1 - .3 * h; } }
    // ---------- tenue : l'engin veut rester sur ses roues ; en l'air il se remet dans l'axe de la chute
    const roulis = Math.atan2(this.dr.y, Math.max(.05, this.haut.y)), tang = Math.asin(clamp(this.av.y, -1, 1)); this.roulis = roulis;
    if (deux) { // moto : penchée vers l'intérieur, gyroscopique, jamais couchée par un trottoir
      const lac = this.rot.dot(UP), but = nSol ? clamp(Math.atan(-vAv * lac / G) * .94, -.86, .86) : clamp(C.braque * .35, -.4, .4); this.rot.addScaledVector(this.av, 120 * (but + roulis) * h - this.rot.dot(this.av) * (1 - Math.exp(-19 * h)));
    } else if (nSol < 2 || this.haut.y < .8) { const k = this.haut.y > -.15 ? (nSol ? 9 : 5.5) : 0; t1.crossVectors(this.haut, nSol ? n : UP); this.rot.addScaledVector(t1, k * h * (nSol ? 1.4 : 1)); }
    if (!nSol) { // en l'air : assiette pilotable, retombée à plat
      const vh = Math.hypot(this.vel.x, this.vel.z), pente = clamp(Math.atan2(this.vel.y, Math.max(vh, 6)) * .35, -.35, .25) - C.pique * .3; this.rot.addScaledVector(this.dr, ((pente - tang) * 7) * h); const kr = Math.exp(-2.6 * h); this.rot.multiplyScalar(kr); if (this.haut.y > .3) this.rot.addScaledVector(this.haut, -C.braque * 1.1 * h);
    } else if (deux) { const nt = Math.asin(clamp(this.av.dot(n), -1, 1)); this.rot.addScaledVector(this.dr, ((gaz > .5 && vAv < 14 ? .05 : 0) - nt) * 26 * h); this.rot.addScaledVector(this.dr, -this.rot.dot(this.dr) * (1 - Math.exp(-7 * h))); }
    const wt = this.rot.dot(this.av), wp = this.rot.dot(this.dr); if (!deux) { this.rot.addScaledVector(this.av, -wt * (1 - Math.exp(-2.4 * h))); this.rot.addScaledVector(this.dr, -wp * (1 - Math.exp(-1.8 * h))); }
    const wl = this.rot.length(); if (wl > 7) this.rot.multiplyScalar(7 / wl); { const k = 1 - .001 * vit * h; this.vel.x *= k; this.vel.z *= k; if (vit > 56) this.vel.multiplyScalar(56 / vit); }
    // ---------- eau : poussée, freinage, moteur noyé
    const eau = M.eau?.(this.pos.x, this.pos.z); if (eau != null && this.pos.y < eau) { eauMax = eau - this.pos.y; const k = clamp(eauMax / 1.4, 0, 1); this.vel.y += G * k * 1.05 * h; this.vel.multiplyScalar(Math.exp(-(1.1 + 1.6 * k) * h)); this.rot.multiplyScalar(Math.exp(-2.5 * k * h)); } this.immerge = eauMax;
    // ---------- déplacement
    this.cg.addScaledVector(this.vel, h); q.set(this.rot.x * h / 2, this.rot.y * h / 2, this.rot.z * h / 2, 0).multiply(this.quat); this.quat.set(this.quat.x + q.x, this.quat.y + q.y, this.quat.z + q.z, this.quat.w + q.w).normalize(); this.haut.set(0, 1, 0).applyQuaternion(this.quat); this.pos.copy(this.cg).addScaledVector(this.haut, -T.cdg);
    M.casse?.(this, h); this.coque(h, ph, nSol); this.secours(h, M, nSol, vit);
    // compte-tours : rapports, embrayage, à-coup au passage
    const [ra, rx] = T.regimes, av = Math.abs(this.vel.dot(this.av)), pr = T.vmax / T.rapports, idx = clamp(Math.floor(av / pr * .98) + 1, 1, T.rapports); if (T.rapports > 1 && idx > this.rapport && gaz > .3) { this.passe = .13; this.rapport = idx; } else if (idx < this.rapport && av < (this.rapport - 1) * pr - 1.2) this.rapport = idx;
    const bas = (this.rapport - 1) * pr * (this.rapport > 1 ? .55 : 0), dans = clamp((av - bas) / (this.rapport * pr - bas), 0, 1.08), patine = glisseMax > .4 && gaz > .2 ? .25 : 0, but = T.rapports === 1 ? .22 + .78 * Math.max(clamp(av / T.vmax, 0, 1), Math.abs(gaz) * .55) : nSol ? Math.max(dans, Math.abs(gaz) * .28 * (this.rapport === 1 ? 1 : 0)) + patine : Math.max(.2, Math.abs(gaz)) * .95; this.regime = damp(this.regime, this.pilote ? clamp(but, 0, 1.05) : 0, this.passe > 0 ? 16 : 8, h); this.tr = ra + (rx - ra) * this.regime;
    // sommeil : garé, immobile, il ne coûte plus rien
    if (!this.pilote && nSol >= Math.min(2, this.roues.length) && vit < .12 && this.rot.lengthSq() < .01) { if ((this.calme += h) > .6) { this.dort = true; this.vel.set(0, 0, 0); this.rot.set(0, 0, 0); this.fige(); } } else this.calme = 0;
    if (!Number.isFinite(this.pos.x + this.pos.y + this.pos.z + this.quat.x + this.vel.x + this.rot.x + this.direction)) { this.pos.copy(this.pPrec); this.quat.copy(this.qPrec); if (!Number.isFinite(this.pos.x + this.quat.x)) { this.pos.set(0, 0, 0); this.quat.identity(); } this.vel.set(0, 0, 0); this.rot.set(0, 0, 0); this.direction = this.glisseA = this.regime = this.derape = 0; this.lache = 1; for (const R of this.roues) { R.c = R.cPrec = this.affaisse; R.omega = R.tour = R.glisse = 0; } this.axes(); }
  }

  /** Coque : boules contre triangles. Un choc franc rend peu, un frottement rase le mur au lieu d'accrocher. */
  coque(h, ph, nSol) {
    const T = this.T, R = this.rayon + .3, P = this.pos; let touche = 0; if (!ph.recueille(P.x - R, P.y - R * .8, P.z - R, P.x + R, P.y + Math.max(R, this.hautMax) + .3, P.z + R)) { this.mur = Math.max(0, this.mur - h); return; }
    for (let k = 0; k < T.coque.length; k++) {
      const c = T.coque[k]; this.local(c[0], c[1], c[2], o); const L = ph.contacts(o.x, o.y, o.z, c[3]);
      for (let i = 0; i < L.n; i++) {
        const t = L.L[i]; N.set(t.nx, t.ny, t.nz); p.set(t.x, t.y, t.z); t1.copy(p).sub(this.pos); const bas = t1.dot(this.haut); if (nSol >= 2 && N.dot(this.haut) > .2 && bas < T.roues[0][3] * .95) continue; // bordure ou marche : c'est l'affaire des roues
        if (nSol && Math.abs(N.y) < .55) { N.y *= .15; N.normalize(); } // un mur reste un mur : on ne grimpe pas dessus
        const pen = Math.min(t.d - .004, .3); if (pen <= 0) continue; this.pos.addScaledVector(N, pen * .7); this.cg.addScaledVector(N, pen * .7); this.vitesseEn(p, v); if (t.mv) v.sub(t.mv.vel); const vn = v.dot(N); touche = Math.max(touche, 1 - Math.abs(N.y)); if (vn >= 0) continue;
        const e = vn < -4 ? .16 : 0, inv = this.souplesse(p, N), j = -(1 + e) * vn / inv; J.copy(N).multiplyScalar(j); const mur = Math.abs(N.y) < .5; if (mur) { this.vel.add(J); r.subVectors(p, this.cg); r.y *= .25; w.crossVectors(r, J).multiplyScalar(.42); this.rot.add(this.tourne(w)); } else this.pousse(p, J); // contre un mur : moins de toupie, plus de glisse
        this.vitesseEn(p, v); v.addScaledVector(N, -v.dot(N)); const vt = v.length(); if (vt > .05) { const mu = mur ? .1 : this.haut.y < .3 ? .4 : .3, jt = Math.min(mu * j, vt / inv); this.pousse(p, J.copy(v).multiplyScalar(-jt / vt)); if (vt > 3) { this.frotte = Math.max(this.frotte, Math.min(1, vt / 18)); this.frotteP.copy(p); } }
        if (-vn > this.choc) { this.choc = -vn; this.chocN.copy(N); this.chocP.copy(p); }
        if (mur && this.nSol) { const ta = t1.crossVectors(UP, N).normalize(), va = this.vel.dot(ta), sg = va >= 0 ? 1 : -1, ang = this.av.dot(ta) * sg; if (Math.abs(va) > 3 && ang > .45) { t2.crossVectors(this.av, ta.multiplyScalar(sg)); this.rot.addScaledVector(UP, clamp(t2.y, -1, 1) * 5 * h); } } // l'engin se range le long du mur
      }
    }
    // jamais à travers une paroi : le centre de masse ne franchit aucun triangle en un pas
    t1.copy(UP).applyQuaternion(this.qPrec).multiplyScalar(T.cdg + .25).add(this.pPrec); t2.copy(this.haut).multiplyScalar(T.cdg + .25).add(this.pos); d.subVectors(t2, t1); const l = d.length(); if (l > 1e-4) { d.divideScalar(l); ph.sans = true; const H = ph.raycast(t1, d, l + .12, hit); ph.sans = null; if (H) { this.pos.copy(this.pPrec); this.quat.copy(this.qPrec); const vn = this.vel.dot(H.normal); if (vn < 0) { if (-vn > this.choc) { this.choc = -vn; this.chocN.copy(H.normal); this.chocP.copy(H.point); } this.vel.addScaledVector(H.normal, -vn * 1.05); } touche = 1; } }
    this.mur = touche > .5 ? Math.min(1, this.mur + h * 6) : Math.max(0, this.mur - h * 3);
  }
  /** Dégagement : coincé contre un mur, on est décollé ; sur le toit ou le flanc, on est remis sur ses roues. */
  secours(h, M, nSol, vit) {
    // coincé entre deux obstacles : on pousse, on tressaute, on n'avance pas. Au bout de deux secondes et demie sur place, l'engin recule d'un bon mètre et se tourne du côté où l'on braque.
    if (this.pilote && Math.abs(this.cmd.gaz) > .4 && this.haut.y > .5) {
      if (this.pos.distanceToSquared(this.fixe) > 2.6) { this.fixe.copy(this.pos); this.fixeT = 0; } else if ((this.fixeT += h) > 2.5) { const sg = Math.sign(this.cmd.gaz); this.fixeT = 1; this.coince = 0; this.vel.copy(this.av).multiplyScalar(-4.6 * sg); this.vel.y = 2.4; this.rot.addScaledVector(UP, -(Math.sign(this.cmd.braque) || 1) * 1.7); }
    } else { this.fixe.copy(this.pos); this.fixeT = 0; }
    // pendant le saut, le mur a mangé l'élan : on le rend dès que le nez dépasse, tant que le conducteur garde les gaz
    if (this.bond > 0) { this.bond -= h; const sg = this.bondS, va = this.vel.dot(this.av) * sg; if (this.cmd.gaz * sg < .4 || !this.pilote) this.bond = 0; else if (va < 4.6) this.vel.addScaledVector(this.av, (4.6 - va) * sg * Math.min(1, h * 14)); }
    if (this.pilote && Math.abs(this.cmd.gaz) > .4 && vit < .9 && this.haut.y > .5) { if ((this.coince += h) > .7) { this.coince = .35; const sg = Math.sign(this.cmd.gaz); if (this.libreDevant(M.physics, sg)) { this.vel.y = Math.max(this.vel.y, Math.sqrt(2 * G * Math.max(.78, this.rebord(M.physics, sg) + .4))); this.vel.addScaledVector(this.av, 4.6 * sg); this.bond = .75; this.bondS = sg; this.coince = 0; } else if (this.mur > .2 && this.chocN.y < .6) { this.vel.addScaledVector(t1.copy(this.chocN).setY(0), 2.6); this.vel.y += 1.6; this.rot.addScaledVector(UP, (this.dr.dot(this.chocN) * -1.6) * sg); } else { this.vel.y += 3; this.vel.addScaledVector(this.av, 2.4 * sg); } } } else this.coince = Math.max(0, this.coince - h * 2);
    if (this.haut.y < .45 && vit < 3.5 && this.vel.y > -3) { if ((this.retourne += h) > (this.pilote ? .55 : 1.4)) this.redresse(M); } else this.retourne = Math.max(0, this.retourne - h * 2);
  }
  /** Obstacle bas (muret, rail, tuyau) : rien à hauteur de capot et du sol derrière, on saute par-dessus. */
  libreDevant(ph, sg) { const T = this.T; ph.sans = true; let ok = true; for (const x of [-.4, 0, .4]) { this.local(x * T.taille[0], Math.max(.92, T.roues[0][3] * 2), 0, o); d.copy(this.av).multiplyScalar(sg); d.y += .06; d.normalize(); if (ph.raycast(o, d, T.taille[2] / 2 + 1.6, hit)) { ok = false; break; } }
    for (const e of [.7, 1.6, 2.6]) { if (!ok) break; this.local(0, 1.3, -sg * (T.taille[2] / 2 + e), o); if (!ph.raycast(o, DOWN, 2.9, hit)) ok = false; } /* le vide derrière une glissière : on reste sur la route */ ph.sans = null; return ok; }
  /** Hauteur de l'obstacle bas contre lequel on pousse, mesurée depuis les roues : le saut s'y ajuste. */
  rebord(ph, sg) { const T = this.T; ph.sans = true; let haut = 0; d.copy(this.av).multiplyScalar(sg); d.y = 0; d.normalize(); for (let y = .2; y < 1; y += .1) { this.local(0, y, 0, o); if (ph.raycast(o, d, T.taille[2] / 2 + 1, hit)) haut = y + .1; } ph.sans = null; return haut; }
  /** Remet l'engin sur ses roues, sur place, dans le sens où il regardait. */
  redresse(M) { this.retourne = 0; let y = Math.atan2(-this.av.x, -this.av.z); if (!Number.isFinite(y)) y = 0; const ph = M.physics; o.copy(this.pos); o.addScaledVector(this.haut, this.T.cdg); o.y += 1.2; ph.sans = true; const H = ph.raycast(o, DOWN, 8, hit); ph.sans = null; if (H) this.pos.set(o.x, H.point.y + .35, o.z); else this.pos.y += .6; this.quat.setFromAxisAngle(UP, y); this.rot.set(0, 0, 0); this.vel.multiplyScalar(.5); this.vel.y = 0; this.axes(); this.fige(); this.relevé = true; }
}
const J = V(), N = V(), dV = V(), dL = V();
export { clamp, damp, wrap };
