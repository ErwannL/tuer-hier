// À pied, chaque arme, en regardant droit, en bas et en haut : aucune pièce de bras ouverte. Images seulement.
import { debloque } from './lib.mjs';
export default async ({ open }) => { const p = await open('#essai', `(${debloque})();`), S = (f, a) => p.evaluate(f, a); await S(() => { TH.game.startEpreuve('moto'); }); await p.waitForFunction(() => TH.game.state.phase === 'countdown' && !TH.ui.current, null, { polling: 200 }); await S(() => { for (let i = 0; i < 110; i++) TH.step(1 / 60, false); const P = TH.player; P.setLoadout(['carabine', 'pistolet', 'rail', 'lame', 'grenade']); });
  for (const a of ['pistolet', 'carabine', 'rail', 'lame', 'grappin']) { await S(a => { const P = TH.player; TH.clock.t = 1; P.weaponSystem.select(a); P.pitch = -1.4; for (let i = 0; i < 70; i++) TH.step(1 / 60, false); }, a); await p.snap(`pieds-${a}-bas`); }
  await S(() => { TH.player.input.appuie('crouch'); for (let i = 0; i < 30; i++) TH.step(1 / 60, false); }); await p.snap('pieds-accroupi'); };
