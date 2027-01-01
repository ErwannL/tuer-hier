// Affichage en jeu. Tout est créé une fois ; update() n'écrit que ce qui change.
import { Vector3 } from 'three'; import { ecran } from '../core/ecran.js';
import { h, s, cut, dec, time, color } from './dom.js'; import { toucheDe } from './keys.js';
import { REACTIONS, loreById } from '../story/story.js';
const WEAPONS = { carabine: 'Carabine K-9', pistolet: 'Pistolet Écho', rail: 'Fusil à rail Minuit', lame: 'Lame', grenade: 'Grenade stase' };
const RAIL = 60, NG = 8, NP = 8;

/** Distance (m) où un engin à prendre montre son volant. */ const ENGIN = 60;
/** Distance (m) où un enregistreur se signale. */ const BANDE = 70;
export function createHud(ctx, root) {
  const set = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } }, cls = (e, c, on) => { on = !!on; if (e['_' + c] !== on) { e['_' + c] = on; e.classList.toggle(c, on); } };
  const mv = (e, x, y, r) => { const t = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${r == null ? '' : ` rotate(${r.toFixed(1)}deg)`}`; if (e._m !== t) { e._m = t; e.style.transform = t; } };
  const sv = (e, k, v) => { v = v.toFixed(3); if (e['$' + k] !== v) { e['$' + k] = v; e.style.setProperty(k, v); } };

  // ---- course : chrono, écart, rail du temps ----
  const chrono = h('b.chrono'), gapN = h('b'), gapL = h('span'), gap = h('p.ecart', gapN, gapL);
  const marks = Array.from({ length: NG }, () => h('i.trace', h('span'))), rail = h('div.rail', h('i.fil'), ...marks, h('i.zero'));
  const course = h('div.course', chrono, rail, gap);
  // ---- état du corps ----
  const hpN = h('b'), hp = h('div.vie', hpN, h('div.jauge', h('i'), h('em'))), dash = [h('i'), h('i')], foc = h('div.focus', h('i')), dl = h('div.elan', dash);
  const corps = h('div.corps', hp, h('div.sous', dl, foc));
  // ---- arme ----
  const am = h('b'), res = h('span'), wn = h('p.arme-nom'), grT = h('kbd'), grN = h('span'), gr = h('p.stases', grN, grT), arme = h('div.arme', h('div.balles', am, res), wn, gr);
  // ---- réticule ----
  const ticks = ['h', 'd', 'b', 'g'].map(k => h('i.t' + k)), ret = h('div.ret', ...ticks, h('i.pt'), h('i.rond'), s('svg', { class: 'arc', viewBox: '-40 -40 80 80' }, s('path', { d: 'M-26 14A30 30 0 0 1 26 14' })));
  const hm = h('div.touche', h('i'), h('i'), h('i'), h('i'), h('em')), reload = h('div.recharge', h('i'));
  const hurts = Array.from({ length: 4 }, () => h('i.coup')); let hn = 0;
  // ---- monde ----
  const tm = h('div.cible-m', h('i'), h('span')), gm = Array.from({ length: NG }, () => { const p = h('u'), n = h('b'), e = h('div.trace-m', h('i'), h('span', p, n)); e.p = p; e.n = n; return e; }), pm = Array.from({ length: NP }, () => h('div.ami-m', h('i'), h('span'))), em = Array.from({ length: 3 }, () => h('div.engin-m', s('svg', { viewBox: '-12 -12 24 24' }, s('path', { d: 'M0-9A9 9 0 1 1 0 9A9 9 0 1 1 0-9M-9 0H9M0 0V9' })))), bm = [0, 1].map(() => h('div.bande-m', h('i'), h('span')));
  // ---- textes ----
  let relu = 0; const feed = h('div.fil-morts'), toast = h('div.annonces'), obj = h('div.objectif'), sub = h('div.sous-titres', { 'aria-live': 'polite' }), big = h('div.compte'), amis = h('div.amis');
  const pxN = h('b'), pxL = h('ol'), px = h('div.paradoxe', { 'aria-live': 'polite' }, h('p', h('span', 'Paradoxe'), pxN), pxL);
  const el = h('div.hud', { hidden: true }, ...gm, ...pm, ...bm, ...em, tm, ret, hm, reload, ...hurts, course, corps, arme, feed, amis, px, toast, obj, big, sub);
  root.append(el);

  const v = new Vector3(), V = (p, y) => Array.isArray(p) ? v.set(p[0], p[1] + y, p[2]) : v.set(p.x, p.y + y, p.z);
  let W = ecran.L, H = ecran.H, bloom = 0, ecart = 8, ecartV = 0, souffle = 0, hmAt = -1, hmRang = 0, shown = false, subT = 0, subPrio = 0, reactAt = 0, rel = 0, amiT = 0, lastHp = 100;
  addEventListener('resize', () => { W = ecran.L; H = ecran.H; });
  /** Projette v ; rend true si dans l'image. out : x, y (depuis le centre), a (angle vers le bord). */
  const out = { x: 0, y: 0, a: 0 };
  function project(m) {
    v.applyMatrix4(ctx.camera.matrixWorldInverse); const back = v.z > -.05, w = -v.z; v.applyMatrix4(ctx.camera.projectionMatrix);
    let x = v.x * W / 2, y = -v.y * H / 2; if (back) { x = -x; y = Math.abs(y) + H * .2; if (w > -.05 && !x) x = 1; }
    const rx = W / 2 - m, ry = H / 2 - m, k = Math.hypot(x / rx, y / ry), on = !back && k < 1; out.a = Math.atan2(y, x);
    if (!on) { x /= k; y /= k; } out.x = x; out.y = y; return on;
  }
  obj.addEventListener('animationend', () => obj.classList.remove('la'));
  const again = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
  function line(box, txt, max, ms, c = '') { const n = h('p' + c, txt); box.append(n); while (box.children.length > max) box.firstChild.remove(); setTimeout(() => { n.classList.add('part'); setTimeout(() => n.remove(), 350); }, ms); return n; }

  const hud = {
    el,
    show(b) { shown = !!b; el.hidden = !b; if (!b) { big.replaceChildren(); } },
    /** Réplique radio. */
    subtitle(who, text, ms, prio = 1) {
      if (!text) { sub.replaceChildren(); subT = 0; return; } ms ??= 1600 + text.length * 62; subT = performance.now() + ms; subPrio = prio;
      if (ctx.settings?.subtitles === false) return;
      sub.replaceChildren(h('p', who && h('b' + (who === 'Cible Zéro' ? '.cible' : ''), who), h('span', text)));
    },
    /** « Untel → cible » ou { killer, victim, how }. */
    killfeed(t) { if (t && typeof t === 'object') line(feed, [h('b', t.killer ?? ''), ' ', h('span', t.how ?? 'a tué'), ' ', h('b', t.victim ?? '')], 4, 5000, t.target ? '.cible' : ''); else line(feed, String(t), 4, 5000); },
    toast(t, ms = 2600) { line(toast, String(t), 2, ms); },
    /** Réaction en chaîne : longueur, puis [ce qui devait arriver, ce qui arrive]. paradoxe(0) efface. */
    paradoxe(n, l) { if (!n) { px.classList.remove('la'); return; } if (n === 1) pxL.replaceChildren(); set(pxN, '×' + n); sv(px, '--n', Math.min(6, n)); again(px, 'bat'); px.classList.add('la'); pxL.append(h('li', h('s', l[0]), h('span', l[1]))); while (pxL.children.length > 6) pxL.firstChild.remove(); },
    objective(t, detail) { obj.replaceChildren(); if (t) { obj.append(h('div', cut(t.replace?.(/ ([?!:;])/g, '\u00a0$1') ?? t), detail && h('p', detail))); again(obj, 'la'); } else obj.classList.remove('la'); },
    /** Marqueur de touche : corps, tête, mort, mort à la tête. Le plus fort l'emporte quand plusieurs annonces tombent sur la même image. */
    hitmarker(kind = 'body', tete = /head|tete/.test(kind)) {
      const mort = /kill|lethal/.test(kind), rang = (mort ? 2 : 0) + (tete ? 1 : 0), now = ctx.clock?.real ?? 0; if (now - hmAt < .02 && rang <= hmRang) return; hmAt = now; hmRang = rang;
      hm.className = 'touche' + (mort ? ' mort' : /ghost/.test(kind) ? ' fantome' : '') + (tete ? ' tete' : ''); again(hm, 'la');
    },
    /** angle en radians, 0 = devant, positif = à droite. */
    damageFrom(angle = 0) { const e = hurts[hn = (hn + 1) % 4]; e.style.setProperty('--a', angle + 'rad'); again(e, 'la'); },
    countdown(n) { big.replaceChildren(cut(n > 0 ? String(n) : 'Tue', '.09em', '58%')); again(big, n > 0 ? 'la' : 'part'); if (n > 0) big.classList.remove('part'); else big.classList.remove('la'); },
    react(key, n) { // réplique brève si la radio est libre
      const now = performance.now(); if (!shown || now < subT + 1200 || now < reactAt || ctx.game?.state?.mode !== 'career') return;
      let p = REACTIONS[key]; if (!p) return; if (Array.isArray(p[0])) p = p[Math.min(p.length - 1, chapterIndex(ctx.game.state.chapter))];
      const l = p[(n ?? now | 0) % p.length]; reactAt = now + 14000; hud.subtitle(l.who, l.text, undefined, 0);
    },
    update(dt = 1 / 60) {
      if (!shown) return; const S = ctx.game?.state ?? {}, P = ctx.player, t = ctx.clock?.t ?? 0, now = performance.now();
      if (subT && now > subT) { subT = 0; sub.replaceChildren(); }
      // chrono et traces
      set(chrono, time(Math.max(0, t))); const G = S.ghosts ?? [], multi = S.mode === 'multi'; let best = null, n = 0;
      for (let i = 0; i < NG; i++) {
        const g = G[i], e = marks[i]; cls(e, 'la', !!g); if (!g) continue; const left = g.time - t; cls(e, 'mort', !g.alive); cls(e, 'doom', g.alive && g.doomed);
        if (g.alive) { n++; if (!g.doomed && left > -.5 && (!best || g.time < best.time)) best = g; }
        const x = Math.sqrt(Math.max(0, Math.min(1, left / RAIL))); sv(e, '--x', x); cls(e, 'violet', g.alive && g.actor?.trouble);
        cls(e, 'pres', left < 8 && g.alive);
      }
      cls(course, 'vide', !G.length);
      if (best) { const L = Math.max(0, best.time - t); set(gapN, dec(L, L < 10 ? 1 : 0) + ' s'); set(gapL, `avant ${best.label ?? 'ta trace'}`); cls(gap, 'pres', L < 8); }
      else { set(gapN, ''); cls(gap, 'pres', false); const s = S.seuils?.find(x => t < x[1]); /* personne devant : c'est le rang qui file */ set(gapL, S.timeToBeat != null && !G.length ? `à battre : ${time(S.timeToBeat)}` : s && !multi ? `rang ${s[0]} jusqu’à ${dec(s[1], 1)} s` : G.length ? 'plus aucune trace devant toi' : ''); }
      // corps
      if (P) {
        const q = Math.max(0, P.health ?? 100); set(hpN, String(Math.ceil(q))); sv(hp, '--v', q / 100); cls(hp, 'bas', q < 35); if (q < 35 && lastHp >= 35 && q > 0) hud.react('playerLow'); lastHp = q;
        const dc = P.dashes ?? P.dashCharges ?? (P.dashReady != null ? +P.dashReady : P.dashCooldown != null ? (P.dashCooldown > 0 ? 0 : 1) : null), dm = P.maxDashes ?? P.dashMax ?? 1;
        cls(dl, 'off', dc == null); for (let i = 0; i < 2; i++) { cls(dash[i], 'off', i >= dm); sv(dash[i], '--v', Math.max(0, Math.min(1, (dc ?? 0) - i))); }
        sv(foc, '--v', Math.max(0, Math.min(1, P.focus ?? 0))); cls(foc, 'actif', P.focusing ?? P.focusActive);
        // arme et réticule
        const w = P.weapon, id = typeof w === 'string' ? w : w?.id, I = typeof w === 'object' && w ? w : Array.isArray(P.weapons) ? P.weapons.find(x => x.id === id) : P.weapons?.[id];
        const a = I?.ammo ?? I?.mag ?? P.ammo, mx = I?.magSize ?? I?.clip ?? I?.max ?? { carabine: 30, pistolet: 12, rail: 4 }[id];
        cls(arme, 'lame', id === 'lame' || a == null); set(am, a == null || id === 'lame' ? '' : String(a)); set(res, mx && a != null && id !== 'lame' ? '/ ' + mx : ''); set(wn, I?.name ?? WEAPONS[id] ?? ''); cls(arme, 'bas', a != null && mx && a <= mx * .25);
        const gn = P.grenades ?? P.stasis; set(grN, gn == null ? '' : gn ? `${gn} stase${gn > 1 ? 's' : ''}` : 'Plus de stase'); if ((relu -= dt) <= 0) { relu = .4; set(grT, gn ? toucheDe(ctx, 'grenade') : ''); }
        if (ret._w !== id) { ret._w = id; ret.dataset.arme = id === 'grappin' ? 'carabine' : id || ''; /* le grappin se vise comme le fusil */ }
        const f = P.flags ?? 0, sp = P.vel ? Math.hypot(P.vel.x, P.vel.z) : 0, aim = P.aiming ?? !!(f & 16); bloom = Math.max(0, bloom - dt * 5);
        const sd = P.spread, px = sd != null ? Math.tan(sd) * H / 2 / Math.tan((ctx.camera?.fov ?? 80) * Math.PI / 360) : (aim ? 3 : 7 + sp * 1.3 + (f & 1 ? 0 : 7)) + bloom * 9;
        // s'ouvre d'un coup sur le tir, se referme en ressort, respire au repos
        const but = Math.min(90, Math.max(2, px + (P.weaponSystem ? Math.max(0, 1 - P.weaponSystem.sinceShot / .07) * (aim ? 2 : 6) : 0))), hd = Math.min(dt, .034); if (but > ecart + .5) { ecart += (but - ecart) * (1 - Math.exp(-60 * hd)); ecartV = 0; } else { ecartV += ((but - ecart) * 520 - ecartV * 30) * hd; ecart += ecartV * hd; }
        souffle += dt; sv(ret, '--e', Math.max(1.5, ecart + (aim ? 0 : Math.sin(souffle * 1.9) * .55))); cls(ret, 'vise', aim); cls(ret, 'lunette', aim && id === 'rail');
        const rp = P.reloading === true ? null : P.reloadProgress ?? (typeof P.reloading === 'number' ? P.reloading : null); const on = rp != null ? rp > 0 && rp < 1 : P.reloading === true || rel > now; cls(reload, 'la', on); if (on && rp != null) sv(reload, '--v', rp);
      }
      // cible, traces, amis
      if (ctx.camera) {
        const T = ctx.actors?.target, cp = ctx.camera.matrixWorld.elements, dist = p => Math.hypot((p.x ?? p[0]) - cp[12], (p.y ?? p[1]) - cp[13], (p.z ?? p[2]) - cp[14]);
        const tv = T && T.alive !== false && T.pos; cls(tm, 'la', tv);
        if (tv) { V(T.pos, 2.35); const on = project(Math.min(W, H) * .1), d = dist(T.pos); if (!on && out.y < -H * .3 && Math.abs(out.x) < W * .11) out.x = out.x < 0 ? -W * .11 : W * .11; /* à côté du chrono, pas dessus */ tm.X = out.x; tm.Y = out.y; mv(tm, W / 2 + out.x, H / 2 + out.y); cls(tm, 'bord', !on); sv(tm, '--r', on ? Math.PI / 2 : out.a); set(tm.lastChild, Math.round(d) + ' m'); sv(tm, '--o', on ? (d < 14 ? .25 : Math.hypot(out.x, out.y) < 60 ? .45 : 1) : 1); }
        const L = ctx.actors?.list ?? []; let gi = 0, ai = 0;
        for (let i = 0; i < L.length; i++) {
          // en salon, le nom se lit de près ou quand on vise le fantôme
          const a = L[i]; if (a.kind === 'ghost' && gi < NG && a.alive && a.pos) { V(a.pos, 2.15); const on = project(40), e = gm[gi++], d = dist(a.pos); cls(e, 'la', on && d > 3); if (on) { mv(e, W / 2 + out.x, H / 2 + out.y); set(e.n, (a.label ?? '') + (a.poids ? ` ×${a.poids}` : '')); cls(e, 'loin', multi ? d > 24 && Math.hypot(out.x, out.y) > 70 : d > 45 && !a.poids); cls(e, 'lourd', a.poids > 0); cls(e, 'violet', a.trouble); cls(e, 'marque', !!a.marque); if (a.marque && e._c !== a.marque) e.p.style.background = color(e._c = a.marque); } }
          else if (a.kind === 'remote' && ai < NP && a.pos) { V(a.pos, 2.2); const on = project(40), e = pm[ai++]; cls(e, 'la', on && a.alive !== false); if (on) { mv(e, W / 2 + out.x, H / 2 + out.y); set(e.lastChild, a.label ?? ''); if (e._c !== a.color) { e._c = a.color; e.style.color = color(a.color, '#e9e4da'); } } }
        }
        /* enregistreurs du chapitre : ils tiennent dans la main, on les signale quand on en approche */ let bi = 0; if (S.mode === 'career') for (const l of ctx.level?.lore ?? []) { if (l.off || bi > 1 || !l.pos) continue; const d = dist(l.pos); if (d > BANDE) continue; V(l.pos, .35); const on = project(40), e = bm[bi++]; cls(e, 'la', on); if (on) { mv(e, W / 2 + out.x, H / 2 + out.y); set(e.lastChild, `Enregistrement ${Math.round(d)} m`); } }
        /* engins à prendre : un volant au-dessus d'eux, tant qu'on est à pied */ let ei = 0; if (!P.vehicle) for (const [d, v] of (ctx.vehicles?.list ?? []).filter(v => v.signale && v.alive && !v.driver).map(v => [dist(v.pos), v]).filter(q => q[0] <= ENGIN).sort((a, b) => a[0] - b[0]).slice(0, 3) /* les trois plus proches */) { V(v.pos, v.T.taille[1] + .55); const on = project(40), e = em[ei++]; cls(e, 'la', on); if (on) { mv(e, W / 2 + out.x, H / 2 + out.y); cls(e, 'loin', d > 28); } }
        while (ei < 3) cls(em[ei++], 'la', false); while (bi < 2) cls(bm[bi++], 'la', false); while (gi < NG) cls(gm[gi++], 'la', false); while (ai < NP) cls(pm[ai++], 'la', false);
      }
      // chronos des amis, quatre fois par seconde
      cls(amis, 'la', multi); if (multi && now > amiT) { amiT = now + 250; friends(S); }
    },
  };
  const rows = [];
  function friends(S) {
    const L = [...(S.players ?? [])].sort((a, b) => (a.time || 1e9) - (b.time || 1e9) || (b.score || 0) - (a.score || 0));
    while (rows.length < L.length) { const r = { e: h('p', h('i'), h('span'), h('b')), }; [r.c, r.n, r.t] = r.e.children; rows.push(r); amis.append(r.e); }
    rows.forEach((r, i) => { const p = L[i]; r.e.hidden = !p; if (!p) return; r.c.style.background = color(p.color, '#e9e4da'); set(r.n, String(p.name ?? '').slice(0, 16)); set(r.t, p.time ? time(p.time) : p.alive === false ? 'à terre' : 'en course'); cls(r.e, 'fini', !!p.time); cls(r.e, 'moi', p.me || p.id === ctx.net?.id); });
  }
  const on = (n, f) => ctx.events?.on(n, f);
  on('hit', e => { if (e?.by === 'player') hud.hitmarker(e.lethal ? 'kill' : e.actor?.kind === 'ghost' ? 'ghost' : 'body', e.part === 'head'); });
  on('shot', e => { if (e?.by === 'player' || e?.by == null) bloom = Math.min(3, bloom + (e?.weapon === 'rail' ? 3 : .55)); });
  on('reload', e => { rel = e?.phase === 'start' ? performance.now() + (e.ms ?? 1700) : 0; });
  on('countdown', e => hud.countdown(e?.n ?? 0));
  on('ghostKilled', e => { hud.react('ghostKilled'); });
  on('ghostKilledTarget', () => hud.react('ghostKilledTarget'));
  let grapT = -9; on('grappleMiss', e => { const t = performance.now(); if (t - grapT < 1500) return; grapT = t; hud.toast(e.loin ? `Trop loin pour le grappin : ${Math.round(e.loin)} m, il en fait ${e.range}` : 'Rien à accrocher : vise un mur ou un toit', 1800); }); on('dry', e => { if (e.weapon === 'grappin') hud.toast('Grappin : il se recharge', 1200); });
  on('pickup', e => { const l = loreById(e?.id); if (l) hud.toast(`Enregistrement trouvé : ${l.title}. Il t’attend dans Carrière.`, 4200); });
  let alerted = 0; on('guardAlert', () => { if (!alerted++) hud.react('guardAlert'); }); on('phase', e => { if (e?.phase === 'countdown' || e?.phase === 'intro') alerted = 0; });
  on('settings', () => { if (ctx.settings?.subtitles === false) sub.replaceChildren(); });
  return hud;
}
export const chapterIndex = c => typeof c === 'number' ? c : Math.max(0, parseInt(String(c ?? '').replace(/\D/g, '') || '1', 10) - 1);
