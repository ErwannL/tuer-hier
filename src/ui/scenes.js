// Écrans de cinéma : répliques sur les plans 3D (src/game/scenes), fausse fin, trois fins.
import { h, cut, time } from './dom.js';
import { ENDINGS, FAUSSE_FIN } from '../story/story.js'; import { ecran } from '../core/ecran.js';
/** Bas de l'écran : comment avancer, et un vrai bouton pour tout passer. data-hors : le clavier et la manette ne s'y arrêtent pas, sinon Espace passerait tout. */
export const aide = passer => h('p.aide', h('span', ecran.mobile ? 'Touche l’écran pour continuer.' : 'Clic ou Espace pour continuer.'), h('button.passer-t', { 'data-hors': true, on: { click: e => { e.stopPropagation(); passer(); } } }, 'Passer la scène', ecran.mobile ? null : h('kbd.cl', 'Échap'), h('kbd.pa', 'Start')));
/** Deux appuis collés n'en font qu'un : personne ne lit une phrase en un quart de seconde. */
export const pose = f => { let t = 0; return () => { const n = performance.now(); if (n - t < 250) return; t = n; f(); }; };
const act = (t, fn, p = {}) => h('button.agir', { ...p, on: { click: fn } }, t), fact = (k, v) => h('div', h('dt', k), h('dd', v));

/** Bandes, voile de raccord, réplique, avancement. suivre(plan) est appelé par le réalisateur à chaque plan. */
function cadre({ titre, over } = {}) {
  const who = h('p.qui'), text = h('p.dit'), bar = h('div.avance'), curseur = h('i.curseur', { 'aria-hidden': 'true' }), voile = h('i.voile'), faux = h('div.faux', { hidden: true }), tete = titre ? h('header', h('p', over), h('h1', titre)) : null, dits = h('div.paroles', who, text, h('div.avance-l', bar, curseur));
  const kids = [h('i.bande.haut'), h('i.bande.bas'), voile, tete, faux, dits]; let coupe = 0;
  return { kids, tete, dits, stop() { clearTimeout(coupe); },
    suivre({ i, n, ligne, plan, dur, tient, entre }) {
      curseur.className = 'curseur'; if (tient) { void curseur.offsetWidth; curseur.style.animationDelay = `${Math.min(2.5, dur * .5).toFixed(2)}s`; curseur.className = 'curseur la'; }
      clearTimeout(coupe); if (bar.children.length !== n) bar.replaceChildren(...Array.from({ length: n }, () => h('i'))); for (let k = 0; k < n; k++) bar.children[k].className = k <= i ? 'lu' : '';
      who.textContent = ligne?.who || ''; who.className = 'qui' + (ligne?.who === 'Cible Zéro' ? ' cible' : ''); text.className = 'dit' + (ligne && !ligne.who ? ' recit' : ''); text.replaceChildren(...(ligne ? [h('span', ligne.text)] : []));
      if (plan.coupe) coupe = setTimeout(() => { who.textContent = ''; text.replaceChildren(); }, 3300); // il disparaît au milieu d'une phrase
      if (tete && i) tete.classList.add('part');
      if (entre === 'noir' || entre === 'blanc') { voile.className = 'voile'; void voile.offsetWidth; voile.className = 'voile ' + entre; }
      faux.hidden = !plan.faux; if (plan.faux) faux.replaceChildren(h('h1', cut(FAUSSE_FIN.title, '0em', '58%')), h('p.gros', FAUSSE_FIN.text), h('dl', FAUSSE_FIN.credits.map(([a, b]) => fact(a, b))));
    } };
}
/** Cinématique de chapitre. Un clic, un doigt ou Espace avance d'une phrase ; Échap, Start ou le bouton passe tout. */
export function cinema(ui, id, { lines, title, over }) {
  const S = ui.ctx.game.scenes, c = cadre({ titre: title, over }), el = h('section.ecran.cinema', ...c.kids, aide(() => S.skip()));
  el.addEventListener('click', e => { if (!e.target.closest('button')) suite(); }); const passer = () => S.skip(), suite = pose(() => S.next());
  const o = { el, wait: 260, back: passer, enter: suite, keys: k => { if (k === 'PadStart') passer(); else if (/Space|Enter|PadA|ArrowRight|KeyD/.test(k)) suite(); }, off() { c.stop(); if (S.active) S.stop(); } };
  o.fini = S.play(id, lines, { on: c.suivre }); return o;
}
export const sceneScreens = {
  ending(ui, d = {}) {
    const g = ui.ctx.game, S = g?.scenes, sv = g?.save ?? {}, k = String(d.id ?? d.ending ?? sv.ending ?? 'tirer'), id = ENDINGS[k] ? k : 'tirer', E = ENDINGS[id], ton = id.replace('2', ''), suite = !E.acte, c = cadre();
    const times = (sv.chapters ?? []).flatMap(x => x?.loops ?? []).filter(x => x?.time), sum = times.reduce((a, x) => a + x.time, 0);
    const fin = h('div.fin', { hidden: true }, h('h1', cut(E.title, ton === 'stable' ? '0em' : ton === 'poser' ? '.04em' : '.14em', '58%')), h('p.gros', E.epitaph), h('dl', times.length ? fact('Temps cumulé', time(sum) + ' s') : null, times.length ? fact('Boucles', String(times.length)) : null, fact('Fin', `${['tirer', 'poser', 'stable'].indexOf(ton) + 1} sur 3`), suite ? null : fact('Vues', `${sv.fins?.length ?? 1} sur 6`)),
      h('div.actions', suite && g?.next ? act('Et le lendemain ?', () => g.state?.mode === 'career' && g.state.finale ? g.next() : g.startCareer(5, 0), { 'data-first': true }) : null, act('Voir la frise', () => { g?.quit?.(); ui.show('frise', { neuve: id }); }), act('Crédits', () => ui.show('credits', { back: () => g?.quit?.() ?? ui.show('title') })), act('Écran titre', () => { g?.quit?.(); ui.show('title'); }), act('Revoir la fin', () => { const F = g?.cinema; if (!E.acte || !F?.active) return ui.show('ending', { id }); ui.hide(); F.epilogue(id).then(() => ui.show('ending', { id, skip: true })); })));
    let over = false, parti = false; const end = () => { if (over || parti) return; over = true; c.stop(); c.dits.hidden = true; el.classList.add('close'); fin.hidden = false; ui.nav.focus(fin.querySelector('button'), true); };
    const el = h('section.ecran.cinema.epilogue', { class: ton }, ...c.kids, fin, aide(() => passer())), passer = () => { if (!over) S?.skip(); }, suivant = pose(() => { if (!over) S?.next(); });
    if (E.acte && d.skip && g?.cinema?.active) queueMicrotask(end); else if (S?.has('fin:' + id)) S.play('fin:' + id, E.lines, { on: c.suivre, tenir: true, depuis: d.skip ? -1 : 0 }).then(end); if (!S || d.skip) queueMicrotask(end);
    el.addEventListener('click', e => { if (!e.target.closest('button')) suivant(); });
    return { el, wait: 400, back: () => over ? null : passer(), enter: () => over ? fin.querySelector('button').click() : suivant(), keys: x => { if (over) return; if (x === 'PadStart') passer(); else if (/Space|PadA|ArrowRight/.test(x)) suivant(); }, off() { parti = true; c.stop(); if (S?.active) S.stop(); } };
  },
};

