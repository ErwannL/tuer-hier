// Écrans hors réglages. Chaque fabrique rend { el, back?, keys?, after?, off? }.
import { ecran } from '../core/ecran.js';
import { nomTactile } from './tactile.js';
import { h, cut, time, delta, pct, color, dec, store } from './dom.js';
import { logo } from './logo.js';
import { plan, spawnName, spawnDist } from './plan.js';
import { chapterIndex } from './hud.js';
import { keyName, padName } from './keys.js'; import { DEFAULT_KEYS } from '../player/input.js'; import { debris, legende } from './look.js';
import { levelOf } from '../game/medals.js'; import { dailyOf, dayKey, dayName, todayBest } from '../game/daily.js'; import { calendrier, contrats, contratsDe, genreDe, niveau, pastille, regle, sceaux, troncons } from './carnet.js';
import { ACTES, CHAPTERS, ENDINGS, LORE, acteDe, derniere, resultText } from '../story/story.js';
import { acteFini, friseOuverte, reste } from '../game/frise.js'; import { CACHETTES } from '../story/cachettes.js';
import { EPREUVES, aptes } from '../game/epreuves/data.js'; import { MISSIONS } from '../game/missions/data.js';
import { ERAS, siteDe } from '../world/layout.js';

const btn = (t, fn, p = {}) => h('button.choix-m', { ...p, on: { click: fn } }, h('span.mot', cut(t, '.05em', '60%')), p.sub && h('small', p.sub));
const act = (t, fn, p = {}) => h('button.agir', { ...p, on: { click: fn } }, t, p.touche && h('kbd.cl', p.touche), p.pad != null && h('kbd.pa', padName(p.pad)));
const fact = (k, v, c = '') => h('div' + c, h('dt', k), h('dd', v));
const loopOf = (c, l) => CHAPTERS[c]?.loops[l];
const save = ui => ui.ctx.game?.save ?? {};
const saved = (ui, c, l) => save(ui).chapters?.[c]?.loops?.[l] ?? null;
/** Les quatre boucles d'un chapitre, à rejouer. depuis : l'écran où l'on reviendra en quittant. */
export function listeBoucles(ui, i, depuis, vise = true) {
  const [uc, ul] = progress(ui), der = i === uc ? ul : 0;
  return h('ol', CHAPTERS[i].loops.map((o, k) => { const ok = i < uc || (i === uc && k <= ul), s = saved(ui, i, k);
    return h('li', h('button.boucle', { disabled: !ok, 'data-first': vise && k === der, on: { click: () => ui.lance(i, k, depuis) } }, h('span', ok ? o.title : 'À venir'), h('small', ok ? spawnName(o.spawn) : '', ok && s?.ghostKills > 0 && h('span.abattue', 'Trace abattue')), h('b', s?.time ? time(s.time) : ok ? k === 3 && i === ACTES[acteDe(i)].a && acteFini(save(ui), acteDe(i)) ? 'finie' : 'à courir' : ''), h('em', s?.rank ?? ''), ok && sceaux(s?.sceaux, MISSIONS[i]?.[k]?.type, { court: true }))); }));
}
export function progress(ui) { const u = save(ui).unlocked ?? [0, 0]; return [Math.min(u[0] ?? 0, CHAPTERS.length - 1), Math.min(u[1] ?? 0, 3)]; }
const started = ui => { const [c, l] = progress(ui); return c + l > 0 || !!saved(ui, 0, 0)?.time; };
/** Décalage des titres : la fêlure se referme à mesure qu'on remonte vers le neuf. */
const fault = era => (.012 + (ERAS[era]?.decay ?? 0) * .07).toFixed(3) + 'em';

/** Le site Kalyos : même machine que le jeu, sur le port normal. Rien ailleurs (page claude.ai, essais). Calculé : aucune adresse complète dans le code (tools/controle.mjs). */
const kalyos = () => /^\/tuer-hier\//.test(location.pathname) && h('a.agir', { href: Object.assign(new URL('/', location.href), { port: '' }).href }, 'Retour à Kalyos');
/** Le navigateur dessine sans la carte graphique : le jeu démarre, mais il est injouable. Mieux vaut dire pourquoi. */
const slowNote = ui => ui.ctx.sansCarte && h('p.note-tactile', 'Ton navigateur n’utilise pas ta carte graphique : le jeu sera très lent. Ferme toutes ses fenêtres, puis rouvre-le. Si ça continue, active l’accélération matérielle dans ses réglages.');

/** Ce que la course a rapporté : niveau, contrats, médailles, déblocages. */
function gains(ui, d) {
  if (!d.level) return null; const max = ecran.H < 900 ? 2 : 4, won = [...(d.unlocks ?? []).map(k => h('li.fin-l', pastille(k), h('div', h('span', `${genreDe(k)} ${k.name}`), h('small', 'À choisir sur l’écran Agent')))), ...(d.medals ?? []).map(m => h('li', h('b', m.sigle), h('div', h('span', m.label), h('small', m.text))))];
  return h('div.gains', contrats(d.contrats, { titre: null }), niveau(d.xp[1], d.xp[0]), won.length ? h('ul.gagnees', won.slice(0, max), won.length > max && h('li.plus', `et ${won.length - max} de plus`)) : null);
}

