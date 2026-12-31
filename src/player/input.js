// Clavier (codes physiques), souris verrouillée, molette, manette standard, doigts (src/ui/tactile.js). Une action = un ou plusieurs codes.
import { ecran } from '../core/ecran.js';
/** Touches par défaut. Codes : KeyboardEvent.code, 'Mouse0..4', 'WheelUp', 'WheelDown'. Valeur : code ou tableau de codes. */
export const DEFAULT_KEYS = {
  forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  jump: 'Space', sprint: 'ShiftLeft', crouch: 'KeyC', dash: 'KeyQ', focus: 'KeyF', // Q physique = A en AZERTY ; pas de Ctrl : Ctrl+W fermerait l'onglet
  fire: 'Mouse0', aim: 'Mouse2', reload: 'KeyR', melee: ['KeyE', 'Mouse3'], grenade: ['KeyG', 'Mouse1'], grapple: ['KeyT', 'Mouse4'],
  weapon1: 'Digit1', weapon2: 'Digit2', weapon3: 'Digit3', weapon4: 'Digit4', next: 'WheelDown', prev: 'WheelUp', last: 'KeyX',
  vehicle: 'KeyV', view: 'KeyB', horn: 'KeyH', lights: 'KeyL', carte: 'Tab',
};
/** Nom lisible d'une action, pour l'écran des réglages. */
export const ACTION_NAMES = {
  forward: 'Avancer', back: 'Reculer', left: 'Aller à gauche', right: 'Aller à droite', jump: 'Sauter', sprint: 'Sprinter', crouch: 'S’accroupir, glisser', dash: 'Élan', focus: 'Focus (ralenti)',
  fire: 'Tirer', aim: 'Viser', reload: 'Recharger', melee: 'Coup de lame', grenade: 'Grenade stase', grapple: 'Grappin', weapon1: 'Arme 1', weapon2: 'Arme 2', weapon3: 'Arme 3', weapon4: 'Arme 4', next: 'Arme suivante', prev: 'Arme précédente', last: 'Dernière arme',
  vehicle: 'Monter, descendre', view: 'Vue au volant', horn: 'Klaxon', lights: 'Phares', carte: 'Grande carte',
};
const PAD = { jump: [0], crouch: [1], reload: [2], next: [3], dash: [4], melee: [5], aim: [6], fire: [7], focus: [11], grenade: [12], grapple: [15] /* LB sert déjà à l'élan : croix à droite */, prev: [14], last: [13], vehicle: [3] /* près d'un engin seulement ; ailleurs, arme suivante */ };
/** Au volant, la manette change de rôle : RT accélère, LT freine, A frein à main, RB tire, LB vise. */
const PAD_VOLANT = { jump: [0, 1], vehicle: [3], reload: [2], fire: [5], aim: [4], focus: [11], view: [15], horn: [10], lights: [13], grenade: [12], grapple: [14] };

export { PAD as DEFAULT_PAD, PAD_VOLANT };
const MARCHE = ['forward', 'back', 'left', 'right', 'sprint'];
/** Réglages « bascule » : une pression garde l'action jusqu'à la suivante. Viser a deux réglages, un pour la souris et le clavier (d'origine : bascule, indispensable au pavé tactile), un pour la manette. */
const TOGGLES = { aim: 'aimToggle', crouch: 'crouchToggle' }, FIXES = { aim: 'aimLock', crouch: 'crouchToggle' }, CURVES = { douce: 2.4, normale: 1.8, directe: 1.15 };

