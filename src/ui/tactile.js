// Commandes tactiles : manche à gauche, regard à droite, boutons sous le pouce droit. Tirer, viser et sauter font aussi tourner la tête quand le doigt glisse.
import { h, s } from './dom.js'; import { ecran, point } from '../core/ecran.js';

/** Dessins 24×24, au trait. */
export const TRAITS = {
  fire: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 12h.01M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0', aim: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M12 9v6M9 12h6', jump: 'M5 13l7-7 7 7M12 6v13', crouch: 'M5 8l7 7 7-7M4 20h16', dash: 'M4 6l6 6-6 6M12 6l6 6-6 6',
  reload: 'M19 12a7 7 0 1 1-2.2-5.1M19 3v5h-5', grenade: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9', grapple: 'M12 3v10M6 12a6 6 0 0 0 12 0M6 12l-2 2M18 12l2 2M10 3h4', melee: 'M5 19l3-3M7 14l3 3M9 15L20 4l-1 6-7 7', next: 'M4 9h14l-4-4M20 15H6l4 4', focus: 'M7 4h10M7 20h10M8 4c0 5 8 6 8 8s-8 3-8 8M16 4c0 5-8 6-8 8s8 3 8 8',
  vehicle: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 12v8M12 12L4.6 9.5M12 12l7.4-2.5', gaz: 'M12 20V5M6 11l6-6 6 6', frein: 'M12 4v15M6 13l6 6 6-6', view: 'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6M12 10v4M10 12h4', lights: 'M9 5a7 7 0 0 0 0 14zM13 8h8M13 12h8M13 16h8', horn: 'M4 10v4h4l6 4V6L8 10zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11', pause: 'M8 5v14M16 5v14', poser: 'M12 3v11M7 9.5l5 5 5-5M4 20h16',
};
/** Nom écrit sous le dessin ; les missions et l'aide parlent des mêmes boutons. */
export const NOMS = { forward: 'Manche gauche', back: 'Manche gauche', left: 'Manche gauche', right: 'Manche gauche', sprint: 'Manche à fond', fire: 'Tirer', aim: 'Viser', jump: 'Sauter', crouch: 'Glisser', dash: 'Élan', reload: 'Charger', grenade: 'Stase', grapple: 'Grappin', melee: 'Lame', next: 'Arme', prev: 'Arme', last: 'Arme', weapon1: 'Arme', weapon2: 'Arme', weapon3: 'Arme', weapon4: 'Arme', focus: 'Focus', vehicle: 'Monter', view: 'Vue', lights: 'Phares', horn: 'Klaxon', poser: 'Poser' };
const AU_VOLANT = { jump: 'Frein à main', vehicle: 'Descendre', forward: 'Gaz', back: 'Frein' };
export const nomTactile = (a, volant) => volant && AU_VOLANT[a] || NOMS[a] || a;
/** [action, bord droit, bord bas, taille], en points avant réglage. */
const A_PIED = [['fire', 96, 66, 84], ['jump', 16, 34, 66], ['crouch', 18, 116, 56], ['aim', 114, 164, 58], ['grapple', 40, 188, 50], ['reload', 194, 26, 48], ['grenade', 196, 88, 50], ['dash', 190, 152, 52], ['melee', 256, 12, 46], ['next', 258, 70, 44], ['focus', 122, 236, 46], ['vehicle', 258, 126, 58], ['poser', 190, 215, 64]];
const VOLANT = [['gaz', 96, 58, 92], ['frein', 202, 30, 72], ['jump', 14, 42, 66], ['fire', 26, 130, 58], ['grenade', 104, 168, 48], ['view', 206, 116, 46], ['lights', 206, 174, 42], ['horn', 166, 220, 42], ['grapple', 38, 200, 48], ['vehicle', 270, 100, 56]];
const GLISSE = new Set(['fire', 'aim', 'jump']), RAYON = 52, GAIN = 3.3;

