// Vues fixes de comparaison (ordre des époques et hasard imposés) puis affiches du menu. AFFICHES=1 : fabrique public/assets/affiche.
// /home/claude/nav node tools/essai.mjs dev/charge/vues.mjs 640 360
import { debloque } from '../jeu/lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', () => { localStorage.setItem('tuer-hier.sauvegarde', JSON.stringify({ v: 1, unlocked: [4, 3], cine: ['intro0', 'intro1', 'intro2', 'intro3', 'intro4'], chapters: [], endless: {}, seen: [] })); let g = 7; Math.random = () => { g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
  for (const id of (process.env.EPOQUES ?? 'aube,nuit,crepuscule,zenith,neige').split(',')) {
    await p.evaluate(async id => { await TH.game.loadEra(id); TH.ui.hide(); TH.game.orbit(); for (let i = 0; i < 40; i++) TH.step(1 / 60, false); }, id);
    if (process.env.AFFICHES) { console.log(id, await p.evaluate(() => { const P = TH.player, a = [P.health, P.alive, ...P.pos.toArray()].join(' '); P.health = 100; P.alive = true; P.vel.set(0, 0, 0); P.pos.set(0, 60, 0); TH.vfx.clear?.(); TH.post.clear?.(); for (let i = 0; i < 6; i++) { P.vel.set(0, 0, 0); P.health = 100; TH.step(1 / 60); } return a; })); await p.screenshot({ path: `shots/jeu/affiche-${id}.png`, timeout: 180000 }); continue; }
    for (const [n, x, y, z, a, b] of [['large', 60, 41, 20, 0, 27], ['sol', 14, 22, 38, 0, 22]]) { await p.evaluate(([x, y, z, a, b]) => { const C = TH.camera; TH.post.clear?.(); TH.env.update(0); C.position.set(x, y, z); C.lookAt(a, b, 0); C.updateMatrixWorld(); const f = TH.game.pre, h = TH.game.post; for (let i = 0; i < 3; i++) { TH.env.update(0); TH.level.update(0); C.updateMatrixWorld(); TH.post.render(1 / 60); } }, [x, y, z, a, b]); await p.screenshot({ path: `shots/jeu/vue-${id}-${n}.png`, timeout: 180000 }); }
  }
  console.log(await p.evaluate(() => { // qui dessine quoi, en une image
    const r = TH.renderer, f = r.renderBufferDirect, N = {}; r.renderBufferDirect = function (cam, sc, g, m, o, gr) { const k = (cam.isOrthographicCamera ? 'ombre/plein écran ' : 'vue ') + (o.name || o.parent?.name || o.parent?.parent?.name || o.type) + (m.type === 'ShaderMaterial' ? ' s' : ''); N[k] = (N[k] ?? 0) + 1; return f.apply(this, arguments); }; TH.post.render(1 / 60); r.renderBufferDirect = f; const L = Object.entries(N).sort((a, b) => b[1] - a[1]); return 'appels ' + L.reduce((a, b) => a + b[1], 0) + ' : ' + L.slice(0, 60).map(x => x.join(' ')).join(' ; '); }));
};
