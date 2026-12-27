// Ce qui se passe autour du réticule et au-dessus du jeu : série de style, écart au point de passage, médailles, bandes de la mise à mort.
import { h, delta, calm } from './dom.js';
import { firstPad, padName } from './keys.js'; import { ecran } from '../core/ecran.js';

export function createJuice(ctx, root, screen) {
  const ev = ctx.events, set = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } }, again = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
  // série : trois lignes au plus, à droite du réticule
  const lines = [0, 1, 2].map(() => h('p.geste', h('span'), h('b'))), num = h('b'), bar = h('i'), serie = h('div.serie', num, h('span', bar)), box = h('div.style-m', serie, h('div.gestes', lines)); let at = 0, live = false, shownK = -1;
  const split = h('div.passage', h('b'), h('span'));
  const film = h('div.film', h('i'), h('i'), ecran.mobile ? h('p.cl.doigt', ['Passer', 'Recommencer'].map((t, i) => h('button', { on: { click: () => touche(i ? 'Enter' : 'Space') } }, t))) : h('p.cl', h('kbd', 'Espace'), ' passer', h('kbd', 'Entrée'), ' recommencer'), h('p.pa', h('kbd', 'A'), ' passer', h('kbd', 'X'), ' recommencer'));
  const med = h('div.medaille-m', h('b'), h('div', h('small'), h('span'))); let queue = [], medT = 0;
  root.className = 'jus'; root.append(box, split, film, med);

  ev.on('combo', e => {
    const l = lines[at = (at + 1) % 3]; l.className = 'geste k-' + e.kind; set(l.children[0], e.label); set(l.children[1], '+' + e.points); l.style.order = String(--order); again(l, 'la');
    live = true; box.classList.toggle('suite', e.n > 1); if (e.n > 1) { set(num, '×' + e.mult.toFixed(2).replace(/0$/, '').replace(/\.0?$/, '').replace('.', ',')); again(serie, 'bat'); } else set(num, '');
  }); let order = 0;
  ev.on('comboEnd', () => { live = false; box.classList.remove('suite'); });
  ev.on('split', e => { split.className = 'passage ' + (e.gap <= 0 ? 'devant' : 'derriere'); set(split.children[0], delta(e.gap, Math.abs(e.gap) < 10 ? 1 : 0) + ' s'); set(split.children[1], e.gap <= 0 ? `devant ${e.label}` : `derrière ${e.label}`); again(split, 'la'); });
  ev.on('killcam', e => { document.documentElement.classList.toggle('au-ralenti', !!e.on); film.classList.toggle('la', !!e.on); });
  const push = o => { queue.push(o); if (queue.length > 6) queue.shift(); };
  ev.on('medal', e => push(['Médaille', e.label, e.sigle ?? '1'])); ev.on('unlock', e => push([e.tenue ? 'Tenue débloquée' : 'Finition débloquée', e.name ?? e.id, '+']));
  ev.on('phase', e => { if (e.phase === 'countdown' || e.phase === 'intro' || e.phase === 'menu') { for (const l of lines) l.classList.remove('la'); split.classList.remove('la'); live = false; box.classList.remove('suite'); } });

  // mise à mort à la manette : mêmes effets que Espace et Entrée. Les boutons doivent d'abord être relâchés.
  let tenu = true; const touche = code => dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
  ev.on('killcam', e => { tenu = true; const pad = !!ctx.player?.input?.usingPad; film.classList.toggle('manette', pad); if (e.on && pad) { const k = film.querySelectorAll('.pa kbd'); set(k[0], padName(0)); set(k[1], padName(2)); } });
  return { update(dt) {
    if (film.classList.contains('la') && ctx.player?.input?.usingPad) { const p = firstPad(), a = !!p?.buttons[0]?.pressed, x = !!p?.buttons[2]?.pressed; if (!tenu && (a || x)) touche(a ? 'Space' : 'Enter'); tenu = a || x; }
    if (live) { const k = ctx.game?.style?.S.left(ctx.clock.t) ?? 0; if (Math.abs(k - shownK) > .01) { shownK = k; bar.style.transform = `scaleX(${k.toFixed(2)})`; } }
    if (screen() === 'result' || screen() === 'dead') queue.length = 0; // l'écran les montre déjà
    if (medT > 0) { medT -= ctx.clock.realDt; if (medT <= 0) med.classList.remove('la'); } else if (queue.length && !screen()) { const [a, b, c] = queue.shift(); set(med.children[0], c); set(med.children[1].children[0], a); set(med.children[1].children[1], b); again(med, 'la'); medT = calm() ? 2.4 : 2; }
  } };
}
