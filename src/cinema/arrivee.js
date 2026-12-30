// Du jeu à la scène de fin, sans coupure : on ne devient pas un marcheur d'une image à l'autre. L'engin freine et on en descend, un saut retombe, puis on marche vers la cour ;
// la tempête se lève devant les yeux et le film s'ouvre derrière elle, sur le même homme qui marche.
import { DESERT } from '../sites/desert/plan.js';
const [X, Y, Z] = DESERT.fin.pos, PORTEE = 15.5, HAUT = 6, PAS = 1.5, FREIN = 8, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Distance à laquelle l'arrivée commence. À pied, le bord de la cour ; en engin, la place de freiner avant. Vaut 0 quand on passe au-dessus. */
export function portee({ pos, vel, vehicle }) {
  if (Math.abs(pos.y - Y) > HAUT) return 0; if (!vehicle) return PORTEE; const dx = X - pos.x, dz = Z - pos.z, d = Math.hypot(dx, dz) || 1, vers = (vel.x * dx + vel.z * dz) / d, v = Math.hypot(vel.x, vel.z);
  return PORTEE + (vers > v * .75 ? Math.min(40, v * v / (2 * FREIN)) : 0);
}
export const dedans = p => Math.hypot(p.pos.x - X, p.pos.z - Z) < portee(p);
export function createArrivee(ctx) {
  let on = null; const P = () => ctx.player;
  /** On met pied à terre : l'œil passe du siège au sol en douceur, il ne saute pas à côté de l'engin. */
  function descend() { const C = ctx.camera; on.de = { p: C.position.clone(), q: C.quaternion.clone(), f: C.fov, t: 0 }; ctx.vehicles.exit(); }
  const DUREE = .9; let q = null; function glisse(dt) { const D = on.de, C = ctx.camera; if (!D || D.t > DUREE) return; D.t += dt; const u = Math.min(1, D.t / DUREE), k = u * u * (3 - 2 * u); q ??= C.quaternion.clone(); const v = D.v ??= D.p.clone(); v.copy(C.position); C.position.copy(D.p).lerp(v, k); q.copy(C.quaternion); C.quaternion.copy(D.q).slerp(q, k); C.fov = D.f + (C.fov - D.f) * k; C.updateProjectionMatrix(); C.updateMatrixWorld(); }
  return {
    get active() { return !!on; }, get etat() { return on; },
    /** suite : appelée une fois, quand la poussière cache tout. */
    commence(suite) { const J = P(); on = { t: 0, sol: 0, arret: 0, voile: false, suite, engin: !!J.vehicle, plane: !J.vehicle && !J.body.grounded }; J.grapple?.release?.('fin'); J.enabled = false; J.lookEnabled = false; J.safe = true; J.guide = { av: 0 }; },
    annule() { if (!on) return; on = null; const J = P(); if (J) J.guide = null; ctx.ui.decouvre?.(300); },
    update(dt) {
      if (!on || !(dt > 0)) return; const J = P(), G = J.guide ??= { av: 0 }, dx = X - J.pos.x, dz = Z - J.pos.z; on.t += dt;
      if (J.vehicle) { const C = J.vehicle.corps, v = C.vitesse; G.gaz = v > 1.5 ? -1 : v < -1.5 ? 1 : 0; G.main = Math.abs(v) < 6; if (C.nSol && J.vehicle.speed < 1.2) on.arret += dt; if (on.arret > .4 || on.t > 5) descend(); }
      else {
        if (J.body.grounded) on.sol += dt; const but = Math.hypot(dx, dz) > 4 ? Math.atan2(-dx, -dz) : DESERT.fin.yaw, k = 1 - Math.exp(-2.6 * dt), e = wrap(but - J.yaw);
        J.yaw += Math.max(-2.4 * dt, Math.min(2.4 * dt, e * k * 1.6)); J.pitch += (-.03 - J.pitch) * k; G.av = on.sol > .15 ? Math.min(1, (on.sol - .15) / .6) * PAS / 6 : 0; // l'élan retombe avec les pas
      }
      if (!J.vehicle) glisse(dt);
      if (!on.voile && (on.sol > 1.1 || on.t > 7.5)) { on.voile = true; const moi = on; ctx.ui.couvre(1000, 'sable').then(() => { moi.pret = true; }); }
      if (on.pret) { const { suite } = on; on = null; J.guide = null; if (J.vehicle) ctx.vehicles.exit(); suite(); ctx.ui.decouvre(1900); } // ici et pas dans la promesse : une pause pendant le voile attend
    },
  };
}
