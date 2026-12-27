// Écran « Agent » : niveau, finitions d'arme, médailles, chiffres.
import { h, cut } from './dom.js';
import { MEDALS, SKINS, TENUES, gradeOf, levelOf, skinOf, tenueOf, unlocked } from '../game/medals.js';
import { dayKey, streakNow } from '../game/daily.js';

const nb = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
export function agentScreen(ui) {
  const g = ui.ctx.game, V = g.save, A = V.agent, L = levelOf(A.xp), S = A.stats, open = unlocked(A.xp), streak = streakNow(V.daily, dayKey());
  const skins = SKINS.map(k => { const ok = open.includes(k.id); return h('button.finition', { disabled: !ok, 'data-id': k.id, 'aria-pressed': String(skinOf(A) === k.id), on: { click: () => { g.setSkin(k.id); skins.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === k.id))); } } }, h('i.f-' + k.id), h('span', k.name), h('small', ok ? '' : `Niv. ${k.level}`)); });
  const tenues = TENUES.map(k => { const ok = k.ok(A); return h('button.finition.tenue', { disabled: !ok, 'data-id': k.id, 'aria-pressed': String(tenueOf(A) === k.id), on: { click: () => { g.setTenue(k.id); tenues.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === k.id))); } } }, h('i.t-' + k.id), h('span', ok ? k.name : k.quand)); });
  const got = id => A.medals.includes(id), stat = (k, v) => h('div', h('dt', k), h('dd', v));
  const el = h('section.ecran.agent', h('header', ui.backBtn(), h('h1', 'Agent'), h('p', streak > 1 ? `Défi du jour : ${streak} jours de suite` : `${A.medals.length} médaille${A.medals.length > 1 ? 's' : ''} sur ${MEDALS.length}`)),
    h('div.agent-c', h('div.agent-g',
      h('div.niveau', h('b', cut(String(L.n), '.07em', '57%')), h('div', h('p', `Niveau ${L.n}, ${gradeOf(L.n).toLowerCase()}`), h('div.barre-n', h('i', { style: { '--v': L.k } })), h('small', `Encore ${nb(L.left)} points pour le niveau ${L.n + 1}`))),
      h('h2', 'Finition de l’arme'), h('div.finitions', skins), h('h2', 'Tenue'), h('div.finitions.tenues', tenues),
      h('dl.chiffres', stat('Courses', nb(S.runs)), stat('Réussies', nb(S.wins)), stat('Abattus', nb(S.kills)), stat('À la tête', nb(S.heads)), stat('Traces abattues', nb(S.ghosts)), stat('Meilleure série', nb(S.bestCombo)), stat('Meilleur style', nb(S.bestStyle)), stat('Temps couru', S.seconds < 3600 ? `${Math.round(S.seconds / 60)} min` : `${(S.seconds / 3600).toFixed(1).replace('.', ',')} h`), stat('Défis réussis', nb(V.daily.done)))),
      h('ol.medailles', MEDALS.map(m => { const of = !got(m.id) && m.of?.(S, V); return h('li', { class: got(m.id) ? 'eue' : '' }, h('b', { 'aria-hidden': 'true' }, m.sigle), h('div', h('span', m.label), h('small', m.text, of && of[0] ? ` (${Math.min(of[0], of[1])}/${of[1]})` : ''))); }))));
  skins[Math.max(0, SKINS.findIndex(k => k.id === skinOf(A)))].setAttribute('data-first', '');
  return { el, back: ui.back };
}
