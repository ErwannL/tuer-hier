// Navigation commune : clavier, souris et manette déplacent le même focus. Un seul élément en évidence à la fois.
const SEL = 'a[href],button:not([disabled]):not([data-hors]),input:not([disabled]),[tabindex="0"]';
export function createNav(ctx, root) {
  let scr = null, ouvert = 0, back = null, extra = null, enter = null, raf = 0, prev = {}, rep = 0, dir = '', blockUntil = 0, capture = null, padCapture = null, lastT = 0; const manette = b => root.classList.toggle('manette', !!b);
  const emit = action => ctx.events?.emit('ui', { action });
  const list = () => scr ? [...scr.querySelectorAll(SEL)].filter(e => e.offsetParent !== null && !e.closest('[hidden]')) : [];
  const cur = () => scr?.contains(document.activeElement) ? document.activeElement : null;
  function focus(e, quiet) { if (!e || e === document.activeElement) return; e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (!quiet) emit('hover'); }
  function move(d) {
    const c = cur(), L = list(); if (!c) return focus(scr?.querySelector('[data-first]') || L[0]);
    if (/left|right/.test(d) && c.dispatchEvent(new CustomEvent('ajuster', { detail: d === 'right' ? 1 : -1, cancelable: true, bubbles: true })) === false) return;
    const a = c.getBoundingClientRect(), v = d === 'up' || d === 'down', sg = d === 'down' || d === 'right' ? 1 : -1; let best = null, bs = 1e9;
    for (const e of L) {
      if (e === c) continue; const b = e.getBoundingClientRect();
      const edge = v ? (sg > 0 ? b.top - a.bottom : a.top - b.bottom) : (sg > 0 ? b.left - a.right : a.left - b.right); if (edge < -6) continue;
      const gap = v ? Math.max(0, b.left - a.right, a.left - b.right) : Math.max(0, b.top - a.bottom, a.top - b.bottom);
      const score = edge + gap * 4 + (v ? Math.abs(b.left - a.left) : Math.abs(b.top - a.top)) * .08; if (score < bs) { bs = score; best = e; }
    }
    if (best) focus(best); else if (v) { const i = L.indexOf(c); focus(L[(i + sg + L.length) % L.length]); }
  }
  const goBack = () => { if (performance.now() < blockUntil) return; if (back) { emit('back'); back(); } };
  addEventListener('keydown', e => {
    if (!scr) return; if (padCapture) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) padCapture(null); return; }
    if (capture) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) capture(e.code); return; }
    manette(false); const inp = e.target.tagName === 'INPUT' && e.target.type !== 'range';
    if ((e.code === 'Space' || e.code === 'Enter') && !inp) { // une touche encore tenue depuis la course ne doit rien valider
      if (e.repeat || performance.now() < blockUntil) { e.preventDefault(); return; }
      if (e.code === 'Enter' && enter && (!cur() || cur().hasAttribute('data-first'))) { e.preventDefault(); e.stopPropagation(); enter(); return; } // relance : seulement si le joueur n'a pas choisi un autre bouton
      if (cur()?.tagName === 'BUTTON') return; // clic natif du bouton
    }
    if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); ctx.player?.input?.enfonce?.(e.code); /* su avant de redemander la souris */ if (!e.repeat && e.timeStamp > ouvert + 220) goBack(); return; } // l'heure de l'appui, pas celle du traitement : l'Échap qui a ouvert la pause ne la referme pas, même sur une machine lente
    const d = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.code];
    if (d && !(inp && (d === 'left' || d === 'right'))) { e.preventDefault(); move(d); return; }
    if (extra && !inp && !e.repeat && !e.ctrlKey && !e.metaKey && performance.now() > blockUntil) { const s = scr; extra(e.code, e); if (scr !== s) e.stopPropagation(); } // la touche qui ferme un écran ne sert pas deux fois (P rouvrait la pause aussitôt)
    if (e.code === 'Enter' && !inp && scr && !cur() && !e.defaultPrevented) { const b = scr.querySelector('[data-first]:not([disabled])'); if (b?.offsetParent) { e.preventDefault(); e.stopPropagation(); b.click(); } } // un clic dans le vide enlève la surbrillance : Entrée valide quand même le choix principal
  }, true);
  addEventListener('mousedown', e => { if (capture) { e.preventDefault(); e.stopPropagation(); capture('Mouse' + e.button); } }, true);
  addEventListener('wheel', e => { if (capture) { e.stopPropagation(); capture(e.deltaY > 0 ? 'WheelDown' : 'WheelUp'); } }, true);
  addEventListener('contextmenu', e => { if (scr && scr.contains(e.target)) e.preventDefault(); });
  let mx = -1, my = -1, survol = false;
  root.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || (e.clientX === mx && e.clientY === my)) return; mx = e.clientX; my = e.clientY; if (document.activeElement?.tagName === 'INPUT' && document.activeElement.type === 'text') return; const t = e.target.closest?.(SEL); if (t && scr?.contains(t) && t !== document.activeElement) { survol = true; try { t.focus({ preventScroll: true }); } finally { survol = false; } emit('hover'); } });
  root.addEventListener('click', e => { if (e.target.closest?.('button')) emit(e.target.closest('[data-retour]') ? 'back' : 'click'); }, true);
  function pads() {
    raf = scr ? requestAnimationFrame(pads) : 0; const now = performance.now(); let p = null;
    try { for (const g of navigator.getGamepads?.() ?? []) if (g?.connected && g.mapping === 'standard') { p = g; break; } } catch { /* refusé */ } if (!p) return;
    const b = i => !!p.buttons[i]?.pressed, hit = i => { const n = b(i), w = prev[i]; prev[i] = n; return n && !w; }, x = p.axes[0] || 0, y = p.axes[1] || 0;
    const A = hit(0), B = hit(1), L = hit(4), R = hit(5), S = hit(9);
    const X = hit(2), Y = hit(3), dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    if (padCapture) { for (let i = 0; i < 16; i++) { const w = capPrev[i]; capPrev[i] = b(i) || p.buttons[i]?.value > .5; if (capPrev[i] && !w) { prev[i] = true; for (let k = 0; k < 16; k++) prev[k] = b(k); return padCapture(i); } } return; }
    if (now < blockUntil || capture) return; const ry = p.axes[3] || 0; if (Math.abs(ry) > .25) { const box = cur()?.closest('.defile') ?? scr.querySelector('.defile'); if (box) box.scrollTop += ry * dt * 1400; }
    const d = b(12) || y < -.55 ? 'up' : b(13) || y > .55 ? 'down' : b(14) || x < -.55 ? 'left' : b(15) || x > .55 ? 'right' : '';
    if (d && (d !== dir || now > rep)) { manette(true); move(d); rep = now + (d === dir ? 110 : 380); } dir = d;
    if (A || B || X || Y || S || L || R) manette(true); if (A) { const c = cur(); if (c && c.tagName === 'BUTTON') c.click(); else extra?.('PadA'); } if (B) goBack(); if (S) extra?.('PadStart'); if (L) extra?.('PadL'); if (R) extra?.('PadR'); if (X) extra?.('PadX'); if (Y) extra?.('PadY');
  }
  addEventListener('pointerdown', () => manette(false), true); let capPrev = {};
  return {
    /** open(écran, { back, keys, wait }) : keys(code) reçoit les touches libres, dont 'PadStart' 'PadL' 'PadR' 'PadX' 'PadY'. */
    open(el, o = {}) { scr = el; ouvert = performance.now(); back = o.back; extra = o.keys; enter = o.enter; blockUntil = performance.now() + (o.wait ?? 220); prev = Array(16).fill(true); if (ctx.player?.input?.usingPad) manette(true); dir = 'x'; focus(el.querySelector('[data-first]') || list()[0], true); if (!raf) raf = requestAnimationFrame(pads); },
    close() { scr = back = extra = enter = capture = padCapture = null; cancelAnimationFrame(raf); raf = 0; if (root.contains(document.activeElement)) document.activeElement.blur(); },
    /** Vrai pendant que la souris, en passant, met un bouton en évidence : un survol ne doit rien ouvrir. */
    get survol() { return survol; },
    focus, emit, capture(fn) { capture = fn; },
    /** Attend un bouton de manette ; fn(null) si une touche du clavier annule. */
    capturePad(fn) { padCapture = fn; capPrev = Array(16).fill(true); }, get manette() { return root.classList.contains('manette'); },
  };
}
