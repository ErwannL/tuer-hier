// Écrans hors réglages. Chaque fabrique rend { el, back?, keys?, after?, off? }.
import { h, cut, time, delta, pct, color, dec, store } from './dom.js';
import { logo } from './logo.js';
import { plan, spawnName, spawnDist } from './plan.js';
import { keyName } from './keys.js';
import { playLines } from './lines.js';
import { chapterIndex } from './hud.js';
import { DEFAULT_KEYS } from '../player/input.js';
import { CHAPTERS, ENDINGS, LORE, resultText, rankNote } from '../story/story.js';
import { ERAS } from '../world/layout.js';

const btn = (t, fn, p = {}) => h('button.choix-m', { ...p, on: { click: fn } }, h('span.mot', cut(t, '.05em', '60%')), p.sub && h('small', p.sub));
const act = (t, fn, p = {}) => h('button.agir', { ...p, on: { click: fn } }, t, p.touche && h('kbd', p.touche));
const fact = (k, v, c = '') => h('div' + c, h('dt', k), h('dd', v));
const loopOf = (c, l) => CHAPTERS[c]?.loops[l];
const save = ui => ui.ctx.game?.save ?? {};
const saved = (ui, c, l) => save(ui).chapters?.[c]?.loops?.[l] ?? null;
export function progress(ui) { const u = save(ui).unlocked ?? [0, 0]; return [Math.min(u[0] ?? 0, 4), Math.min(u[1] ?? 0, 3)]; }
const started = ui => { const [c, l] = progress(ui); return c + l > 0 || !!saved(ui, 0, 0)?.time; };
/** Décalage des titres : la fêlure se referme à mesure qu'on remonte vers le neuf. */
const fault = era => (.012 + (ERAS[era]?.decay ?? 0) * .07).toFixed(3) + 'em';
/** Ni souris ni clavier. Certains téléphones à stylet annoncent un pointeur fin : le navigateur dit alors « mobile ». */
export const touch = () => matchMedia('(pointer: coarse)').matches && (!matchMedia('(any-pointer: fine)').matches || !!navigator.userAgentData?.mobile);
/** Le site Kalyos : même machine que le jeu, sur le port normal. Calculé : aucune adresse complète dans le code (tools/controle.mjs). */
const KALYOS = Object.assign(new URL('/', location.href), { port: '' }).href, kalyos = (p = {}) => h('a.agir', { ...p, href: KALYOS }, 'Retour à Kalyos');
const touchNote = () => touch() && h('p.note-tactile', 'Clavier et souris ou manette nécessaires. Ouvre le jeu sur un ordinateur pour jouer. ', h('a', { href: KALYOS }, 'Retour à Kalyos'));
/** Le navigateur dessine sans la carte graphique : le jeu démarre, mais il est injouable. Mieux vaut dire pourquoi. */
const slowNote = ui => ui.ctx.sansCarte && h('p.note-tactile', 'Ton navigateur n’utilise pas ta carte graphique : le jeu sera très lent. Ferme toutes ses fenêtres, puis rouvre-le. Si ça continue, active l’accélération matérielle dans ses réglages.');

