// Noms des touches tels qu'imprimés sur le clavier du joueur (AZERTY, QWERTY…), souris et boutons de manette.
import { store } from './dom.js'; import { DEFAULT_KEYS, DEFAULT_PAD } from '../player/input.js'; import { nomTactile } from './tactile.js';
const FIX = {
  Space: 'Espace', Enter: 'Entrée', Escape: 'Échap', Tab: 'Tab', Backspace: 'Retour arrière', Delete: 'Suppr', Insert: 'Inser', Home: 'Début', End: 'Fin', PageUp: 'Page préc.', PageDown: 'Page suiv.', CapsLock: 'Verr. maj',
  ShiftLeft: 'Maj gauche', ShiftRight: 'Maj droite', ControlLeft: 'Ctrl gauche', ControlRight: 'Ctrl droite', AltLeft: 'Alt', AltRight: 'Alt Gr', MetaLeft: 'Système', MetaRight: 'Système',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', NumpadEnter: 'Entrée pavé', NumpadAdd: 'Pavé +', NumpadSubtract: 'Pavé −', NumpadMultiply: 'Pavé ×', NumpadDivide: 'Pavé /', NumpadDecimal: 'Pavé ,',
  Mouse0: 'Clic gauche', Mouse1: 'Clic molette', Mouse2: 'Clic droit', Mouse3: 'Souris 4', Mouse4: 'Souris 5', WheelUp: 'Molette ↑', WheelDown: 'Molette ↓',
};
const AZERTY = { KeyQ: 'A', KeyA: 'Q', KeyW: 'Z', KeyZ: 'W', KeyM: ',', Semicolon: 'M', Comma: ';', Period: ':', Slash: '!', Digit1: '&', Digit2: 'é', Digit3: '"', Digit4: "'", Digit5: '(', Digit6: '-', Digit7: 'è', Digit8: '_', Digit9: 'ç', Digit0: 'à', Minus: ')', Equal: '=', BracketLeft: '^', BracketRight: '$', Quote: 'ù', Backslash: '*', IntlBackslash: '<', Backquote: '²' };
const QWERTY = { Semicolon: ';', Comma: ',', Period: '.', Slash: '/', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Quote: "'", Backslash: '\\', IntlBackslash: '<', Backquote: '`' };
/** Lettres qui trahissent une disposition dès la première frappe. */
const TELL = { KeyQ: { a: 'azerty', q: 'qwerty' }, KeyA: { q: 'azerty', a: 'qwerty' }, KeyW: { z: 'azerty', w: 'qwerty' }, KeyZ: { w: 'azerty', z: 'qwerty', y: 'qwerty' }, Semicolon: { m: 'azerty' }, KeyM: { ',': 'azerty', m: 'qwerty' } };
let map = null, forced = 'auto', seen = store.get('clavier'); const learned = {}, subs = new Set();
/** Prévient quand les noms affichés viennent de changer. Rend la fonction qui désabonne. */
export const onLayout = f => (subs.add(f), () => subs.delete(f)); const tell = () => { for (const f of subs) f(); };
export function setLayout(v = 'auto') { if (v === forced) return; forced = v; tell(); }
const read = () => { try { navigator.keyboard?.getLayoutMap?.().then(m => { map = m; tell(); }, () => {}); } catch { /* absent, ou refusé dans une page intégrée */ } }; read();
try { navigator.keyboard?.addEventListener?.('layoutchange', read); } catch { /* absent */ }
addEventListener('keydown', e => {
  if (e.key?.length !== 1 || e.altKey || e.ctrlKey || e.metaKey || e.key === ' ') return; const k = e.key.toLowerCase(), t = TELL[e.code]?.[k];
  if (!e.shiftKey && learned[e.code] !== k) { learned[e.code] = k; if (!t && map?.get(e.code) !== k) tell(); }
  if (t && t !== seen) { seen = t; store.set('clavier', t); for (const c in learned) if (c !== e.code) delete learned[c]; tell(); }
}, true);
// Avant toute frappe : la langue du navigateur peut être l'anglais sur un clavier français, le fuseau horaire tranche.
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* absent */ }
const french = [...(navigator.languages ?? [navigator.language])].some(l => /^fr(?!-(CA|CH))/i.test(l || '')) || /Paris|Brussels|Monaco/.test(zone);
/** 'azerty' ou 'qwerty' : ce que le jeu croit, réglage du joueur compris. */
export function layoutName() { return forced !== 'auto' ? forced : seen ?? plan() ?? (french ? 'azerty' : 'qwerty'); }
/** Disposition annoncée par le navigateur. Elle peut mentir (plusieurs claviers installés, bureau à distance) : une lettre vraiment frappée l'emporte. */
const plan = () => { const q = map?.get('KeyQ'); return q ? q === 'a' ? 'azerty' : 'qwerty' : null; };
export function keyName(code) {
  if (Array.isArray(code)) code = code[0];
  if (!code) return '—'; if (FIX[code]) return FIX[code];
  if (/^Digit\d$/.test(code)) return code[5]; // on dit « 1 », pas « & »
  if (/^Numpad\d$/.test(code)) return 'Pavé ' + code[6];
  if (/^F\d+$/.test(code)) return code;
  const k = forced === 'auto' ? learned[code] ?? (plan() === layoutName() ? map.get(code) : null) : null; if (k) return k.toUpperCase();
  return (layoutName() === 'azerty' ? AZERTY[code] : QWERTY[code]) ?? code.replace(/^Key/, '');
}
// ---------- manette ----------
const XBOX = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Affichage', 'Menu', 'Stick gauche', 'Stick droit', 'Croix ↑', 'Croix ↓', 'Croix ←', 'Croix →', 'Guide'], SONY = ['Croix', 'Rond', 'Carré', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'Flèche ↑', 'Flèche ↓', 'Flèche ←', 'Flèche →', 'PS'];
export function firstPad() { try { for (const g of navigator.getGamepads?.() ?? []) if (g?.connected && g.mapping === 'standard') return g; } catch { /* refusé */ } return null; }
/** Nom d'un bouton, à la marque de la manette branchée. */
export function padName(i) { if (Array.isArray(i)) i = i[0]; const id = firstPad()?.id ?? ''; return (/054c|sony|dual|playstation/i.test(id) ? SONY : XBOX)[i] ?? '—'; }

/** Touche d'une action, telle que le joueur l'a réglée, clavier ou manette, à pied ou au volant. */
export function toucheDe(ctx, action) { const I = ctx.player?.input; return I?.tactile && !I.usingPad ? nomTactile(action, I.volant) : action === 'poser' ? I?.usingPad ? padName(1) : keyName('KeyX') /* choix final : touche fixe */ : I?.usingPad ? padName(I.volant && I.padVolant?.[action] || I.padMap?.[action] || DEFAULT_PAD[action]) : keyName([].concat(ctx.settings?.keys?.[action] ?? DEFAULT_KEYS[action])[0]); }
/** « Fige-les avec {grenade} » : texte et touches encadrées. */
export const avecTouches = (ctx, t, touche) => t.split(/(\{\w+\})/).filter(Boolean).map(x => x[0] === '{' ? touche(toucheDe(ctx, x.slice(1, -1))) : x);
