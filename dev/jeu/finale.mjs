import { debloque, pars, place } from './lib.mjs';
export default async ({ open }) => { const p = await open('#essai', debloque);
  await p.evaluate(() => { // trois traces factices : elles doivent attendre, pas tuer
    TH.events.on('finaleApproach', () => console.log('approche')); TH.events.on('finaleMirror', () => console.log('miroir')); }); await pars(p, 4, 3);
  console.log(await p.evaluate(() => [TH.actors.list.length, TH.game.state.loop, TH.actors.finaleState]));
  await place(p, [0, 26.2, 21.5], 'cible'); console.log(await p.run(1.5)); await p.evaluate(() => { const { player, actors } = TH; player.pos.set(0, 26.1, 17.4); player.vel.set(0, 0, 0); }); await place(p, [0, 26.1, 17.4], 'cible'); console.log(await p.run(3)); await p.snap('f1-masque'); console.log(await p.run(2.6), await p.evaluate(() => TH.actors.finaleState)); await p.snap('f2-miroir'); console.log(await p.run(3)); await p.snap('f3-choix');
  await p.keyboard.down('KeyX'); console.log(await p.run(1.6)); await p.keyboard.up('KeyX'); await p.run(1.5); await p.waitForTimeout(900); await p.snap('f4-fin'); console.log(await p.evaluate(() => [TH.ui.current, TH.game.save.ending])); };
