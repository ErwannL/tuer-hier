// Matières dans le vrai jeu : à chaque époque, depuis le départ, le sol à 1,2 m sous l'œil, le mur le plus proche à 50 cm, et la vue d'ensemble ; coût d'une image. ERES=nuit,averse Q=high|ultra|medium|low NOM=mat VUES=sol,mur,loin
import { debloque } from './lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', debloque), Q = process.env.Q ?? 'high', nom = process.env.NOM ?? 'mat', V = (process.env.VUES ?? 'sol,mur,loin').split(',');
  await p.evaluate(async Q => { TH.settings.motionBlur = false; TH.game.applySettings({ quality: Q }); await TH.pleineTaille?.(); }, Q);
  for (const e of (process.env.ERES ?? 'nuit,crepuscule,zenith,neige,aube,averse,soir,sables,tempete').split(',')) {
    await p.evaluate(async e => { TH.game.quit(); TH.game.state.mode = 'endless'; await TH.game.loadEra(e); }, e); await p.evaluate(e => TH.game.startEndless(e), e); await p.evaluate(() => TH.game.begin()); await p.run(4.5, 30); await p.evaluate(async () => { await TH.pleineTaille?.(); });
    for (const v of V) {
      const r = await p.evaluate(async v => {
        const { player: P, camera: c, post, env, level, physics } = TH; document.querySelectorAll('body > *:not(canvas)').forEach(e => { e.style.visibility = 'hidden'; }); P.viewmodel.visible = false; const E = P.eye.clone(), f = [-Math.sin(P.yaw), -Math.cos(P.yaw)]; let A = [E.x, E.y, E.z], B = [E.x + f[0] * 8, E.y - .6, E.z + f[1] * 8], d = 0;
        if (v === 'sol') { A[1] -= .75; B = [E.x + f[0] * .8, E.y - 1.65, E.z + f[1] * .8]; }
        if (v === 'mur') { let m = null; const o = P.pos.clone().setY(E.y - .3); for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, D = P.pos.clone().set(Math.sin(a), 0, Math.cos(a)), h = physics.raycast?.(o, D, 40); if (h && h.normal && Math.abs(h.normal?.y ?? 0) < .3 && (!m || h.distance < m.d)) m = { d: h.distance, p: h.point.clone(), n: h.normal.clone() }; } if (!m) return 'pas de mur'; d = m.d; A = [m.p.x + m.n.x * .5 + m.n.z * .25, m.p.y + .1, m.p.z + m.n.z * .5 - m.n.x * .25]; B = m.p.toArray(); }
        const vue = () => { c.position.set(...A); c.lookAt(...B); c.fov = 75; c.updateProjectionMatrix(); c.updateMatrixWorld(); }; vue(); for (let i = 0; i < 3; i++) { env.update(1 / 30); level.update(1 / 30); } post.clear(); TH.clock.realDt = .05; let t = 0;
        for (let i = 0; i < 3; i++) { vue(); P.viewmodel.visible = false; const a = performance.now(); post.render(i ? 1 / 60 : .5); TH.renderer.getContext().readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)); if (i > 0) t += performance.now() - a; if (i < 2) await new Promise(f => setTimeout(f, 10)); }
        return `${(t / 2).toFixed(0)} ms, mur à ${d.toFixed?.(1)} m`; }, v);
      await p.screenshot({ path: `shots/jeu/${nom}-${e}-${v}.jpg`, type: 'jpeg', quality: 88, timeout: 180000 }); console.log(e, v, r);
    }
  }
};
