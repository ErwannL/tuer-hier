// Écran « Agent » : niveau, contrats, apparence (finition, sillage, réticule, tenue), médailles, chiffres.
import { h, cut } from './dom.js';
import { MEDALS, RETICULES, SILLAGES, SKINS, TENUES, gradeOf, levelOf, ouvert, prochain, sillageOf, skinOf, tenueOf } from '../game/medals.js';
import { a as pris, sceauxDe } from '../game/maitrise.js'; import { MISSIONS } from '../game/missions/data.js';
import { contrats, genreDe, pastille } from './carnet.js';

const nb = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
export function agentScreen(ui) {
  const g = ui.ctx.game, V = g.save, A = V.agent, L = levelOf(A.xp), S = A.stats, P = prochain(A.xp);
  /** Une rangée de choix : ce qui est fermé dit à quel niveau il s'ouvre. */
  function rangee(cls, liste, genre, actuel, choisir, ok = k => ouvert(liste, k.id, A.xp), quand = k => `Niv. ${k.level}`) {
    const bs = liste.map(k => { const o = ok(k); return h('button.finition' + cls, { disabled: !o, 'data-id': k.id, 'aria-pressed': String(actuel() === k.id), on: { click: () => { choisir(k.id); const x = actuel(); bs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === x))); } } }, pastille({ ...k, genre, tenue: genre === 'tenue' }), h('span', o || genre !== 'tenue' ? k.name : quand(k)), h('small', o || genre === 'tenue' ? '' : quand(k))); }); return bs;
  }
  const skins = rangee('', SKINS, 'finition', () => skinOf(A), id => g.setSkin(id)), sillages = rangee('.trait', SILLAGES, 'sillage', () => sillageOf(A), id => g.setSillage(id)), tenues = rangee('.tenue', TENUES, 'tenue', () => tenueOf(A), id => g.setTenue(id), k => k.ok(A), k => k.quand);
  // en remettant le même réticule, on revient à celui des réglages d'origine
  const viseurs = rangee('.viseur', RETICULES, 'reticule', () => ui.ctx.settings?.cross, id => ui.apply({ cross: ui.ctx.settings?.cross === id ? 'arme' : id }));
  const got = id => A.medals.includes(id), stat = (k, v) => h('div', h('dt', k), h('dd', v));
  let faits = 0, tous = 0; V.chapters.forEach((C, c) => MISSIONS[c]?.forEach((m, l) => { for (const s of sceauxDe(m.type)) { tous++; if (pris(C.loops[l]?.sceaux, s)) faits++; } }));
  const el = h('section.ecran.agent', h('header', ui.backBtn(), h('h1', 'Agent'), h('p', `${A.medals.length} médaille${A.medals.length > 1 ? 's' : ''} sur ${MEDALS.length}`)),
    h('div.agent-c', h('div.agent-g',
      h('div.niveau', h('b', cut(String(L.n), '.07em', '57%')), h('div', h('p', `Niveau ${L.n}, ${gradeOf(L.n).toLowerCase()}`), h('div.barre-n', h('i', { style: { '--v': L.k } })), h('small', `Encore ${nb(L.left)} points pour le niveau ${L.n + 1}`), P && h('p.prochain', pastille(P), h('small', `${genreDe(P)} ${P.name} au niveau ${P.level}`)))),
      contrats(g.contrats?.(), { changer: i => { g.changeContrat(i); return g.contrats(); } }),
      h('h2', 'Finition de l’arme'), h('div.finitions', skins), h('h2', 'Sillage des balles'), h('div.finitions', sillages), h('h2', 'Réticule'), h('div.finitions', viseurs), h('h2', 'Tenue'), h('div.finitions.tenues', tenues),
      h('dl.chiffres', stat('Courses', nb(S.runs)), stat('Réussies', nb(S.wins)), stat('Contrats', nb(A.contrats.faits)), stat('Sceaux de maîtrise', `${faits} sur ${tous}`), stat('Abattus', nb(S.kills)), stat('À la tête', nb(S.heads)), stat('Traces abattues', nb(S.ghosts)), stat('Meilleure série', nb(S.bestCombo)), stat('Meilleur style', nb(S.bestStyle)), stat('Temps couru', S.seconds < 3600 ? `${Math.round(S.seconds / 60)} min` : `${(S.seconds / 3600).toFixed(1).replace('.', ',')} h`), stat('Défis réussis', nb(V.daily.done)))),
      h('ol.medailles', MEDALS.map(m => { const of = !got(m.id) && m.of?.(S, V); return h('li', { class: got(m.id) ? 'eue' : '' }, h('b', { 'aria-hidden': 'true' }, m.sigle), h('div', h('span', m.label), h('small', m.text, of && of[0] ? ` (${Math.min(of[0], of[1])}/${of[1]})` : ''))); }))));
  skins[Math.max(0, SKINS.findIndex(k => k.id === skinOf(A)))].setAttribute('data-first', '');
  return { el, back: ui.back };
}
