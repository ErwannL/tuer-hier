// Clavier (codes physiques), souris verrouillée, molette, manette standard. Une action = un ou plusieurs codes.
/** Touches par défaut. Codes : KeyboardEvent.code, 'Mouse0..4', 'WheelUp', 'WheelDown'. Valeur : code ou tableau de codes. */
export const DEFAULT_KEYS = {
  forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  jump: 'Space', sprint: 'ShiftLeft', crouch: 'KeyC', dash: 'KeyQ', focus: 'KeyF', // Q physique = A en AZERTY ; pas de Ctrl : Ctrl+W fermerait l'onglet
  fire: 'Mouse0', aim: 'Mouse2', reload: 'KeyR', melee: ['KeyE', 'Mouse3'], grenade: ['KeyG', 'Mouse1'],
  weapon1: 'Digit1', weapon2: 'Digit2', weapon3: 'Digit3', weapon4: 'Digit4', next: 'WheelDown', prev: 'WheelUp', last: 'KeyX',
};
/** Nom lisible d'une action, pour l'écran des réglages. */
export const ACTION_NAMES = {
  forward: 'Avancer', back: 'Reculer', left: 'Aller à gauche', right: 'Aller à droite', jump: 'Sauter', sprint: 'Sprinter', crouch: 'S’accroupir, glisser', dash: 'Élan', focus: 'Focus (ralenti)',
  fire: 'Tirer', aim: 'Viser', reload: 'Recharger', melee: 'Coup de lame', grenade: 'Grenade stase', weapon1: 'Arme 1', weapon2: 'Arme 2', weapon3: 'Arme 3', weapon4: 'Arme 4', next: 'Arme suivante', prev: 'Arme précédente', last: 'Dernière arme',
};
const PAD = { jump: [0], crouch: [1], reload: [2], next: [3], dash: [4], melee: [5], aim: [6], fire: [7], focus: [11], grenade: [12], prev: [14], last: [13] };

