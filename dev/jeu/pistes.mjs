// Conduite libre : chaque engin lâché sur le sable dégagé, plein gaz 6 s ; dit la vitesse atteinte.
export default async ({ open }) => {
  const pg = await open(); await pg.evaluate(async () => { TH.game.quit(); await TH.game.loadEra('sables'); TH.game.startEndless('sables'); }); await pg.evaluate(() => TH.game.begin()); await pg.run(5);
  for (const t of ['berline', '4x4', 'moto', 'camion', 'motoneige']) for (const [x, z, yaw] of [[0, -329, 3.14], [-40, 230, 0]]) {
    await pg.evaluate(([t, x, z, yaw]) => { const P = TH.player; P.health = 100; for (const g of TH.actors.list) if (g.kind !== 'target' && g.kind !== 'ghost') g.freeze?.(999); const y = TH.physics.ground(x, z, 60); const v = TH.vehicles.essai(t, P.pos.clone().set(x, y + .6, z), yaw, 1); TH.__v = v ?? TH.vehicles.list.at(-1); P.pos.set(x + 2.5, y + 1.2, z); TH.__p = [x, y, z]; }, [t, x, z, yaw]);
    await pg.run(1); await pg.evaluate(() => { TH.vehicles.enter?.(TH.__v); const I = TH.player.input; I.__t ??= I.held; I.held = a => a === 'forward' || I.__t(a); });
    const L = []; for (let i = 0; i < 6; i++) { await pg.run(1); L.push(await pg.evaluate(() => { const v = TH.__v; return [+(v.speed * 3.6).toFixed(0), Math.round(v.pos.x), Math.round(v.pos.y), Math.round(v.pos.z), Math.round(v.hp)]; })); }
    console.log(t, yaw, await pg.evaluate(() => JSON.stringify(TH.__p) + !!TH.vehicles.current), JSON.stringify(L)); await pg.evaluate(() => { const I = TH.player.input; I.held = I.__t; TH.vehicles.exit(); }); await pg.run(.5);
  }
};
