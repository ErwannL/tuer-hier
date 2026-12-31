// Réglages : liste continue par sections. Chaque ligne se règle à la souris, aux flèches ou à la manette (LB et RB changent de section).
import { h, dec } from './dom.js';
import { DEFAULT_KEYS, DEFAULT_PAD, ACTION_NAMES } from '../player/input.js';
import { DEFAULTS } from '../game/save.js';
import { firstPad, keyName, onLayout, padName } from './keys.js';
import { CROSS, legende } from './look.js'; import { RETICULES, ouvert } from '../game/medals.js';
import { enPlein, pleinPossible } from './souris.js'; import { ecran } from '../core/ecran.js';
const pc = v => Math.round(v * 100) + ' %';

export function settingsScreen(ui, data) {
  const { ctx, apply } = ui, get = k => ctx.settings?.[k] ?? DEFAULTS[k], paints = [];
  const row = (name, note, ...c) => h('div.regl', h('div', h('b', name), note && h('p', note)), h('div.ctl', ...c));
  /** Choix parmi quelques valeurs. put : que faire au lieu d'écrire le réglage. */
  function pick(name, note, k, opts, now = () => get(k), put = v => apply({ [k]: v })) {
    const bs = opts.map(([v, t, c]) => h('button', { title: c && t, 'aria-label': c && t, on: { click() { put(v); paint(); } } }, c ? h('i.pastille', { style: { background: c } }) : t));
    const paint = () => { const x = now(); bs.forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === x))); }; paint(); paints.push(paint); return row(name, note, h('div.choix', { role: 'group', 'aria-label': name }, bs));
  }
  const bool = (name, note, k, t = ['Oui', 'Non']) => pick(name, note, k, [[true, t[0]], [false, t[1]]]);
  function range(name, note, k, min, max, step, fmt) {
    const o = h('output'), i = h('input', { type: 'range', min, max, step, 'aria-label': name });
    const show = () => { i.style.setProperty('--v', (i.value - min) / (max - min)); o.textContent = fmt(+i.value); }, paint = () => { i.value = get(k); show(); }, put = () => { show(); apply({ [k]: +i.value }); }; paint(); paints.push(paint);
    i.addEventListener('input', put); i.addEventListener('ajuster', e => { e.preventDefault(); i.value = +i.value + e.detail * step * (max - min > 40 * step ? 5 : 1); put(); }); i.addEventListener('dblclick', () => { apply({ [k]: DEFAULTS[k] }); paint(); }); // double clic : valeur d'origine
    return row(name, note, i, o);
  }

  // ---------- touches et boutons ----------
  const keyRows = [], padRows = [], say = h('p.avert', { role: 'status' }), sayPad = h('p.avert', { role: 'status' });
  const codes = a => [].concat(ctx.settings?.keys?.[a] ?? DEFAULT_KEYS[a]), btns = a => { const p = ctx.settings?.padKeys?.[a]; return Number.isInteger(p) ? [p] : DEFAULT_PAD[a]; };
  const paintKeys = () => { for (const [a, b] of keyRows) if (!b.classList.contains('ecoute')) b.textContent = codes(a).slice(0, 2).map(keyName).join(' ou '); for (const [a, b] of padRows) if (!b.classList.contains('ecoute')) b.textContent = padName(btns(a)); };
  /** La touche prise à une autre action lui donne l'ancienne en échange : jamais deux actions sur la même touche, jamais d'action sans touche. */
  function assign(a, code) {
    const keys = { ...ctx.settings?.keys }, mine = codes(a), other = Object.keys(DEFAULT_KEYS).find(x => x !== a && codes(x).includes(code)); say.textContent = '';
    if (other) { const rest = codes(other).filter(c => c !== code), swap = rest.length ? rest : [mine.find(c => c !== code)]; keys[other] = swap; say.textContent = `${ACTION_NAMES[a]} prend ${keyName(code)}. ${ACTION_NAMES[other]} passe sur ${keyName(swap)}.`; }
    const given = new Set(other ? [].concat(keys[other]) : []); keys[a] = [code, ...mine.slice(1).filter(c => c !== code && !given.has(c))]; apply({ keys });
  }
  function assignPad(a, i) {
    if (i > 7 && i < 11) { sayPad.textContent = `${padName(i)} est réservé : sprint, pause et relance.`; return; } const padKeys = { ...ctx.settings?.padKeys }, mine = btns(a)[0], other = Object.keys(DEFAULT_PAD).find(x => x !== a && btns(x).includes(i)); sayPad.textContent = '';
    if (other) { padKeys[other] = mine; sayPad.textContent = `${ACTION_NAMES[a]} prend ${padName(i)}. ${ACTION_NAMES[other]} passe sur ${padName(mine)}.`; } padKeys[a] = i; apply({ padKeys });
  }
  function bind(a, pad) {
    const b = h('button.touche-c', { 'aria-label': `Changer ${pad ? 'le bouton' : 'la touche'} : ${ACTION_NAMES[a]}`, on: { click() {
      if (pad && !firstPad()) { sayPad.textContent = 'Appuie sur un bouton de ta manette pour la réveiller, puis recommence.'; return; }
      b.textContent = pad ? 'Bouton…' : 'Touche…'; b.classList.add('ecoute'); const fin = f => { b.classList.remove('ecoute'); f?.(); paintKeys(); };
      if (pad) ui.nav.capturePad(i => { ui.nav.capturePad(null); fin(i != null && (() => assignPad(a, i))); });
      else setTimeout(() => ui.nav.capture(code => { setTimeout(() => ui.nav.capture(null), 0); fin(code !== 'Escape' && (() => assign(a, code))); }), 30);
    } } }); (pad ? padRows : keyRows).push([a, b]); return h('div.regl.serre', h('b', ACTION_NAMES[a]), b);
  }

  // ---------- essai de manette : les deux sticks tels que le jeu les lit ----------
  const etat = h('p.pad-etat'), ronds = [0, 1].map(() => h('i')), jauges = ronds.map(r => h('div.stick', h('em'), r)); let raf = 0, wasPad;
  const lire = () => { raf = requestAnimationFrame(lire); const p = firstPad(), nom = p ? 'Manette branchée' : 'Aucune manette. Branche-la, puis appuie sur un bouton.'; if (nom !== wasPad) { wasPad = nom; etat.textContent = nom; paintKeys(); } if (!p) return; ronds.forEach((r, i) => { const x = p.axes[i * 2] || 0, y = p.axes[i * 2 + 1] || 0, dead = get(i ? 'padDeadR' : 'padDeadL'); r.style.transform = `translate(${(x * 26).toFixed(1)}px,${(y * 26).toFixed(1)}px)`; r.classList.toggle('mort', Math.hypot(x, y) < dead); jauges[i].style.setProperty('--z', dead); }); };
  const vibre = h('button.lien', { on: { click() { ctx.player?.input?.rumble?.(.9, .9, 350, true); } } }, 'Essayer');

  const wipe = h('button.lien', { on: { click() { if (wipe.dataset.sur) { ctx.game?.resetSave?.(); wipe.textContent = 'Carrière effacée'; wipe.disabled = true; } else { wipe.dataset.sur = 1; wipe.textContent = 'Confirmer : tout effacer'; } } } }, 'Effacer la carrière');
  const origine = h('button.lien', { on: { click() { const { quality, resolution, qualityFrom, autoQuality, showFps, lang, ...d } = DEFAULTS; apply({ ...d, keys: {}, padKeys: {} }); for (const f of paints) f(); paintKeys(); origine.textContent = 'C’est fait'; } } }, 'Tout remettre');
  // aperçu du réticule sur trois fonds : clair, sombre, brume
  const vue = h('div.apercu', { 'aria-hidden': 'true' }, ['sombre', 'brume', 'neige'].map(c => h('div.' + c, h('div.ret', { 'data-arme': 'carabine', style: { '--e': 8 } }, h('i.th'), h('i.td'), h('i.tb'), h('i.tg'), h('i.pt'), h('i.rond')))));
  const secs = [
    ['Image', [
      pick('Qualité', 'Baisse d’un cran si l’image saccade.', 'quality', [['low', 'Basse'], ['medium', 'Moyenne'], ['high', 'Haute'], ['ultra', 'Ultra']]),
      pleinPossible() && !ecran.mobile && pick('Plein écran', 'Échap ouvre la pause sans en sortir, sur Chrome et Edge.', '', [[true, 'Oui'], [false, 'Non']], enPlein, async v => { await ui.pleinEcran(v); for (const f of paints) f(); }),
      range('Champ de vision', 'Plus large, tu vois mieux les côtés. Plus étroit, la cible est plus grosse.', 'fov', 70, 120, 1, v => v + '°'),
      pick('Vue au volant', 'Se change aussi en roulant, avec la touche Vue.', 'vueVehicule', [['dedans', 'Conducteur'], ['poursuite', 'Poursuite']]),
      pick('Résolution', 'Auto suit ton écran. Au-dessus de sa taille, l’image est plus fine et bien plus lourde.', 'resolution', [['auto', 'Auto'], ['1080', '1080p'], ['1440', '1440p'], ['2160', '4K']]),
      bool('Flou de mouvement', null, 'motionBlur'), bool('Images par seconde', ecran.mobile ? null : 'Aussi avec F3.', 'showFps')]],
    ecran.mobile && ['Téléphone', [
      range('Vitesse du regard', 'Glisse le pouce droit pour tourner la tête.', 'sensTact', .2, 3, .05, v => '× ' + dec(v)), range('Taille des boutons', null, 'tailleTact', .7, 1.3, .05, pc),
      pleinPossible() ? pick('Plein écran', 'Il s’active au premier appui dans un menu.', 'pleinTact', [[true, 'Oui'], [false, 'Non']], () => get('pleinTact'), async v => { apply({ pleinTact: v }); await ui.pleinEcran(v); }) : h('p.note', 'Le plein écran n’est pas permis ici. Sur iPhone : Partager, puis « Sur l’écran d’accueil », et lance le jeu depuis son icône.')]],
    ['Visée', [
      range('Sensibilité', null, 'sens', .1, 4, .05, v => dec(v)),
      range('Sensibilité en visée', 'Multiplie la précédente quand tu épaules. Vaut aussi pour la manette.', 'sensAim', .2, 2.5, .05, v => '× ' + dec(v)),
      bool('Viser', 'Bascule : un appui pour viser, un autre pour arrêter. Pratique au pavé tactile.', 'aimLock', ['Bascule', 'Maintenir']), bool('S’accroupir', null, 'crouchToggle', ['Bascule', 'Maintenir']),
      bool('Inverser l’axe vertical', null, 'invertY')]],
    ['Réticule', [vue,
      pick('Forme', '« Selon l’arme » change à chaque arme. D’autres s’ouvrent avec ton niveau.', 'cross', [['arme', 'Selon l’arme'], ['croix', 'Croix'], ['point', 'Point'], ['cercle', 'Cercle'], ['rien', 'Aucun'], ...RETICULES.filter(r => ouvert(RETICULES, r.id, ctx.game?.save?.agent.xp ?? 0) || get('cross') === r.id).map(r => [r.id, r.name])]),
      pick('Couleur', null, 'crossColor', Object.entries({ os: 'Blanc', vert: 'Vert', jaune: 'Jaune', cyan: 'Cyan', rose: 'Rose' }).map(([k, t]) => [k, t, CROSS[k]])),
      range('Taille', null, 'crossSize', .5, 2, .1, pc), range('Opacité', null, 'crossAlpha', .2, 1, .05, pc)]],
    ['Affichage', [
      range('Taille des compteurs', 'Vie, munitions, chrono, bulles d’aide.', 'hudScale', .7, 1.5, .05, pc),
      pick('Couleurs', 'Cible puis traces. Choisis la paire que tu distingues le mieux.', 'palette', [['origine', 'Orange et bleu'], ['jaune', 'Jaune et bleu'], ['magenta', 'Rose et bleu']]), legende(),
      pick('Dialogues', 'Au toucher : chaque phrase attend que tu cliques ou touches l’écran.', 'dialogues', [['toucher', 'Au toucher'], ['auto', 'Automatiques']]), pick('Mini-carte', 'Tes traces en solo, tes amis en salon. La touche « Grande carte » ou un appui dessus l’agrandit.', 'mini', [['coin', 'Oui'], ['non', 'Non']]),
      bool('Sous-titres radio', null, 'subtitles'), pick('Taille des sous-titres', null, 'subSize', [[1, 'Normale'], [1.3, 'Grande'], [1.6, 'Très grande']])]],
    ['Confort', [
      bool('Flashes et éclairs', 'Non : les impacts et l’orage ne clignotent plus.', 'flashes'), range('Secousses de caméra', 'À zéro, la caméra de mise à mort reste fixe.', 'shake', 0, 1, .1, pc)]],
    ['Son', [range('Volume général', null, 'volMaster', 0, 1, .05, pc), range('Effets', null, 'volSfx', 0, 1, .05, pc), range('Musique', null, 'volMusic', 0, 1, .05, pc)]],
    ['Clavier', [
      pick('Disposition', 'Change seulement les lettres affichées. Automatique suit ton clavier.', 'clavier', [['auto', 'Automatique'], ['azerty', 'AZERTY'], ['qwerty', 'QWERTY']]),
      h('div.grille-t', Object.keys(DEFAULT_KEYS).filter(a => ACTION_NAMES[a]).map(a => bind(a))), say, h('button.lien', { on: { click() { apply({ keys: {} }); say.textContent = ''; paintKeys(); } } }, 'Touches d’origine')]],
    ['Manette', [h('div.regl.essai-p', etat, h('div.ctl', ...jauges)),
      range('Sensibilité du regard', null, 'sensPad', .2, 2.5, .05, v => dec(v)),
      pick('Réponse du stick', 'Douce : plus fine au centre.', 'padCurve', [['douce', 'Douce'], ['normale', 'Normale'], ['directe', 'Directe']]),
      bool('Viser à la manette', null, 'aimToggle', ['Bascule', 'Maintenir']),
      range('Zone morte, déplacement', 'Monte-la si tu avances tout seul.', 'padDeadL', 0, .4, .01, pc), range('Zone morte, regard', 'Monte-la si la vue dérive.', 'padDeadR', 0, .4, .01, pc),
      (() => { const r = range('Vibrations', null, 'rumble', 0, 1, .1, pc); r.querySelector('.ctl').prepend(vibre); return r; })(),
      h('div.grille-t', Object.keys(DEFAULT_PAD).filter(a => ACTION_NAMES[a]).map(a => bind(a, true))), h('p.note', 'Clic du stick gauche : sprint. Menu : pause. Affichage maintenu : recommencer.'), sayPad, h('button.lien', { on: { click() { apply({ padKeys: {} }); sayPad.textContent = ''; paintKeys(); } } }, 'Boutons d’origine')]],
    ['Données', [row('Réglages', 'La qualité d’image et la carrière ne changent pas.', origine), row('Carrière', 'Temps, fantômes et enregistrements de cet ordinateur.', wipe)]],
  ].filter(Boolean).filter(([t]) => !(ecran.mobile && t === 'Clavier'));
  const parts = secs.map(([t, c]) => h('section', h('h2', t), c)), body = h('div.defile', parts); let ici = 0;
  const aller = i => { parts[i].scrollIntoView({ block: 'start', behavior: ui.calm ? 'auto' : 'smooth' }); };
  const tabs = secs.map(([t], i) => h('button', { 'data-first': i === (data?.section ?? 0), on: { click() { aller(i); } } }, t));
  const page = d => { const i = Math.max(0, Math.min(parts.length - 1, ici + d)), f = parts[i].querySelector('button,input'); aller(i); if (f) f.focus({ preventScroll: true }); };
  body.addEventListener('scroll', () => { let k = 0; parts.forEach((p, i) => { if (p.offsetTop - body.offsetTop <= body.scrollTop + 60) k = i; }); if (body.scrollTop + body.clientHeight >= body.scrollHeight - 4) k = parts.length - 1; ici = k; tabs.forEach((b, i) => b.classList.toggle('ici', i === k)); }); tabs[0].classList.add('ici');
  paintKeys(); const off = onLayout(paintKeys), back = data?.back ?? ui.back;
  return { el: h('section.ecran.reglages', h('header', ui.backBtn(back), h('h1', 'Réglages'), h('nav', { 'aria-label': 'Sections' }, tabs)), body), back, keys: c => { if (c === 'PadL') page(-1); else if (c === 'PadR') page(1); }, after: () => { lire(); if (data?.section) parts[data.section].scrollIntoView({ block: 'start' }); }, off: () => { cancelAnimationFrame(raf); off(); } };
}