export function createTactile(ctx, ui, root) {
  const socle = h('i.socle'), bout = h('i.bout'), manche = h('div.manche-t', socle, bout), bt = [];
  const bouton = (a, d, b, t, c) => { const e = h('button.bt.' + c + '.b-' + a, { type: 'button', tabindex: '-1', 'aria-label': c === 'vol' ? nomTactile(a, true) : NOMS[a] ?? 'Pause', style: { '--d': d, '--b': b, '--c': t } }, s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: TRAITS[a] })), h('span', c === 'vol' ? { jump: 'Drift', vehicle: 'Sortir', gaz: 'Gaz', frein: 'Frein' }[a] ?? NOMS[a] : NOMS[a] ?? '')); e.act = a; bt.push(e); return e; };
  const pause = bouton('pause', 14, 0, 42, 'haut'), el = h('div.tactile', { hidden: true }, manche, A_PIED.map(b => bouton(...b, 'pied')), VOLANT.map(b => bouton(...b, 'vol')), pause); root.append(el);
  const doigts = new Map(), P = { x: 0, y: 0 }, I = () => ctx.player?.input; let la = false, vol = null, bas = false, porte = null, choix = null;
  const place = (x, y) => { manche.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }, tige = (x, y) => { bout.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  function repos() { manche.classList.remove('tenu'); tige(0, 0); place(Math.max(96, ecran.L * .13), ecran.H - 104); const i = I(); if (i) i.manche(0, 0); }
  function lacher() { for (const d of doigts.values()) d.bt?.classList.remove('tenu'); doigts.clear(); const i = I(); if (i) i.relacheTout(); repos(); }
  function pousse(d, x, y) {
    let dx = x - d.x, dy = y - d.y, l = Math.hypot(dx, dy); const R = RAYON * (ctx.settings.tailleTact ?? 1); if (l > R * 1.5) { const k = (l - R * 1.5) / l; d.x += dx * k; d.y += dy * k; dx = x - d.x; dy = y - d.y; l = R * 1.5; place(d.x, d.y); } // le manche suit le pouce
    const m = Math.min(1, l / R), k = l ? m * R / l : 0; tige(dx * k, dy * k); const f = m < .14 ? 0 : (m - .14) / .86, n = l || 1; I().manche(dx / n * f, -dy / n * f, l > R * .95 && -dy > Math.abs(dx) * .8);
  }
  const NEUTRE = { passive: false };
  el.addEventListener('touchstart', e => e.preventDefault(), NEUTRE); el.addEventListener('touchmove', e => e.preventDefault(), NEUTRE); el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerdown', e => {
    const i = I(); if (!i || e.pointerType === 'mouse' && e.button) return; e.preventDefault(); i.tactile = true; i.usingPad = false; point(e, P); const b = e.target.closest?.('.bt'); try { el.setPointerCapture(e.pointerId); } catch { /* doigt déjà levé */ }
    if (b === pause) { lacher(); ctx.game?.pause?.(); return; } const d = { bt: b, x: P.x, y: P.y, lx: P.x, ly: P.y, role: b ? 'bouton' : P.x < ecran.L * .4 ? 'manche' : 'regard' };
    if (d.role === 'manche') { for (const o of doigts.values()) if (o.role === 'manche') d.role = 'regard'; }
    doigts.set(e.pointerId, d); if (d.role === 'manche') { manche.classList.add('tenu'); place(P.x, P.y); tige(0, 0); } if (!b) return; b.classList.add('tenu'); const a = b.act;
    if (a === 'aim') i.touche('aim') ? i.relache('aim') : i.appuie('aim'); else if (a === 'crouch') { if (i.touche('crouch')) i.relache('crouch'); else { bas = ctx.player.speed > 6; i.appuie('crouch'); } } else { if (a === 'jump') i.relache('crouch'); i.appuie(a); }
  });
  el.addEventListener('pointermove', e => { const d = doigts.get(e.pointerId); if (!d) return; point(e, P); if (d.role === 'manche') return pousse(d, P.x, P.y); if (d.role === 'bouton' && !GLISSE.has(d.bt.act)) return; const i = I(), k = GAIN * (ctx.settings.sensTact ?? 1); i.lookX += (P.x - d.lx) * k; i.lookY += (P.y - d.ly) * k; d.lx = P.x; d.ly = P.y; });
  const fin = e => { const d = doigts.get(e.pointerId); if (!d) return; doigts.delete(e.pointerId); if (d.role === 'manche') return repos(); if (!d.bt) return; d.bt.classList.remove('tenu'); const a = d.bt.act; if (a !== 'aim' && a !== 'crouch') I()?.relache(a); };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, fin);
  ctx.events?.on?.('slide', e => { if (e?.on === false && bas) { bas = false; I()?.relache('crouch'); } }); // la glissade finie, on se relève tout seul
  addEventListener('resize', () => { if (la) lacher(); else repos(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && la) { lacher(); ctx.game?.pause?.(); } });
  const cls = (e, c, on) => { if (e['_' + c] !== on) { e['_' + c] = on; e.classList.toggle(c, on); } };
  return { el, update() {
    const i = I(), ph = ctx.game?.state.phase, on = !!i?.tactile && ecran.mobile && !i.usingPad && !ui.current && (ph === 'run' || ph === 'countdown') && ctx.player.alive && !ctx.game.cinema?.active && !document.documentElement.classList.contains('au-ralenti');
    if (on !== la) { la = on; el.hidden = !on; document.documentElement.classList.toggle('au-doigt', on); lacher(); } if (!on) return;
    const v = !!ctx.player.vehicle; if (v !== vol) { vol = v; el.classList.toggle('au-volant', v); if (doigts.size) lacher(); }
    const k = ctx.settings.tailleTact ?? 1; if (el._k !== k) { el._k = k; document.documentElement.style.setProperty('--k', k); }
    for (const b of bt) if (b.act === 'aim') cls(b, 'allume', i.touche('aim')); else if (b.act === 'crouch') cls(b, 'allume', i.touche('crouch')); else if (b.act === 'grenade') cls(b, 'vide', !(ctx.player.grenades > 0)); else if (b.act === 'dash') cls(b, 'vide', ctx.player.dashCharges < 1); else if (b.act === 'grapple' && !v) cls(b, 'allume', ctx.player.weaponSystem?.id === 'grappin'); else if (b.act === 'focus') cls(b, 'vide', !ctx.player.focusEnabled || ctx.player.focus < .12);
    const c = !!ctx.game.choix; if (c !== choix) { choix = c; for (const b of bt) if (b.act === 'poser') b.hidden = !c; if (!c) i.relache('poser'); } // seulement devant la cible démasquée
    if (!v) { const p = !!ctx.vehicles?.conduite?.proche; if (p !== porte) { porte = p; el.classList.toggle('pres', p); } }
  } };
}
