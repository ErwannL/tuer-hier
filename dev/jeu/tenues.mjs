// Les gardes de près sur chaque site : tenues de ville et de désert. VUES=averse,sables
export default async ({ open }) => {
  const pg = await open(); for (const era of (process.env.VUES ?? 'averse,sables').split(',')) {
    await pg.evaluate(async e => { TH.game.quit(); TH.game.state.mode = 'endless'; await TH.game.loadEra(e); }, era); await pg.evaluate(e => TH.game.startEndless(e), era); await pg.evaluate(() => TH.game.begin()); await pg.run(3.5);
    for (const variant of ['garde', 'eclaireur', 'lourd']) {
      const r = await pg.evaluate(variant => {
        for (const a of [...TH.actors.list]) if (a.kind !== 'target') TH.actors.remove(a);
        const p = TH.player, f = [-Math.sin(p.yaw), -Math.cos(p.yaw)], x = p.pos.x + f[0] * 2.5, z = p.pos.z + f[1] * 2.5, [g] = TH.actors.spawnGuards([{ variant, yaw: p.yaw + Math.PI + .45, route: [[x, p.pos.y, z]] }]); p.health = 100;
        return { habit: g.body.habit?.ch.name ?? !!g.body.habit, kit: !!g.body.kit, garde: g.pos.toArray().map(v => +v.toFixed(1)), joueur: p.pos.toArray().map(v => +v.toFixed(1)) };
      }, variant);
      console.log(era, variant, JSON.stringify(r)); await pg.run(.12); await pg.snap(`tenue-${era}-${variant}`);
    }
    console.log(await pg.evaluate(() => JSON.stringify(TH.renderer?.info?.render ?? null)));
  }
};
