// Salon sans réseau : les explosions d'un fantôme se rejouent, en chaîne ; plus aucune quand il est mort ou violet ; celles d'un ami se voient en direct. ESSAI=$PWD/dev/jeu/boum-node.mjs node dev/jeu/integral-node.mjs essai
import { pack } from '../../src/game/recorder.js';
export default async ({ M2, attendre, partir }) => {
  const { dit } = M2; await M2.lance(0, 0); const P = TH.player, N = TH.net, era = TH.game.state.era, spawn = TH.game.state.spawn, p0 = P.pos.clone(); TH.game.quit(); await attendre(5);
  let t = 0, D = new Map(); const envois = []; Object.assign(N, { id: 'moi', players: [], round: 2, rounds: 5, create: async () => ({ ok: true }), raceTime: () => t, destins: () => D, sendRecording: () => true, boum: k => envois.push(k) }); await TH.game.multi.create('Moi');
  const rec = { v: 1, era, spawn, time: 20, data: pack(Int16Array.from({ length: 6 * 300 }, (_, k) => [p0.x * 60, p0.y * 60, p0.z * 60, 0, 0, 1][k % 6])) }, ev = TH.events, sauts = []; ev.on('explosion', e => sauts.push([e.id, e.by, +t.toFixed(1)]));
  const manche = async (acts, destin = {}) => { t = 0; sauts.length = envois.length = 0; N.phase = 'load'; await N.ecoute.load({ era, spawn, ghosts: [{ id: '1.1.lea', rec: { ...rec, acts }, label: 'Léa', color: '#00ff00', ownerId: 'lea' }] }); N.phase = 'run'; N.ecoute.go(); D = new Map([['1.1.lea', { mort: null, violet: null, traj: null, tir: 20, ...destin }]]); };
  const pas = async s => { for (let q = 0; q < s; q += 1 / 60) { t += 1 / 60; P.health = 100; TH.step(1 / 60, false); if (Math.round(q * 60) % 60 === 0) await attendre(0); } };
  await manche([]); const F = TH.level.vivant.liste.filter(o => /fut|bonbonne/.test(o.id)).sort((a, b) => b.c.distanceTo(p0) - a.c.distanceTo(p0)), f = F[0], loin = F.find(o => o.c.distanceTo(f.c) > 25);
  await manche([{ a: 'x', k: f.id, t: 2 }]); await pas(1.5); dit('rien avant l’heure', !sauts.length); await pas(1); dit('le fantôme refait sauter le fût', sauts[0]?.[0] === f.id && sauts[0][1] === 'ghost', JSON.stringify(sauts)); dit('rien n’est renvoyé aux autres', !envois.length);
  await manche([{ a: 'x', k: f.id, t: 2 }], { mort: { t: 1, by: 'x', live: true } }); await pas(4); dit('mort avant : le fût reste', !sauts.length && !f.etat.mort);
  await manche([{ a: 'x', k: loin.id, t: 2, c: f.id }]); await pas(3); dit('sans sa cause, pas de réaction', !sauts.length);
  await manche([]); await pas(1); TH.level.vivant.sauter(f); await pas(.2); dit('ma propre explosion part aux autres', envois[0] === f.id, JSON.stringify(envois));
  await manche([]); await pas(1); N.ecoute.boum({ id: 'lea', k: f.id }); await pas(.2); dit('celle d’un ami se voit ici, une fois', sauts.filter(x => x[0] === f.id).length === 1 && !envois.includes(f.id), JSON.stringify(sauts));
};
