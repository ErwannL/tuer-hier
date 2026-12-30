// La frise : la carrière en embranchements. Les chapitres de gauche à droite, ce qui a été fait de tes traces entre deux, et au bout les trois fins de l'acte.
// Ce qui a été vécu est allumé, le reste est masqué. Ouverte dès la première fin (src/game/frise.js). Unités : u en largeur, v en hauteur (--u et --v dans style.css), 44 v de haut.
import { h, s, cut, time } from './dom.js'; import { ecran, point } from '../core/ecran.js';
import { ACTES, CHAPTERS, ENDINGS } from '../story/story.js'; import { ERAS } from '../world/layout.js'; import { aRefaire, compteFrise, enBoucles, frise as lire } from '../game/frise.js'; import { listeBoucles, progress } from './screens.js'; import { CACHETTES } from '../story/cachettes.js';
const H = 44, M = 22, PAS = 37, CARTE = 20, ISSUE = 11.5, HAUT = { stable: 7, tirer: 22, poser: 37 };
const GESTE = { stable: 'Toutes tes traces sont en vie', tirer: 'Tu tires', poser: 'Tu poses ton arme' };
const PISTE = { stable: 'Quelqu’un manquait à l’appel. Et s’ils étaient tous là ?', tirer: 'Tu sais pourquoi on t’a envoyé ici.', poser: 'Rien ne t’a jamais obligé à tirer.' };
/** Ce qui manque pour la fin où personne n'est tombé : les boucles à refaire, chapitre par chapitre. */
const reste = P => { const L = P.chapitres.map(c => [c.c + 1, aRefaire(c)]).filter(x => x[1].length); return L.length ? `À refaire sans abattre de trace : ${L.map(([c, b]) => `chapitre ${c}, ${enBoucles(b)}`).join(' ; ')}. Puis retourne face à lui et pose ton arme.` : 'Toutes tes traces sont en vie. Retourne face à lui, n’abats personne et pose ton arme.'; };
const place = (x, y, l, t) => ({ '--x': x, '--y': (y - t / 2).toFixed(2), '--l': l, '--t': t }), img = k => h('img', { src: `assets/frise/${k}.webp`, alt: '', draggable: 'false', decoding: 'async' });
/** Trait à angles coupés, comme les titres : tout droit, une marche, tout droit. */
const trait = (x0, y0, x1, y1, m = (x0 + x1) / 2) => { const d = Math.sign(y1 - y0) * Math.min(1, Math.abs(y1 - y0) / 2); return d ? `M${x0} ${y0}H${m - 1}L${m} ${y0 + d}V${y1 - d}L${m + 1} ${y1}H${x1}` : `M${x0} ${y0}H${x1}`; };
/** Masque sans visage : la place vide d'une fin pas encore vue. */
const vide = () => s('svg', { viewBox: '0 0 60 60', 'aria-hidden': 'true' }, s('path', { d: 'M30 6c-13 0-19 9-19 21 0 6 1 10 3 14l5 12c3 3 7 4 11 4s8-1 11-4l5-12c2-4 3-8 3-14C49 15 43 6 30 6Z' }), s('path', { class: 'oeil', d: 'M16 27c4-3 9-3 12 0v5c-4 2-8 2-11 0ZM44 27c-4-3-9-3-12 0v5c4 2 8 2 11 0Z' }));

