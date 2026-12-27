// Mêmes gestes, mêmes instants, à 30, 60 et 144 images/s : de combien les arrivées diffèrent-elles ?   node dev/level/cadence.mjs <époque> [parcours = 300]
import { banc } from './banc.mjs'; import { appuis } from './appuis.mjs'; import { rng } from '../../src/level/builder.js';
const [era = 'nuit', N = 300] = process.argv.slice(2).map((v, i) => i ? +v : v), b = await banc(era), { p, keys, hits } = b, P = appuis(era).filter(q => Math.hypot(q[0], q[2]) < 200), R = rng(5), ec = { 30: [], 144: [] }; let mur = 0;
for (let u = 0; u < N; u++) {
  const s = R.p(P), yaw = R() * 6.283, plan = Array.from({ length: 12 }, () => [R(), R(), R.s(.5)]), fin = {};
  for (const fps of [60, 30, 144]) { b.pose([s[0], s[1] + .05, s[2]], yaw, 10); keys.add('forward').add('sprint'); for (let i = 0; i < 2 * fps; i++) { if (i % (fps / 6) === 0) { const [a, c, d] = plan[i / (fps / 6)]; p.yaw += d; if (a < .22) hits.add('jump'); if (c < .06) hits.add('dash'); a > .9 ? keys.add('crouch') : keys.delete('crouch'); } b.pas(1 / fps); } fin[fps] = [...p.pos.toArray(), +p.alive]; }
  for (const f of [30, 144]) ec[f].push(fin[f][3] !== fin[60][3] ? 99 : Math.hypot(fin[f][0] - fin[60][0], fin[f][1] - fin[60][1], fin[f][2] - fin[60][2])); }
const q = (l, k) => l.sort((a, b) => a - b)[Math.floor(l.length * k)].toFixed(2); for (const f of [30, 144]) console.log(`${era} ${f} contre 60 i/s sur ${N} parcours de 2 s : écart médian ${q(ec[f], .5)} m, 75 % sous ${q(ec[f], .75)}, 90 % sous ${q(ec[f], .9)}, au-delà de 1 m : ${ec[f].filter(v => v > 1).length}`);
