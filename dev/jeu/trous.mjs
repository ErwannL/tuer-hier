// Vues prises d'un point vers un autre : ERES=nuit,soir  VUES='x,y,z,cx,cy,cz;…'
export default async ({ open }) => {
  const p = await open('#essai'); for (const era of (process.env.ERES ?? 'nuit').split(',')) { await p.evaluate(async e => { TH.game.quit(); TH.game.state.mode = 'endless'; await TH.game.loadEra(e); await TH.game.startEndless(e); TH.game.begin(); }, era);
    for (const [i, v] of process.env.VUES.split(';').entries()) { const V = v.split(',').map(Number); await p.evaluate(V => { const P = TH.player; for (let i = 0; i < 40; i++) { P.pos.set(V[0], V[1], V[2]); P.vel?.set(0, 0, 0); const dx = V[3] - V[0], dy = V[4] - V[1] - 1.65, dz = V[5] - V[2]; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); TH.step(1 / 60, i > 34); } TH.post.clear(); TH.step(1 / 60); }, V); await p.screenshot({ path: `shots/jeu/trou-${era}-${i}.jpg`, type: 'jpeg', quality: 85 }); } }
};
