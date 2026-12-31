// La frise dans le vrai jeu, sans dessin : une sauvegarde avec des fins, revoir une fin de chaque acte, revenir à la frise. node tools/essai.mjs dev/jeu/frise.mjs
import assert from 'node:assert/strict'; import { FANTOME } from './lib.mjs';
const sauve = () => { const L = c => ({ loops: [0, 1, 2, 3].map(l => ({ time: 30 + c + l, rank: 'A', stability: 1, ghostKills: 0, rec: null })) }); localStorage.setItem('tuer-hier.alerte', '1'); localStorage.setItem('tuer-hier.sauvegarde', JSON.stringify({ v: 1, chapters: Array.from({ length: 9 }, (_, c) => L(c)), unlocked: [8, 3], seen: ['lore-1'], cine: [], fins: ['poser', 'stable2'], ending: 'poser', ending2: 'stable2' })); };
export default async ({ open }) => {
  const p = await open('#essai', `(${sauve})(); ${FANTOME}`), att = (f, a) => p.waitForFunction(f, a, { timeout: 400000, polling: 300 }), bouton = t => p.evaluate(t => [...document.querySelectorAll('.ecran button')].find(b => b.textContent.includes(t)).click(), t);
  await att(() => TH.ui.current === 'title'); await p.waitForTimeout(500); assert.deepEqual(await p.evaluate(() => TH.game.save.fins), ['poser', 'stable2']);
  for (const [titre, id, era] of [['Page blanche', 'poser', 'aube'], ['Un nom dans le vent', 'stable2', 'tempete']]) {
    if (await p.evaluate(() => TH.ui.current) === 'title') await bouton('Frise des fins'); await att(() => TH.ui.current === 'frise'); await bouton(titre); await p.evaluate(() => { globalThis.TIC2 = setInterval(() => { TH.step?.(.1, false); document.querySelector('.cinema:not(.close)')?.click(); /* les phrases attendent le joueur */ }, 30); });
    await att(() => { const f = document.querySelector('.epilogue .fin'); return TH.ui.current === 'ending' && f && !f.hidden; }); const e = await p.evaluate(() => ({ era: TH.game.state.era, mode: TH.game.state.mode, titre: document.querySelector('.epilogue .fin h1').textContent, film: TH.game.cinema.active })); console.log(id, JSON.stringify(e)); assert.ok(e.titre.includes(titre)); assert.equal(e.film, id === 'stable2');
    await bouton('Voir la frise'); await att(() => TH.ui.current === 'frise'); const f = await p.evaluate(() => ({ choisi: document.activeElement.getAttribute('aria-label'), film: TH.game.cinema.active, mode: TH.game.state.mode })); console.log(JSON.stringify(f)); assert.ok(f.choisi.startsWith(titre)); assert.equal(f.film, false); void era;
  }
  console.log('FRISE BONNE');
};