/** Copie un texte, même là où le presse-papiers moderne est refusé (page intégrée). */
async function copie(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* seconde façon */ }
  const z = h('textarea', { 'aria-hidden': 'true' }), was = document.activeElement; z.value = t; Object.assign(z.style, { position: 'fixed', opacity: 0 }); document.body.append(z); z.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* refusé */ } z.remove(); was?.focus?.({ preventScroll: true }); return ok;
}
/** Conseils de chargement, avec les vraies touches du joueur. */
function tips(ui) {
  const K = ui.ctx.settings?.keys ?? {}, k = a => ecran.mobile ? nomTactile(a) : keyName(K[a] ?? DEFAULT_KEYS[a]);
  return [`Glisse avec ${k('crouch')} pendant un sprint, puis saute : tu gardes toute ta vitesse.`, `L’élan (${k('dash')}) a deux charges. Il marche aussi en l’air.`, 'Abattre une trace la fait taire pour toutes les boucles suivantes. Elle ripostera.', 'Une trace barrée sur la ligne du temps sera abattue par une autre avant d’arriver.', `Le focus (${k('focus')}) ralentit tout le monde sauf toi.`, 'Vise la tête : la cible tombe en deux balles de carabine.', 'Un mur se court. Un second saut te décroche.', `La stase (${k('grenade')}) fige un garde trois secondes, et ses balles avec.`, ecran.mobile ? 'Pause, puis Recommencer : tu repars du départ en moins d’une seconde.' : 'Retour arrière en pleine course : tu repars du départ en moins d’une seconde.', 'Trop sensible en visée ? Réglages, Visée : elle a sa propre sensibilité.', 'Ton meilleur temps devient ton adversaire. C’est toi qui fixes la difficulté.', `La lame (${k('melee')}) ne fait pas de bruit et ne se recharge pas.`];
}

