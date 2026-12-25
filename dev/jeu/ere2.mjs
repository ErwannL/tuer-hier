import { debloque, pars, place } from './lib.mjs';
export default async ({ open }) => { const p = await open('#essai', debloque); await pars(p, 2, 1); await p.snap('e2-depart');
  const r = await p.evaluate(() => TH.actors.target.pos.toArray()); await place(p, [r[0] * 1.6 + 2, r[1] + .3, r[2] * 1.6 + 2], 'cible'); await p.snap('e2-cible'); await place(p, [4, 20.3, 43], [0, 30, 0]); await p.snap('e2-noyau'); };
