// Noms des touches tels qu'imprimés sur le clavier du joueur (AZERTY, QWERTY…), souris et manette.
const FIX = {
  Space: 'Espace', Enter: 'Entrée', Escape: 'Échap', Tab: 'Tab', Backspace: 'Retour arrière', Delete: 'Suppr', Insert: 'Inser', Home: 'Début', End: 'Fin', PageUp: 'Page préc.', PageDown: 'Page suiv.', CapsLock: 'Verr. maj',
  ShiftLeft: 'Maj gauche', ShiftRight: 'Maj droite', ControlLeft: 'Ctrl gauche', ControlRight: 'Ctrl droite', AltLeft: 'Alt', AltRight: 'Alt Gr', MetaLeft: 'Système', MetaRight: 'Système',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', NumpadEnter: 'Entrée pavé', NumpadAdd: 'Pavé +', NumpadSubtract: 'Pavé −', NumpadMultiply: 'Pavé ×', NumpadDivide: 'Pavé /', NumpadDecimal: 'Pavé ,',
  Mouse0: 'Clic gauche', Mouse1: 'Clic molette', Mouse2: 'Clic droit', Mouse3: 'Souris 4', Mouse4: 'Souris 5', WheelUp: 'Molette ↑', WheelDown: 'Molette ↓',
};
const AZERTY = { KeyQ: 'A', KeyA: 'Q', KeyW: 'Z', KeyZ: 'W', KeyM: ',', Semicolon: 'M', Comma: ';', Period: ':', Slash: '!', Digit1: '&', Digit2: 'é', Digit3: '"', Digit4: "'", Digit5: '(', Digit6: '-', Digit7: 'è', Digit8: '_', Digit9: 'ç', Digit0: 'à', Minus: ')', Equal: '=', BracketLeft: '^', BracketRight: '$', Quote: 'ù', Backslash: '*', IntlBackslash: '<', Backquote: '²' };
const QWERTY = { Semicolon: ';', Comma: ',', Period: '.', Slash: '/', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Quote: "'", Backslash: '\\', IntlBackslash: '<', Backquote: '`' };
let layout = null; const learned = {};
try { navigator.keyboard?.getLayoutMap?.().then(m => { layout = m; }, () => {}); } catch { /* absent ou refusé */ }
// Sans carte du clavier (Firefox, Safari) : on apprend des touches frappées, et on suppose AZERTY si la langue est fr.
addEventListener('keydown', e => { if (e.key?.length === 1 && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && e.key !== ' ') learned[e.code] = e.key.toUpperCase(); }, true);
const french = /^fr(?!-(CA|CH))/i.test(navigator.language || '');
export function keyName(code) {
  if (Array.isArray(code)) code = code[0];
  if (!code) return '—'; if (FIX[code]) return FIX[code];
  if (/^Digit\d$/.test(code)) return code[5]; // on dit « 1 », pas « & »
  if (/^Numpad\d$/.test(code)) return 'Pavé ' + code[6];
  if (/^F\d+$/.test(code)) return code;
  const k = layout?.get(code) ?? learned[code]; if (k) return k.toUpperCase();
  const guess = learned.KeyQ || learned.KeyW || learned.KeyA ? (learned.KeyQ === 'A' || learned.KeyW === 'Z' || learned.KeyA === 'Q') : french;
  return (guess ? AZERTY[code] : QWERTY[code]) ?? code.replace(/^Key/, '');
}
