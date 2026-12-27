// Les images passent en pleine taille (vrais .webp) après le départ, sans erreur.
import { debloque } from './lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', debloque), vus = [], rates = []; p.on('response', r => { if (/\.webp/.test(r.url())) (r.ok() ? vus : rates).push(r.url().split('/assets/')[1]); }); p.on('console', m => { if (/pleine taille/.test(m.text())) rates.push(m.text()); });
  const lus = () => p.evaluate(() => performance.getEntriesByType('resource').filter(r => /assets\/(tex|world|vfx|actors)\/.*webp/.test(r.name)).length);
  await p.evaluate(() => { TH.settings.quality = 'high'; globalThis.fini = 0; TH.pleineTaille().then(() => fini = 1, e => fini = String(e)); }); await p.waitForFunction(() => globalThis.fini, null, { timeout: 400000 });
  const n = await lus(), f = await p.evaluate(() => fini); if (f !== 1) rates.push(f);
  await p.evaluate(() => TH.game.startEndless('crepuscule')); await p.waitForFunction(() => document.documentElement.dataset.ecran === 'briefing'); await p.evaluate(() => TH.game.begin()); await p.run(5, 30);
  console.log(n > 20 && !rates.length ? 'ok   ' : 'RATÉ ', 'images en pleine taille', n, JSON.stringify(rates)); if (!(n > 20 && !rates.length)) process.exitCode = 1; await p.snap('pleine', true);
};
