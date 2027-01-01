// Voitures : celles qu'on prend clignotent, les autres ont une bâche ou un sabot jaune. Cherche dans chaque lieu un engin à prendre et le regarde de loin et de près.
import { debloque, pars } from './lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', `(${debloque})();`), S = (f, a) => p.evaluate(f, a);
  for (const cas of (process.env.CAS ?? '3.0 6.0').split(' ')) { const [c, l] = cas.split('.').map(Number); await pars(p, c, l); const ids = await S(() => TH.vehicles.list.filter(v => v.signale).map(v => v.id)), id = ids.find(i => !/moto/.test(i)); console.log(cas, await S(() => TH.era), ids.join(' '));
    for (const [n, d, a] of [['loin', 26, .5], ['pres', 7, .9]]) { await S(([id, d, a]) => { const v = TH.vehicles.list.find(v => v.id === id), P = TH.player, y = v.corps.yaw + a; P.health = 100; P.pos.set(v.pos.x - Math.sin(y) * d, 0, v.pos.z - Math.cos(y) * d); P.pos.y = (TH.physics.ground(P.pos.x, P.pos.z, v.pos.y + 4) ?? v.pos.y) + .05; P.vel.set(0, 0, 0); P.yaw = Math.atan2(P.pos.x - v.pos.x, P.pos.z - v.pos.z); P.pitch = -.05; TH.clock.real = 120.1; TH.step(1 / 60, false); TH.clock.real = 120.1; TH.step(1 / 60); }, [id, d, a]); await p.screenshot({ path: `shots/jeu/vt-${cas}-${n}.jpg`, type: 'jpeg', quality: 86 }); } }
};
