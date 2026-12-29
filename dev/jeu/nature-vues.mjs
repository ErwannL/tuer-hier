// Tour d'images de la nature : ERES=nuit,aube VUES=lac,foret,sol Q=high NOM=avant N=10 node tools/essai.mjs dev/jeu/nature-vues.mjs 1280 720
// Écrit shots/nature/<nom>-<époque>-<vue>.jpg et le coût de chaque image (appels, triangles, lignes et lectures de texture des programmes).
import { mkdirSync, writeFileSync } from 'node:fs'; import { debloque } from './lib.mjs';
const I = { lac: [[30, 3.6, 168], [-70, 6, 290], 70], large: [[-120, 40, 104], [10, 40, -30], 75], foret: [[-158, 24.6, 70], [-184, 24.5, 44], 70], sol: [[-150, 25, 66], [-156, 23, 60], 60], rive: [[-52, 2.6, 175], [-46, 0, 183], 65], ciel: [[0, 28, 60], null, 80], roche: null };
const V = { large: [[0, 26, 150], [-60, 20, -60], 75], falaise: [[-150, 30, -60], [-250, 60, -110], 70], eau: [[0, 6, 200], [30, 8, 420], 70], ciel: [[0, 30, 60], null, 80] };
const D = { large: [[60, 30, 150], [-40, 14, -60], 75], sol: [[90, 3, 60], [82, 0.5, 50], 60], paroi: [[170, 8, 150], [300, 30, 240], 70], ciel: [[0, 30, 60], null, 80] };
export default async ({ open }) => {
  mkdirSync('shots/nature', { recursive: true }); const p = await open('#essai', debloque), Q = process.env.Q ?? 'high', nom = process.env.NOM ?? 'nat', N = +(process.env.N ?? 10);
  await p.evaluate(async ([Q, LEGER]) => { TH.settings.motionBlur = false; TH.game.applySettings({ quality: Q }); if (!LEGER) await TH.pleineTaille?.(); }, [Q, !!process.env.LEGER]);
  for (const e of (process.env.ERES ?? 'nuit,crepuscule,zenith,neige,aube,averse,soir,sables,tempete').split(',')) {
    const L = /averse|soir/.test(e) ? V : /sables|tempete/.test(e) ? D : I, t0 = Date.now(); await p.evaluate(async e => { TH.game.quit(); TH.game.state.mode = 'endless'; await TH.game.loadEra(e); }, e); await p.evaluate(e => TH.game.startEndless(e), e); await p.evaluate(() => TH.game.begin()); await p.run(4.5, 30);
    for (const v of (process.env.VUES ?? Object.keys(L).join(',')).split(',')) { const x = process.env.POS ? JSON.parse(process.env.POS)[v] : L[v]; if (!x) continue;
      const r = await p.evaluate(async ([[q, u, champ, dt = 1.4], N, G, T]) => {
        const { camera: c, post, env, level, player: P } = TH, s = env.sunDir; document.querySelectorAll('body > *:not(canvas)').forEach(e => { e.style.visibility = 'hidden'; }); P.enabled = true; P.viewmodel.visible = false; if (G === 'sol') { const y = env.solPied(q[0], q[2]); q = [q[0], y + q[1], q[2]]; u = [u[0], env.solPied(u[0], u[2]) + u[1], u[2]]; }
        const pose = () => { c.position.set(...q); if (u) c.lookAt(...u); else c.lookAt(q[0] + s.x * 100, q[1] + 100 * Math.max(.3, s.y), q[2] + s.z * 100); c.fov = champ; c.updateProjectionMatrix(); c.updateMatrixWorld(); }; pose(); for (let i = 0; i < 20; i++) { env.update(dt / 20); level.update(dt / 20); }
        post.clear(); TH.clock.realDt = .05; let cout; const I = TH.renderer.info; for (let i = 0; i < N; i++) { pose(); env.update(1 / 60); P.viewmodel.visible = false; if (i === N - 1) { I.autoReset = false; I.reset(); } post.render(i ? 1 / 60 : .5); const g = TH.renderer.getContext(); g.readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)); if (i < N - 1) await new Promise(f => setTimeout(f, 5)); }
        cout = { appels: I.render.calls, tri: I.render.triangles / 1e6 }; I.autoReset = true; return { url: TH.renderer.domElement.toDataURL('image/jpeg', .92), cout, prog: T ? I.programs.map(p => { const g = TH.renderer.getContext(), f = g.getShaderSource(p.fragmentShader) ?? ''; return [p.cacheKey.slice(0, 60), f.length, (f.match(/texture\w*\s*\(/g) ?? []).length]; }).filter(a => /^th-|sol|terrain|rock/.test(a[0])) : 0 }; }, [x, N, process.env.G ?? '', !!process.env.PROG]);
      writeFileSync(`shots/nature/${nom}-${e}-${v}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); delete r.url; console.log(e, v, JSON.stringify(r), (Date.now() - t0) / 1000 | 0, 's'); }
  }
};
