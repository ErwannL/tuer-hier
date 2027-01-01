// Mini-carte dans le vrai jeu : vues du coin et de la grande carte. CAS=c.l ; TEL=1 : téléphone couché. CARTE=1 : seulement le relief (sans dessin 3D).
import { FANTOME, debloque, pars } from './lib.mjs';
export default async ({ open }) => {
  const [c, l] = (process.env.CAS ?? '0.2').split('.').map(Number), nom = `mini-${c}${l}${process.env.TEL ? '-tel' : ''}`, p = await open('#essai', (process.env.CARTE ? FANTOME : '') + `(${debloque})();`), S = (f, a) => p.evaluate(f, a);
  if (process.env.TEL) await p.setViewportSize({ width: 844, height: 390 }); await pars(p, c, l); let n = 0; const t0 = Date.now(); while (!await S(() => TH.ui.mini.pret) && n++ < 900) await S(() => { TH.player.health = 100; TH.step(1 / 60, false); }); console.log('relief prêt après', n, 'images,', Date.now() - t0, 'ms');
  const t = await S(() => { const a = performance.now(); for (let i = 0; i < 50; i++) TH.ui.mini.dessine(); return (performance.now() - a) / 50; }); console.log('une image de carte :', t.toFixed(2), 'ms');
  const amis = await S(() => { const P = TH.player.pos; for (const [i, y] of [[0, 14], [1, -9], [2, 0]]) { const r = TH.actors.addRemote('x' + i, { name: ['Lou', 'Sam', 'Nino'][i], color: ['#ffd21f', '#7fe0a8', '#ff6ad5'][i] }); r.pos.set(P.x + [22, -25, 90][i], P.y + y, P.z + [-20, 12, 5][i]); } return TH.actors.list.map(a => [a.kind, a.alive, a.label]); }); console.log(JSON.stringify(amis));
  await S(() => { TH.step(1 / 60); TH.ui.mini.dessine(); }); await p.screenshot({ path: `shots/jeu/${nom}.jpg`, type: 'jpeg', quality: 88 });
  // la grande carte : à l'ouverture, puis tournée et couchée (qui est sur les toits ?)
  await S(() => { TH.ui.mini.bascule(true); }); for (const [i, [a, b, z]] of [[0, 0, 1], [1.9, -.42, .55]].entries()) { const ms = await S(([a, b, z]) => { const m = TH.ui.mini.maquette, v = m.vue; m.tourne(a, b); m.approche(z); Object.assign(v, { l: v.lacet, p: v.pente, d: v.loin }); const t = performance.now(); TH.step(1 / 60); return performance.now() - t; }, [a, b, z]); console.log('vue', i, ms.toFixed(0), 'ms'); await p.screenshot({ path: `shots/jeu/${nom}-g${i || ''}.jpg`, type: 'jpeg', quality: 88 }); }
};
