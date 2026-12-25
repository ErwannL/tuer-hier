// Petites fabriques DOM. Tout texte passe par des nœuds texte : jamais d'innerHTML.
const NS = 'http://www.w3.org/2000/svg';
function fill(e, kids) { for (const k of kids.flat(3)) if (k != null && k !== false) e.append(k instanceof Node ? k : String(k)); return e; }
/** h('button.cle.x', { on: { click }, aria…, style: { '--d': '1rem' } }, ...enfants) */
export function h(sel, props, ...kids) {
  if (props instanceof Node || typeof props !== 'object' || props === null || Array.isArray(props)) { kids.unshift(props); props = {}; }
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div');
  if (cls.length) e.className = cls.join(' ');
  if (tag === 'button') e.type = 'button';
  for (const k in props) {
    const v = props[k]; if (v == null || v === false) continue;
    if (k === 'on') for (const n in v) e.addEventListener(n, v[n]);
    else if (k === 'style') for (const n in v) e.style.setProperty(n, v[n]);
    else if (k === 'class') e.className += ' ' + v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  return fill(e, kids);
}
export function s(tag, attrs = {}, ...kids) { const e = document.createElementNS(NS, tag); for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]); return fill(e, kids); }
/** Texte tranché : deux moitiés du même mot, la basse décalée de `shift`. L'écart a un sens : une distance dans le temps. */
export function cut(text, shift = '.06em', at = '62%', cls = '') {
  return h('span.coupe' + cls, { style: { '--d': shift, '--at': at } }, h('i', text), h('i', { 'aria-hidden': 'true' }, text));
}
export const dec = (n, d = 2) => (Math.abs(n) < .5 * 10 ** -d ? 0 : n).toFixed(d).replace('.', ',').replace('-', '−');
/** 41,27 ou 1:04,27 */
export function time(t, d = 2) { if (t == null || !Number.isFinite(t)) return '—'; t = Math.max(0, t); const m = Math.floor(t / 60); return m ? `${m}:${dec(t - m * 60, d).padStart(3 + d, '0')}` : dec(t, d); }
export const delta = (n, d = 2) => (n > 0 ? '+' : '') + dec(n, d);
export const pct = n => `${Math.round((n || 0) * 100)} %`;
/** Couleur reçue d'un autre joueur : hexadécimale ou rien. */
export const color = (c, def = '#9fd8e6') => /^#[0-9a-f]{6}$/i.test(c) ? c : typeof c === 'number' && c >= 0 && c <= 0xffffff ? '#' + c.toString(16).padStart(6, '0') : def;
const memoire = {}; // si le stockage est refusé, les choix tiennent au moins jusqu'à la fermeture de la page
export const store = {
  get(k) { try { return memoire[k] ?? localStorage.getItem('tuer-hier.' + k); } catch { return null; } },
  set(k, v) { memoire[k] = v; try { localStorage.setItem('tuer-hier.' + k, v); } catch { /* stockage refusé */ } },
};
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