export const screens = {
  loading(ui) {
    const n = h('b', '0'), t = h('p', 'Ouverture des archives'), bar = h('i');
    let haut = 0; ui.setLoading = (p, txt) => { p = haut = Math.max(haut, p); n.textContent = Math.round(p * 100); bar.style.transform = `scaleX(${p})`; if (txt) t.textContent = txt; };
    return { el: h('section.ecran.charge', logo(), h('div.charge-bas', h('p.pc', n, ' %'), t, h('div.barre', bar))) };
  },

  /** Appareil tactile : prévient avant de télécharger les 33 Mo du jeu. */
  porte(ui, d) {
    return { el: h('section.ecran.charge.porte', logo(), h('div.charge-bas', h('p.phrase', 'Ce jeu se joue sur ordinateur, au clavier et à la souris, ou à la manette.'),
      h('p', 'Ouvre cette page sur ton ordinateur. Ici, tu peux visiter les menus, mais il n’y a pas de commandes tactiles, et le jeu pèse 33 Mo.'),
      h('div.actions', kalyos({ 'data-first': true }), act('Continuer quand même', d.then)))) };
  },

  /** Écran sans suite : le jeu ne peut pas démarrer ou continuer. */
  panne(ui, d) {
    return { el: h('section.ecran.charge.porte', logo(), h('div.charge-bas', { role: 'alert' }, h('p.phrase', d.titre), h('p', d.texte), d.detail && h('p.meta', d.detail),
      h('div.actions', act('Recharger la page', () => location.reload(), { 'data-first': true }), kalyos()))) };
  },

  alerte(ui, d) {
    const go = f => () => { store.set('alerte', '1'); ui.apply(ui.calm ? { flashes: f, shake: .3 } : { flashes: f }); d.then(); };
    return { el: h('section.ecran.alerte', h('div.feuille', h('h1', 'Avant de commencer'),
      h('p.gros', 'Ce jeu contient des éclairs, des flashes et des images très contrastées. Ils peuvent provoquer des crises chez les personnes photosensibles.'),
      h('p', 'La version douce les remplace par des fondus. Tu pourras changer d’avis dans les réglages. Si tu te sens mal, arrête de jouer et consulte un médecin.'),
      h('div.actions', act('Version douce', go(false), { 'data-first': ui.calm }), act('Garder les flashes', go(true), { 'data-first': !ui.calm })))) };
  },

  title(ui) {
    const g = ui.ctx.game, [c, l] = progress(ui), on = started(ui), done = !!save(ui).ending;
    return { el: h('section.ecran.titre', h('div.colonne', logo(), h('nav.menu', { 'aria-label': 'Menu principal' },
      btn(on ? 'Continuer' : 'Commencer', () => g?.startCareer?.(c, l), { 'data-first': true, sub: done && c === 4 && l === 3 ? 'Il reste d’autres fins' : on ? `Chapitre ${c + 1}, boucle ${l + 1} : ${loopOf(c, l).title}` : 'La cible est toujours la même' }),
      btn('Carrière', () => ui.show('career')), btn('Boucle infinie', () => ui.show('endless')), btn('Multijoueur', () => ui.show('multi')), btn('Réglages', () => ui.show('settings')), btn('Crédits', () => ui.show('credits')))), touchNote() || slowNote(ui)) };
  },

  career(ui) {
    const [uc, ul] = progress(ui), g = ui.ctx.game; let sel = uc; const cols = [];
    const seen = save(ui).seen ?? []; const lore = i => LORE.filter(x => x.chapter === i + 1);
    CHAPTERS.forEach((c, i) => {
      const open = i <= uc, E = ERAS[c.era];
      const loops = h('ol', c.loops.map((o, k) => { const ok = i < uc || (i === uc && k <= ul), s = saved(ui, i, k);
        return h('li', h('button.boucle', { disabled: !ok, 'data-first': i === uc && k === ul, on: { click: () => g?.startCareer?.(i, k) } }, h('span', ok ? o.title : 'À venir'), h('small', ok ? spawnName(o.spawn) : ''), h('b', s?.time ? time(s.time) : ok ? 'à courir' : ''), h('em', s?.rank ?? ''))); }));
      const found = lore(i).filter(x => seen.includes(x.id));
      const col = h('article.epoque', { style: { '--usure': E.decay }, class: open ? '' : 'ferme' },
        h('button.tete', { disabled: !open, 'aria-label': `Chapitre ${i + 1}`, on: { click: () => select(i), focus: () => select(i) } }, cut(E.name.split(',')[0], fault(c.era), '58%'), h('small', E.name.split(',')[1])),
        h('div.corps-e', h('h2', c.title), h('p', c.synopsis), loops, open && plan({ spawn: c.loops[i === uc ? ul : 3].spawn, past: c.loops.slice(0, i === uc ? ul : 3).map(o => o.spawn), view: '-300 -205 600 425' }), h('p.trouve', found.length ? found.map(x => h('button.lien', { on: { click: () => ui.show('lore', { item: x }) } }, x.title)) : 'Aucun enregistrement trouvé ici.')),
        h('p.verrou', open ? c.title : `Termine le chapitre ${i}`));
      cols.push(col);
    });
    function select(i) { if (i > uc) return; sel = i; cols.forEach((c, k) => c.classList.toggle('ouvert', k === i)); }
    select(sel);
    return { el: h('section.ecran.carriere', h('header', ui.backBtn(), h('h1', 'Carrière'), h('p', 'Chaque chapitre remonte plus loin.')), h('div.frise', [...cols].reverse()), h('footer.axe', h('span', 'Un an plus tôt'), h('i'), h('span', 'La nuit de l’explosion'))), back: ui.back };
  },

  lore(ui, { item }) {
    const back = () => ui.show('career');
    return { el: h('section.ecran.alerte', h('article.feuille.doc', h('p.cote', item.kind), h('h1', item.title), h('p.meta', `${item.who}, ${item.date}`), h('p.gros', item.text), h('div.actions', act('Ranger', back, { 'data-first': true, 'data-retour': true })))), back };
  },

  endless(ui) {
    const best = save(ui).endless ?? {}, uc = progress(ui)[0];
    return { el: h('section.ecran.infini', h('header', ui.backBtn(), h('h1', 'Boucle infinie'), h('p', 'Une époque, des points d’insertion au hasard, toutes tes traces. Tu continues tant que tu te bats.')),
      h('nav.menu', { 'aria-label': 'Époques' }, CHAPTERS.map((c, i) => btn(ERAS[c.era].label, () => ui.ctx.game?.startEndless?.(c.era), { disabled: i > uc, 'data-first': i === 0, sub: i > uc ? `Termine le chapitre ${i}` : best[c.era] != null ? `Record : ${typeof best[c.era] === 'object' ? (best[c.era].loops ?? best[c.era].best ?? '—') : best[c.era]} boucles` : 'Pas encore couru' })))), back: ui.back };
  },

  briefing(ui, d = {}) {
    const S = ui.ctx.game?.state ?? {}, ci = d.chapter != null ? chapterIndex(d.chapter) : chapterIndex(S.chapter), li = d.loop ?? S.loop ?? 0, C = CHAPTERS[ci], L = C?.loops[li] ?? {}, career = (S.mode ?? 'career') === 'career';
    const spawn = d.spawn ?? S.spawn ?? L.spawn, era = d.era ?? S.era ?? C?.era, E = ERAS[era] ?? {}, beat = d.timeToBeat ?? S.timeToBeat, n = S.ghosts?.length ?? 0;
    const go = () => d.onStart ? d.onStart() : ui.ctx.game?.begin ? ui.ctx.game.begin() : ui.hide(), back = d.onBack ?? (() => ui.ctx.game?.quit?.());
    return { el: h('section.ecran.ordre', h('article.feuille', 
      h('div.haut', h('p.cote', `Institut Lété, ordre n° ${String(ci * 4 + li + 1).padStart(2, '0')}`), h('p.cote', career ? `Chapitre ${ci + 1}, boucle ${li + 1} sur ${C?.loops.length ?? 4}` : `Boucle ${li + 1}`)),
      h('h1', cut(career ? L.title ?? '' : E.label ?? '', fault(era), '60%')), h('p.gros', d.brief ?? (career ? L.brief : 'Même cible. Sois plus rapide que toutes tes traces.')),
      h('div.deux', plan({ spawn, past: career ? C.loops.slice(0, li).map(x => x.spawn) : [] }), h('dl', fact('Date', E.name ?? ''), fact('Insertion', spawnName(spawn)), fact('Distance', spawnDist(spawn) + ' m'), fact('À battre', beat != null ? time(beat) + ' s' : 'aucun temps'), fact('Traces', n ? `${n} devant toi` : 'aucune'))),
      h('div.actions', act('Partir', go, { 'data-first': true, touche: 'Espace' }), act('Renoncer', back, { 'data-retour': true })))), back, keys: c => { if (c === 'Space' || c === 'PadStart') go(); } };
  },

  pause(ui) {
    const g = ui.ctx.game, S = g?.state ?? {}, L = S.mode === 'career' ? loopOf(chapterIndex(S.chapter), S.loop ?? 0) : null, resume = () => g?.resume?.(), multi = S.mode === 'multi';
    return { el: h('section.ecran.pause', h('div.colonne', h('p.fige', cut(time(ui.ctx.clock?.t ?? 0), '.09em', '55%')), h('nav.menu', { 'aria-label': 'Pause' },
      btn('Reprendre', resume, { 'data-first': true }), !multi && btn('Recommencer', () => g?.retry?.()), btn('Réglages', () => ui.show('settings', { back: () => ui.show('pause') })), btn('Quitter', () => multi ? g?.multi?.leave?.() ?? g?.quit?.() : g?.quit?.(), { sub: multi ? 'Tu quittes aussi le salon' : 'La boucle en cours sera perdue' })), L && h('p.rappel', L.brief)), touchNote()), back: resume, keys: c => { if (c === 'PadStart' || c === 'KeyP') resume(); } };
  },

  result(ui, d = {}) {
    const g = ui.ctx.game, S = g?.state ?? {}, ci = chapterIndex(S.chapter), li = S.loop ?? 0, career = S.mode === 'career', L = career ? loopOf(ci, li) : null, won = !!d.won;
    const beat = d.timeToBeat, dl = d.delta ?? (beat != null && d.time != null ? d.time - beat : null), top = Math.max(d.time || 0, beat || 0, 1);
    const num = h('span.coupe', h('i'), h('i', { 'aria-hidden': 'true' })), big = h('p.temps', { class: won ? 'gagne' : 'perdu' }, num), dN = h('p.delta'), me = h('i.moi'), gh = h('i.lui');
    const setN = t => { const x = time(t); num.children[0].textContent = num.children[1].textContent = x; };
    const next = () => g?.next?.(), retry = () => g?.retry?.(), after = L?.after?.[0], label = S.ghosts?.find?.(x => Math.abs(x.time - beat) < .02)?.label ?? 'Ta trace';
    const facts = h('dl', fact('Précision', d.accuracy != null ? pct(d.accuracy) : '—'), fact('Stabilité', pct(d.stability ?? S.stability ?? 1)), fact('Traces abattues', String(d.ghostKills ?? 0), d.ghostKills ? '.glace' : ''), fact('Coup final', d.headshot ? 'tête' : /lame|blade/.test(d.reason ?? '') ? 'lame' : won ? 'corps' : '—'));
    const el = h('section.ecran.resultat', { class: won ? 'gagne' : 'perdu' }, h('div.colonne',
      h('p.quoi', career ? `Chapitre ${ci + 1}, boucle ${li + 1}. ${L?.title ?? ''}` : S.mode === 'endless' ? `Boucle infinie, tour ${li + 1}` : ''),
      h('div.score', big, won && d.rank && h('div.rang', { 'aria-label': 'Rang ' + d.rank }, d.rank)),
      beat != null && h('div.course-r', h('div', h('span', 'Toi'), h('div.piste', me), h('b', won ? time(d.time) : '')), h('div', h('span', label), h('div.piste', gh), h('b', time(beat)))), dN,
      h('p.phrase', resultText(d)), won && d.rank && h('p.note', rankNote(d.rank)), facts, won && after && h('p.radio', h('b', { class: after.who === 'Cible Zéro' ? 'cible' : '' }, after.who), after.text)),
      h('aside', won && d.nextSpawn && h('div.suite', h('p', 'Prochaine insertion'), h('h2', spawnName(d.nextSpawn) || d.nextSpawn), plan({ spawn: d.nextSpawn, past: career ? CHAPTERS[ci].loops.slice(0, li + 1).map(x => x.spawn) : [], label: false })),
        h('div.actions', won ? act(d.last ? 'Clore le chapitre' : 'Continuer', next, { 'data-first': true, touche: 'Espace' }) : act('Recommencer', retry, { 'data-first': true, touche: 'Espace' }), won && act('Refaire cette boucle', retry), act('Quitter', () => g?.quit?.(), { 'data-retour': true }))));
    let raf = 0; const T = d.time ?? 0, dur = ui.calm ? 0 : 1100;
    return { el, wait: 650, back: () => g?.quit?.(), keys: c => { if (c === 'Space' || c === 'PadStart') (won ? next : retry)(); else if (c === 'KeyR') retry(); },
      after() {
        const t0 = performance.now(); let hit = false;
        const step = () => { // les deux barres courent à la même vitesse : la plus courte s'arrête la première
          const k = dur ? Math.min(1, (performance.now() - t0) / dur) : 1, e = 1 - (1 - k) ** 2.2, x = e * top; setN(Math.min(x, T)); me.style.transform = `scaleX(${Math.min(x, T) / top})`; if (beat != null) gh.style.transform = `scaleX(${Math.min(x, beat) / top})`;
          if (!hit && x >= Math.min(T, top) - 1e-3) { hit = true; setN(T); el.classList.add('frappe'); if (dl != null && (won || dl > .005)) dN.append(h('b', delta(dl) + ' s'), h('span', dl < 0 ? ' sur ta meilleure trace' : ' de retard')); else if (won) dN.append(h('span', 'Première trace. Elle partira avec toi au prochain tour.')); ui.nav.emit('open'); }
          if (k < 1) raf = requestAnimationFrame(step);
        }; step();
      }, off: () => cancelAnimationFrame(raf) };
  },

  dead(ui, d = {}) {
    const g = ui.ctx.game, retry = () => g?.retry?.(), t = d.time ?? ui.ctx.clock?.t ?? 0;
    return { el: h('section.ecran.mort', h('div.colonne', h('h1', cut(/ghost|fant/.test(d.reason ?? '') ? 'Tué par toi' : 'Tu tombes', '.12em', '56%')), h('p.phrase', resultText({ ...d, won: false, time: t })), h('p.note', `À ${time(t)} s de course.`), h('div.actions', act('Recommencer', retry, { 'data-first': true, touche: keyName(ui.ctx.settings?.keys?.reload ?? DEFAULT_KEYS.reload) }), act('Quitter', () => g?.quit?.(), { 'data-retour': true })))),
      wait: 350, back: () => g?.quit?.(), keys: c => { if (c === 'Space' || c === 'PadStart' || c === 'KeyR') retry(); } };
  },

  multi(ui, d = {}) {
    const g = ui.ctx.game, name = h('input.champ', { type: 'text', maxlength: 16, 'aria-label': 'Pseudo', autocomplete: 'off', spellcheck: 'false', 'data-first': true }), code = h('input.champ.code', { type: 'text', maxlength: 4, 'aria-label': 'Code du salon', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'characters', placeholder: '····' });
    name.value = store.get('pseudo') ?? ''; code.value = String(d.code ?? '').toUpperCase().slice(0, 4); const msg = h('p.avert', { role: 'status' }, d.why ?? ''), net = h('p.etat', 'Recherche d’une connexion…');
    let busy = false; const pseudo = () => { const v = name.value.trim().slice(0, 16) || 'Agent'; store.set('pseudo', v); return v; };
    async function run(f, wait) { if (busy) return; busy = true; msg.textContent = wait; let r; try { r = await f(); } catch (e) { r = { ok: false, why: e?.message }; } busy = false; if (!el.isConnected) return; if (r?.ok === false) msg.textContent = r.why || 'Le salon n’a pas répondu. Réessaie.'; else { msg.textContent = ''; ui.show('lobby', { code: r?.code }); } }
    const join = () => /^[A-Z]{4}$/.test(code.value) ? run(() => g?.multi?.join(code.value, pseudo()), 'On frappe à la porte…') : (msg.textContent = 'Un code de salon fait 4 lettres.', code.focus());
    code.addEventListener('input', () => { code.value = code.value.toUpperCase().replace(/[^A-Z]/g, ''); }); code.addEventListener('keydown', e => { if (e.key === 'Enter') join(); });
    const el = h('section.ecran.multi', h('header', ui.backBtn(), h('h1', 'Multijoueur'), h('p', 'Même cible, même seconde. Bats tes amis, leurs fantômes et les tiens.')),
      h('div.portes', h('label.bloc', h('span', 'Ton pseudo'), name), h('div.bloc', h('h2', 'Ouvrir un salon'), h('p', 'Tu reçois un code de quatre lettres à donner à tes amis.'), act('Créer', () => run(() => g?.multi?.create(pseudo()), 'Ouverture du salon…'))), h('div.bloc', h('h2', 'Rejoindre'), h('div.joint', code, act('Entrer', join)))), msg, net);
    ui.ctx.net?.available?.().then(r => { net.textContent = r?.transport === 'local' ? 'Hors ligne : seuls les onglets de ce navigateur peuvent se rejoindre.' : r?.transport ? 'Connexion prête.' : r?.why || 'Le multijoueur n’est pas disponible ici.'; }, () => { net.textContent = 'Le multijoueur n’est pas disponible ici.'; });
    return { el, back: ui.back };
  },

  lobby(ui, d = {}) {
    const g = ui.ctx.game, net = ui.ctx.net, list = h('ol.joueurs'), msg = h('p.avert', { role: 'status' }), codeEl = h('p.code-g'); let ready = false, last = '', shownCode = '';
    const P = () => net?.players?.length ? net.players : g?.state?.players ?? [], leave = () => { g?.multi?.leave?.(); ui.show('multi'); };
    const go = act('Prêt', () => { ready = !ready; g?.multi?.ready?.(ready); paint(true); }, { 'data-first': true, 'aria-pressed': 'false' }), start = act('Lancer', () => { const r = g?.multi?.start?.(); if (typeof r === 'string' && r) msg.textContent = r; });
    const copy = h('button.lien', { on: { async click() { try { await navigator.clipboard.writeText(shownCode); copy.textContent = 'Code copié'; } catch { copy.textContent = 'Copie refusée : dicte-le'; } } } }, 'Copier le code');
    function paint(force) {
      const L = P(), k = JSON.stringify(L.map(p => [p.id, p.name, p.color, p.ready, p.online, p.host])) + net?.code; if (k === last && !force) return; last = k;
      const c = String(net?.code || d.code || g?.state?.code || '····').slice(0, 4); if (c !== shownCode) { shownCode = c; codeEl.replaceChildren(cut(c, '.05em', '60%')); }
      const me = net?.me ?? L.find(p => p.me); if (me) ready = !!me.ready; go.firstChild.textContent = ready ? 'Plus prêt' : 'Prêt'; go.setAttribute('aria-pressed', String(ready));
      const host = net?.isHost ?? true, n = L.filter(p => p.online !== false); start.hidden = !host; start.disabled = n.length < 2;
      list.replaceChildren(...L.map(p => h('li', { class: (p.ready ? 'pret' : '') + (p.online === false ? ' absent' : '') }, h('i', { style: { background: color(p.color) } }), h('b', String(p.name ?? '').slice(0, 24)), h('span', p.online === false ? 'déconnecté' : p.ready ? 'prêt' : 'se prépare'), h('small', [p.host && 'hôte', p.me && 'toi'].filter(Boolean).join(', ')))), ...(L.length < 2 ? [h('li.vide', 'En attente d’un ami. Le salon s’ouvre à deux.')] : []));
      msg.textContent = host ? '' : 'L’hôte lance la partie.';
    }
    paint(); const iv = setInterval(paint, 400);
    return { el: h('section.ecran.salon', h('header', ui.backBtn(leave, 'Quitter le salon'), h('h1', 'Salon')), h('div.salon-c', h('div', h('p', 'Code à donner'), codeEl, copy), h('div', list, h('div.actions', go, start), msg))), back: leave, off: () => clearInterval(iv) };
  },

  podium(ui, d = {}) {
    const g = ui.ctx.game, net = ui.ctx.net, L = (d.ranking ?? net?.ranking?.() ?? [...(g?.state?.players ?? [])].sort((a, b) => (b.score || 0) - (a.score || 0))).slice(0, 8), top = Math.max(1, ...L.map(p => p.score || 0));
    const again = () => { const r = g?.multi?.start?.(); if (typeof r === 'string' && r) msg.textContent = r; }, msg = h('p.avert', { role: 'status' }), host = net?.isHost ?? true, leave = () => { g?.multi?.leave?.(); g?.quit?.(); };
    return { el: h('section.ecran.podium', h('header', h('p', 'Il ne reste qu’un passé'), h('h1', cut(String(L[0]?.name ?? '').slice(0, 16), '.08em', '58%'))), h('ol', L.map((p, i) => h('li', { style: { '--v': (p.score || 0) / top, '--c': color(p.color, '#e9e4da'), '--i': i } }, h('b', String(i + 1)), h('span', String(p.name ?? '').slice(0, 24)), h('div.piste', h('i')), h('em', `${p.score ?? 0} pts`)))),
      h('div.actions', host && act('Revanche', again, { 'data-first': true }), act('Quitter', leave, { 'data-retour': true, 'data-first': !host })), msg), back: leave };
  },

  ending(ui, d = {}) {
    const k = String(d.id ?? d.ending ?? save(ui).ending ?? 'tirer'), id = /stab|cach|hidden|secret/.test(k) ? 'stable' : /pos|lay|drop|spare|refus/.test(k) ? 'poser' : 'tirer', E = ENDINGS[id], g = ui.ctx.game, ctl = {}, host = h('div.paroles'), S = save(ui);
    const times = (S.chapters ?? []).flatMap(c => c?.loops ?? []).filter(x => x?.time), sum = times.reduce((a, x) => a + x.time, 0);
    const fin = h('div.fin', { hidden: true }, h('h1', cut(E.title, id === 'stable' ? '0em' : id === 'poser' ? '.04em' : '.14em', '58%')), h('p.gros', E.epitaph), h('dl', times.length ? fact('Temps cumulé', time(sum) + ' s') : null, times.length ? fact('Boucles', String(times.length)) : null, fact('Fin', `${['tirer', 'poser', 'stable'].indexOf(id) + 1} sur 3`)), h('div.actions', act('Crédits', () => ui.show('credits', { back: () => g?.quit?.() ?? ui.show('title') })), act('Écran titre', () => g?.quit ? g.quit() : ui.show('title'))));
    let over = false; const end = () => { over = true; host.hidden = true; fin.hidden = false; ui.nav.focus(fin.querySelector('button'), true); };
    const el = h('section.ecran.epilogue', { class: id }, host, fin, h('p.aide', 'Espace : suite. Échap : passer.'));
    if (d.skip) queueMicrotask(end); else playLines(host, E.lines, ctl).then(end);
    el.addEventListener('click', e => { if (!over && !e.target.closest('button')) ctl.next(); });
    return { el, back: () => over ? null : ctl.skip(), keys: c => { if (!over && /Space|Enter|PadA|PadStart/.test(c)) ctl.next(); } };
  },

  credits(ui, d = {}) {
    const back = d.back ?? ui.back, item = (t, x) => h('div', h('dt', t), h('dd', x));
    return { el: h('section.ecran.credits', h('header', ui.backBtn(back), h('h1', 'Crédits')), h('div.defile', logo(),
      h('dl', item('Idée originale', 'L’auteur du projet'), item('Code, décors, sons, histoire', 'Écrits avec Claude, d’Anthropic')),
      h('h2', 'Logiciels'), h('dl', item('three.js', 'Licence MIT, © les auteurs de three.js'), item('three-mesh-bvh', 'Licence MIT, © Garrett Johnson'), item('N8AO', 'CC0 1.0, N8python'), item('ws', 'Licence MIT, © Einar Otto Stangvik et contributeurs')),
      h('h2', 'Matières, lumières, sons'), h('dl', item('Textures et ciels', 'Images du domaine public (CC0 1.0), retouchées pour le jeu'), item('Sons', 'Synthèse originale et sons de Kenney (kenney.nl), CC0 1.0')),
      h('h2', 'Caractères'), h('dl', item('Hier Texte et Hier Affiche', 'Dessinés pour le jeu à partir d’Inter, © 2016 The Inter Project Authors. SIL Open Font License 1.1, texte complet dans assets/fonts/OFL.txt')),
      h('p', h('a', { href: 'LICENCES.txt', target: '_blank', rel: 'noopener' }, 'Licences complètes'), ' · ', h('a', { href: 'confidentialite.html', target: '_blank', rel: 'noopener' }, 'Confidentialité')),
      h('p.gros', 'Aucun fantôme n’a été maltraité par quelqu’un d’autre que toi.'))), back };
  },
};
