// Retours du testeur téléphone (0.9) : dialogues au toucher, chargement en image, mini-carte. TEL=1 : téléphone couché.
import { FANTOME, debloque } from './lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', (process.env.VU ? '' : FANTOME) + `(${debloque})();`), S = (f, a) => p.evaluate(f, a); if (process.env.TEL) await p.setViewportSize({ width: 844, height: 390 });
  const ok = (t, v) => { console.log(v ? 'ok  ' : 'NON ', t); if (!v) process.exitCode = 1; }, att = (f, a) => p.waitForFunction(f, a, { timeout: 90000, polling: 50 });
  if (process.env.CHARGE) { await S(() => { TH.eraVue = 'soir'; TH.ui.loading(.45, 'On rebâtit les lieux'); }); await p.waitForTimeout(900); await p.screenshot({ path: `shots/jeu/charge${process.env.TEL ? '-tel' : ''}.jpg`, type: 'jpeg', quality: 88 }); await S(() => { TH.ui.loading(1); TH.ui.hide(); }); }
  // dialogues
  S(() => { TH.ui.cutscene('intro:c2'); }); await att(() => TH.game.scenes.active); const av = s => S(s => { for (let i = 0; i < s * 20; i++) TH.step(1 / 20, false); return TH.game.scenes.plan; }, s);
  let i = await av(.1); while (await S(() => { const x = TH.game.scenes; return x.plans['intro:c2']?.[x.plan]?.dit === undefined && false; })) i = await av(1);
  const a = await av(30), b = await av(30); ok(`une phrase attend le joueur (plan ${a} puis ${b})`, a === b); await p.waitForTimeout(300); await p.keyboard.press('Space'); const c = await S(() => TH.game.scenes.plan); ok(`Espace avance d’une phrase (${c})`, c === b + 1);
  await p.screenshot({ path: `shots/jeu/dialogue${process.env.TEL ? '-tel' : ''}.jpg`, type: 'jpeg', quality: 88 }); await p.keyboard.press('Space'); ok('deux appuis collés n’en font qu’un', await S(() => TH.game.scenes.plan) === c); await p.waitForTimeout(300); await p.mouse.click(400, 200); ok('un clic aussi', await S(() => TH.game.scenes.plan) === c + 1);
  await p.keyboard.press('Escape'); ok('Échap passe la scène', await S(() => !TH.game.scenes.active));
};
