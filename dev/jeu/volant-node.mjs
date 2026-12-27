// Au volant : la stase part, fige ce qu'elle touche, sans descendre ; et rien ne reste bloqué après. ESSAI=$PWD/dev/jeu/volant-node.mjs node dev/jeu/integral-node.mjs essai
export default async ({ M2, X }) => {
  const { dit } = M2, K = c => { dispatchEvent(new KeyboardEvent('keydown', { code: c })); dispatchEvent(new KeyboardEvent('keyup', { code: c })); };
  for (const [c, l] of [[8, 2], [5, 1], [0, 2]]) {
    const R = await M2.lance(c, l), { P } = R, V = TH.vehicles, v = V.liste?.find(x => x.genre === 'gare') ?? V.list?.find(x => x.genre === 'gare'); if (!v) { console.log('    -- pas d’engin', c, l); continue; }
    const type = v.type; V.enter(v, true); await R.pas(1.2); const G = TH.actors.list.find(a => a.kind === 'guard' && a.alive); let st = null; const h = e => { st = e; }; TH.events.on('stasis', h); const n = P.grenades;
    dit(`${c + 1}.${l + 1} ${type} : au volant`, !!P.vehicle); K('KeyG'); await R.pas(.4); if (G) { const d = P.aimDir; G.pos.copy(P.eye).addScaledVector(d, 9); G.pos.y = v.pos.y; }
    await R.pas(2.2, () => { P.input.moveY = 1; }); dit('  une stase part', P.grenades === n - 1 && !!st, `${n} puis ${P.grenades}`); dit('  toujours au volant', P.vehicle === v); dit('  l’arme revient', P.weaponSystem.state === 'idle', P.weaponSystem.state);
    V.exit(); await R.pas(.5); K('KeyG'); await R.pas(1); dit('  à pied, elle marche encore', P.grenades === n - 2, P.grenades);
  }
};
