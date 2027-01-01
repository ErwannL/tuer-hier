// Enrôlement : la liste des épreuves, la fiche d'une épreuve avant de la passer, et le tampon après. Rien ne presse : on lit, puis on touche « Commencer ».
import { h, cut, s, time } from './dom.js'; import { EPREUVES, aptes, arepasser, epreuve, suivante } from '../game/epreuves/data.js'; import { avecTouches } from './keys.js'; import { TRAITS } from './tactile.js';
const DESSIN = { corps: 'jump', glisse: 'crouch', grimpe: 'gaz', mur: 'mur', arsenal: 'next', moto: 'moto', carabine: 'fire', pistolet: 'aim', rail: 'dash', lame: 'melee', stase: 'grenade', focus: 'focus', grappin: 'grapple', volant: 'vehicle', examen: 'poser' };
const PLUS = { mur: 'M19 3v18M5 20l4-5-2-4 5-3 3 3M12 5h.01', moto: 'M2 16a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M15 16a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M5.5 16l4-6h6l3 6M13 6h3l2.5 10' };
const icone = id => s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'signe-e' }, s('path', { d: PLUS[DESSIN[id]] ?? TRAITS[DESSIN[id]] }));
const act = (t, fn, p = {}) => h('button.agir', { ...p, on: { click: fn } }, t), agent = ui => ui.ctx.game?.save?.agent ?? {};
const tampon = (t, c = '') => h('p.tampon' + c, { role: 'status' }, t), etapes = (ui, e) => h('ol.etapes-e', e.L.map(t => h('li', ...avecTouches(ui.ctx, t.replace(/ ([?!:;])/g, '\u00a0$1'), n => h('kbd', n)))));
const lancer = (ui, id) => ui.ctx.game?.startEpreuve?.(id);
/** Ce que l'on va te demander : la même fiche avant une épreuve et sous le résultat de la précédente. */
const fiche = (ui, e, titre) => h('article.fiche-e', h('header', icone(e.id), h('div', h('p', titre), h('h2', e.nom))), h('p.dit-e', `« ${e.dit} »`), etapes(ui, e), h('p.limite-e', `Apte en moins de ${e.limite} s.`));
export const enrolementScreens = {
  /** Toute première partie : apprendre d'abord, ou partir. */
  engagement(ui) {
    const g = ui.ctx.game; return { el: h('section.ecran.enrole.engage', h('header', ui.backBtn(), h('h1', cut('Enrôlement', '.05em', '60%'))), h('p.gros', 'Avant de te lâcher sur le terrain, on veut savoir ce que tu vaux. Une épreuve courte par arme et par outil. À la fin : apte, ou pas.'),
      h('div.actions', act('Passer les épreuves', () => ui.show('epreuve', { avant: 'corps' }), { 'data-first': true, class: 'gros-b' }), act('Partir tout de suite', () => g?.firstRun?.()))), };
  },
  enrolement(ui) {
    const A = agent(ui), n = aptes(A), N = EPREUVES.length, vise = suivante(A)?.id ?? EPREUVES[0].id;
    return { el: h('section.ecran.enrole.defile', h('header', ui.backBtn(ui.back), h('h1', 'Enrôlement'), h('p', n === N ? 'Tu es apte à tout. Tu peux battre tes temps.' : `Une épreuve par arme et par outil. Apte à ${n} sur ${N}.`)), n === N && tampon('Agent apte', '.grand-t'),
      h('ol.epreuves', EPREUVES.map((e, i) => { const t = A.aptes?.[e.id]; return h('li', h('button.epreuve', { class: t ? 'ok' : '', 'data-first': e.id === vise, on: { click: () => ui.show('epreuve', { avant: e.id }) } }, icone(e.id), h('span', h('b', `${i + 1}. ${e.nom}`), h('small', t ? `Ton temps : ${time(t)} s` : arepasser(A, e.id) ? 'Il a changé' : e.sigle)), t ? tampon('Apte') : h('em', arepasser(A, e.id) ? 'À repasser' : 'À passer'))); }))), back: () => ui.show('title') };
  },
  /** { avant: id } : la fiche seule. { id, ok, pourquoi, temps, avant, gain } : le résultat, puis la suite. */
  epreuve(ui, d = {}) {
    const g = ui.ctx.game, quitter = () => g?.state?.mode === 'epreuve' ? g.quit() : ui.show('enrolement'); if (!d.id) { const e = epreuve(d.avant) ?? EPREUVES[0], go = () => lancer(ui, e.id); return { el: h('section.ecran.enrole', h('header', ui.backBtn(quitter)), fiche(ui, e, `Épreuve ${EPREUVES.indexOf(e) + 1} sur ${EPREUVES.length}`), h('div.actions', act('Commencer', go, { 'data-first': true, class: 'gros-b' }))), back: quitter, wait: 350, keys: k => { if (/Space|PadStart/.test(k)) go(); } }; }
    const e = epreuve(d.id), A = agent(ui), n = aptes(A), suite = d.ok ? suivante(A, d.id) : null, tout = d.ok && n === EPREUVES.length, refaire = () => g?.retry?.(), suivre = () => suite ? lancer(ui, suite.id) : quitter();
    const tete = h('div.verdict', tampon(d.ok ? 'Apte' : 'Inapte', d.ok ? '.grand-t' : '.grand-t.non'), h('div', h('h1', e.nom), h('p.gros', d.ok ? `${time(d.temps)} s${d.avant ? d.temps < d.avant ? `, mieux que tes ${time(d.avant)} s` : `. Ton meilleur temps : ${time(d.avant)} s` : ''}` : d.pourquoi || 'Raté'), d.gain ? h('p', `+${d.gain} d’expérience`) : !d.ok && h('p', 'Personne n’est apte du premier coup. Recommence.')));
    const boutons = d.ok ? [suite ? act('Commencer la suivante', suivre, { 'data-first': true, class: 'gros-b' }) : act(tout ? 'Voir la feuille d’enrôlement' : 'Retour à la liste', quitter, { 'data-first': true, class: 'gros-b' }), act('Refaire', refaire), suite && act('Liste', quitter)] : [act('Recommencer', refaire, { 'data-first': true, class: 'gros-b' }), act('Liste', quitter)];
    return { el: h('section.ecran.enrole.fini', tete, suite ? fiche(ui, suite, 'Épreuve suivante') : !d.ok ? fiche(ui, e, 'Ce qu’on te demande') : h('p.gros.signe', tout ? '« Rien à redire. Tu commences ce soir. »' : ''), h('div.actions', boutons)), back: quitter, wait: 500, keys: k => { if (/Space|PadStart/.test(k)) d.ok ? suivre() : refaire(); } };
  },
};
