// Un ennemi vivant ne disparaît jamais de l'image : après des morts et des relances, la sphère qui décide de son affichage entoure toujours son corps.
// ESSAI=$PWD/dev/jeu/disparus-node.mjs node dev/jeu/integral-node.mjs essai
export default async ({ M2, X, attendre }) => {
  const { dit } = M2, G = TH.game, A = TH.actors, P = TH.player, v = P.pos.clone(); G.resetSave(); BOT.efface = true; BOT.sauvegarde(); G.mission.update = () => null;
  const ecarts = () => { let pire = -9, n = 0, rayon = 9; for (const a of A.list) { const b = a.body, an = b?.anim; if (!a.alive || !an || a.engin) continue; for (const m of b.meshes) { n++; rayon = Math.min(rayon, m.boundingSphere.radius); for (let i = 0; i < 5; i++) pire = Math.max(pire, m.boundingSphere.center.distanceTo(v.copy(an.p[i])) - m.boundingSphere.radius); } } return { pire, n, rayon }; };
  for (const e of ['nuit', 'averse', 'sables']) { if (!X.ERAS[e]) continue; let pire = -9, n = 0, caches = 0; for (let k = 0; k < 4; k++) { await G.startEndless(e); G.begin(); await BOT.jusque('run'); P.safe = true; await BOT.filer(.5, 1 / 30); const E = ecarts(); pire = Math.max(pire, E.pire); n += E.n; for (const a of A.list) if (a.alive && a.object3D && !a.object3D.visible && a.kind === 'guard') caches++;
      for (const a of A.list.filter(a => a.kind === 'guard')) a.die({ by: 'player', weapon: 'rail', part: 'body', point: a.pos.clone(), dir: v.clone().set(Math.random() - .5, .3, Math.random() - .5).normalize() }); await BOT.filer(2.5, 1 / 30); G.quit(); await attendre(3); }
    dit(`${e} : chaque corps vivant est dans sa sphère d'affichage`, n > 0 && pire < 0, `${n} corps, os le plus sorti ${pire.toFixed(2)} m`); dit(`${e} : aucun garde vivant caché`, !caches, caches); }
};
