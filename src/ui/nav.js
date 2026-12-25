// Navigation commune : clavier, souris et manette déplacent le même focus. Un seul élément en évidence à la fois.
const SEL = 'a[href],button:not([disabled]),input:not([disabled]),[tabindex="0"]';
export function createNav(ctx, root) {
  let scr = null, back = null, extra = null, raf = 0, prev = {}, rep = 0, dir = '', blockUntil = 0, capture = null;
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
    if (!scr) return;
    if (capture) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) capture(e.code); return; }
    const inp = e.target.tagName === 'INPUT' && e.target.type !== 'range';
    if ((e.code === 'Space' || e.code === 'Enter') && !inp) { // une touche encore tenue depuis la course ne doit rien valider
      if (e.repeat || performance.now() < blockUntil) { e.preventDefault(); return; }
      if (cur()?.tagName === 'BUTTON') return; // clic natif du bouton
    }
    if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) goBack(); return; }
    const d = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.code];
    if (d && !(inp && (d === 'left' || d === 'right'))) { e.preventDefault(); move(d); return; }
    if (extra && !inp && !e.repeat && !e.ctrlKey && !e.metaKey && performance.now() > blockUntil) extra(e.code, e);
  }, true);
  addEventListener('mousedown', e => { if (capture) { e.preventDefault(); e.stopPropagation(); capture('Mouse' + e.button); } }, true);
  addEventListener('wheel', e => { if (capture) { e.stopPropagation(); capture(e.deltaY > 0 ? 'WheelDown' : 'WheelUp'); } }, true);
  addEventListener('contextmenu', e => { if (scr && scr.contains(e.target)) e.preventDefault(); });
  let mx = -1, my = -1;
  root.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || (e.clientX === mx && e.clientY === my)) return; mx = e.clientX; my = e.clientY; if (document.activeElement?.tagName === 'INPUT' && document.activeElement.type === 'text') return; const t = e.target.closest?.(SEL); if (t && scr?.contains(t) && t !== document.activeElement) { t.focus({ preventScroll: true }); emit('hover'); } });
  root.addEventListener('click', e => { if (e.target.closest?.('button')) emit(e.target.closest('[data-retour]') ? 'back' : 'click'); }, true);
  function pads() {
    raf = scr ? requestAnimationFrame(pads) : 0; const now = performance.now(); let p = null;
    try { for (const g of navigator.getGamepads?.() ?? []) if (g?.connected && g.mapping === 'standard') { p = g; break; } } catch { /* refusé */ } if (!p) return;
    const b = i => !!p.buttons[i]?.pressed, hit = i => { const n = b(i), w = prev[i]; prev[i] = n; return n && !w; }, x = p.axes[0] || 0, y = p.axes[1] || 0;
    const A = hit(0), B = hit(1), L = hit(4), R = hit(5), S = hit(9); prev[2] = b(2); prev[3] = b(3);
    if (now < blockUntil || capture) return;
    const d = b(12) || y < -.55 ? 'up' : b(13) || y > .55 ? 'down' : b(14) || x < -.55 ? 'left' : b(15) || x > .55 ? 'right' : '';
    if (d && (d !== dir || now > rep)) { root.classList.add('manette'); move(d); rep = now + (d === dir ? 110 : 380); } dir = d;
    if (A) { root.classList.add('manette'); const c = cur(); if (c) c.click(); else extra?.('PadA'); } if (B) goBack(); if (S) extra?.('PadStart'); if (L) extra?.('PadL'); if (R) extra?.('PadR');
  }
  addEventListener('pointerdown', () => root.classList.remove('manette'), true);
  return {
    /** open(écran, { back, keys, wait }) : keys(code) reçoit les touches libres, dont 'PadStart' 'PadL' 'PadR'. */
    open(el, o = {}) { scr = el; back = o.back; extra = o.keys; blockUntil = performance.now() + (o.wait ?? 220); prev = { 0: true, 1: true, 9: true }; dir = 'x'; focus(el.querySelector('[data-first]') || list()[0], true); if (!raf) raf = requestAnimationFrame(pads); },
    close() { scr = back = extra = capture = null; cancelAnimationFrame(raf); raf = 0; if (root.contains(document.activeElement)) document.activeElement.blur(); },
    focus, emit, capture(fn) { capture = fn; },
  };
}
