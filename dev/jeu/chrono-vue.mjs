// Les repères ne passent jamais sur le chrono. /home/claude/nav node tools/essai.mjs dev/jeu/chrono-vue.mjs 1280 720
import { debloque, pars } from './lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', debloque); let pire = 0; await pars(p, 3, 0);
  for (let i = 0; i < 24; i++) { const r = await p.evaluate(i => { const P = TH.player; P.yaw = i * Math.PI / 12; P.pitch = i % 2 ? -.9 : -.3; P.health = 100; TH.step(1 / 60, false); const e0 = document.querySelector('.hud .chrono'), g = document.createRange(); e0.textContent = '12:03,45'; g.selectNodeContents(e0); const c = g.getBoundingClientRect(); /* le texte le plus long, pas sa case */ return [c && [c.left, c.top, c.right, c.bottom].map(Math.round), [...document.querySelectorAll('.ami-m.la span, .cible-m.la span')].filter(e => getComputedStyle(e).visibility !== 'hidden').map(e => { const b = e.getBoundingClientRect(); return b.right > c.left && b.left < c.right && b.bottom > c.top && b.top < c.bottom ? e.textContent : null; }).filter(Boolean)]; }, i); if (r[1].length) { pire++; console.log('COUVRE', i, JSON.stringify(r)); } }
  console.log(pire ? 'RATE' : 'AUCUN RECOUVREMENT'); await p.snap('chrono');
};
