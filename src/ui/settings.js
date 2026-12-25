// Réglages : liste continue par sections. Chaque ligne se règle à la souris, aux flèches ou à la manette.
import { h, dec } from './dom.js';
import { DEFAULT_KEYS, ACTION_NAMES } from '../player/input.js';
import { keyName } from './keys.js';
const DEF = { quality: 'high', sens: 1, fov: 95, invertY: false, volMaster: .8, volSfx: 1, volMusic: .7, shake: 1, flashes: true, motionBlur: true, subtitles: true, keys: {} };
const SENS_K = 'sens';

export function settingsScreen(ui, data) {
  const { ctx, apply } = ui, get = k => ctx.settings?.[k] ?? DEF[k];
  const row = (name, note, ...c) => h('div.regl', h('div', h('b', name), note && h('p', note)), h('div.ctl', ...c));
  function pick(name, note, k, opts) {
    const bs = opts.map(([v, t]) => h('button', { 'aria-pressed': String(get(k) === v), on: { click() { apply({ [k]: v }); bs.forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === v))); } } }, t));
    return row(name, note, h('div.choix', { role: 'group', 'aria-label': name }, bs));
  }
  const bool = (name, note, k) => pick(name, note, k, [[true, 'Oui'], [false, 'Non']]);
  function range(name, note, k, min, max, step, fmt) {
    const o = h('output', fmt(+get(k))), i = h('input', { type: 'range', min, max, step, 'aria-label': name }); i.value = get(k);
    const paint = () => { i.style.setProperty('--v', (i.value - min) / (max - min)); o.textContent = fmt(+i.value); }; paint();
    i.addEventListener('input', () => { paint(); apply({ [k]: +i.value }); });
    i.addEventListener('ajuster', e => { e.preventDefault(); i.value = +i.value + e.detail * step * (max - min > 40 * step ? 5 : 1); paint(); apply({ [k]: +i.value }); });
    return row(name, note, i, o);
  }
  // touches
  const keyRows = [], warn = h('p.avert', { role: 'status' });
  const codes = a => [].concat(ctx.settings?.keys?.[a] ?? DEFAULT_KEYS[a]);
  const paintKeys = () => { const seen = {}; for (const a in DEFAULT_KEYS) (seen[codes(a)[0]] ??= []).push(a); let clash = ''; for (const [a, b] of keyRows) { const c = codes(a)[0]; b.textContent = keyName(c); const bad = seen[c].length > 1; b.classList.toggle('double', bad); if (bad) clash = `${keyName(c)} sert à deux actions : ${seen[c].map(x => ACTION_NAMES[x]).join(' et ')}.`; } warn.textContent = clash; };
  function bind(a) {
    const b = h('button.touche-c', { 'aria-label': 'Changer la touche : ' + ACTION_NAMES[a], on: { click() {
      b.textContent = 'Appuie…'; b.classList.add('ecoute');
      setTimeout(() => ui.nav.capture(code => { setTimeout(() => ui.nav.capture(null), 0); b.classList.remove('ecoute'); if (code !== 'Escape') apply({ keys: { ...ctx.settings?.keys, [a]: [code, ...[].concat(DEFAULT_KEYS[a]).slice(1).filter(c => c !== code)] } }); paintKeys(); }), 30);
    } } }); keyRows.push([a, b]); return h('div.regl.serre', h('b', ACTION_NAMES[a]), b);
  }
  const wipe = h('button.lien', { on: { click() { if (wipe.dataset.sur) { ctx.game?.resetSave?.(); wipe.textContent = 'Carrière effacée'; wipe.disabled = true; } else { wipe.dataset.sur = 1; wipe.textContent = 'Confirmer : tout effacer'; } } } }, 'Effacer la carrière');
  const secs = [
    ['Image', [
      pick('Qualité', 'Baisse d’un cran si l’image saccade.', 'quality', [['low', 'Basse'], ['medium', 'Moyenne'], ['high', 'Haute'], ['ultra', 'Ultra']]),
      range('Champ de vision', null, 'fov', 70, 120, 1, v => v + '°'),
      bool('Flou de mouvement', null, 'motionBlur')]],
    ['Confort', [
      bool('Flashes et éclairs', 'Non : les impacts et l’orage ne clignotent plus.', 'flashes'),
      range('Secousses de caméra', null, 'shake', 0, 1, .1, v => Math.round(v * 100) + ' %'),
      bool('Sous-titres radio', null, 'subtitles')]],
    ['Visée', [
      range('Sensibilité', null, SENS_K, .1, 4, .05, v => dec(v)),
      bool('Inverser l’axe vertical', null, 'invertY')]],
    ['Son', [
      range('Volume général', null, 'volMaster', 0, 1, .05, v => Math.round(v * 100) + ' %'), range('Effets', null, 'volSfx', 0, 1, .05, v => Math.round(v * 100) + ' %'), range('Musique', null, 'volMusic', 0, 1, .05, v => Math.round(v * 100) + ' %')]],
    ['Touches', [h('div.grille-t', Object.keys(DEFAULT_KEYS).filter(a => ACTION_NAMES[a]).map(bind)), warn, h('button.lien', { on: { click() { apply({ keys: {} }); paintKeys(); } } }, 'Revenir aux touches d’origine')]],
    ['Sauvegarde', [row('Carrière', 'Temps, fantômes et enregistrements de cet ordinateur.', wipe)]],
  ];
  const parts = secs.map(([t, c]) => h('section', h('h2', t), c)), body = h('div.defile', parts);
  const tabs = secs.map(([t], i) => h('button', { 'data-first': i === 0, on: { click() { parts[i].scrollIntoView({ block: 'start', behavior: ui.calm ? 'auto' : 'smooth' }); } } }, t));
  body.addEventListener('scroll', () => { let k = 0; parts.forEach((p, i) => { if (p.offsetTop - body.offsetTop <= body.scrollTop + 60) k = i; }); if (body.scrollTop + body.clientHeight >= body.scrollHeight - 4) k = parts.length - 1; tabs.forEach((b, i) => b.classList.toggle('ici', i === k)); }); tabs[0].classList.add('ici');
  paintKeys(); const back = data?.back ?? ui.back;
  return { el: h('section.ecran.reglages', h('header', ui.backBtn(back), h('h1', 'Réglages'), h('nav', { 'aria-label': 'Sections' }, tabs)), body), back };
}