export const screens = {
  loading(ui) {
    const n = h('b', '0'), t = h('p.etape', 'Ouverture des archives'), bar = h('i'), tip = h('p.conseil'), L = tips(ui); let k = Math.random() * L.length | 0, at = performance.now(), was = '', vue = null;
    /* la vue du lieu où l'on va, jamais un écran noir ; elle glisse lentement (style seul : elle bouge même quand la page travaille) */ const im = h('img.vue-c', { alt: '', 'aria-hidden': 'true' }), ou = h('p.lieu-c'); im.addEventListener('error', () => { im.hidden = true; });
    const lieu = () => { const e = ui.ctx.eraVue ?? ui.ctx.era ?? globalThis.thAvant?.era; if (!e || e === vue || !ERAS[e]) return; vue = e; im.hidden = false; im.src = `assets/affiche/${e}.webp`; const C = CHAPTERS.find(c => c.era === e); ou.replaceChildren(...[siteDe(e).name, C && `Chapitre ${CHAPTERS.indexOf(C) + 1}, ${C.title}`].filter(Boolean).map((t, i) => h(i ? 'b' : 'span', t))); }; lieu();
    const tour = () => { tip.replaceChildren(h('span', L[k++ % L.length])); at = performance.now(); }; tour(); const iv = setInterval(tour, 6500);
    const el = h('section.ecran.charge', im, h('div.charge-haut', logo(), ou), h('div.charge-bas', h('p.astuce-c', 'Le savais-tu ?'), tip, h('div.barre', bar), h('div.pied-c', t, h('p.pc', n, ' %')), h('div.actions', act('Recharger la page', () => location.reload()), kalyos()))); // les boutons ne se voient qu'en cas de panne (style.css)
    ui.setLoading = (p, txt, panne) => { lieu(); n.textContent = Math.round(p * 100); bar.style.transform = `scaleX(${p})`; el.classList.toggle('panne', !!panne); if (panne) clearInterval(iv); if (txt && txt !== was) { t.textContent = was = txt; if (!panne && performance.now() - at > 5000) tour(); } }; // pendant une étape lourde la page ne bouge plus : on change de conseil entre deux
    return { el, off: () => clearInterval(iv) };
  },

  alerte(ui, d) {
    const go = f => () => { store.set('alerte', '1'); ui.apply(ui.calm ? { flashes: f, shake: .3 } : { flashes: f }); d.then(); };
    return { el: h('section.ecran.alerte', h('div.feuille', h('h1', 'Avant de commencer'),
      h('p.gros', 'Ce jeu contient des éclairs, des flashes et des images très contrastées. Ils peuvent provoquer des crises chez les personnes photosensibles.'),
      h('p', 'La version douce les remplace par des fondus. Tu pourras changer d’avis dans les réglages. Si tu te sens mal, arrête de jouer et consulte un médecin.'),
      h('div.actions', act('Version douce', go(false), { 'data-first': ui.calm }), act('Garder les flashes', go(true), { 'data-first': !ui.calm })))) };
  },

  title(ui) {
    ui.depuis = null;
    const key = dayKey(), D = save(ui).daily ?? {}, day = dailyOf(key), best = todayBest(D, key), A = save(ui).agent ?? { xp: 0, medals: [] };
    const g = ui.ctx.game, [c, l] = progress(ui), on = started(ui), done = !!save(ui).ending2, fini = done && derniere(c, l) ? reste(save(ui)) : null;
    return { el: h('section.ecran.titre', h('p.version', 'Version ' + (typeof __VERSION__ === 'string' ? __VERSION__ : 'de travail')), h('div.colonne', logo(), h('nav.menu', { 'aria-label': 'Menu principal' },
      btn(on ? 'Continuer' : 'Commencer', () => fini?.chapitre != null ? ui.show('career', { chapitre: fini.chapitre }) : on || save(ui).cine?.length ? g?.startCareer?.(c, l) : aptes(A) ? g?.firstRun?.() : ui.show('engagement'), { 'data-first': true, sub: fini ? fini.texte : on ? `${c === ACTES[1].de && !l ? 'Acte II, chapitre 6 : ' + CHAPTERS[c].title : `Chapitre ${c + 1}, boucle ${l + 1} : ${loopOf(c, l).title}`}` : 'La cible est toujours la même' }),
      btn('Carrière', () => ui.show('career'), { sub: 'Choisir une boucle' }), btn('Enrôlement', () => ui.show('enrolement'), { sub: aptes(A) === EPREUVES.length ? 'Agent apte' : `Une épreuve par arme et par outil, ${aptes(A)} sur ${EPREUVES.length}` }), friseOuverte(save(ui)) && btn('Frise des fins', () => ui.show('frise'), { sub: `${save(ui).fins.length} fin${save(ui).fins.length > 1 ? 's' : ''} sur ${Object.keys(ENDINGS).length}` }), btn('Défi du jour', () => g?.startDaily?.(), { sub: best != null ? `${time(best)} s aujourd’hui` : day.consigne.title }), btn('Boucle infinie', () => ui.show('endless')), btn('Multijoueur', () => ui.show('multi')), btn('Agent', () => ui.show('agent'), { sub: `Niveau ${levelOf(A.xp).n}, ${A.medals.length} médaille${A.medals.length > 1 ? 's' : ''}` }), btn('Réglages', () => ui.show('settings')), btn('Crédits', () => ui.show('credits')))), slowNote(ui)) };
  },

  career(ui, d = {}) {
    const [uc, ul] = progress(ui); let sel = Math.min(uc, d.chapitre ?? uc), acte = -1; const cols = [], frise = h('div.frise'), axe = [h('span'), h('span')], sous = h('p'), sel0 = sel;
    const seen = save(ui).seen ?? []; const lore = i => LORE.filter(x => x.chapter === i + 1);
    CHAPTERS.forEach((c, i) => {
      const open = i <= uc, E = ERAS[c.era];
      const loops = listeBoucles(ui, i, 'career', i === sel0);
      const found = lore(i).filter(x => seen.includes(x.id));
      const col = h('article.epoque', { style: { '--usure': E.decay }, class: open ? '' : 'ferme' },
        h('button.tete', { disabled: !open, 'aria-label': `Chapitre ${i + 1}`, on: { click: () => select(i), focus: () => ui.nav.survol || select(i) } }, cut(E.name.split(',')[0], fault(c.era), '58%'), h('small', E.name.split(',')[1])),
        h('div.corps-e', h('h2', c.title), h('p', c.synopsis), loops, open && plan({ spawn: c.loops[i === uc ? ul : 3].spawn, past: c.loops.slice(0, i === uc ? ul : 3).map(o => o.spawn), large: true }), h('p.trouve', found.map(x => h('button.lien', { on: { click: () => ui.show('lore', { item: x }) } }, x.title)), found.length < lore(i).length && h('span', `À trouver : ${lore(i).filter(x => !found.includes(x)).map(x => CACHETTES[x.id][0]).join(' ; ')}`))),
        h('p.verrou', open ? c.title : `Termine le chapitre ${i}`));
      cols.push(col);
    });
    /** L'acte qu'on ne regarde pas : un volet, ses dates, une touche pour l'ouvrir. */
    const volets = ACTES.map((A, k) => { const ok = A.de <= uc; return h('button.volet', { disabled: !ok, 'aria-label': `${A.titre}, ${A.nom}`, on: { click: () => { select(Math.min(uc, k ? A.de : A.a)); ui.nav.focus(cols[sel].querySelector('.tete'), true); } } }, h('b', cut(A.titre, '.06em', '58%')), h('span', ok ? A.nom : `Termine le chapitre ${A.de}`), h('ul', CHAPTERS.slice(A.de, A.a + 1).reverse().map(c => h('li', ERAS[c.era].name.split(',')[0])))); });
    function select(i) {
      if (i > uc) return; sel = i; cols.forEach((c, k) => c.classList.toggle('ouvert', k === i)); const a = acteDe(i), A = ACTES[a]; if (a === acte) return;
      acte = a; frise.replaceChildren(...ACTES.map((B, k) => k === a ? cols.slice(B.de, B.a + 1).reverse() : volets[k]).reverse().flat()); axe[0].textContent = A.fin; axe[1].textContent = A.debut; sous.textContent = `${A.titre}. ${A.nom}.`;
    }
    select(sel);
    return { el: h('section.ecran.carriere', h('header', ui.backBtn(), h('h1', 'Carrière'), sous), frise, h('footer.axe', axe[0], h('i'), axe[1])), back: ui.back };
  },

  lore(ui, { item, retour }) {
    const back = retour ?? (() => ui.show('career'));
    return { el: h('section.ecran.alerte', h('article.feuille.doc', h('p.cote', item.kind), h('h1', item.title), h('p.meta', `${item.who}, ${item.date}`), h('p.gros', item.text), h('div.actions', act('Ranger', back, { 'data-first': true, 'data-retour': true })))), back };
  },

  endless(ui) {
    const best = save(ui).endless ?? {}, uc = progress(ui)[0];
    return { el: h('section.ecran.infini', h('header', ui.backBtn(), h('h1', 'Boucle infinie'), h('p', 'Une époque, des points d’insertion au hasard, toutes tes traces. Tu continues tant que tu te bats.')),
      h('nav.menu', { 'aria-label': 'Époques' }, CHAPTERS.map((c, i) => btn(ERAS[c.era].label, () => ui.ctx.game?.startEndless?.(c.era), { disabled: i > uc, 'data-first': i === 0, sub: i > uc ? `Termine le chapitre ${i}` : best[c.era] != null ? `Record : ${typeof best[c.era] === 'object' ? (best[c.era].loops ?? best[c.era].best ?? '—') : best[c.era]} boucles` : 'Pas encore couru' })))), back: ui.back };
  },

  briefing(ui, d = {}) {
    const S = ui.ctx.game?.state ?? {}, ci = d.chapter != null ? chapterIndex(d.chapter) : chapterIndex(S.chapter), li = d.loop ?? S.loop ?? 0, C = CHAPTERS[ci], L = C?.loops[li] ?? {}, career = (S.mode ?? 'career') === 'career', J = S.mode === 'daily' ? S.daily : null;
    const spawn = d.spawn ?? S.spawn ?? L.spawn, era = d.era ?? S.era ?? C?.era, E = ERAS[era] ?? {}, beat = d.timeToBeat ?? S.timeToBeat, n = S.ghosts?.length ?? 0;
    const go = () => d.onStart ? d.onStart() : ui.ctx.game?.begin ? ui.ctx.game.begin() : ui.hide(), back = d.onBack ?? (() => ui.ctx.game?.quit?.());
    return { el: h('section.ecran.ordre', h('article.feuille', 
      h('div.haut', h('p.cote', J ? `Défi du ${dayName(J.key)}` : `${siteDe(era).name}, ordre n° ${String(ci * 4 + li + 1).padStart(2, '0')}`), h('p.cote', J ? (J.faits > 1 ? `${J.faits} défis réussis` : 'Le même pour tout le monde') : career ? `Chapitre ${ci + 1}, boucle ${li + 1} sur ${C?.loops.length ?? 4}` : `Boucle ${li + 1}`)),
      h('h1', cut(J ? J.consigne.title : career ? L.title ?? '' : E.label ?? '', fault(era), '60%')), h('p.gros', d.brief ?? (J ? `${J.consigne.text} Ton temps ne compte que si la consigne est tenue. Autant d’essais que tu veux.` : career ? L.brief : 'Même cible. Sois plus rapide que toutes tes traces.')),
      h('div.deux', plan({ spawn, mission: career ? MISSIONS[ci]?.[li] : null, past: career ? C.loops.slice(0, li).map(x => x.spawn) : [] }), J ? h('div.jour-d', h('dl', fact('Lieu', E.name ?? ''), fact('Insertion', spawnName(spawn)), fact('À battre', J.best != null ? time(J.best) + ' s' : 'aucun temps')), calendrier(save(ui).daily ?? {}, dayKey(), J.key, k => k !== J.key && ui.ctx.game?.startDaily?.(k))) : h('dl', fact('Date', E.name ?? ''), fact('Insertion', spawnName(spawn)), fact('Distance', spawnDist(spawn, career ? MISSIONS[ci]?.[li] : null) + ' m'), fact('À battre', beat != null ? time(beat) + ' s' : 'aucun temps'), fact('Traces', n ? `${n} devant toi` : 'aucune'))),
      h('div.actions', act('Partir', go, { 'data-first': true, class: 'gros-b', touche: 'Espace', pad: 0 }), act('Renoncer', back, { 'data-retour': true })))), back, keys: c => { if (c === 'Space' || c === 'PadStart') go(); } };
  },

  pause(ui, d = {}) {
    const g = ui.ctx.game, S = g?.state ?? {}, L = S.mode === 'career' ? loopOf(chapterIndex(S.chapter), S.loop ?? 0) : null, multi = S.mode === 'multi';
    const resume = () => g?.resume?.();
    const K = ui.ctx.settings?.keys ?? {}, k = a => keyName(K[a] ?? DEFAULT_KEYS[a]), rappel = h('dl.touches-r', ...[['Élan', 'dash'], ['Glisser', 'crouch'], ['Focus', 'focus'], ['Lame', 'melee'], ['Stase', 'grenade'], ['Recharger', 'reload']].map(([t, a]) => { const p = ui.ctx.player?.input?.padMap?.[a]; return h('div', h('dt', t), h('dd', h('kbd.cl', k(a)), p && h('kbd.pa', padName(p)))); }));
    const el = h('section.ecran.pause', h('div.colonne', h('p.fige', cut(time(Math.max(0, ui.ctx.clock?.t ?? 0)), '.09em', '55%')), h('nav.menu', { 'aria-label': 'Pause' },
      btn('Reprendre', resume, { 'data-first': true }), !multi && btn('Recommencer', () => g?.retry?.(), { sub: ui.nav.manette ? `${padName(2)}, ou ${padName(8)} maintenu en course` : ecran.mobile ? 'Depuis le début de la boucle' : 'R, ou Retour arrière en course' }), btn('Réglages', () => ui.show('settings', { back: () => ui.show('pause') })), btn('Quitter', () => multi ? g?.multi?.leave?.() ?? g?.quit?.() : g?.quit?.(), { sub: multi ? 'Tu quittes aussi le salon' : 'La boucle en cours sera perdue' })), L && h('p.rappel', L.brief), rappel, legende()), !multi && h('aside', contrats(contratsDe(save(ui))), L && sceaux(saved(ui, chapterIndex(S.chapter), S.loop ?? 0)?.sceaux, MISSIONS[chapterIndex(S.chapter)]?.[S.loop ?? 0]?.type)));
    return { el, back: resume, keys: c => { if (c === 'PadStart' || c === 'KeyP') resume(); else if (!multi && (c === 'PadX' || c === 'KeyR')) g?.retry?.(); } };
  },

  /** De haut en bas : le temps, ce qu'il vaut, la prochaine petite chose à portée, ce qui a été gagné. Un seul gros bouton. */
  result(ui, d = {}) {
    const g = ui.ctx.game, S = g?.state ?? {}, ci = chapterIndex(S.chapter), li = S.loop ?? 0, career = S.mode === 'career', J = S.mode === 'daily' ? S.daily : null, L = career ? loopOf(ci, li) : null, N1 = career && d.won && !d.last ? loopOf(ci, li + 1) : null, won = !!d.won, M = career ? MISSIONS[ci]?.[li] : null;
    const beat = d.timeToBeat, dl = d.delta ?? (beat != null && d.time != null ? d.time - beat : null), T = d.time ?? 0;
    const num = h('span.coupe', h('i'), h('i', { 'aria-hidden': 'true' })), big = h('p.temps', { class: won ? 'gagne' : 'perdu' }, num), dN = h('p.delta');
    const setN = t => { const x = time(t); num.children[0].textContent = num.children[1].textContent = x; };
    const next = () => g?.enchaine?.() ?? g?.next?.(), retry = () => g?.retry?.(), main = won && !J ? next : retry, again = won && S.mode === 'endless' ? next : retry; // en boucle infinie, Entrée ne doit jamais effacer une série gagnante
    const after = L?.after?.[0], ici = { ville: 'de la place', desert: 'de la tour' }[siteDe(S.era).id] ?? 'du Noyau', label = S.ghosts?.find?.(x => Math.abs(x.time - beat) < .02)?.label ?? 'Ta trace', N = d.near, R = regle({ time: T, seuils: won ? d.seuils : null, trace: beat, nomTrace: label, best: d.best, won });
    const chiffres = [`Style ${String(d.style ?? 0).replace(/\B(?=(\d{3})+$)/g, ' ')}`, d.combo > 1 && `Série de ${d.combo}`, d.noms?.length && d.noms.slice(0, 3).join(', '), d.accuracy != null && `Précision ${pct(d.accuracy)}`, d.chaine > 0 && `Paradoxe ×${d.chaine}`, d.ghostKills > 0 ? `${d.ghostKills} trace${d.ghostKills > 1 ? 's' : ''} abattue${d.ghostKills > 1 ? 's' : ''}` : S.ghosts?.length && !J && won && 'Traces épargnées'].filter(Boolean);
    // une phrase sous le temps : ce qui s'est joué, et de combien
    function verdict() {
      if (won) { if (d.consigne === false) return [h('b.manque', 'Consigne manquée'), ' Ce temps ne compte pas.']; if (d.record && d.best != null && S.mode !== 'endless') return [h('b', delta(d.time - d.best) + ' s'), ' sur ton record']; if (dl != null) return [h('b', delta(dl) + ' s'), ` sur ${J ? 'ton record' : 'ta meilleure trace'}`]; if (J) return ['Consigne tenue. Ton temps du jour est posé.']; return d.best != null ? [h('b', delta(d.time - d.best) + ' s'), ' de ton record'] : ['Première trace. Elle partira avec toi au prochain tour.']; }
      if (d.reason !== 'ghost' || !N) return []; if (N.gap > 0 && N.gap < 1.5) return [h('b.pres', `À ${dec(N.gap)} s près !`), ` C’était l’écart à ${N.ring} m ${ici}.`]; return N.gap <= 0 ? [h('b.pres', 'Tu étais devant !'), ` ${dec(-N.gap)} s d’avance à ${N.ring} m ${ici}.`] : [h('b', delta(N.gap) + ' s'), ` de retard à ${N.ring} m ${ici}`];
    }
    const gros = won && !J ? act(d.last ? 'Clore le chapitre' : S.mode === 'endless' ? 'Tour suivant' : 'Continuer', next, { 'data-first': true, class: 'gros-b', touche: 'Espace', pad: 0 }) : act('Recommencer', retry, { 'data-first': true, class: 'gros-b', touche: 'Entrée', pad: 0 });
    const el = h('section.ecran.resultat', { class: won ? 'gagne' : 'perdu' }, h('div.colonne',
      h('p.quoi', career ? `Chapitre ${ci + 1}, boucle ${li + 1}. ${L?.title ?? ''}` : J ? `Défi du ${dayName(J.key)}. ${J.consigne.title}` : S.mode === 'endless' ? `Boucle infinie, tour ${li + 1}` : ''),
      h('div.score', big, won && d.rank && h('div.rang', { 'aria-label': 'Rang ' + d.rank }, d.rank, !ui.calm && (d.rank === 'S' || d.record) && debris(h)), won && d.record && h('p.record', 'Record')),
      T > 0 && R.el, dN, d.goal && h('p.but', d.goal), !won && h('p.phrase', resultText(d)),
      won && career && h('div.cote-a', sceaux(d.sceaux, M?.type, { neufs: d.neufs }), troncons(d.troncons)), gains(ui, d), h('p.chiffres-r', chiffres.join('  ·  ')), won && after && h('p.radio', h('b', { class: after.who === 'Cible Zéro' ? 'cible' : '' }, after.who), after.text)),
      h('aside', N1 && h('div.suite', h('p', 'Ensuite'), h('h2', N1.title), h('p.suite-b', N1.brief), h('p.suite-l', `Départ : ${spawnName(d.nextSpawn) || d.nextSpawn}`), plan({ spawn: d.nextSpawn, mission: MISSIONS[ci]?.[li + 1], past: CHAPTERS[ci].loops.slice(0, li + 1).map(x => x.spawn), label: false })),
        h('div.actions', gros, won && !J && act(career ? 'Refaire cette boucle' : 'Repartir de zéro', retry, { touche: career ? 'Entrée' : null, pad: career ? 2 : null }), act(J ? 'Autres défis' : 'Quitter', () => J ? g?.startDaily?.() : g?.quit?.(), { 'data-retour': true }))));
    let raf = 0; const dur = ui.calm ? 0 : 600, top = Math.max(T, .01);
    return { el, wait: 250, back: () => g?.quit?.(), enter: again, keys: c => { if (c === 'Space' || c === 'PadStart') main(); else if (c === 'Enter' || c === 'PadX') again(); else if (c === 'KeyR' && S.mode !== 'endless') retry(); },
      after() {
        const t0 = performance.now(), step = () => { const k = dur ? Math.min(1, (performance.now() - t0) / dur) : 1, x = (1 - (1 - k) ** 2.2) * top; setN(Math.min(x, T)); R.poser(Math.min(x, T)); if (k < 1) raf = requestAnimationFrame(step); else { setN(T); el.classList.add('frappe'); dN.append(...verdict()); ui.nav.emit('open'); } }; step();
      }, off: () => cancelAnimationFrame(raf) };
  },

  dead(ui, d = {}) {
    const g = ui.ctx.game, retry = () => g?.retry?.(), t = d.time ?? ui.ctx.clock?.t ?? 0;
    return { el: h('section.ecran.mort', h('div.colonne', h('h1', cut(/ghost|fant|ecrase-trace/.test(d.reason ?? '') ? 'Tué par toi' : 'Tu tombes', '.12em', '56%')), h('p.phrase', resultText({ ...d, won: false, time: t })), h('p.note', `À ${time(t)} s de course.`), d.goal && h('p.but', d.goal), h('div.actions', act('Recommencer', retry, { 'data-first': true, class: 'gros-b', touche: 'Entrée', pad: 0 }), act('Quitter', () => g?.quit?.(), { 'data-retour': true })), gains(ui, d))),
      wait: 220, back: () => g?.quit?.(), enter: retry, keys: c => { if (c === 'Space' || c === 'PadStart' || c === 'PadX' || c === 'KeyR') retry(); } };
  },

  multi(ui, d = {}) {
    const g = ui.ctx.game, had = store.get('pseudo'), name = h('input.champ', { type: 'text', maxlength: 16, 'aria-label': 'Pseudo', autocomplete: 'off', spellcheck: 'false', placeholder: 'Agent', 'data-first': !had }), code = h('input.champ.code', { type: 'text', 'aria-label': 'Code du salon', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'characters', placeholder: '····' });
    name.value = had ?? ''; code.value = String(d.code ?? '').toUpperCase().slice(0, 4); const msg = h('p.avert', { role: 'status' }, d.why ?? ''), net = h('p.etat', 'Recherche d’une connexion…');
    let busy = false; const pseudo = () => { const v = name.value.trim().slice(0, 16) || 'Agent'; store.set('pseudo', v); return v; }; name.addEventListener('change', pseudo);
    async function run(f, wait) { if (busy) return; busy = true; el.classList.add('attend'); msg.textContent = wait; let r; try { r = await f(); } catch (e) { r = { ok: false, why: e?.message }; } busy = false; el.classList.remove('attend'); if (!el.isConnected) return; if (r?.ok === false) msg.textContent = r.why || 'Le salon n’a pas répondu. Réessaie.'; else { msg.textContent = ''; ui.show('lobby', { code: r?.code }); } }
    const enter = c => run(() => g?.multi?.join(c, pseudo()), `On frappe à la porte de ${c}…`), join = () => /^[A-Z]{4}$/.test(code.value) ? enter(code.value) : (msg.textContent = 'Un code de salon fait 4 lettres.', code.focus());
    // un message entier collé (« Rejoins-moi, code BRUM ») suffit : on garde les 4 dernières majuscules isolées ; quatre lettres tapées et on entre
    code.addEventListener('paste', e => { const t = e.clipboardData?.getData('text') ?? '', m = t.match(/\b[A-Z]{4}\b/g); if (!m) return; e.preventDefault(); code.value = m.at(-1); join(); });
    code.addEventListener('input', () => { const v = code.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4), full = v.length === 4 && code._v !== v; code.value = code._v = v; msg.textContent = ''; if (full) join(); });
    code.addEventListener('keydown', e => { if (e.key === 'Enter') join(); }); name.addEventListener('keydown', e => { if (e.key === 'Enter') { pseudo(); creer.focus(); } });
    const [dernier, quand] = (store.get('salon') ?? '').split(' '), recent = /^[A-Z]{4}$/.test(dernier) && Date.now() - quand < 36e5, creer = act('Créer un salon', () => run(() => g?.multi?.create(pseudo()), 'Ouverture du salon…'), { 'data-first': !!had });
    const el = h('section.ecran.multi', h('header', ui.backBtn(), h('h1', 'Multijoueur'), h('p', 'Même cible, même seconde. Bats tes amis, leurs fantômes et les tiens.')),
      h('div.portes', h('label.bloc', h('span', 'Ton pseudo'), name, h('p', 'Gardé pour la prochaine fois.')), h('div.bloc', h('h2', 'Ouvrir un salon'), h('p', 'Tu reçois un code de quatre lettres à donner à tes amis.'), creer), h('div.bloc', h('h2', 'Rejoindre'), h('p', 'Tape ou colle le code reçu.'), h('div.joint', code, act('Entrer', join)), recent && h('button.lien', { on: { click: () => enter(dernier) } }, `Revenir dans le salon ${dernier}`))), msg,
      h('ol.regles', ...[['5', 'manches, un nouveau départ à chaque fois'], ['1', 'cible pour tout le monde : le plus rapide marque le plus'], ['+1', 'fantôme par joueur et par manche : la carte se remplit de vos passés']].map(([a, t]) => h('li', h('b', a), h('span', t)))), net);
    ui.ctx.net?.available?.().then(r => { net.textContent = r?.transport === 'local' ? 'Hors ligne : seuls les onglets de ce navigateur peuvent se rejoindre.' : r?.transport ? 'Connexion prête.' : r?.why || 'Le multijoueur n’est pas disponible ici.'; }, () => { net.textContent = 'Le multijoueur n’est pas disponible ici.'; });
    return { el, back: ui.back };
  },

  lobby(ui, d = {}) {
    const g = ui.ctx.game, net = ui.ctx.net, list = h('ol.joueurs'), msg = h('p.avert', { role: 'status' }), codeEl = h('span.code-g'); let ready = false, last = '', shownCode = '';
    const P = () => net?.players?.length ? net.players : g?.state?.players ?? [], leave = () => { g?.multi?.leave?.(); ui.show('multi'); };
    const go = act('Prêt', () => { ready = !ready; g?.multi?.ready?.(ready); paint(true); }, { 'data-first': true, 'aria-pressed': 'false' }), start = act('Lancer la partie', () => { const r = g?.multi?.start?.(); if (typeof r === 'string' && r) msg.textContent = r; });
    const mot = h('span', 'Clique pour copier'), copier = h('button.copie', { 'aria-label': 'Copier le code du salon', on: { async click() { const ok = await copie(shownCode); mot.textContent = ok ? 'Copié. Envoie-le à tes amis.' : 'Copie refusée ici : dicte-le.'; copier.classList.remove('ok'); void copier.offsetWidth; copier.classList.toggle('ok', ok); } } }, codeEl, mot);
    function paint(force) {
      const L = P(), k = JSON.stringify(L.map(p => [p.id, p.name, p.color, p.ready, p.online, p.host])) + net?.code; if (k === last && !force) return; last = k;
      const c = String(net?.code || d.code || g?.state?.code || '····').slice(0, 4); if (c !== shownCode) { shownCode = c; codeEl.replaceChildren(cut(c, '.05em', '60%')); if (/^[A-Z]{4}$/.test(c)) store.set('salon', `${c} ${Date.now()}`); }
      const me = net?.me ?? L.find(p => p.me); if (me) ready = !!me.ready; go.firstChild.textContent = ready ? 'Plus prêt' : 'Je suis prêt'; go.setAttribute('aria-pressed', String(ready));
      const host = net?.isHost ?? true, n = L.filter(p => p.online !== false), prets = n.filter(p => p.ready).length, tous = n.length > 1 && prets === n.length; start.hidden = !host; start.disabled = n.length < 2; start.classList.toggle('pulse', tous);
      list.replaceChildren(...L.map(p => h('li', { class: (p.ready ? 'pret' : '') + (p.online === false ? ' absent' : '') + (vus.has(p.id) ? '' : ' neuf') }, h('i', { style: { background: color(p.color) } }), h('b', String(p.name ?? '').slice(0, 24)), h('small', [p.host && 'hôte', p.me && 'toi'].filter(Boolean).join(', ')), h('span', p.online === false ? 'déconnecté' : p.ready ? 'prêt' : 'se prépare'))), ...Array.from({ length: Math.max(0, 4 - L.length) }, (_, i) => h('li.vide', h('i'), !i && L.length < 2 ? 'En attente d’un ami : donne-lui le code' : 'Place libre'))); for (const p of L) vus.add(p.id);
      msg.textContent = n.length < 2 ? 'Il faut être deux pour lancer.' : host ? tous ? 'Tout le monde est prêt.' : `${prets} prêt${prets > 1 ? 's' : ''} sur ${n.length}. Tu peux lancer quand tu veux.` : tous ? 'Tout le monde est prêt. L’hôte lance la partie.' : 'L’hôte lance la partie.';
    }
    const vus = new Set(); paint(); const iv = setInterval(paint, 400);
    return { el: h('section.ecran.salon', h('header', ui.backBtn(leave, 'Quitter le salon'), h('h1', 'Salon')), h('div.salon-c', h('div', h('p.gros', 'Code à donner à tes amis'), copier, h('p.note', 'Cinq manches. Vos fantômes restent d’une manche à l’autre.')), h('div', list, h('div.actions', go, start), msg))), back: leave, off: () => clearInterval(iv) };
  },

  podium(ui, d = {}) {
    const g = ui.ctx.game, net = ui.ctx.net, L = (d.ranking ?? net?.ranking?.() ?? [...(g?.state?.players ?? [])].sort((a, b) => (b.score || 0) - (a.score || 0))).slice(0, 8), top = Math.max(1, ...L.map(p => p.score || 0)), nom = p => String(p?.name ?? '').slice(0, 16);
    const msg = h('p.avert', { role: 'status' }), host = () => net?.isHost ?? true, leave = () => { g?.multi?.leave?.(); g?.quit?.(); }; let ready = false;
    const again = act('', () => { if (host()) { const r = g?.multi?.start?.(); if (typeof r === 'string' && r) msg.textContent = r; } else { ready = !ready; g?.multi?.ready?.(ready); peint(); } }, { 'data-first': true });
    const marche = (p, i) => p && h('li', { class: 'm' + (i + 1), style: { '--c': color(p.color, '#e9e4da'), '--v': (.34 + .66 * (p.score || 0) / top).toFixed(3) } }, h('div.qui-p', h('b', nom(p)), h('small', [p.wins ? `${p.wins} manche${p.wins > 1 ? 's' : ''}` : '', p.kills ? `${p.kills} trace${p.kills > 1 ? 's' : ''} abattue${p.kills > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ') || 'toujours debout')), h('div.colonne-p', h('b', String(i + 1)), h('span', `${p.score ?? 0} pts`)), !i && !ui.calm && debris(h, 18, '.or'));
    const prets = h('ul.prets');
    function peint() {
      const N = (net?.players ?? []).filter(p => p.online !== false), H = host(), autres = N.filter(p => !p.host), n = autres.filter(p => p.ready).length, me = N.find(p => p.me); if (me && !H) ready = !!me.ready;
      again.firstChild.textContent = H ? 'Revanche' : ready ? 'Attendre encore' : 'Prêt pour la revanche'; if (H) { again.disabled = N.length < 2; again.classList.toggle('pulse', autres.length > 0 && n === autres.length); }
      prets.replaceChildren(...autres.filter(p => p.ready).map(p => h('li', { style: { '--c': color(p.color) } }, `${nom(p)} veut sa revanche`))); if (!msg.dataset.fixe) msg.textContent = H ? N.length < 2 ? 'Tes amis sont partis.' : 'Un clic, et tout le monde repart.' : 'L’hôte relance la partie.';
    }
    peint(); const iv = setInterval(peint, 400);
    return { el: h('section.ecran.podium', h('div.podium-g', h('p', 'Il ne reste qu’un passé'), h('h1', cut(nom(L[0]), '.08em', '58%')), h('p.gros', L[1] ? L[0].score === L[1].score ? `À égalité de points avec ${nom(L[1])}.` : `${(L[0].score || 0) - (L[1].score || 0)} points devant ${nom(L[1])}.` : 'Seul en piste.'), h('div.actions', again, act('Quitter', leave, { 'data-retour': true })), msg, prets),
      h('div.podium-d', h('ol.marches', marche(L[1], 1), marche(L[0], 0), marche(L[2], 2)), L.length > 3 && h('ol.suite-p', L.slice(3).map((p, i) => h('li', { style: { '--c': color(p.color) } }, h('b', String(i + 4)), h('span', nom(p)), h('em', `${p.score ?? 0} pts`)))))), back: leave, wait: 900, off: () => clearInterval(iv) };
  },

  credits(ui, d = {}) {
    const back = d.back ?? ui.back, item = (t, x) => h('div', h('dt', t), h('dd', x));
    return { el: h('section.ecran.credits', h('header', ui.backBtn(back), h('h1', 'Crédits')), h('div.defile', logo(),
      h('dl', item('Idée originale', 'Erwann Laplante'), item('Code, décors, sons, histoire', 'Écrits avec Claude, d’Anthropic')),
      h('h2', 'Logiciels'), h('dl', item('three.js', 'Licence MIT, © les auteurs de three.js'), item('three-mesh-bvh', 'Licence MIT, © Garrett Johnson'), item('N8AO', 'CC0 1.0, N8python'), item('ws', 'Licence MIT, © Einar Otto Stangvik et contributeurs')),
      h('h2', 'Matières, lumières, sons'), h('dl', item('Textures et ciels', 'Images du domaine public (CC0 1.0), retouchées pour le jeu'), item('Sons', 'Synthèse originale et sons de Kenney (kenney.nl), CC0 1.0')),
      h('h2', 'Caractères'), h('dl', item('Hier Texte et Hier Affiche', 'Dessinés pour le jeu à partir d’Inter, © 2016 The Inter Project Authors. SIL Open Font License 1.1, texte complet dans assets/fonts/OFL.txt')),
      h('p', h('a', { href: 'LICENCES.txt', target: '_blank', rel: 'noopener' }, 'Licences complètes'), ' · ', h('a', { href: 'confidentialite.html', target: '_blank', rel: 'noopener' }, 'Confidentialité')),
      h('p.gros', 'Aucun fantôme n’a été maltraité par quelqu’un d’autre que toi.'))), back };
  },
};
