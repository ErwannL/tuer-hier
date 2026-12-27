// Bug signalé : boucle 2 abat la trace 1, puis en boucle 3 la trace 1 gagnait quand même. On joue les trois boucles.
export default async ({ open }) => {
  const p = await open('#essai', () => localStorage.setItem('tuer-hier.sauvegarde', JSON.stringify({ v: 1, unlocked: [0, 0], cine: ['intro0', 'intro1'], chapters: [], endless: {}, seen: [] })));
  const boucle = (l, fin, tuer) => p.evaluate(async ([l, fin, tuer]) => {
    const { game, actors, clock } = TH; game.startCareer(0, l); while (document.documentElement.dataset.ecran !== 'briefing') await new Promise(r => setTimeout(r, 50)); game.begin(); while (game.state.phase !== 'run') TH.step(1 / 30, false);
    const depart = { aBattre: game.state.timeToBeat, traces: game.state.ghosts.map(g => g.label + (g.doomed ? ' condamnée' : '')) }, log = [], S = game.state; let morts = S.ghosts.filter(g => g.alive).length;
    while (S.phase === 'run' && clock.t < 40) { TH.player.health = 100; const n = S.ghosts.filter(g => g.alive).length; if (n !== morts) { log.push(+clock.t.toFixed(2) + ' s : reste ' + n); morts = n; } for (const [k, t] of tuer) { const g = S.ghosts[k]; if (g.alive && clock.t >= t) g.actor.hit(500, { by: 'player', part: 'body' }); } if (clock.t >= fin) actors.target.hit(500, { by: 'player', part: 'head', weapon: 'carabine' }); TH.step(1 / 30, false); }
    return JSON.stringify({ depart, log, fin: S.phase, t: +clock.t.toFixed(2), kills: game.save.chapters[0].loops[l]?.rec?.kills });
  }, [l, fin, tuer]);
  console.log('boucle 1', await boucle(0, 14, [])); console.log('boucle 2, abat la 1 à 9 s', await boucle(1, 12, [[0, 9]])); console.log('boucle 3, réussie à 11 s', await boucle(2, 11.5, [])); console.log('boucle 3, tue la 2 à 5 s', await boucle(2, 60, [[1, 5]])); console.log('boucle 3, sans rien faire', await boucle(2, 60, []));
  await p.reload(); await p.waitForFunction(() => document.documentElement.dataset.ecran === 'title'); console.log('après rechargement', await boucle(2, 60, []));
};
