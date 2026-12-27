// « Fréquence de service » telle que le joueur la voit : au départ, dans le cercle, un mât branché ; et on bute sur le mât.
import { writeFileSync } from 'node:fs'; import { debloque, pars } from './lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', debloque); p.on?.('console', m => { if (m.type() === 'error') console.log('ERREUR', m.text().slice(0, 200)); });
  await pars(p, 8, 1);
  const vue = async (n, f, a) => { console.log(n, JSON.stringify(await p.evaluate(f, a))); await p.snap('sig-' + n); };
  const place = ([i, d, s]) => { const { player: P } = TH, m = TH.game.mission.brut.p[i], q = Math.atan2(154 - m.x + 4, 100 - m.z); P.pos.set(m.x + Math.sin(q) * d, m.y + .3, m.z + Math.cos(q) * d); const y = TH.physics.ground(P.pos.x, P.pos.z, m.y + 3); P.pos.y = y + .05; P.vel.set(0, 0, 0); for (let k = 0; k < s * 60; k++) { P.health = 100; P.yaw = Math.atan2(-(m.x - P.pos.x), -(m.z - P.pos.z)); P.pitch = -.06; TH.step(1 / 60, false); } TH.step(1 / 60); return { t: TH.clock.t.toFixed(1), h: TH.game.mission.brut.h, k: TH.game.mission.brut.k, suivi: document.querySelector('.suivi-m')?.textContent, phase: TH.game.state.phase }; };
  await vue('depart', place, [0, 14, .5]); await vue('cercle', place, [0, 3.2, 1.2]);
  console.log('bute', JSON.stringify(await p.evaluate(() => { const { player: P, physics: F } = TH, m = TH.game.mission.brut.p[0], b = F.body(); b.pos.set(m.x - 3, m.y + .1, m.z); let min = 9; for (let i = 0; i < 90; i++) { b.vel.x = 5; b.vel.z = 0; b.vel.y -= .3; F.move(b, 1 / 60); min = Math.min(min, Math.hypot(b.pos.x - m.x, b.pos.z - m.z)); } return min.toFixed(2); })));
  await vue('un', place, [0, 3.2, 1.6]); await vue('deux', place, [1, 9, .3]); await vue('fini', place, [1, 3, 2.6]);
};
