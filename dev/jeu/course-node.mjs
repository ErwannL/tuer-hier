// Une boucle abattue emporte toujours sa course : maillon à l'écran, points qui sautent jusqu'au bout, chrono suspendu, dans chaque chapitre. ESSAI=$PWD/dev/jeu/course-node.mjs node dev/jeu/integral-node.mjs essai
export default async ({ M2, attendre, partir }) => {
  const { dit } = M2, J = []; TH.events.on('courseSaute', e => J.push(e)); TH.events.on('explosion', e => J.fut = (J.fut ?? 0) + (e.kind === 'fut')); const lignes = [], px = TH.ui.hud.paradoxe; TH.ui.hud.paradoxe = (n, l) => { if (n) lignes.push(l.join(' → ')); return px?.(n, l); };
  const libre = () => { const E = TH.game.mission.brut, t = TH.actors.target; if (E) { TH.game.mission.update = () => null; E.ok = true; E.faits = 99; } t.bulle = false; delete t.guardHit; TH.player.safe = true; }, tuer = a => a.die({ by: 'player', weapon: 'lame', part: 'body', point: a.pos.clone(), dir: a.pos.clone().normalize() });
  const tour = async (s, f) => { const P0 = TH.player.pos.clone(); for (let i = 0; i < s * 30 && TH.game.state.phase === 'run'; i++) { if (f) TH.player.pos.lerpVectors(P0, f, Math.min(1, i / s / 30)); TH.player.health = 100; TH.step(1 / 30, false); if (i % 60 === 0) await attendre(0); } };
  for (const c of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
    TH.game.resetSave(); TH.game.save.unlocked = [8, 3]; for (let i = 0; i < 9; i++) TH.game.save.cine.push('intro' + i); BOT.efface = true; BOT.immortel = true;
    TH.game.startCareer(c, 0); await partir(); libre(); const T = TH.actors.target.pos.clone(); await tour(20, T); tuer(TH.actors.target); for (let i = 0; i < 400 && TH.ui.current !== 'result'; i++) { TH.step(1 / 30, false); if (i % 30 === 0) await attendre(0); }
    TH.game.startCareer(c, 1); await partir(); libre(); const a = TH.game.mission.avance; await tour(a + 6); J.length = lignes.length = 0; J.fut = 0; const g = TH.game.state.ghosts[0], t0 = TH.clock.t; tuer(g.actor); let hold = 0; for (let i = 0; i < 90; i++) { TH.step(1 / 30, false); hold = Math.max(hold, TH.clock.hold || 0); }
    dit(`chapitre ${c + 1}`, J.length >= 3 && J.at(-1).fin && lignes.length > 0 && hold > .5, `${J.length} points, ${J.fut} fûts, ${lignes.join(' | ')}, suspendu ${hold.toFixed(1)} s, chrono +${(TH.clock.t - t0).toFixed(1)} en 3 s, phase ${TH.game.state.phase}`);
  }
};
