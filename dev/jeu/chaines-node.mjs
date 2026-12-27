// Toutes les chaînes de traces de la carrière : la boucle 2 abat la boucle 1, la boucle 3 regarde. Chaque chapitre, chaque façon de tuer, boucle rejouée comprise.
// ESSAI=$PWD/dev/jeu/chaines-node.mjs node dev/jeu/integral-node.mjs essai
export default async ({ M2, attendre, partir }) => {
  const { dit } = M2, G = () => TH.game.state.ghosts, vue = async (c, l) => { TH.game.startCareer(c, l); await partir(); libre(); }, fautes = [];
  /** L'objectif du chapitre a ses propres essais : ici la cible est ordinaire et rien d'autre n'arrête la course. */
  const libre = () => { const E = TH.game.mission.brut, t = TH.actors.target; if (E) { TH.game.mission.update = () => null; E.ok = true; E.faits = 99; } t.bulle = false; delete t.guardHit; TH.player.safe = true; };
  /** Âge de chaque trace quand elle tombe : le même à chaque fois, donc au même endroit de sa course. */
  const age = {}; TH.events.on('ghostKilled', ({ ghost, by }) => { const g = G().find(x => x.actor === ghost), t = TH.clock.t - TH.game.mission.departs[g.key]; if (by === 'player') age[g.key] = t; else if (Math.abs(t - age[g.key]) > .15) { dit(`${g.label} tombe à ${t.toFixed(1)} s de sa course, pas à ${age[g.key]?.toFixed(1)}`, false); fautes.push('âge'); } });
  let P0; const tenir = () => { TH.player.health = 100; TH.player.pos.copy(P0); TH.player.vel.set(0, 0, 0); }, va = async t => { for (let i = 0; i < 6000 && TH.game.state.phase === 'run' && TH.clock.t < t; i++) { tenir(); TH.step(1 / 30, false); if (i % 90 === 0) await attendre(0); } };
  const tuer = (a, o = {}) => a.die({ by: 'player', weapon: 'carabine', part: 'body', point: a.pos.clone().setY(a.pos.y + 1), dir: a.pos.clone().normalize(), ...o }), fin = async () => { for (let i = 0; i < 400 && TH.ui.current !== 'result'; i++) { TH.step(1 / 30, false); if (i % 30 === 0) await attendre(0); } };
  /** Une boucle : f reçoit la course, puis la cible tombe à l'heure t. */
  const boucle = async (c, l, t, f) => { await vue(c, l); P0 = TH.player.pos.clone(); await f?.(); await va(t < 0 ? TH.game.mission.avance - t : t); if (TH.game.state.phase === 'run') tuer(TH.actors.target); await fin(); };
  const temoin = async (c, l, nom, veut) => { const j = [], off = []; for (const n of ['ghostKilled', 'traceRatee']) { const h = e => j.push(`${n === 'traceRatee' ? 'raté' : 'mort'} ${(e.ghost ?? e.victim?.actor)?.name ?? ''} par ${e.by ?? e.par?.label} à ${TH.clock.t.toFixed(1)}`); TH.events.on(n, h); }
    await vue(c, l); P0 = TH.player.pos.clone(); const b = TH.game.state.timeToBeat; await va(200); const m = G().map(g => g.alive); const ok = JSON.stringify(m) === JSON.stringify(veut); dit(nom, ok, ok ? '' : `vivantes ${m} au lieu de ${veut}, à battre ${b}, fin ${TH.clock.t.toFixed(1)} ; ${G().map(g => g.label + ' ' + g.time.toFixed(1) + ' ' + JSON.stringify(g.kills)).join(' ')} | ${j.join(', ')}`); if (!ok) fautes.push(nom); await fin(); };
  const seuls = process.env.CH ? process.env.CH.split(',').map(Number) : [0, 1, 2, 3, 4, 5, 6, 7, 8];
  for (const c of seuls) {
    TH.game.resetSave(); TH.game.save.unlocked = [8, 3]; for (let i = 0; i < 9; i++) TH.game.save.cine.push('intro' + i); BOT.efface = true; BOT.immortel = true;
    await boucle(c, 0, 25); 
    const tueB = (i, o) => async () => { const a = TH.game.mission.avance; await va(a + 9); tuer(G()[i].actor, o); };
    await boucle(c, 1, 22 + 20, tueB(0)); await temoin(c, 2, `chapitre ${c + 1} : la 2 abat la 1 en boucle 3`, [false, true]);
    // la boucle 2 avait déjà été courue plus vite, sans toucher à la 1 : c'est la dernière course qui compte
    const A = TH.game.save.chapters[c].loops; A.length = 1; await boucle(c, 1, -18); if (!A[1]) dit('course rapide enregistrée', false); await boucle(c, 1, 22 + 20, tueB(0)); await temoin(c, 2, `chapitre ${c + 1} : boucle 2 rejouée, plus lente, elle abat la 1`, [false, true]);
    // la boucle 1 rejouée, plus vite, après coup
    await boucle(c, 0, 21); await temoin(c, 2, `chapitre ${c + 1} : boucle 1 rejouée ensuite`, [false, true]);
    // trois traces : la 3 abat la 2, donc la 1 revit
    if (![4, 8].includes(c)) { await boucle(c, 2, -16, async () => { await va(TH.game.mission.avance + 4); tuer(G()[1].actor); }); if (TH.game.save.chapters[c].loops[2]) await temoin(c, 3, `chapitre ${c + 1} : la 3 abat la 2, la 1 revit`, [true, false, true]); else console.log('    --  boucle 3 pas finie avant la 1'); }
  }
  console.log(fautes.length ? 'CHAINES EN FAUTE ' + fautes.length : 'TOUTES LES CHAINES TIENNENT');
};
