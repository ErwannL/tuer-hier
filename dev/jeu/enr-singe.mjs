// Enrôlement passé comme un vrai joueur : sauvegarde d'une version d'avant, vrais clics dans la liste, vraies touches au hasard, pause, carte, relance, abandon. Toute erreur compte ; mesure aussi les gels.
// GRAINE=1 SEULES=glisse,mur TOURS=2 DESSINE=1 (vrai rendu, lent)
import { FANTOME } from './lib.mjs';
export default async ({ open }) => {
  const graine = +(process.env.GRAINE ?? 1), ids = (process.env.SEULES ?? 'glisse,grimpe,mur,arsenal,grappin,moto,corps,carabine,pistolet,rail,lame,stase,focus,volant,examen').split(',');
  const vieux = `localStorage.setItem('tuer-hier.sauvegarde', JSON.stringify({ v: 1, unlocked: [8, 3], cine: ['intro0'], chapters: [], endless: {}, seen: [], agent: { xp: 5000, aptes: { corps: 29.24, carabine: 11.8, pistolet: 5.69, rail: 14.05, lame: 5.79, stase: 18.97, focus: 9.61, volant: 8.06, grappin: 9, examen: 30 }, revu: { grappin: 1 } } }));`;
  const p = await open('#essai', (process.env.DESSINE ? '' : FANTOME) + vieux); let mal = 0; p.on('pageerror', () => { mal++; }); p.on('console', m => { if (m.type() === 'error') mal++; });
  const ecran = (n, t = 60000) => p.waitForFunction(n => TH.ui.current === n, n, { timeout: t, polling: 50 });
  await p.evaluate(() => TH.ui.show('enrolement')); await ecran('enrolement'); console.log(await p.evaluate(() => [...document.querySelectorAll('.epreuve')].map(e => e.innerText.replace(/\n/g, ' ')).join(' | ')));
  for (let tour = 0; tour < +(process.env.TOURS ?? 1); tour++) for (const id of ids) {
    const n = await p.evaluate(async id => { const { EPREUVES } = { EPREUVES: null }; return id; }, id); const avant = mal;
    await p.evaluate(() => { if (TH.ui.current !== 'enrolement') { TH.game.quit(); TH.ui.show('enrolement'); } }); await ecran('enrolement');
    const NOMS = { corps: 'Courir et', glisse: 'Glissade', grimpe: 'Escalade', mur: 'Course sur', carabine: 'Carabine', pistolet: 'Pistolet', rail: 'Fusil', lame: '8. Lame', arsenal: 'Changer', stase: 'Grenade', focus: 'Focus', grappin: 'Grappin', volant: 'Véhicules', moto: 'Moto', examen: 'Examen' };
    await p.locator('.epreuve', { hasText: NOMS[id] }).click(); await ecran('epreuve'); await p.waitForTimeout(450); await p.locator('.gros-b').click();
    try { await p.waitForFunction(() => TH.game.state.mode === 'epreuve' && TH.game.state.phase === 'countdown' && !TH.ui.current, null, { timeout: 90000, polling: 30 }); } catch { console.log('NON', id, 'ne démarre pas', await p.evaluate(() => [TH.game.state.phase, TH.ui.current])); process.exitCode = 1; continue; }
    const r = await p.evaluate(async ([id, g, dessine]) => {
      let s = g * 7919 + id.length * 131 + id.charCodeAt(0); const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, { game: G, player: P, input } = TH, S = G.state, tenues = new Set(), fautes = [], T = [];
      const touche = (c, on) => { const m = /^Mouse(\d)/.exec(c); if (on) tenues.add(c); else tenues.delete(c); const c0 = TH.renderer.domElement; if (m) c0.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: +m[1], bubbles: true, cancelable: true })); else (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true, cancelable: true })); };
      const C = ['KeyW', 'KeyW', 'KeyA', 'KeyD', 'KeyS', 'Space', 'Space', 'ShiftLeft', 'KeyC', 'KeyC', 'KeyQ', 'KeyF', 'KeyR', 'KeyE', 'KeyG', 'KeyT', 'KeyT', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'KeyX', 'KeyV', 'KeyV', 'KeyB', 'KeyH', 'KeyL', 'Tab', 'Mouse0', 'Mouse0', 'Mouse0', 'Mouse2', 'Backspace', 'KeyP']; let pires = [], der = [], relances = 0, phases = {}, pr = S.phase;
      const debut = performance.now(); for (let i = 0; i < 60 * 45; i++) { if (performance.now() - debut > 25000) { break; /* assez vu : la machine est lente, pas le jeu */ } if (i % 120 === 0) console.log(id, i, S.phase, TH.ui.current, P.pos.toArray().map(v => +v.toFixed(2)).join(), P.state, T.slice(-120).reduce((a, b) => a + b, 0).toFixed(0) + ' ms');
        if (i % 6 === 0) { const c = C[rnd() * C.length | 0]; if (!(/Backspace|KeyP/.test(c) && rnd() > .15)) { touche(c, !tenues.has(c)); der.push(c); der.splice(0, der.length - 4); } for (const k of [...tenues]) if (/Tab|Space|KeyT|KeyV|Mouse0|Digit|KeyP|Backspace/.test(k) && rnd() < .5) touche(k, false); }
        if (i % 20 === 0) { const E = G.epreuves.etat, but = E && (E.cibles.find(c => c.alive)?.pos ?? E.but?.position ?? E.engin?.corps?.pos); if (but && rnd() < .7) { P.yaw = Math.atan2(-(but.x - P.pos.x), -(but.z - P.pos.z)) + (rnd() - .5) * .2; P.pitch = (rnd() - .35) * .6; } }
        const t = performance.now(); try { TH.step(1 / 60, dessine && i % 90 === 0); } catch (e) { fautes.push(`${i} ${S.phase} ${TH.ui.current} ${e.stack.slice(0, 500)}`); if (fautes.length > 2) break; } const d = performance.now() - t; T.push(d); if (d > 60) pires.push([i, Math.round(d), S.phase, der.join()]);
        if (!isFinite(P.pos.x + P.pos.y + P.pos.z + P.yaw)) { fautes.push('position perdue'); break; } if (S.phase !== pr) { phases[S.phase] = (phases[S.phase] ?? 0) + 1; pr = S.phase; }
        if (i % 30 === 0) await new Promise(r => setTimeout(r, 0));
        if (TH.ui.current === 'epreuve' || TH.ui.current === 'pause') { await new Promise(r => setTimeout(r, 560)); const u = TH.ui.current; if (u === 'pause') G.resume(); else { touche(rnd() < .5 ? 'Space' : 'Enter', true); tenues.clear(); await new Promise(r => setTimeout(r, 120)); } relances++; if (G.epreuves.id !== id) break; }
      }
      for (const c of [...tenues]) touche(c, false); T.sort((a, b) => a - b); return { fautes, med: +T[T.length >> 1].toFixed(2), p99: +T[T.length * .99 | 0].toFixed(1), pires: pires.slice(0, 8), phases, relances, fin: [S.phase, TH.ui.current, G.epreuves.id], armes: P.weapons.map(w => w.id).join() };
    }, [id, graine + tour, !!process.env.DESSINE]); const nok = r.fautes.length || mal > avant; console.log(nok ? 'NON' : 'ok ', id, JSON.stringify(r)); if (nok) process.exitCode = 1;
  }
  await p.evaluate(() => TH.game.quit()); console.log('fin', mal);
};
