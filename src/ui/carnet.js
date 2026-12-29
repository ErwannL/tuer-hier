// Carnet de l'agent : les petits morceaux de progression montrés par plusieurs écrans (résultat, mort, pause, ordre de mission, agent, carrière).
import { h, dec, delta, time } from './dom.js';
import { SCEAUX, a, sceauxDe } from '../game/maitrise.js';
import { levelOf, prochain } from '../game/medals.js';
import { lu } from '../game/contrats.js';
import { dayName, derniersJours } from '../game/daily.js';

const nb = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' '), GENRE = { finition: 'Finition', sillage: 'Sillage', reticule: 'Réticule' };
/** Pastille d'un déblocage : la finition, la tenue, le trait du sillage ou le réticule, en vrai. */
export const pastille = k => k.tenue ? h('i.vu.t-' + k.id) : k.genre === 'sillage' ? h('i.vu.s-' + k.id) : k.genre === 'reticule' ? h('i.vu.vu-r', reticule(k.id)) : h('i.vu.f-' + k.id);
export const genreDe = k => k.tenue ? 'Tenue' : GENRE[k.genre] ?? 'Finition';
/** Un réticule dessiné comme en jeu. */
export const reticule = id => h('div.ret', { 'data-arme': 'carabine', 'data-forme': id, 'aria-hidden': 'true', style: { '--e': 5 } }, h('i.th'), h('i.td'), h('i.tb'), h('i.tg'), h('i.pt'), h('i.rond'));

/**
 * Règle du temps : une seule ligne où l'on voit son temps, les rangs, la trace à battre et son record.
 * Rend { el, poser(x) } ; poser déplace le trait du joueur jusqu'à x secondes.
 */
