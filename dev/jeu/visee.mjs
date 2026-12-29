// Pavé tactile : viser d'un clic bref, suivre, tirer sans rien maintenir, au chapitre 4, boucle 4. node tools/essai.mjs dev/jeu/visee.mjs 960 540   (DESSIN=0 : sans image, bien plus vite)
import { debloque, pars, place, FANTOME } from './lib.mjs';
const ok = (t, v, x = '') => { console.log(v ? 'ok   ' : 'ÉCHEC', t, x); if (!v) process.exitCode = 1; };
export default async ({ open }) => {
  const p = await open('#essai', process.env.DESSIN === '0' ? `(${debloque})(); ${FANTOME}` : debloque), S = f => p.evaluate(f);
  await S(() => { window.clic = (b, n = 2) => { window.dispatchEvent(new MouseEvent('mousedown', { button: b })); for (let i = 0; i < n; i++) TH.step(1 / 60, false); window.dispatchEvent(new MouseEvent('mouseup', { button: b })); }; window.pas = n => { for (let i = 0; i < n; i++) TH.step(1 / 60, false); }; });
  await pars(p, 3, 3); await S(() => { for (const a of TH.actors.list) if (a.kind !== 'target') a.freeze?.(9999); TH.player.weaponSystem.select('rail'); pas(60); });
  await place(p, [91, 41.5, -63], 'cible'); await S(() => { clic(2); pas(60); });
  ok('un clic droit bref : la lunette reste', await S(() => TH.player.weaponSystem.scope > .9 && TH.player.input.held('aim')), await S(() => TH.player.weaponSystem.ads)); if (process.env.DESSIN !== '0') await p.snap('visee-lunette');
  const m = await S(() => { const T = TH.actors.target, P = T.pos.clone(); let fixe = 0, max = 0; for (let i = 0; i < 1500; i++) { TH.player.health = 100; TH.step(1 / 60, false); const v = T.pos.distanceTo(P) * 60; P.copy(T.pos); if (v < .05) fixe++; max = Math.max(max, v); } return [fixe / 1500, max]; }); ok('la cible s’arrête souvent', m[0] > .35 && m[1] < 1.4, `immobile ${Math.round(m[0] * 100)} % du temps, ${m[1].toFixed(2)} m/s au plus`);
  await place(p, [91, 41.5, -63], 'cible'); const r = await S(() => { const w = TH.player.weaponSystem, v = w.ads; clic(0); pas(20); return [v, w.ads, TH.game.state.phase, TH.actors.target.hp]; }); ok('un clic gauche tire en visant, la cible tombe', r[0] > .9 && r[2] !== 'run', JSON.stringify(r));
};
