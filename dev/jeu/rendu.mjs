// Images de référence du rendu, caméra libre, sans interface. VUES=nuit:place,zenith:mur  Q=high|ultra  NOM=avant  N=images de mise en régime
import { debloque } from './lib.mjs';
const P = { // position de la caméra, point visé, champ
  place: [[17, 21.7, 44], [0, 27, 0], 75], quai: [[-6, 3.8, 169], [2, 14, 120], 75], vallee: [[-26, 28, 22], [-120, 24, 60], 75], mur: [[21, 21.6, 31], [16, 21.2, 24], 60], sol: [[20, 21.6, 36], [14, 20, 30], 60], foret: [[-160, 24.5, 62], [-120, 26, 40], 75], lac: [[20, 6, 170], [0, 0, 215], 75], tour: [[30, 27.7, 12], [0, 34, 0], 80], hangar: [[112, 13.7, 112], [140, 15, 132], 80], contre: [[-34, 22, -26], [30, 25, 22], 75],
  rue: [[0, 1.8, 30], [0, 6, -20], 75], rue2: [[24, 1.8, 24], [-10, 5, -10], 75], base: [[34, 3, 34], [0, 5, 0], 75] };
const VUES = { nuit: 'place', crepuscule: 'contre', zenith: 'place', neige: 'vallee', aube: 'quai', averse: 'rue', soir: 'rue', sables: 'base', tempete: 'base' };
export default async ({ open }) => {
  const p = await open('#essai', debloque), Q = process.env.Q ?? 'high', nom = process.env.NOM ?? 'rendu', N = +(process.env.N ?? 24);
  await p.evaluate(async Q => { TH.settings.motionBlur = false; TH.game.applySettings({ quality: Q, ...(globalThis.REGL ?? {}) }); document.querySelectorAll('body > *:not(canvas)').forEach(e => { e.style.visibility = 'hidden'; }); await TH.pleineTaille?.(); }, Q);
  let ere = null;
  for (const v of (process.env.VUES ?? 'nuit,zenith,neige,crepuscule,aube').split(',')) {
    const [e, n = VUES[e]] = v.split(':'), [pos, but, fov] = P[n] ?? n.split('/').map(x => JSON.parse(`[${x.replace(/_/g, ',')}]`)), t = Date.now();
    if (e !== ere) { ere = e; await p.evaluate(async e => { TH.game.quit(); TH.game.state.mode = 'endless'; await TH.game.loadEra(e); }, e); }
    const r = await p.evaluate(async ([pos, but, fov, N]) => { const { camera: c, post, env, level, player } = TH; document.querySelectorAll('body > *:not(canvas)').forEach(e => { e.style.visibility = 'hidden'; }); player.viewmodel.visible = false; c.position.set(...pos); c.lookAt(...but); c.fov = +(fov ?? 75); c.updateProjectionMatrix(); c.updateMatrixWorld(); post.clear();
      for (let i = 0; i < 40; i++) { env.update(1 / 30); level.update(1 / 30); } TH.clock.realDt = .05; let cpu = 0;
      for (let i = 0; i < N; i++) { env.update(1 / 60); level.update(1 / 60); post.render(i ? 1 / 60 : .5); if (i % 4 === 3) await new Promise(f => setTimeout(f, 20)); } const I = TH.renderer.info; return { app: I.render.calls, tri: I.render.triangles / 1000 | 0, prog: I.programs.length, tex: I.memory.textures, oeil: post.eye.map(x => +x.toFixed(3)), ...post.info }; }, [pos, but, fov, N]);
    await p.screenshot({ path: `shots/jeu/${nom}-${e}-${n.replace(/\//g, '')}.jpg`, type: 'jpeg', quality: 90, timeout: 180000 }); console.log(v, (Date.now() - t) / 1000 | 0, 's', JSON.stringify(r));
  }
};
