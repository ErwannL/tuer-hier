// Site 12 dans le vrai jeu : chaque époque, plusieurs départs, budget de rendu, postes et enregistreurs, canyon, mines. ERES=sables,tempete DEP=canyon,relais
import { DESERT } from '../../src/sites/desert/plan.js';
export default async ({ open }) => {
  const pg = await open(), eres = (process.env.ERES ?? 'sables,tempete').split(','), dep = (process.env.DEP ?? 'canyon,cimetiere').split(',');
  for (const era of eres) {
    const t = Date.now(); await pg.evaluate(async e => { TH.game.quit(); TH.game.state.mode = 'endless'; await TH.game.loadEra(e); }, era); console.log(era, (Date.now() - t) / 1000 | 0, 's', await pg.evaluate(() => JSON.stringify({ tris: TH.physics.triangles, lore: TH.level.lore.map(l => l.id + ' ' + l.pos.map?.(v => v.toFixed(1))), couverts: TH.level.cover.length })));
    await pg.evaluate(e => TH.game.startEndless(e), era); await pg.evaluate(() => { TH.game.begin(); }); await pg.run(4.5); await pg.snap('desert-' + era);
    console.log(await pg.evaluate(() => JSON.stringify({ p: TH.player.pos.toArray().map(v => +v.toFixed(1)), spawn: TH.game.state.spawn, phase: TH.game.state.phase, acteurs: TH.actors.list.length, cible: TH.actors.target.pos.toArray().map(v => +v.toFixed(1)), dc: TH.renderer?.info?.render?.calls, tri: TH.renderer?.info?.render?.triangles })));
    for (const d of dep) { console.log(d, await pg.evaluate(s => { TH.player.spawn({ pos: s.pos, yaw: s.yaw }); TH.player.enabled = true; for (let i = 0; i < 40; i++) TH.step(1 / 60, false); return JSON.stringify({ p: TH.player.pos.toArray().map(v => +v.toFixed(2)), vie: TH.player.alive, sol: TH.player.grounded }); }, DESERT.spawns[d])); await pg.snap(`desert-${era}-${d}`); }
    console.log('mine', await pg.evaluate(() => { TH.player.spawn({ pos: [0, 12, -388], yaw: 0 }); for (let i = 0; i < 200 && TH.player.alive; i++) TH.step(1 / 60, false); return TH.player.alive ? 'VIVANT ' + TH.player.pos.toArray() : 'saute'; }));
    await pg.evaluate(() => TH.game.quit());
  }
};
