// Joueur automatique : joue tout le jeu par les vraies entrées et surveille ses invariants à chaque image (integral-page.js).
//   PARTIE=carriere,moments,fins,infini,jour,recharge CH=0-8  node tools/essai.mjs dev/jeu/integral.mjs 640 360
// Trajets calculés par TRAJETS=/tmp/tr-<époque>.json node dev/level/verify.mjs <époque>. La sauvegarde passe d'une partie à l'autre par /tmp/integral.json.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { FANTOME } from './lib.mjs';
const PARTIES = (process.env.PARTIE ?? 'carriere,moments,fins,infini,jour,recharge').split(','), FICHIER = process.env.FICHIER ?? '/tmp/integral.json', PAGE = readFileSync(new URL('./integral-page.js', import.meta.url), 'utf8'), trajets = {}; let total = 0;
const trajet = (era, spawn) => (trajets[era] ??= JSON.parse(readFileSync(`/tmp/tr-${era}.json`)))[`${era}/${spawn}/marche`] ?? [];
const RAPIDE = `if (!localStorage.getItem('tuer-hier.reglages')) localStorage.setItem('tuer-hier.reglages', JSON.stringify({ quality: 'low', qualityFrom: 'choix', autoQuality: false }));`;
// Rien n'est dessiné : les programmes de la carte sont de faux programmes, la page s'ouvre en quelques secondes. DESSIN=1 garde la vraie carte.
const SANS_DESSIN = process.env.DESSIN ? '' : FANTOME;
export default async ({ open }) => {
  const debut = existsSync(FICHIER) && !process.env.NEUF ? readFileSync(FICHIER, 'utf8') : null;
  const p = await open('#essai', SANS_DESSIN + RAPIDE + (debut ? `if (!sessionStorage.pose) { sessionStorage.pose = 1; localStorage.setItem('tuer-hier.sauvegarde', ${JSON.stringify(debut)}); }` : `if (!sessionStorage.pose) { sessionStorage.pose = 1; localStorage.removeItem('tuer-hier.sauvegarde'); }`));
  const J = f => p.evaluate(f), ecran = n => p.waitForFunction(n => (document.documentElement.dataset.ecran ?? '') === n, n, { timeout: 60000 }), touche = async c => { await p.waitForTimeout(330); await p.keyboard.press(c); }, pose = () => p.evaluate(PAGE);
  const bilan = async titre => { const r = await p.evaluate(() => BOT.rapport()); for (const f of r.fautes) { total++; console.log('  !!', f); } if (titre) console.log(titre, `${r.images} images, ${r.accrocs} accrocs, ${r.aides} aides`); return r; };
  const garder = async () => writeFileSync(FICHIER, await J(() => localStorage.getItem('tuer-hier.sauvegarde')));
  const course = async o => { const [era, spawn] = await J(() => [TH.game.state.era, TH.game.state.spawn]); const r = await p.evaluate(([P, o]) => BOT.courir(P, o), [trajet(era, spawn), o]); console.log('   ', era, spawn, JSON.stringify(o), JSON.stringify(r)); return r; };
  const partir = async () => { await ecran('briefing'); await touche('Space'); if (await J(() => TH.ui.current)) console.log('  !! briefing resté'); await p.evaluate(() => BOT.jusque('run')); };
  const issue = async n => { await p.evaluate(() => BOT.filer(8, 1 / 30, () => !!TH.ui.current)); await ecran(n); };
  await pose(); const alea = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 1013 | 0, (s >>> 0) / 2 ** 32))(+(process.env.GRAINE ?? 7)), dts = [1 / 60, 1 / 30, 1 / 100, 1 / 22];

  for (const PARTIE of PARTIES) { const t0 = Date.now(); try { await jouerPartie(PARTIE); } catch (e) { total++; console.log('  !! partie interrompue', PARTIE, e.message.slice(0, 500), await J(() => JSON.stringify([TH.game.state.phase, TH.ui.current, TH.clock.t]))); }
    await bilan(`== ${PARTIE} : ${((Date.now() - t0) / 1000).toFixed()} s,`); await J(() => { document.exitPointerLock?.(); BOT.lacher(); BOT.cas = ''; TH.game.quit(); }); await p.waitForTimeout(300); }
  const jouer = async (c, l) => { await p.evaluate(([c, l]) => { TH.game.startCareer(c, l); }, [c, l]); await p.waitForFunction(() => ['cutscene', 'briefing'].includes(TH.ui.current)); if (await J(() => TH.ui.current) === 'cutscene') await touche('Escape'); await partir(); };
  /** Une des deux rencontres, jusqu'à son écran de fin, puis le titre. */
  const rencontrer = async (c, mode, tot) => {
      await jouer(c, 3); await p.evaluate(async () => { BOT.immortel = true; const { player, actors } = TH; await BOT.filer(2); BOT.pres(actors.target, 4); player.health = 100; for (let i = 0; i < 400 && actors.finaleState !== 'nu'; i++) { player.health = 100; await BOT.filer(.034); } });
      if (mode === 'tirer') { if (tot) await p.evaluate(() => BOT.filer(.7)); console.log(await p.evaluate(() => BOT.abattre(TH.actors.target, 1 / 60, 'carabine'))); } else { await p.evaluate(() => BOT.filer(2)); await p.keyboard.down('KeyX'); await p.evaluate(() => BOT.filer(1.5)); await p.keyboard.up('KeyX'); }
      await p.evaluate(() => BOT.filer(5)); await ecran('ending'); await touche('Escape'); await p.waitForTimeout(300); console.log(mode, await J(() => [TH.game.save.fins.at(-1), document.querySelector('.fin h1')?.textContent, TH.game.save.agent.medals.includes('fin')])); if (!await p.evaluate(m => TH.game.save.agent.medals.includes(m), c > 4 ? 'veille' : 'fin')) await p.evaluate(() => BOT.faute('médaille de fin pas donnée')); await bilan('fin ' + mode); await garder(); await p.getByRole('button', { name: /Écran titre/ }).click(); await ecran('title');
  };
  async function jouerPartie(PARTIE) {
  if (PARTIE === 'carriere') {
    const [a, b] = (process.env.CH ?? '0-8').split('-').map(Number);
    for (let c = a; c <= b; c++) for (let l = 0; l < 4; l++) {
      if (l === 3 && (c === 4 || c === 8)) { await rencontrer(c, 'poser'); if (c === b) break; await p.evaluate(c => { TH.game.startCareer(c, 0); }, c + 1); continue; }
      if (l === 0) { if (c === a) { if (c === 0) { await J(() => document.querySelector('[data-first]').textContent.startsWith('Commencer') || BOT.faute('titre neuf')); await touche('Enter'); await ecran('cutscene'); await touche('Escape'); await p.evaluate(() => BOT.jusque('run')); } else { await p.getByRole('button', { name: /Continuer/ }).click(); await p.waitForFunction(() => ['cutscene', 'briefing'].includes(TH.ui.current)); if (await J(() => TH.ui.current) === 'cutscene') await touche('Escape'); await partir(); } } else { await p.waitForFunction(() => ['cutscene', 'briefing'].includes(TH.ui.current)); while (await J(() => TH.ui.current) === 'cutscene') { await touche('Escape'); await p.waitForTimeout(400); } await partir(); } }
      else { await p.waitForFunction(() => ['cutscene', 'briefing'].includes(TH.ui.current)); if (await J(() => TH.ui.current) === 'cutscene') await touche('Escape'); await partir(); }
      // d'abord des échecs, puis la réussite
      const n = c * 4 + l; if (l && n % 2 === 0) { await course({ dt: 1 / 30, passif: true }); if (await J(() => TH.game.state.phase) !== 'lost') console.log('  !! attendait une défaite'); await issue('result'); await touche('Enter'); await p.evaluate(() => BOT.jusque('run')); }
      if (n % 3 === 1) { await course({ dt: 1 / 30, mourir: n % 2 ? 'chute' : 'tir', mourirA: 3 }); await issue('dead'); await touche('Enter'); await p.evaluate(() => BOT.jusque('run')); }
      const tuer = l && (c === 0 ? l === 1 || l === 3 : alea() < .5) ? [[Math.floor(alea() * l), 6 + alea() * 6]] : []; if (c === 2 && l === 3) tuer.push([0, 14], [1, 17], [2, 20]);
      for (let k = 0; k < 5; k++) {
        const r = await course({ dt: dts[(n + k) % 4], tmin: 44 - l * 6 - k * 3, tuer, arme: ['carabine', 'lame', 'pistolet', 'rail'][n % 4], vif: n % 2 === 1, armeTrace: ['carabine', 'lame'][n % 2] });
        if (r.phase === 'won') { const s = await p.evaluate(() => [TH.game.save.unlocked, JSON.parse(localStorage.getItem('tuer-hier.sauvegarde')).chapters[TH.game.state.chapter].loops[TH.game.state.loop]?.time, TH.game.state.chapter, TH.game.state.loop]); if (Math.abs(s[1] - r.t) > .01 && !(s[1] < r.t)) console.log('  !! temps enregistré', s, r.t); break; }
        if (k === 4) console.log('  !! boucle impossible', c, l); await issue(r.phase === 'dead' ? 'dead' : 'result'); await touche('Enter'); await p.evaluate(() => BOT.jusque('run'));
      }
      await issue('result'); const d = await J(() => ({ precision: document.querySelector('.resultat dl').textContent, tirs: TH.player.weaponSystem.fired_total })); if (d.tirs && /Précision—/.test(d.precision)) await p.evaluate(d => BOT.faute('précision absente après des tirs', d.precision), d);
      await bilan(`chapitre ${c + 1} boucle ${l + 1} : ${d.precision}`); await garder(); if (c === b && l === 3) { await touche('Escape'); break; } await touche('Space');
    }
  }

  if (PARTIE === 'fins') {
    const finale = async (mode, tot) => { for (const c of await J(() => TH.game.save.unlocked[0] > 7) ? [4, 8] : [4]) await rencontrer(c, mode, tot); };
    await finale('poser'); await finale('tirer', true); await finale('tirer', false);
    // propre : on rejoue sans tuer de trace chaque boucle qui en a tué, plus lentement s'il le faut
    const sales = await J(() => TH.game.save.chapters.flatMap((c, i) => c.loops.map((x, l) => x?.ghostKills ? [i, l] : null)).filter(Boolean)); console.log('à refaire proprement', JSON.stringify(sales));
    for (const [c, l] of sales) { await jouer(c, l); for (let k = 0; k < 4; k++) { const r = await course({ dt: 1 / 30, tmin: 0 }); if (r.phase === 'won') break; await issue('result'); await touche('Enter'); await p.evaluate(() => BOT.jusque('run')); } await issue('result'); await touche('Escape'); await ecran('title'); await bilan(`propre ${c + 1},${l + 1}`); await garder(); }
    await finale('stable');
  }

  if (PARTIE === 'infini') {
    await p.getByRole('button', { name: 'Boucle infinie' }).click(); await ecran('endless'); await touche('Enter'); await partir();
    for (let k = 0; k < 12; k++) { const r = await course({ dt: dts[k % 4], tmin: 62 - k * 4.2, tuer: k % 3 === 2 ? [[Math.min(k, 7) - 1, 5]] : [], arme: ['carabine', 'rail', 'pistolet'][k % 3], vif: k % 2 === 1 }); if (r.phase !== 'won') { await bilan('perdu au tour ' + (k + 1)); await issue('result'); break; } await issue('result'); await bilan('tour ' + (k + 1)); await touche(k % 2 ? 'Enter' : 'Space'); await p.evaluate(() => BOT.jusque('run')); }
    if (await J(() => TH.game.state.phase) === 'run') { await course({ passif: true, dt: 1 / 30 }); await issue('result'); } console.log('record', await J(() => JSON.stringify(TH.game.save.endless))); await touche('Enter'); await p.evaluate(() => BOT.jusque('run')); if (await J(() => TH.game.state.ghosts.length || TH.game.state.loop)) await p.evaluate(() => BOT.faute('infini : la série aurait dû repartir de zéro')); await bilan('relance'); await garder();
  }

  if (PARTIE === 'jour') {
    await p.getByRole('button', { name: /Défi du jour/ }).click(); await partir(); console.log('consigne', await J(() => TH.game.state.daily.consigne.id + ' ' + TH.game.state.spawn));
    for (let k = 0; k < 4; k++) { const id = await J(() => TH.game.state.daily.consigne.id); const r = await course({ dt: dts[k], tmin: k === 2 ? 40 : 34 - k * 3, arme: { lame: 'lame', pistolet: 'pistolet', rail: 'rail' }[id] ?? 'carabine' }); await issue(r.phase === 'dead' ? 'dead' : 'result'); console.log('   ', await J(() => document.querySelector('.delta')?.textContent + ' | ' + JSON.stringify([TH.game.save.daily.day, TH.game.save.daily.time, TH.game.save.daily.streak, TH.game.save.daily.done]))); await touche('Enter'); await p.evaluate(() => BOT.jusque('run')); }
    await bilan('défi du jour'); await garder();
  }

  // Chaque geste à chaque moment. Après coup, on doit toujours pouvoir revenir en course et avoir ses commandes.
  if (PARTIE === 'moments') {
    if (await J(() => !TH.game.save.chapters[0].loops[0]?.rec)) await p.evaluate(async () => { TH.game.save.cine.push('intro0'); TH.game.startCareer(0, 0); while (TH.ui.current !== 'briefing') await new Promise(r => setTimeout(r, 30)); TH.game.begin(); await BOT.jusque('run'); await BOT.courir([], { passif: true, arret: 40, dt: 1 / 30 }); BOT.pres(TH.actors.target, 6); await BOT.abattre(TH.actors.target, 1 / 60, 'carabine'); TH.game.quit(); }); // une trace à battre
    const avant = await J(() => localStorage.getItem('tuer-hier.sauvegarde')); const seul = process.env.CAS, MOMENTS = ['vol', 'compte', 'course', 'pause', 'ralenti', 'apresfilm', 'resultat', 'mort', 'ecranmort', 'defaite', 'briefing'], GESTES = ['Backspace', 'Enter', 'Space', 'Escape', 'KeyP', 'KeyP+KeyP', 'Backspace+Backspace', 'Enter+Enter', 'flou', 'pointeur', 'cache', 'clic', 'KeyR'];
    await p.evaluate(async () => {
      const { game, player, actors } = TH, S = game.state; let cache = false; Object.defineProperty(document, 'hidden', { get: () => cache, configurable: true });
      BOT.geste = async g => { if (g === 'flou') { dispatchEvent(new Event('blur')); dispatchEvent(new Event('focus')); } else if (g === 'pointeur') { if (document.pointerLockElement) document.exitPointerLock(); await new Promise(r => setTimeout(r, 60)); } else if (g === 'cache') { cache = true; document.dispatchEvent(new Event('visibilitychange')); for (let i = 0; i < 20; i++) TH.step(1 / 30, false); cache = false; document.dispatchEvent(new Event('visibilitychange')); } };
      BOT.moment = async (m, mode) => {
        BOT.immortel = true; if (S.mode) game.quit(); if (mode === 'infini') { game.startEndless('nuit'); } else if (mode === 'jour') game.startDaily(); else game.startCareer(0, 1); while (TH.ui.current !== 'briefing') await new Promise(r => setTimeout(r, 20)); if (m === 'briefing') return; game.begin();
        if (m === 'vol') return BOT.filer(.5); await BOT.jusque('countdown'); if (m === 'compte') return BOT.filer(.7); await BOT.jusque('run'); player.health = 100; await BOT.filer(1); if (m === 'course') return; if (m === 'pause') { game.pause(); return BOT.filer(.2); }
        const abat = () => actors.target.hit(900, { by: 'player', part: 'head', weapon: 'carabine', dir: player.aimDir.clone(), point: actors.target.headPos.clone() });
        if (m === 'ralenti') { abat(); return BOT.filer(.8); } if (m === 'apresfilm') { abat(); return BOT.filer(2.05); } if (m === 'resultat') { abat(); return BOT.filer(4, 1 / 30, () => TH.ui.current); } if (m === 'mort') { player.kill('chute'); return BOT.filer(.4); } if (m === 'ecranmort') { player.kill('chute'); return BOT.filer(3, 1 / 30, () => TH.ui.current); }
        if (m === 'defaite') { TH.events.emit('ghostKilledTarget', { ghost: S.ghosts[0]?.actor }); return BOT.filer(.5); }
      };
    });
    const modes = (process.env.MODES ?? 'carriere').split(','); let n = 0;
    for (const mode of modes) for (const m of MOMENTS) for (const g of GESTES) {
      const cas = `${mode}/${m}/${g}`; if (seul && !cas.includes(seul) || m === 'defaite' && mode !== 'carriere') continue; n++; await p.evaluate(([cas, m, mode]) => { BOT.cas = cas; return BOT.moment(m, mode); }, [cas, m, mode]); await p.waitForTimeout(m === 'briefing' || /resultat|ecran/.test(m) ? 330 : 240);
      const av = await J(() => TH.game.state.phase + '/' + TH.ui.current); for (const x of g.split('+')) if (/^[A-Z]/.test(x)) await p.keyboard.press(x); else if (x === 'clic') await p.mouse.click(330, 20); else await p.evaluate(x => BOT.geste(x), x);
      const ap = await p.evaluate(async () => { const S = TH.game.state, a = S.phase + '/' + TH.ui.current; TH.player.health = Math.max(TH.player.health, 1); await BOT.filer(3.2, 1 / 30, () => { if (S.phase === 'run') TH.player.health = 100; }); return a + ' puis ' + S.phase + '/' + TH.ui.current; });
      if (process.env.DETAIL) console.log(cas, av, '->', ap);
      // retour en course par l'interface seulement
      for (let k = 0; k < 6; k++) { const [ph, e] = await J(() => [TH.game.state.phase, TH.ui.current]); if (ph === 'run' && !e) break; if (e === 'title') { await touche('Enter'); await p.waitForTimeout(200); } else if (e) await touche(e === 'pause' ? 'KeyP' : 'Enter'); await p.evaluate(() => BOT.filer(5, 1 / 30, () => TH.game.state.phase === 'run' || TH.ui.current)); }
      await p.evaluate(async () => { const S = TH.game.state, P = TH.player; if (S.phase !== 'run') return BOT.faute('coincé, pas de retour en course'); P.health = 100; const a = P.pos.clone(); BOT.lacher(); BOT.tenir('KeyW', true); await BOT.filer(.8); BOT.lacher(); if (P.pos.distanceTo(a) < 1) BOT.faute('commandes mortes', TH.player.input.locked); }); await bilan();
    } console.log(n, 'cas'); await p.evaluate(() => { BOT.cas = ''; }); await p.evaluate(a => { TH.game.quit(); TH.game.save = JSON.parse(a); BOT.efface = true; localStorage.setItem('tuer-hier.sauvegarde', a); BOT.sauvegarde(); }, avant); // courses truquées : oubliées
  }

  if (PARTIE === 'recharge') { // on recharge au pire moment : rien de gagné ne se perd
    const etat = () => J(() => { const s = TH.game.save; return JSON.stringify([s.unlocked, s.agent.xp, s.agent.medals.length, s.chapters.map(c => c.loops.map(x => x && [x.time, x.rank, !!x.rec, x.rec?.kills?.length ?? 0])), s.endless, s.ending, s.seen.length, s.daily.time]); });
    await p.evaluate(async () => { TH.game.startCareer(0, 1); while (TH.ui.current !== 'briefing') await new Promise(r => setTimeout(r, 30)); TH.game.begin(); await BOT.jusque('run'); await BOT.filer(5); BOT.pres(TH.actors.target, 6); await BOT.abattre(TH.actors.target, 1 / 60, 'carabine'); }); const a = await etat(); await p.reload(); await ecran('title'); await pose(); const b = await etat(); console.log(a === b ? 'recharge pendant le ralenti : rien de perdu' : '  !! perdu\n' + a + '\n' + b); await bilan('recharge');
  }
  }
  console.log(total ? `${total} FAUTE(S)` : 'AUCUNE FAUTE'); if (total) process.exitCode = 1;
};
