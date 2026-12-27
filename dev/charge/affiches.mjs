// Vues d'attente du menu pour la ville et le désert, prises dans le vrai jeu, en haute qualité, images en pleine taille, sans interface :
//   /home/claude/nav node tools/essai.mjs dev/charge/affiches.mjs 1280 720 ; puis python3 dev/charge/affiches.py averse=place soir=… pour écrire public/assets/affiche.
import { debloque } from '../jeu/lib.mjs';
const V = {
  averse: { place: [[-33, 10.8, 33], [13, 15.5, -24]], rue: [[1.5, 10, 62], [-3, 17, -20]], eglise: [[-46, 17, -104], [-62, 34, -180]] },
  soir: { quai: [[-46, 6, 262], [14, 20, 120]], place: [[42, 13, 30], [-20, 15, -14]], toits: [[-150, 36, -92], [0, 16, 10]] },
  sables: { tour: [[62, 9, 92], [-4, 20, 0]], large: [[-95, 32, 120], [10, 12, -10]], pylone: [[58, 7, 84], [-6, 19, 0]] },
  tempete: { tour: [[-50, 7, 74], [6, 20, 0]], pres: [[-36, 6, 54], [4, 20, 0]] },
};
export default async ({ open }) => {
  const p = await open('#essai', `(${debloque})(); try { localStorage.setItem('tuer-hier.reglages', JSON.stringify({ quality: 'high', qualityFrom: 'choix', resolution: 1 })); } catch {}`);
  // Le joueur laissé au point du menu tombe ou se noie : sans ces soins, le voile rouge des blessures couvre l'image.
  await p.evaluate(() => { window.soigne = () => { const P = TH.player; P.health = 100; P.alive = true; P.vel?.set(0, 0, 0); Object.assign(TH.post.state, { health: 1, focus: 0, speed: 0, glitch: 0, rewind: 0, scope: 0, danger: 0 }); }; });
  for (const id of (process.env.EPOQUES ?? 'averse,soir,sables,tempete').split(',')) {
    await p.evaluate(async id => { await TH.game.loadEra(id); TH.ui.hide(); TH.game.orbit(); TH.player.viewmodel.visible = false; for (let i = 0; i < 40; i++) { soigne(); TH.step(1 / 30, false); await new Promise(f => setTimeout(f)); } TH.actors.reset(); await TH.pleineTaille(); }, id);
    for (const [n, [a, b]] of Object.entries(V[id])) {
      if (process.env.VUE && !process.env.VUE.split(',').includes(n)) continue;
      console.log(id, n, await p.evaluate(async ([a, b]) => { const C = TH.camera; document.getElementById('ui').style.visibility = 'hidden'; TH.vfx.clear?.(); TH.post.clear?.(); for (let i = 0; i < 16; i++) { soigne(); C.position.set(...a); C.lookAt(...b); C.updateMatrixWorld(); TH.env.update(1 / 30); TH.level.update(1 / 30); TH.scene.updateMatrixWorld(); if (i > 5) TH.post.render(1 / 5); await new Promise(f => setTimeout(f, 30)); } return TH.renderer.info.render.triangles; }, [a, b]));
      await p.screenshot({ path: `shots/jeu/affiche-${id}-${n}.png`, timeout: 300000 });
    }
  }
};
