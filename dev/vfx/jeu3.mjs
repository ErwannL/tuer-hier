// Dans le vrai jeu : explosion, réaction en chaîne, impacts et stase, deux époques. node tools/build.mjs puis nav node tools/essai.mjs dev/vfx/jeu3.mjs
import { debloque } from '../jeu/lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', debloque);
  const joue = (n, r = 0) => p.evaluate(([n, r]) => { for (let i = 0; i < n; i++) { TH.step(1 / 60, i >= n - r); TH.player.health = 100; } return TH.game.state.phase; }, [n, r]), purge = () => p.evaluate(() => TH.post.clear());
  for (const [era, nom] of (process.env.ERES ?? 'zenith,nuit').split(',').map(e => [e, e])) {
    await p.evaluate(async e => { TH.game.quit(); TH.game.state.mode = 'endless'; await TH.game.loadEra(e); }, era); await p.evaluate(e => TH.game.startEndless(e), era); await p.evaluate(() => TH.game.begin()); await p.run(4.5, 30);
    /* le point visé : le sol, 13 m devant, dans la direction la plus dégagée */
    const o = await p.evaluate(() => { const P = TH.player, V = P.pos.constructor, d = new V(), e = P.eye.clone(); let b = 0, y = 0; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; d.set(-Math.sin(a), 0, -Math.cos(a)); const h = TH.physics.raycast(e, d, 60), l = h ? h.distance : 60; const s = l > 14 && l < 26 ? 100 - l : Math.min(l, 40) * .8; if (s > b) { b = s; y = a; } } P.yaw = y; P.pitch = -.03; TH.step(1 / 60, false); const c = e.clone(); c.x -= Math.sin(y) * 12; c.z -= Math.cos(y) * 12; const g = TH.physics.ground(c.x, c.z, c.y + 2); TH.C = c; if (g != null) c.y = g + .5; return { era: TH.era, b, y, c: c.toArray() }; });
    console.log(JSON.stringify(o));
    const t = await p.evaluate(() => { const t = performance.now(); TH.vfx.explosion(TH.C, 5); return performance.now() - t; }); console.log('explosion ms', t.toFixed(2));
    for (const [n, k] of [[5, 1], [16, 2], [40, 3], [70, 4], [150, 5]]) { await joue(n); await purge(); await p.snap(`fx-${nom}-explo${k}`, true); }
    await p.evaluate(() => { TH.vfx.clear(); TH.vfx.stasis(TH.C, 4, 1.5); }); await joue(60); await purge(); await p.snap(`fx-${nom}-stase`, true); await joue(36); await purge(); await p.snap(`fx-${nom}-stase2`, true);
    await p.evaluate(() => { TH.vfx.clear(); const P = TH.player, V = P.pos.constructor, d = new V(); for (let i = 0; i < 9; i++) { const a = P.yaw + (i % 3 - 1) * .16, b = -.28 + (i / 3 | 0) * .14; d.set(-Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)); const h = TH.physics.raycast(P.eye, d, 80); if (h) TH.vfx.impact(h.point.clone(), h.normal.clone(), h.surface, { dir: d }); } }); await joue(11); await p.snap(`fx-${nom}-impacts`, true);
  }
};