export function createInput(ctx) {
  const el = ctx.renderer?.domElement ?? document.body, down = new Set(), hit = new Set(), tenues = new Set() /* toutes les touches enfoncées, même devant un menu */;
  const latch = { aim: false, crouch: false }; let padMap = PAD, padPied = PAD, lastPoll = 0, backT = 0;
  const doigts = new Set(); let tx = 0, ty = 0, tFond = false; // boutons tactiles tenus, manche
  let demande = null, map = {}, wasLocked = false, want = false, asked = 0, silent = false, padPrev = [], padSprint = false;
  const api = {
    /** Le joueur se sert de l'écran : pas de souris à capturer. */ tactile: ecran.mobile,
    /** Bouton tactile enfoncé, relâché, tenu ? */ appuie(a) { hit.add('tact:' + a); doigts.add(a); api.usingPad = false; }, relache(a) { doigts.delete(a); }, relacheTout() { doigts.clear(); tx = ty = 0; tFond = false; }, touche: a => doigts.has(a),
    /** Manche tactile, -1..1 ; fond : poussé au bout vers l'avant, on sprinte. */ manche(x, y, fond = false) { tx = x; ty = y; tFond = fond; },
    lookX: 0, lookY: 0, moveX: 0, moveY: 0, locked: false, usingPad: false, padConnected: false, active: true, /** Le joueur conduit (src/vehicles/conduite.js). */ volant: false, padVolant: PAD_VOLANT,
    /** Course d'une gâchette, 0..1. */ gachette(i) { return cur?.buttons[i]?.value ?? 0; },
    /** Relit settings.keys par-dessus les valeurs par défaut. */
    applySettings() { map = {}; const k = ctx.settings?.keys ?? {}; for (const a in DEFAULT_KEYS) map[a] = [].concat(k[a] ?? DEFAULT_KEYS[a]); const p = ctx.settings?.padKeys ?? {}; padPied = {}; for (const a in PAD) padPied[a] = Number.isInteger(p[a]) ? [p[a]] : PAD[a]; padMap = api.volant ? PAD_VOLANT : padPied; api.padMap = padPied; latch.aim = latch.crouch = false; },
    /** Action tenue. */
    held(a) { if (doigts.has(a)) return true; if (a in latch) { const S = ctx.settings ?? {}, fixe = S[FIXES[a]], pad = S[TOGGLES[a]]; if (latch[a] && (fixe || pad)) return true; return !fixe && map[a].some(c => down.has(c)) || !pad && padHeld(a); } for (const c of map[a]) if (down.has(c)) return true; return padHeld(a); },
    /** Arme changée : la visée verrouillée retombe. */ baisse() { latch.aim = false; },
    /** Action pressée depuis la dernière image ; consommée par la lecture. */
    pressed(a) { let r = false; for (const c of map[a]) if (hit.delete(c)) r = true; if (hit.delete('pad:' + a)) r = true; if (hit.delete('tact:' + a)) r = true; return r; },
    /** Demande la souris. Rend false si le navigateur refuse : pas de geste du joueur, ou moins d'une seconde après Échap ; le geste suivant la redemande. */
    async lock() { if (!want) { want = true; api.clear(); } asked = performance.now(); if (api.tactile) { api.locked = wasLocked = true; return true; } el.tabIndex = -1; if (document.pointerLockElement === el && !silent) return true; if (tenues.has('Escape')) return false; /* Échap encore tenu : sa répétition rendrait la souris aussitôt */
      return demande ??= (async () => { try { await el.requestPointerLock({ unadjustedMovement: true }); return true; } catch (e) { if (e?.name !== 'NotSupportedError') return false; try { await el.requestPointerLock(); return true; } catch { return false; } } finally { demande = null; } })(); },
    /** Touche enfoncée, vue d'abord par un menu. */ enfonce(c) { tenues.add(c); },
    unlock() { want = false; if (api.tactile) { api.locked = wasLocked = false; api.clear(); return; } silent = true; if (document.pointerLockElement) document.exitPointerLock(); else silent = false; },
    clear() { api.relacheTout(); latch.aim = latch.crouch = false; lastPoll = 0; down.clear(); api.flush(); if (want) for (const a of MARCHE) for (const c of map[a]) if (tenues.has(c)) down.add(c); }, // on tenait déjà « avancer » en fermant le menu : on part en courant
    /** Oublie les pressions en attente, garde les touches tenues : on repart en courant après une relance. */
    flush() { latch.aim = false; hit.clear(); api.lookX = api.lookY = 0; },
    /** À appeler une fois par image. Remplit moveX (droite), moveY (avant), et lit la manette. dt réel. */
    poll(dt) { padMap = api.volant ? PAD_VOLANT : padPied;
      let x = (api.held('right') ? 1 : 0) - (api.held('left') ? 1 : 0), y = (api.held('forward') ? 1 : 0) - (api.held('back') ? 1 : 0), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      if (api.tactile) { if (tx || ty) { x = tx; y = ty; } if (api.volant) y = (doigts.has('gaz') ? 1 : 0) - (doigts.has('frein') ? 1 : 0); }
      const S = ctx.settings ?? {}, ads = ctx.player?.weaponSystem?.ads ?? 0, fine = 1 + ((S.sensAim ?? 1) - 1) * ads; if (fine !== 1) { api.lookX *= fine; api.lookY *= fine; }
      const p = pad(), now = performance.now(), fresh = now - lastPoll > 250; lastPoll = now; if (!p && api.padConnected) perdue(!fresh); api.padConnected = !!p; // après un menu, un bouton encore tenu ne compte pas comme une pression
      if (p) {
        if (!fresh) for (const a in padMap) for (const b of padMap[a]) { const on = btn(p, b); if (on && !padPrev[b]) { hit.add('pad:' + a); flip(a, TOGGLES); } }
        if (btn(p, 8) && !fresh) { if (backT >= 0 && (backT += dt) > .4) { backT = -1; ctx.game?.retry?.(); } } else backT = btn(p, 8) ? -1 : 0; // Affichage maintenu : recommencer
        if (btn(p, 9) && !padPrev[9] && !fresh) ctx.events?.emit('pointerlost', { by: 'pad' }); if (btn(p, 10) && !padPrev[10] && !fresh && !api.volant) { padSprint = !padSprint; flip('sprint', TOGGLES); }
        for (let i = 0; i < 17; i++) { const on = btn(p, i); if (on) api.usingPad = true; padPrev[i] = on; }
        stick(p.axes[0], p.axes[1], S.padDeadL ?? .14); if (sm > 0) { x = sx; y = -sy; api.usingPad = true; } else if (api.usingPad) padSprint = false;
        stick(p.axes[2], p.axes[3], S.padDeadR ?? .1); if (sm > 0) { api.usingPad = true; const k = Math.pow(sm, CURVES[S.padCurve] ?? 1.8) / sm, sp = 620 * dt * (S.sensPad ?? 1) / (S.sens || 1) * fine; ramp = Math.min(1, ramp + dt * (sm > .92 ? 2.2 : -4)); if (ramp < 0) ramp = 0; api.padX = sx * k * sp * (1 + ramp * .7); api.padY = sy * k * sp * .66; /* 340°/s à fond, puis 580 */ } else { ramp = 0; api.padX = api.padY = 0; }
      } else api.padX = api.padY = 0;
      api.moveX = x; api.moveY = y;
    },
    /** Fin d'image : oublie les pressions non lues. */
    endFrame() { hit.clear(); },
    sprintHeld() { return tFond || api.held('sprint') || (api.usingPad && padSprint && api.moveY > .3); },
    /** Vibration de la manette (0..1, ms). */
    rumble(strong, weak, ms, force) { const g = ctx.settings?.rumble ?? 1; if (!(g > 0)) return; if (api.tactile && !api.usingPad) { if (strong * g > .45) try { navigator.vibrate?.(Math.min(60, ms * .4)); } catch { /* refusé */ } return; } if (!api.usingPad && !force) return; strong = Math.min(1, strong * g); weak = Math.min(1, weak * g); try { pad()?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {}); } catch { /* non pris en charge */ } },
    padX: 0, padY: 0, padMap,
    dispose() { for (const [t, n, f, o] of L) t.removeEventListener(n, f, o); },
  };
  let sx = 0, sy = 0, sm = 0, ramp = 0, cur = null;
  const btn = (p, i) => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > .35); };
  function pad() { cur = null; const L = navigator.getGamepads?.() ?? []; for (const p of L) if (p?.connected && p.mapping === 'standard') { cur = p; break; } return cur; }
  function padHeld(a) { if (!cur) return false; const b = padMap[a]; if (!b) return false; for (const i of b) if (padPrev[i]) return true; return false; }
  /** Manette débranchée ou à plat : rien ne reste tenu, et la course attend le joueur. */
  function perdue(enCourse) { padPrev = []; padSprint = false; backT = 0; if (!api.usingPad) return; api.usingPad = false; latch.aim = latch.crouch = false; if (enCourse) ctx.events?.emit('pointerlost', { by: 'pad' }); }
  /** Zone morte radiale, remise à l'échelle. */
  function stick(x = 0, y = 0, dead) { const m = Math.hypot(x, y); if (m < dead) { sx = sy = sm = 0; return; } sm = Math.min(1, (m - dead) / (.96 - dead)); sx = x / m * sm; sy = y / m * sm; }
  const L = []; const on = (t, n, f, o) => { t.addEventListener(n, f, o); L.push([t, n, f, o]); };
  /** Bascules : la même touche allume puis éteint ; sprinter relève et baisse l'arme, sauter relève. */
  function flip(a, regles) { if (a in latch) latch[a] = !!ctx.settings?.[regles[a]] && !latch[a]; else if (a === 'sprint') latch.aim = latch.crouch = false; else if (a === 'jump') latch.crouch = false; }
  const press = c => { if (!down.has(c)) { hit.add(c); for (const a in map) if ((a in latch || a === 'sprint' || a === 'jump') && map[a].includes(c)) flip(a, FIXES); } down.add(c); api.usingPad = false; };
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '') || e.target?.isContentEditable;
  const live = () => api.active && (api.locked || want); // capture refusée (Chrome la refuse une seconde après Échap) : on joue quand même, et le prochain geste la redemande
  const again = () => { if (want && !api.locked && api.active && performance.now() - asked > 250) api.lock(); };
  on(window, 'keydown', e => { if (!typing(e)) tenues.add(e.code); }, true);
  on(window, 'keydown', e => { if (api.tactile && e.isTrusted && map.forward.concat(map.back, map.left, map.right).includes(e.code) && live()) { api.tactile = false; api.locked = false; } if (!live() || typing(e)) return; if (!api.locked && e.code === 'Escape') { if (e.repeat) return; /* celui qui vient de fermer la pause, encore tenu */ want = false; api.clear(); ctx.events?.emit('pointerlost', { by: 'key' }); return; } if (!e.repeat) again(); let used = false; for (const a in map) if (map[a].includes(e.code)) used = true; if (used) { e.preventDefault(); if (!e.repeat) press(e.code); } });
  on(window, 'keyup', e => { down.delete(e.code); tenues.delete(e.code); }, true);
  on(window, 'mousedown', e => { if (api.tactile) return; if (live()) { e.preventDefault(); again(); press('Mouse' + e.button); } });
  on(window, 'mouseup', e => { down.delete('Mouse' + e.button); if (live() && e.button > 2) e.preventDefault(); });
  on(window, 'contextmenu', e => { if (live()) e.preventDefault(); });
  on(window, 'wheel', e => { if (!live()) return; e.preventDefault(); if (e.deltaY) hit.add(e.deltaY > 0 ? 'WheelDown' : 'WheelUp'); }, { passive: false });
  on(window, 'mousemove', e => { if (api.tactile || !live()) return; const x = e.movementX, y = e.movementY; if (Math.abs(x) > 600 || Math.abs(y) > 600) return; api.lookX += x; api.lookY += y; if (x || y) api.usingPad = false; }); // sauts aberrants de certains navigateurs
  on(window, 'blur', () => { down.clear(); tenues.clear(); hit.clear(); });
  on(document, 'visibilitychange', () => { if (document.hidden && want) { api.clear(); down.clear(); tenues.clear(); ctx.events?.emit('pointerlost', { by: 'page' }); } }); // onglet caché : certains navigateurs n'envoient pas « blur »
  on(document, 'pointerlockchange', () => {
    api.locked = document.pointerLockElement === el; if (api.locked && !want) { api.locked = wasLocked = false; silent = true; document.exitPointerLock(); return; } /* capture accordée trop tard, un écran est déjà ouvert */ if (!api.locked) { if (!silent && wasLocked) want = false; api.clear(); if (wasLocked && !silent) ctx.events?.emit('pointerlost', { by: 'mouse' }); } else api.clear(); silent = false; wasLocked = api.locked;
  });
  ctx.events?.on?.('targetKilled', e => { if (e?.by === 'player') api.rumble(.9, .8, 260); }); ctx.events?.on?.('ghostKilled', e => { if (e?.by === 'player') api.rumble(.3, .7, 160); });
  ctx.events?.on?.('settings', api.applySettings); api.applySettings(); return api;
}
