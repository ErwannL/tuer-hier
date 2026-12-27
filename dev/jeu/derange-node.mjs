// Trois boucles, comme un joueur : 1, tuer la cible ; 2, tuer la trace 1 puis la cible ; 3, toucher la trace 2 sans la tuer. ESSAI=$PWD/dev/jeu/derange-node.mjs node dev/jeu/integral-node.mjs essai
export default async ({ M2, attendre, partir }) => {
  const { dit } = M2, G = () => TH.game.state.ghosts, touche = (a, d) => a.hit(d, { by: 'player', weapon: 'carabine', part: 'body', point: a.pos.clone().setY(a.pos.y + 1), dir: a.pos.clone().normalize() });
  let ici = null; const suite = async () => { for (let i = 0; i < 600 && TH.ui.current !== 'result'; i++) { TH.step(1 / 30, false); if (i % 30 === 0) await attendre(0); } BOT.taper('Space'); await partir(); ici?.(); };
  const journal = []; for (const n of ['ghostKilled', 'ghostDerange', 'ghostCalme', 'traceRatee', 'targetKilled']) TH.events.on(n, e => journal.push([n, e.ghost?.label ?? e.victim?.label ?? '', e.by ?? '', +TH.clock.t.toFixed(1)]));
  const R = await M2.lance(0, 0); const P0 = TH.player.pos.clone(), tenir = () => { TH.player.pos.copy(P0); TH.player.health = 100; };
  ici = () => P0.copy(TH.player.pos); const va = async t => R.jusque(() => { tenir(); return TH.clock.t >= t; }, 60);
  await va(24); R.coup(TH.actors.target); console.log('boucle 1 : cible à', TH.clock.t.toFixed(1)); await suite();
  await va(12); touche(G()[0].actor, 999); console.log('boucle 2 : trace 1 tuée à', TH.clock.t.toFixed(1)); await va(20); R.coup(TH.actors.target); console.log('boucle 2 :', TH.game.state.phase, TH.actors.target.alive); await suite(); console.log('puis', TH.game.state.loop); journal.length = 0;
  const etat = () => G().map(g => `${g.label} ${g.alive ? 'vivante' : 'morte'}${g.actor.trouble ? ' violette' : ''} retard ${g.actor.lag.toFixed(1)}`).join(' | ') + ` à battre ${TH.game.state.timeToBeat}`;
  // a : touchée tôt, elle rattrape son retard à temps
  const rejouer = async () => { TH.game.startCareer(0, 2); await partir(); ici(); journal.length = 0; };
  console.log('meurtres notés', JSON.stringify(G().map(g => [g.label, g.time, g.kills])));
  await va(9); touche(G()[1].actor, 10); await R.pas(.2); console.log('  touchée tôt :', etat()); const v1 = G().map(g => !!g.actor.trouble); await va(15); console.log('  juste avant :', etat()); const v2 = G().map(g => !!g.actor.trouble); await va(17.5); console.log('  après l’heure :', etat(), JSON.stringify(journal)); dit('tôt : violettes toutes les deux, puis bleues', v1.every(Boolean) && !v2.some(Boolean)); dit('tôt : la trace 1 tombe quand même', !G()[0].alive && G()[1].alive);
  // b : touchée juste avant de tirer : elle rate, la trace 1 vit et reste à battre
  await rejouer(); await va(15.2); touche(G()[1].actor, 10); await va(18); console.log('  touchée tard :', etat(), JSON.stringify(journal)); dit('tard : tir raté, trace 1 en vie, à battre', G()[0].alive && Math.abs(TH.game.state.timeToBeat - 24) < .1, JSON.stringify(TH.game.state.paradoxe)); await va(23); dit('tard : tout le monde est redevenu bleu', G().every(g => !g.actor.trouble), etat());
  // c : tuée : la trace 1 revient aussi
  await rejouer(); await va(12); touche(G()[1].actor, 999); await va(18); console.log('  tuée :', etat(), JSON.stringify(journal)); dit('tuée : la trace 1 vit', G()[0].alive && !G()[1].alive);
  // d : personne ne la touche
  await rejouer(); await va(18); dit('sans rien faire : la trace 1 meurt à l’heure', !G()[0].alive && G()[1].alive, JSON.stringify(journal));
};
