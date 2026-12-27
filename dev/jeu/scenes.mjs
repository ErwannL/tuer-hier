// Regarde chaque plan : node tools/essai.mjs dev/jeu/scenes.mjs ; SCENES=intro:c1,fin:poser pour n'en voir que quelques-unes. Trois images par plan long.
import { debloque } from './lib.mjs';
const ERE = { c1: 'nuit', c2: 'crepuscule', c3: 'zenith', c4: 'neige', c5: 'aube', c6: 'averse', c7: 'soir', c8: 'sables', c9: 'tempete' };
export default async ({ open }) => {
  const p = await open('#essai', debloque), all = await p.evaluate(() => Object.keys(TH.game.scenes.plans).filter(k => !/court|suite/.test(k))), want = (process.env.SCENES || all.join()).split(','), at = (process.env.AT || '.25,.8').split(',').map(Number);
  let era = null; for (const id of want.sort((a, b) => (a.match(/c(\d)/)?.[1] ?? (a.endsWith('2') ? 9.5 : 5)) - (b.match(/c(\d)/)?.[1] ?? (b.endsWith('2') ? 9.5 : 5)))) {
    const e = ERE[id.match(/c\d/)?.[0]] ?? (id.endsWith('2') ? 'tempete' : 'aube'); if (e !== era) { await p.evaluate(e => TH.game.loadEra(e), e); era = e; await p.evaluate(e => { TH.game.stage({ era: e, spawn: { averse: 'embarcadere', soir: 'embarcadere', sables: 'piste', tempete: 'convoi' }[e] ?? 'quai', ghosts: [], guards: .2 }); TH.game.orbit(); for (let i = 0; i < 4; i++) TH.step(1 / 60, false); }, e); }
    const n = await p.evaluate(id => { if (id.startsWith('fin:')) TH.ui.show('ending', { id: id.slice(4) }); else TH.ui.cutscene(id); return TH.game.scenes.plans[id].length; }, id);
    for (let i = 0; i < n; i++) { let t0 = 0; for (const k of at) { await p.evaluate(([k, t0]) => { const S = TH.game.scenes, d = S.duree ?? 5; for (let j = 0, m = Math.round((k - t0) * d * 60); j < m; j++) TH.step(1 / 60, false); }, [k, t0]); t0 = k; await p.evaluate(() => { for (const a of document.getAnimations()) { try { if (a.animationName === 'faux' || a.animationName === 'monte') { a.pause(); a.currentTime = 3750; } else a.finish(); } catch { /* boucle */ } } TH.post.clear(); TH.step(1 / 60); }); await p.screenshot({ path: `shots/jeu/s-${id.replace(/:/g, '-')}-${i + 1}${at.length > 1 ? 'ab cd'[at.indexOf(k)] : ''}.jpg`, type: 'jpeg', quality: 80, timeout: 180000 }); }
      await p.evaluate(last => { const S = TH.game.scenes; if (last) { S.skip(); } else S.next(); }, i === n - 1); }
    if (id.startsWith('fin:')) { await p.waitForTimeout(700); await p.evaluate(() => TH.step(1 / 60)); await p.screenshot({ path: `shots/jeu/s-${id.replace(/:/g, '-')}-panneau.jpg`, type: 'jpeg', quality: 80 }); await p.evaluate(() => TH.ui.hide()); }
    console.log(id, n, 'plans', await p.evaluate(() => [TH.game.scenes.active, TH.actors.group.visible, TH.ui.current]));
  }
};
