// Stase au volant, touches dans l'objectif, ligne haute tension. /home/claude/nav node tools/essai.mjs dev/jeu/volant-vues.mjs 1280 720
import { debloque, pars } from './lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', debloque), S = (f, a) => p.evaluate(f, a); await pars(p, 8, 2); await p.snap('volant-0');
  const v = await S(() => { const V = TH.vehicles, v = (V.liste ?? V.list).find(x => x.genre === 'gare' && !x.T.deux && !x.T.glisse); V.enter(v, true); for (let i = 0; i < 70; i++) TH.step(1 / 60, false); return v.type; }); await p.snap('volant-1');
  const jette = async (nom, n) => { await S(n => { TH.player.health = 100; TH.player.grenades = 4; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyG' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyG' })); for (let i = 0; i < n; i++) TH.step(1 / 60, false); }, n); console.log(nom, v, await S(() => TH.player.weaponSystem.state + ' ' + TH.player.grenades)); await p.snap(nom); };
  await jette('volant-2', 11); await S(() => { for (let i = 0; i < 90; i++) TH.step(1 / 60, false); }); await jette('volant-3', 45); await S(() => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyB' })); for (let i = 0; i < 90; i++) TH.step(1 / 60, false); }); await jette('volant-4', 40);
  await S(() => { TH.vehicles.exit(); TH.step(1 / 60, false); const P = TH.player; P.pos.set(150, 25, -214); P.vel.set(0, 0, 0); for (let i = 0; i < 20; i++) TH.step(1 / 60, false); P.yaw = 1.05; P.pitch = .25; TH.step(1 / 60, false); }); await p.snap('volant-5');
};
