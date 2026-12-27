// Captures à hauteur de joueur des lieux cachés. VUES='{"nuit":[["nom",[x,y,z],[visée]]]}' node tools/essai.mjs dev/jeu/secrets.mjs
import { debloque, place } from './lib.mjs';
const V = JSON.parse(process.env.VUES);
export default async ({ open }) => {
  const p = await open('#essai', debloque);
  for (const [era, L] of Object.entries(V)) {
    await p.evaluate(e => { TH.game.startEndless(e); }, era); await p.waitForFunction(() => document.documentElement.dataset.ecran === 'briefing'); await p.evaluate(() => TH.game.begin()); await p.run(4.3, 30);
    for (const [n, a, b] of L) { await p.evaluate(() => { TH.clock.t = 1; for (const x of TH.actors.list) if (x.kind !== 'target' && x.kind !== 'ghost') x.freeze?.(9999); }); await place(p, a, b); await p.run(1, 30); console.log(n, JSON.stringify(await place(p, a, b))); await p.snap('s-' + n); }
    if (era === 'aube' || process.env.PRISE) { const r = await p.evaluate(() => { const s = TH.level.secrets.liste.filter(s => s.la).slice(0, 3); const o = []; TH.events.on('secret', e => o.push(e)); for (const x of s) { TH.player.pos.set(x.pos[0], x.pos[1] + .2, x.pos[2]); TH.game.secrets.update(); } return { o, vus: TH.game.save.seen, sauve: JSON.parse(localStorage.getItem('tuer-hier.sauvegarde')).seen, reste: TH.level.secrets.liste.filter(s => s.la).length }; }); console.log(JSON.stringify(r)); await place(p, [142, 36.25, -58.6], [140.6, 36.9, -62]); await p.snap('s-prise', true); }
    console.log(JSON.stringify(await p.evaluate(() => ({ tri: TH.renderer.info.render.triangles, calls: TH.renderer.info.render.calls, vus: TH.game.save.seen })))); await p.evaluate(() => TH.game.quit());
  }
};
