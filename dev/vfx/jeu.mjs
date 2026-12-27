// Les effets dans le vrai jeu : survol à rebours, insertion, fût, mort de la cible, trace qui arrive, pouls du Noyau, mort de la trace, glissade.
export default async ({ open }) => {
  const p = await open('#essai', () => localStorage.setItem('tuer-hier.sauvegarde', JSON.stringify({ v: 1, unlocked: [0, 1], cine: ['intro0', 'intro1'], chapters: [], endless: {}, seen: [] })));
  const joue = (n, dt = 1 / 60) => p.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) { TH.step(dt, false); if (TH.player) TH.player.health = 100; } return [TH.game.state.phase, +TH.clock.t.toFixed(2)]; }, [n, dt]);
  const vue = n => p.snap('fx-' + n, true), prog = () => p.evaluate(() => TH.renderer.info.programs.length), purge = () => p.evaluate(() => TH.post.clear());
  await p.evaluate(() => { TH.log = []; TH.events.on('anomaly', e => TH.log.push(e.kind + ' ' + e.phase + ' ' + TH.clock.t.toFixed(1) + (e.remain != null ? ' reste ' + e.remain.toFixed(1) : ''))); });
  await joue(60); await vue('titre'); const n0 = await prog();
  const lance = l => p.evaluate(async l => { TH.game.startCareer(0, l); while (document.documentElement.dataset.ecran !== 'briefing') await new Promise(r => setTimeout(r, 50)); TH.game.begin(); }, l);
  const place = (pos, but) => p.evaluate(([pos, but]) => { const P = TH.player; P.pos.set(...pos); P.vel.set(0, 0, 0); for (let i = 0; i < 6; i++) TH.step(1 / 60, false); const d = [but[0] - P.eye.x, but[1] - P.eye.y, but[2] - P.eye.z]; P.yaw = Math.atan2(-d[0], -d[2]); P.pitch = Math.asin(d[1] / Math.hypot(...d)); TH.step(1 / 60, false); }, [pos, but]);
  const cible = () => p.evaluate(() => TH.actors.target.pos.toArray());
  await lance(0); await joue(50); await vue('survol'); while ((await joue(10))[0] === 'intro'); await joue(14); await vue('insertion'); while ((await joue(10))[0] !== 'run');
  await joue(30); await place([2, 20.3, 43], [0, 30, 0]); await joue(60); await purge(); await vue('noyau');
  await p.evaluate(() => { const P = TH.player.pos.clone(); P.set(-3, 20.6, 32); TH.post.clear(); TH.vfx.explosion(P, 4.5); TH.events.emit('explosion', { point: P, radius: 5 }); }); await joue(9); await purge(); await vue('fut1'); await joue(24); await vue('fut2'); await joue(110); await vue('fut3');
  let t = await cible(); await place([t[0] * 1.35 + 2, t[1] + .3, t[2] * 1.35 + 2], [t[0], t[1] + 1.2, t[2]]);
  await p.evaluate(() => { for (const a of TH.actors.list) if (a.kind === 'guard') a.pos.y -= 0; TH.actors.target.hit(500, { by: 'player', part: 'head', weapon: 'carabine', dist: 9 }); }); await joue(24); await vue('cible1'); await joue(26); await vue('cible2'); await joue(60); await vue('cible3'); await joue(110); await vue('cible4');
  await joue(150); console.log('fin', await joue(1), 'programmes', n0, await prog());
  await lance(1); while ((await joue(10))[0] !== 'run'); await joue(8); await p.evaluate(() => { const g = TH.game.state.ghosts[0]; TH.gg = g; console.log('trace', g?.time, TH.game.state.timeToBeat); });
  await joue(20); await p.evaluate(() => { const g = TH.gg.actor, v = g.vel; TH.vfx.arrive(g); }); { const g = await p.evaluate(() => TH.gg.actor.pos.toArray()); await place([g[0] + 4, g[1] + .3, g[2] + 3], [g[0], g[1] + 1, g[2]]); } await vue('trace-arrive');
  await place([2, 20.3, 43], [0, 27, 0]); await p.evaluate(() => { const T = TH.game.state.timeToBeat; let k = 0; while (TH.clock.t < T - 1.9 && k++ < 4000) { TH.player.health = 100; TH.step(1 / 60, false); } }); await vue('pouls');
  { const g = await p.evaluate(() => TH.gg.actor.pos.toArray()); await place([g[0] + 3, g[1] + .3, g[2] + 4], [g[0], g[1] + 1, g[2]]); } await p.evaluate(() => { const g = TH.gg.actor; g.hit(500, { by: 'player', part: 'body' }); }); await joue(26); await vue('trace1'); await joue(70); await vue('trace2');
  await p.evaluate(() => { const P = TH.player, pp = TH.vfx; TH.post.clear(); let k = 0; const Q = { get pos() { return P.pos; } }; P.vel.set(0, 0, -12); }); console.log('programmes', await prog());
  console.log(await p.evaluate(() => { const t = performance.now(); for (let i = 0; i < 600; i++) TH.vfx.update(1 / 600); return 'vfx.update ' + ((performance.now() - t) / 600).toFixed(3) + ' ms ; ' + TH.log.join(' | '); }));
};
