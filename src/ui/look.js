// Réglages d'affichage : couleurs (daltonisme), taille du HUD, réticule, sous-titres. Tout passe par des variables CSS.
import { setLayout } from './keys.js';
import { h } from './dom.js';
import { ENNEMI, FANTOME, REMANENCE, VIOLET } from '../world/couleurs.js';
/** cible, traces, « devant ». Chaque jeu reste distinct en clarté autant qu'en teinte. */
export const PALETTES = { origine: ['#ff4b1f', FANTOME, '#a9cf8f'], jaune: ['#ffd21f', '#6fb4ff', '#e9e4da'], magenta: ['#ff4fa3', '#8fd0ff', '#7fe0a8'] };
export const CROSS = { os: '#e9e4da', vert: '#5dff7a', jaune: '#ffe14a', cyan: '#4fe6ff', rose: '#ff6ad5' };
/** Légende des couleurs. Chaque signe a sa forme, celle du jeu : flèche pleine, barre nette, barre brisée, bloc plein, silhouette en tranches. */
const SIGNES = [
  ['var(--sang)', 'polygon(0 0, 100% 50%, 0 100%, 30% 50%)', 'Cible', 'la flèche et la distance'],
  ['var(--glace)', 'polygon(35% 0, 65% 0, 65% 100%, 35% 100%)', 'Fantôme', 'refait son passé'],
  ['var(--violet)', 'polygon(15% 0, 45% 0, 45% 45%, 85% 45%, 85% 100%, 55% 100%, 55% 58%, 15% 58%)', 'Fantôme déréglé', 'à plusieurs : il improvise'],
  ['var(--ennemi)', 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', 'Ennemi', 'garde, drone, tourelle'],
  ['var(--remanence)', 'polygon(20% 0, 80% 0, 80% 22%, 50% 22%, 50% 38%, 100% 38%, 100% 60%, 50% 60%, 50% 76%, 80% 76%, 80% 100%, 20% 100%, 20% 76%, 50% 76%, 50% 60%, 0 60%, 0 38%, 50% 38%, 50% 22%, 20% 22%)', 'Image du passé', 'en tranches, sans danger'],
];
export const legende = () => h('dl.touches-r.legende', { 'aria-label': 'Couleurs' }, SIGNES.map(([c, forme, nom, sens]) => h('div', h('i', { 'aria-hidden': 'true', style: { background: c, 'clip-path': forme, width: '1.1em', height: '1.1em', flex: 'none' } }), h('dt', nom), h('dd', sens))));
export function createLook(ctx, root) {
  let ghosts = null;
  function apply() {
    const S = ctx.settings ?? {}, [a, b, c] = PALETTES[S.palette] ?? PALETTES.origine, put = (k, v) => document.documentElement.style.setProperty(k, v); ghosts = b;
    put('--sang', a); put('--glace', b); put('--devant', c); put('--violet', VIOLET); put('--ennemi', ENNEMI); put('--remanence', REMANENCE); put('--hud-v', S.hudScale ?? 1); put('--ret-c', CROSS[S.crossColor] ?? CROSS.os); put('--ret-k', S.crossSize ?? 1); put('--ret-a', S.crossAlpha ?? 1); put('--sub', S.subSize ?? 1);
    root.dataset.ret = S.cross ?? 'arme'; setLayout(S.clavier); hook();
  }
  /** Les traces en 3D prennent la même couleur que leurs marques (en salon, la couleur du joueur n'est qu'un point à côté du nom). */
  function hook() { const A = ctx.actors; if (!A?.addGhost || A.teinte) return; const add = A.addGhost; A.teinte = true; A.addGhost = (rec, o = {}) => add.call(A, rec, { ...o, teinte: ghosts }); }
  ctx.events?.on('settings', apply); ctx.events?.on('era', hook); apply(); return { apply, hook };
}
/** Éclats qui jaillissent puis se figent en l'air, comme le Noyau. Décor pur. */
export function debris(h, n = 14, c = '') { return h('div.eclats' + c, { 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + (i * 37 % 10) / 12, r = 7 + (i * 53 % 9); return h('i', { style: { '--x': (Math.cos(a) * r * 1.5).toFixed(1) + 'rem', '--y': (Math.sin(a) * r).toFixed(1) + 'rem', '--r': (i * 97 % 360) + 'deg', '--k': (.5 + (i * 29 % 10) / 9).toFixed(2) } }); })); }
