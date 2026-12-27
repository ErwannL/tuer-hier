// Planche de captures : ERE=0,1 PRE=av VUES=noyau,hangar QUAL=high node tools/essai.mjs dev/world/image.mjs — mêmes points de vue d'une version à l'autre.
import { writeFileSync } from 'node:fs';
import { debloque, pars, place } from '../jeu/lib.mjs';
const PRE = process.env.PRE ?? 'img', Q = process.env.QUAL, SEUL = process.env.VUES?.split(','), OUTIL = !!process.env.COUT;
const V = { depart: null, cible: 'cible', noyau: [[4, 20.3, 43], [0, 30, 0]], pied: [[-44, 20.6, 8], [-20, 20.5, 14]], hangar: [[113, 12.2, 134], [142, 13.6, 114]], sortie: [[125, 12.2, 122], [100, 13, 122]], dedale: [[-122, 14.2, -96], [-108, 14.5, -110]], foret: [[-160, 23, 52], [-150, 24, 30]], crete: [[0, 60, -170], [0, 24, 0]], terrasse: [[20, 36, 20], [60, 30, 120]] };
/** Coût d'une image : appels, triangles, passes plein écran et leurs pixels. */
const cout = () => { const r = TH.renderer, gl = r.getContext(), I = r.info, p = []; const o = r.render; r.render = function (s, c) { const t = r.getRenderTarget(); if (s.children?.length === 1 && s.children[0].geometry?.attributes.position?.count === 3) p.push(t ? t.width * t.height : gl.drawingBufferWidth * gl.drawingBufferHeight); return o.call(this, s, c); }; TH.post.clear(); TH.step(1 / 60); r.render = o; const px = gl.drawingBufferWidth * gl.drawingBufferHeight; return `appels ${I.render.calls} tri ${(I.render.triangles / 1000).toFixed(0)}k prog ${I.programs.length} passes ${p.length} soit ${(p.reduce((a, b) => a + b, 0) / px).toFixed(2)} écran`; };
export default async ({ open }) => {
  const p = await open('#essai', debloque); if (Q) await p.evaluate(q => TH.game.applySettings({ quality: q }), Q);
  for (const N of (process.env.ERE ?? '0,1,2,3,4').split(',').map(Number)) {
    await pars(p, N, 1);
    for (const [k, v] of Object.entries(V)) { if (SEUL && !SEUL.includes(k) && !SEUL.includes(`${N}:${k}`)) continue;
      if (v === 'cible') { const c = await p.evaluate(() => TH.actors.target.pos.toArray()); await place(p, [c[0] * 1.6 + 2, c[1] + .3, c[2] * 1.6 + 2], 'cible'); } else if (v) console.log(k, JSON.stringify(await place(p, ...v)));
      if (OUTIL) console.log(`E${N} ${k}`, await p.evaluate(cout)); { const d = await p.evaluate(() => { TH.post.clear(); TH.step(1 / 60); return TH.renderer.domElement.toDataURL('image/jpeg', .9); }); writeFileSync(`shots/jeu/${PRE}-e${N}-${k}.jpg`, Buffer.from(d.split(',')[1], 'base64')); } console.log(`E${N} ${k} oeil`, await p.evaluate(() => TH.post.eye?.map(v => +v.toFixed(3)).join(' lum '))); }
    if (process.env.PALIERS) for (const q of ['low', 'medium', 'ultra', 'high']) { await p.evaluate(q => TH.game.applySettings({ quality: q }), q); await place(p, ...V.noyau); console.log(`E${N} ${q}`, await p.evaluate(cout)); }
    await p.evaluate(() => TH.game.quit()); await p.waitForTimeout(300);
  }
};