export function regle({ time: t = 0, seuils, trace, nomTrace, best, won }) {
  const max = Math.max(seuils ? seuils[2][1] * 1.06 : 0, Math.min(t, 600) * 1.05, (trace ?? 0) * 1.05, (best ?? 0) * 1.05, 1), x = v => (Math.min(1, v / max) * 100).toFixed(2) + '%', moi = h('i.moi'), P = [];
  let de = 0; const zones = seuils ? [...seuils, ['C', max]].map(([r, s]) => { const z = h('span.zone-r', { class: 'z' + r + (won && t >= de && t < s ? ' ici' : ''), style: { left: x(de), width: ((Math.min(max, s) - Math.min(max, de)) / max * 100).toFixed(2) + '%' } }, h('b', r), r !== 'C' && h('small', dec(s, 1))); de = s; return z; }) : [];
  if (best != null && Math.abs(best - (trace ?? -9)) > .02) P.push([best, 'or', 'Ton record']); if (trace != null) P.push([trace, 'lui', nomTrace ?? 'Ta trace']);
  const reperes = P.sort((p, q) => p[0] - q[0]).map(([v, c, nom], i) => h('span.repere-r', { class: c + (v / max > .74 || !i && v / max > .24 && P[1] && (P[1][0] - v) / max < .28 ? ' gauche' : '') + (i && P[0][0] / max > .24 && v / max > .74 && (v - P[0][0]) / max < .3 ? ' haut' : ''), style: { left: x(v) } }, h('small', nom, ' ', h('b', time(v)))));
  return { el: h('div.regle', { role: 'img', 'aria-label': `Ton temps : ${time(t)} s${trace != null ? `, ${nomTrace ?? 'ta trace'} : ${time(trace)} s` : ''}` }, h('div.rep-r', reperes), h('div.piste-r', zones, moi)), poser: v => { moi.style.transform = `scaleX(${Math.min(1, v / max)})`; } };
}
/** Tronçons de la course : vert olive plus vite que jamais, le reste en écart. Rien à comparer la première fois. */
export function troncons(L) {
  const C = (L ?? []).filter(x => x.t > .02); if (!C.some(x => x.gap != null)) return null; const n = C.filter(x => x.record).length;
  return h('div.troncons', h('p', n ? `${n} record${n > 1 ? 's' : ''} de tronçon` : 'Tronçons, face à tes meilleurs'), h('ol', C.map(x => h('li', { class: x.record ? 'mieux' : '', 'aria-label': `${x.nom} : ${dec(x.t, 1)} s` }, h('small', x.nom), h('b', x.gap == null ? dec(x.t, 1) : Math.abs(x.gap) < .05 ? '=' : delta(x.gap, 1))))));
}
/** Les quatre sceaux d'une boucle. neufs : ceux de cette course. */
export function sceaux(bits, type, { neufs = 0, court = false } = {}) {
  const L = sceauxDe(type); if (!L.length) return null; const n = L.filter(s => a(bits, s)).length;
  return h(court ? 'span.sceaux.court' : 'div.sceaux', { 'aria-label': `Maîtrise : ${n} sur ${L.length}`, title: court ? L.map(s => `${s.nom} : ${s.text.toLowerCase()}${a(bits, s) ? ', fait' : ''}`).join('\n') : null }, L.map(s => court ? h('i', { class: a(bits, s) ? 'pris' : '' }) : h('span.sceau', { class: (a(bits, s) ? 'pris' : '') + (a(neufs, s) ? ' neuf' : '') }, h('i'), h('b', s.nom), h('small', s.text))));
}
/** bilan : ce que la dernière course a fait avancer ; sinon l'état du moment. changer(i) : montre le bouton pour en prendre un autre. */
export function contrats(L, { changer, titre = 'Contrats' } = {}) {
  if (!L?.length) return null; const ul = h('ul'), peint = L => ul.replaceChildren(...L.map((c, i) => { const v = c.une && c.n === 0 ? '' : c.sur === 1 ? '' : c.unite ? `${c.n} ${c.unite}` : `${nb(Math.min(c.n, c.sur))}/${nb(c.sur)}`, plus = c.avant != null && c.n > c.avant;
    return h('li', { class: c.fait ? 'fait' : plus ? 'plus' : '', style: { '--v': c.n / c.sur, '--a': (c.avant ?? c.n) / c.sur } }, h('i'), h('span', c.text), h('b', c.fait ? `+${c.gain}` : v), changer && h('button.lien', { 'aria-label': `Changer ce contrat : ${c.text}`, on: { click: () => { peint(changer(i)); ul.children[i]?.querySelector('button')?.focus({ preventScroll: true }); } } }, 'Changer')); })); peint(L);
  return h('div.contrats', titre && h('h2', titre), ul);
}
export const contratsDe = save => (save?.agent?.contrats?.actifs ?? []).map(lu);
/** Barre de niveau, avec le prochain déblocage montré au bout. avant : points d'avant la course. */
export function niveau(xp, avant = xp) {
  const L = levelOf(xp), A = levelOf(avant), up = L.n > A.n, p = prochain(xp);
  return h('div.niv', { style: { '--a': up ? 0 : A.k, '--v': L.k } }, h('span', up ? `Niveau ${L.n} atteint` : `Niveau ${L.n}`), h('div.barre-n', h('i')), xp > avant && h('small', `+${xp - avant}`), p && h('span.prochain', pastille(p), h('small', `${genreDe(p)} ${p.name}, ${p.level === L.n + 1 ? `encore ${nb(p.left)} points` : `niveau ${p.level}`}`)));
}
/** Les quatorze derniers défis. Un jour non couru peut l'être maintenant : rien n'est perdu. */
export function calendrier(D, auj, ici, choisir) {
  return h('div.jours', h('p', 'Les derniers défis. Tous restent ouverts.'), h('ol', derniersJours(D, auj).map(j => h('li', h('button.jour', { class: (j.time != null ? 'couru' : '') + (j.key === ici ? ' ici' : ''), 'aria-label': `Défi du ${dayName(j.key)}${j.time != null ? ` : ${time(j.time)} s` : ' : à courir'}`, 'aria-pressed': String(j.key === ici), on: { click: () => choisir(j.key) } }, h('small', String(+j.key.slice(8))), h('b', j.time != null ? dec(j.time, 1) : ''))))));
}