export function createInput(ctx) {
  const el = ctx.renderer?.domElement ?? document.body, down = new Set(), hit = new Set();
  let map = {}, wasLocked = false, silent = false, want = false, tries = 0, timer = 0, padPrev = [], padSprint = false;
  const api = {
    lookX: 0, lookY: 0, moveX: 0, moveY: 0, locked: false, usingPad: false, padConnected: false, active: true,
    /** Relit settings.keys par-dessus les valeurs par défaut. */
    applySettings() { map = {}; const k = ctx.settings?.keys ?? {}; for (const a in DEFAULT_KEYS) map[a] = [].concat(k[a] ?? DEFAULT_KEYS[a]); },
    /** Action tenue. */
    held(a) { for (const c of map[a]) if (down.has(c)) return true; return padHeld(a); },
    /** Action pressée depuis la dernière image ; consommée par la lecture. */
    pressed(a) { let r = false; for (const c of map[a]) if (hit.delete(c)) r = true; if (hit.delete('pad:' + a)) r = true; return r; },
    lock() { el.tabIndex = -1; want = true; tries = 0; ask(); },
    unlock() { want = false; clearTimeout(timer); ctx.events?.emit('sourislibre', { on: false }); silent = true; if (document.pointerLockElement) document.exitPointerLock(); else silent = false; },
    clear() { down.clear(); hit.clear(); api.lookX = api.lookY = 0; },
    /** À appeler une fois par image. Remplit moveX (droite), moveY (avant), et lit la manette. dt réel. */
    poll(dt) {
      let x = (api.held('right') ? 1 : 0) - (api.held('left') ? 1 : 0), y = (api.held('forward') ? 1 : 0) - (api.held('back') ? 1 : 0), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      const p = pad(); api.padConnected = !!p;
      if (p) {
        for (const a in PAD) for (const b of PAD[a]) { const on = btn(p, b); if (on && !padPrev[b]) hit.add('pad:' + a); }
        if (btn(p, 9) && !padPrev[9]) ctx.events?.emit('pointerlost', { by: 'pad' }); if (btn(p, 10) && !padPrev[10]) padSprint = !padSprint;
        for (let i = 0; i < 17; i++) { const on = btn(p, i); if (on) api.usingPad = true; padPrev[i] = on; }
        stick(p.axes[0], p.axes[1], .16); if (sm > 0) { x = sx; y = -sy; api.usingPad = true; } else if (api.usingPad) padSprint = false;
        stick(p.axes[2], p.axes[3], .12); if (sm > 0) { api.usingPad = true; const k = Math.pow(sm, 1.8) / sm, sp = 620 * dt * 2.1; ramp = Math.min(1, ramp + dt * (sm > .92 ? 2.2 : -4)); if (ramp < 0) ramp = 0; api.padX = sx * k * sp * (1 + ramp * .8); api.padY = sy * k * sp * .72; } else { ramp = 0; api.padX = api.padY = 0; }
      } else api.padX = api.padY = 0;
      api.moveX = x; api.moveY = y;
    },
    /** Fin d'image : oublie les pressions non lues. */
    endFrame() { hit.clear(); },
    sprintHeld() { return api.held('sprint') || (api.usingPad && padSprint && api.moveY > .3); },
    /** Vibration de la manette (0..1, ms). */
    rumble(strong, weak, ms) { if (!api.usingPad) return; try { pad()?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {}); } catch { /* non pris en charge */ } },
    padX: 0, padY: 0,
    dispose() { for (const [t, n, f, o] of L) t.removeEventListener(n, f, o); },
  };
  /** Le navigateur refuse la souris sans geste récent, et pendant une seconde après Échap : on redemande un peu, puis au prochain clic ou à la prochaine touche. */
  async function ask() {
    clearTimeout(timer); if (!want || document.pointerLockElement === el) return;
    timer = setTimeout(() => { if (!want || api.locked) return; if (!api.usingPad) ctx.events?.emit('sourislibre', { on: true }); if (++tries < 5) ask(); }, 450);
    try { await el.requestPointerLock({ unadjustedMovement: true }); } catch { try { await el.requestPointerLock(); } catch { /* le minuteur redemandera */ } }
  }
  const again = e => { if (want && !api.locked && !e.repeat && e.code !== 'Escape' && !typing(e)) { tries = 0; ask(); } };
  let sx = 0, sy = 0, sm = 0, ramp = 0, cur = null;
  const btn = (p, i) => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > .35); };
  function pad() { cur = null; const L = navigator.getGamepads?.() ?? []; for (const p of L) if (p?.connected && p.mapping === 'standard') { cur = p; break; } return cur; }
  function padHeld(a) { if (!cur) return false; const b = PAD[a]; if (!b) return false; for (const i of b) if (padPrev[i]) return true; return false; }
  /** Zone morte radiale, remise à l'échelle. */
  function stick(x = 0, y = 0, dead) { const m = Math.hypot(x, y); if (m < dead) { sx = sy = sm = 0; return; } sm = Math.min(1, (m - dead) / (.96 - dead)); sx = x / m * sm; sy = y / m * sm; }
  const L = []; const on = (t, n, f, o) => { t.addEventListener(n, f, o); L.push([t, n, f, o]); };
  const press = c => { if (!down.has(c)) hit.add(c); down.add(c); api.usingPad = false; };
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '') || e.target?.isContentEditable;
  const live = () => api.active && api.locked;
  on(window, 'keydown', again); on(window, 'mousedown', again);
  on(window, 'keydown', e => { if (!live() || typing(e)) return; let used = false; for (const a in map) if (map[a].includes(e.code)) used = true; if (used) { e.preventDefault(); if (!e.repeat || !down.has(e.code)) press(e.code); } }); // touche déjà tenue quand la souris revient : elle compte
  on(window, 'keyup', e => down.delete(e.code));
  on(window, 'mousedown', e => { if (live()) { e.preventDefault(); press('Mouse' + e.button); } });
  on(window, 'mouseup', e => { down.delete('Mouse' + e.button); if (api.locked && e.button > 2) e.preventDefault(); });
  on(window, 'contextmenu', e => { if (api.locked) e.preventDefault(); });
  on(window, 'wheel', e => { if (!live()) return; e.preventDefault(); hit.add(e.deltaY > 0 ? 'WheelDown' : 'WheelUp'); }, { passive: false });
  on(window, 'mousemove', e => { if (!live()) return; const x = e.movementX, y = e.movementY; if (Math.abs(x) > 600 || Math.abs(y) > 600) return; api.lookX += x; api.lookY += y; if (x || y) api.usingPad = false; }); // sauts aberrants de certains navigateurs
  on(window, 'blur', () => { down.clear(); hit.clear(); });
  on(document, 'pointerlockchange', () => {
    api.locked = document.pointerLockElement === el; if (api.locked && !want) { silent = true; document.exitPointerLock(); return; } if (api.locked) ctx.events?.emit('sourislibre', { on: false }); if (!api.locked) { api.clear(); if (wasLocked && !silent) ctx.events?.emit('pointerlost', { by: 'mouse' }); } else api.clear(); silent = false; wasLocked = api.locked;
  });
  ctx.events?.on?.('settings', api.applySettings); api.applySettings(); return api;
}
