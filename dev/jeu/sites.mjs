// Les trois sites : on passe de l'un à l'autre, on court, on revient. VUES=averse,sables pour choisir ; une image par époque et par point de vue.
export default async ({ open }) => {
  const pg = await open(), eres = (process.env.VUES ?? 'nuit,averse,soir,sables,tempete,zenith').split(',');
  for (const era of eres) {
    const t = Date.now(); await pg.evaluate(async e => { TH.game.quit(); TH.game.state.mode = 'endless'; await TH.game.loadEra(e); }, era);
    const r = await pg.evaluate(e => { const { L } = TH; const id = TH.era, n = { env: TH.env.colliders.length, niveau: TH.level.colliders.length, tris: TH.physics.triangles, site: TH.env.site.id, monde: null }; return n; }, era);
    console.log(era, (Date.now() - t) / 1000 | 0, 's', JSON.stringify(r)); await pg.evaluate(e => TH.game.startEndless(e), era); await pg.evaluate(() => { TH.game.begin(); }); await pg.run(5); console.log(await pg.evaluate(() => JSON.stringify({ p: TH.player.pos.toArray().map(v => +v.toFixed(1)), sol: TH.player.grounded, spawn: TH.game.state.spawn, phase: TH.game.state.phase, cible: TH.actors.target.pos.toArray().map(v => +v.toFixed(1)) }))); await pg.snap('site-' + era);
  }
};
