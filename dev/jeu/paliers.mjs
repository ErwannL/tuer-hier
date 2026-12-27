// Chaque palier d'allègement en pleine course : aucun programme créé, image lisible.
import { debloque, pars, place } from './lib.mjs';
export default async ({ open }) => { const p = await open('#essai', debloque); await pars(p, 0, 1); await place(p, [4, 20.3, 43], [0, 30, 0]); await p.snap('palier-0');
  // une image par tâche : en boucle serrée, Chromium sans carte garde des gigaoctets avant de faire le ménage
  console.log(await p.evaluate(async () => { const r = TH.renderer.info, n = r.programs.length, out = []; for (let k = 0; k < TH.post.perf.steps; k++) { TH.post.setStep(k); for (let i = 0; i < 9; i++) { TH.step(.05); await new Promise(f => setTimeout(f, 30)); } const i = TH.post.info; out.push(`${k} : ${i.width}×${i.height}, brume ${i.volume}, programmes +${r.programs.length - n}`); } return out.join('\n'); }));
  await p.snap('palier-7'); };