/** neuve : la fin qui vient d'être obtenue ; la frise s'ouvre dessus et son chemin s'allume. chapitre : celui qu'on vient de rejouer. */
export function friseScreen(ui, { neuve, chapitre } = {}) {
  const g = ui.ctx.game, sv = g?.save ?? {}, A = lire(sv), n = compteFrise(sv), traits = [], noeuds = [], debuts = []; let x = 2, vise = null, retenu = null;
  const dit = h('div.note-f', { 'aria-live': 'polite' }), dire = (t, p, a) => dit.replaceChildren(h('b', t), h('span', p), a ? h('small', a) : '');
  const lien = (d, lu, k = '') => traits.push(s('path', { d, class: (lu ? 'lu' : '') + (k ? ' ' + k : ''), 'vector-effect': 'non-scaling-stroke' }));
  /** Un nœud : note écrite en bas quand il est choisi, geste quand on le valide. */
  const noeud = (cls, pos, note, fn, ...kids) => { const b = h('button.n-f', { class: cls, style: place(...pos), 'aria-label': `${note[0]}. ${note[1]}`, on: { focus: () => dire(...note), click: () => { dire(...note); if (fn) fn(); } } }, ...kids); noeuds.push(b); return b; };
  const [uc, ul] = progress(ui), partir = (c, b) => c < uc || c === uc && CACHETTES[b.item.id][1] - 1 <= ul;
  A.forEach((P, k) => {
    const acte = ACTES[k]; debuts.push(x);
    if (k) for (const f of A[0].fins) lien(trait(x - 12, HAUT[f.voie], x - 1, M, x - 7), f.vue && P.ouvert);
    noeuds.push(h('div.acte-f', { class: P.ouvert ? '' : 'masque', style: place(x, M, 14, 12) }, h('h2', cut(acte.titre, '.08em', '58%')), h('p', P.ouvert ? acte.nom : 'À venir'), h('small', P.ouvert ? acte.debut : ''))); x += 14; lien(`M${x - 1} ${M}H${x + 3}`, P.ouvert); x += 3;
    P.chapitres.forEach(c => {
      const C = CHAPTERS[c.c], S = c.boucles.reduce((t, b) => t + (b?.time ?? 0), 0), rang = c.boucles.filter(Boolean).length, mx = x + CARTE + (PAS - CARTE) / 2, fin = x + PAS;
      const carte = noeud('chap-f' + (c.ouvert ? '' : ' masque') + (c.ouvert && !c.fini ? ' ici' : ''), [x, M, CARTE, 16], c.ouvert ? [`Chapitre ${c.c + 1}. ${C.title}`, c.fini ? `${ERAS[C.era].name}. ${rang === 4 ? `${time(S)} s en quatre boucles.` : `${rang} boucle${rang > 1 ? 's' : ''} chronométrée${rang > 1 ? 's' : ''}.`}` : 'Tu en es là.', 'Valider : choisir une boucle'] : [`Chapitre ${c.c + 1}`, `Termine le chapitre ${c.c} pour le découvrir.`],
        c.ouvert && (() => ouvre(c.c, carte)), c.ouvert ? h('span.im', img(C.era)) : h('span.im.nuit'), h('span.nom', h('small', String(c.c + 1)), c.ouvert ? C.title : '???'), h('span.rangs', c.boucles.map((b, n4) => h('i', { class: b ? 'r' + b.rank : '' }, b?.rank ?? (n4 === 3 && c.c === P.a && P.fini ? 'Fin' : '')))));
      if (c.ouvert && c.c === chapitre && !neuve) retenu = carte;
      c.bandes.forEach((b, j) => { const y = j ? 39.5 : 4.5; lien(`M${x + CARTE / 2} ${j ? M + 8 : M - 8}V${j ? y - 2.5 : y + 2.5}`, b.trouve, 'fin'); noeud('bande-f' + (b.trouve ? '' : ' masque'), [x + CARTE / 2 - 7.5, y, 15, 5], b.trouve ? [b.item.title, [b.item.who, b.item.date].filter(Boolean).join(', '), 'Valider : lire'] : ['Enregistrement', c.ouvert ? `À chercher ici : ${CACHETTES[b.item.id][0]}. La boucle ${CACHETTES[b.item.id][1]} part au plus près.` : 'Pas encore trouvé.', partir(c.c, b) && `Valider : partir le chercher`], b.trouve ? () => ui.show('lore', { item: b.item, retour: () => ui.show('frise') }) : partir(c.c, b) && (() => ui.lance(c.c, CACHETTES[b.item.id][1] - 1, 'frise')), b.trouve ? b.item.title : '???'); });
      for (const [y, ok, t, note] of [[14.5, c.tuees === 0, 'Traces épargnées', 'Tu n’as abattu aucun de ceux que tu as été.'], [29.5, c.abattues > 0, c.abattues > 1 ? `${c.abattues} traces abattues` : 'Trace abattue', c.tuees === 0 ? 'Tu as tiré sur toi. Une autre fois, tu t’es épargné.' : 'Tu as tiré sur toi. Ça compte, à la fin.']]) {
        const x0 = mx - ISSUE / 2; lien(trait(x + CARTE, M, x0, y), ok); lien(trait(x0 + ISSUE, y, fin, M), ok);
        noeud('issue-f' + (y > M ? ' bas' : '') + (ok ? '' : ' masque'), [x0, y, ISSUE, 5.4], ok ? [t, note] : ['Autre voie', !c.ouvert ? 'Rien n’est encore joué ici.' : y > M ? 'Rejoue la boucle 2, 3 ou 4 et abats une de tes traces.' : aRefaire(c).length ? `Rejoue ${enBoucles(aRefaire(c))} sans abattre de trace.` : 'Finis chaque boucle au moins une fois sans abattre de trace.', c.ouvert && 'Valider : choisir une boucle'], ok || !c.ouvert ? null : () => ouvre(c.c, carte), ok ? t : '???');
      }
      x = fin;
    });
    noeud('face-f' + (P.fini ? '' : ' masque'), [x, M, 15, 9], P.fini ? ['Face à lui', 'Il t’attendait. À toi de choisir.', 'Valider : rejouer la rencontre'] : ['La rencontre', 'Quelqu’un t’attend au bout de l’acte.'], P.fini && (() => ui.lance(P.a, 3, 'frise')), h('b', P.fini ? 'Face à lui' : '???'), P.fini && h('small', 'À toi de choisir')); const x1 = x + 15, x2 = x1 + 5, x3 = x2 + 13, x4 = x3 + 4;
    for (const f of P.fins) {
      const y = HAUT[f.voie], E = ENDINGS[f.id], neuf = f.id === neuve ? 'neuf' : ''; lien(trait(x1, M, x2, y), f.vue, neuf); lien(`M${x3} ${y}H${x4}`, f.vue, neuf);
      noeud('issue-f geste-f' + (f.vue ? '' : ' masque'), [x2, y, 13, 6], f.vue ? [GESTE[f.voie], E.short] : ['Un autre geste', P.fini ? f.voie === 'stable' ? reste(P) : PISTE[f.voie] : 'Termine l’acte pour en savoir plus.'], null, f.vue ? GESTE[f.voie] : '???');
      const b = noeud('fin-f ' + f.voie + (f.vue ? '' : ' masque') + (neuf ? ' neuf' : ''), [x4, y, 24, 13.4], f.vue ? [E.title, E.epitaph, 'Valider : revoir cette fin'] : ['Fin à découvrir', P.fini ? f.voie === 'stable' ? `${PISTE.stable} ${reste(P)}` : PISTE[f.voie] : `Termine l’${acte.titre.replace('A', 'a')}.`],
        f.vue && (() => g?.revoir?.(f.id)), f.vue ? h('span.im', img(f.id)) : h('span.im.nuit', vide()), h('span.nom', f.vue ? cut(E.title, f.voie === 'stable' ? '0em' : '.07em', '58%') : '???', h('small', f.vue ? E.short : 'Fin à découvrir')));
      if (f.vue && (!vise || f.id === (neuve ?? sv.ending2 ?? sv.ending))) vise = b;
    } x = x4 + 24 + 12;
  });
  if (retenu) vise = retenu; vise?.setAttribute('data-first', ''); const L = x - 10, fil = s('svg', { class: 'fil-f', viewBox: `0 0 ${L} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, ...traits.sort((a, b) => a.classList.contains('lu') - b.classList.contains('lu')));
  const sol = h('div.sol-f', { style: { '--l': L } }, fil, noeuds), vue = h('div.vue-f', sol), onglets = ACTES.map((a, k) => h('button.lien', { on: { click: () => va(k) } }, a.titre));
  const aller = (c, doux = true) => { const u = sol.offsetWidth / L; vue.scrollTo({ left: c * u - vue.clientWidth / 2, behavior: doux && !ui.calm ? 'smooth' : 'instant' }); }, milieu = b => (+b.style.getPropertyValue('--x')) + (+b.style.getPropertyValue('--l')) / 2;
  function va(k) { aller(debuts[k] + 40 * ecran.L / ecran.H / 1.78); }
  // La souris ou le doigt tire la frise ; la molette la fait défiler. Un vrai glissé n'est pas un clic.
  let tire = null, bouge = 0; const P0 = { x: 0, y: 0 };
  vue.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !ecran.couche || e.button) return; tire = { id: e.pointerId, x: point(e, P0).x, s: vue.scrollLeft, loin: false }; });
  const suit = e => { bouge = performance.now(); if (e.pointerId !== tire?.id) return; const d = point(e, P0).x - tire.x; if (Math.abs(d) > 6) tire.loin = true; if (tire.loin) vue.scrollLeft = tire.s - d; }, lache = e => { if (e.pointerId !== tire?.id) return; const l = tire.loin; tire = null; if (l) { bouge = performance.now(); vue.dataset.glisse = '1'; setTimeout(() => delete vue.dataset.glisse); } };
  addEventListener('pointermove', suit); addEventListener('pointerup', lache); addEventListener('pointercancel', lache); vue.addEventListener('click', e => { if (vue.dataset.glisse) { e.stopPropagation(); e.preventDefault(); } }, true);
  vue.addEventListener('wheel', e => { e.preventDefault(); vue.scrollLeft += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; }, { passive: false });
  vue.addEventListener('focusin', e => { if (performance.now() - bouge > 80 && e.target.classList.contains('n-f')) aller(milieu(e.target)); }); // clavier et manette : le nœud choisi vient au milieu
  const el = h('section.ecran.embranchements', h('header', ui.backBtn(ui.back), h('h1', 'Frise des fins'), h('p', `${n.fins} fin${n.fins > 1 ? 's' : ''} sur ${n.surFins}, ${n.bandes} enregistrement${n.bandes > 1 ? 's' : ''} sur ${n.surBandes}`), h('nav', { 'aria-label': 'Actes' }, onglets)), vue, dit), fond = [...el.children];
  /** Les boucles d'un chapitre, posées sur la frise : on choisit ici, sans changer d'écran. */
  function ouvre(i, carte) {
    const C = CHAPTERS[i], ferme = () => { volet.remove(); fond.forEach(f => { f.inert = false; }); vise?.removeAttribute('data-first'); vise = carte; carte.setAttribute('data-first', ''); ui.nav.open(el, ecranF); };
    const volet = h('div.volet-f', { on: { click: e => { if (e.target === volet) ferme(); } } }, h('div.feuille', { role: 'dialog', 'aria-label': `Chapitre ${i + 1}, ${C.title}` }, h('header', h('p', `Chapitre ${i + 1}, ${ERAS[C.era].name}`), h('h2', C.title), h('p', 'Quelle boucle veux-tu rejouer ?')), listeBoucles(ui, i, 'frise'), h('button.lien', { 'data-retour': true, on: { click: ferme } }, 'Fermer')));
    fond.forEach(f => { f.inert = true; }); el.append(volet); ui.nav.open(volet, { back: ferme });
  }
  const ecranF = { el, back: ui.back, keys: c => { if (c === 'PadL' || c === 'KeyQ' || c === 'PageUp') va(0); else if (c === 'PadR' || c === 'KeyE' || c === 'PageDown') va(1); }, after() { if (vise) aller(milieu(vise) - 12, false); }, off() { removeEventListener('pointermove', suit); removeEventListener('pointerup', lache); removeEventListener('pointercancel', lache); } };
  return ecranF;
}
