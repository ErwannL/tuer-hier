// Grappin lancé partout sur la vraie carte, à graine fixe : jamais dehors, jamais sous le terrain, jamais coincé. node dev/player/carte.mjs [époque] [parcours]
import { banc } from '../level/banc.mjs';
const [era = 'nuit', N = 60] = process.argv.slice(2), { X, ctx, p, keys, hits, pas, pose } = await banc(era), ids = Object.keys(X.SPAWNS); let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, f = v => +v.toFixed(1);
let dehors = 0, sous = 0, coince = 0, refus = 0, tirs = 0, morts = {}, haut = 0, loin = 0; const M = X.MAP.size / 2; ctx.events.on('playerDead', e => morts[e.cause] = (morts[e.cause] ?? 0) + 1); ctx.events.on('grapple', e => { if (e.phase === 'attach') tirs++; });
for (let k = 0; k < +N; k++) {
  const id = ids[k % 8], fps = [30, 60, 144][k % 3], S = X.SPAWNS[id]; pose(S.pos, R() * 6.28); const rec = new X.Recorder({}); let t = 0, vu = false;
  for (let i = 0; i < 28 * fps && p.alive; i++) {
    if (i % Math.round(fps * .4) === 0) { if (!p.grapple.on) { p.yaw = Math.atan2(p.pos.x, p.pos.z) + (R() - .5) * (k % 4 === 0 ? 6.28 : 3) + (k % 5 === 0 ? Math.PI : 0); p.pitch = R() * 1.3 - .35; } keys.clear(); keys.add('forward'); if (R() < .7) keys.add('sprint'); if (R() < .3) keys.add('crouch'); if (R() < .3) keys.add(R() < .5 ? 'left' : 'right'); if (R() < .35) hits.add('jump'); if (R() < .1) hits.add('dash'); } if (p.grapple.can && !p.grapple.busy && R() < 6 / fps) hits.add('grapple');
    pas(1 / fps); t += 1 / fps; rec.sample(t, p); haut = Math.max(haut, p.pos.y); loin = Math.max(loin, Math.abs(p.pos.x), Math.abs(p.pos.z)); if (Math.abs(p.pos.x) > M || Math.abs(p.pos.z) > M || p.pos.y > 160) { dehors++; console.log('dehors', id, k, p.pos.toArray().map(f)); break; }
    if (!vu && i % 8 === 0 && p.pos.y < X.terrainHeight(p.pos.x, p.pos.z) - .8 && ctx.physics.ground(p.pos.x, p.pos.z, 200) > p.pos.y + .8 && ctx.physics.groundHit.object?.name === 'col-terrain') { vu = true; sous++; console.log('sous le terrain', id, k, p.pos.toArray().map(f), f(X.terrainHeight(p.pos.x, p.pos.z)), p.state, p.grapple.why); }
  }
  const why = X.checkRun(rec.finish(t).data, t, id); if (why) { refus++; console.log('serveur', id, k, why); }
  if (p.alive) { const a = p.pos.clone(); let m = 0; for (let d = 0; d < 6 && m < 2; d++) { p.yaw = d * 1.05; keys.clear(); keys.add('forward').add('sprint'); hits.clear(); for (let i = 0; i < 100; i++) { if (i % 30 === 5) hits.add('jump'); pas(1 / 60); m = Math.max(m, p.pos.distanceTo(a)); } } if (m < 2 && p.alive) { coince++; console.log('coincé', id, k, a.toArray().map(f), p.state); } }
}
console.log(era, 'accroches', tirs, 'dehors', dehors, 'sous le terrain', sous, 'coincé', coince, 'refus serveur', refus, 'morts', JSON.stringify(morts), 'plus haut', f(haut), 'plus loin', f(loin)); process.exitCode = dehors || sous || coince || refus ? 1 : 0;
