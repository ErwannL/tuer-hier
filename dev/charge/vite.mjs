// Le jeu démarre, tourne et change d'époque sans erreur ; deux captures. /home/claude/nav node tools/essai.mjs dev/charge/vite.mjs
import { debloque, pars } from '../jeu/lib.mjs';
export default async ({ open }) => { const p = await open('#essai', debloque); await p.snap('charge-titre'); await pars(p, 0, 1); await p.run(2); await p.snap('charge-nuit'); console.log(await p.evaluate(() => JSON.stringify([TH.game.state.phase, TH.physics.triangles, TH.renderer.info.programs.length, TH.renderer.info.memory]))); };
