// Mini-carte : le vrai relief vu de dessus (toits compris), toi au centre, tes traces en solo, tes amis en salon.
// ▲ ou ▼ à côté d'un point : il est plus haut ou plus bas que toi. Un appui (ou Tab) ouvre la grande carte : le lieu en maquette 3D (maquette.js), qu'on tourne pour voir qui est sur les toits.
import { h, color } from './dom.js'; import { ecran } from '../core/ecran.js'; import { ERAS, siteDe } from '../world/layout.js'; import { toucheDe } from './keys.js'; import { etage, ombrer } from './relief.js'; import { colorer, createMaquette } from './maquette.js'; import { SURFACES } from '../player/physics.js';
/** Cases de relief par côté ; mètres montrés dans le coin ; un point de passage toutes les PAS s. */
const N = 256, PORTEE = 62, PAS = .25, LONG = 320;

export function createMini(ctx, root) {
  const cv = h('canvas'), g = cv.getContext('2d'), touche = h('kbd'), nord = h('span', 'Carte'), aide = h('p.aide-m'), el = h('div.mini', { hidden: true, 'aria-hidden': 'true' }, cv, h('p', nord, touche), aide); root.append(el);
  const M3 = createMaquette(ctx), o3 = { x: 0, y: 0, z: 0 }; let vuT = 0;
  const cartes = new Map(); let chantier = null, grande = false, attend = false /* demandée avant que le relief soit prêt : elle s'ouvrira seule */, T = { }, taille = 0, traces = new Map(), prochain = 0, tCle = 0;
  const couleurs = () => { const c = getComputedStyle(document.documentElement), v = k => c.getPropertyValue(k).trim(); T = { cible: v('--sang') || '#ff4b1f', trace: v('--glace') || '#9fd8e6', violet: v('--violet') || '#b36bff' }; }; couleurs(); ctx.events.on('settings', () => { couleurs(); taille = 0; });
  /** Relief d'une époque : des rayons verticaux, quelques-uns par image, dès que le lieu est monté. Rien à télécharger, et toujours d'accord avec ce que l'on touche. */
  ctx.events.on('era', ({ id }) => { traces.clear(); if (cartes.has(id)) return void (chantier = null); const S = siteDe(id), c = document.createElement('canvas'); c.width = c.height = N; chantier = { id, S, c, H: new Float32Array(N * N).fill(NaN), F: new Uint8Array(N * N), k: 0 }; });
  function creuser(ms) { const X = chantier; if (!X || !ctx.physics.ground) return; const fin = performance.now() + ms, pas = X.S.size / N; while (X.k < N * N) { for (let q = 0; q < 24 && X.k < N * N; q++, X.k++) { const y = ctx.physics.ground((X.k % N + .5) * pas - X.S.size / 2, ((X.k / N | 0) + .5) * pas - X.S.size / 2, 260); if (y != null) { X.H[X.k] = y; const t = ctx.physics.groundHit; X.F[X.k] = Math.max(0, SURFACES.indexOf(t.surface)) | (t.normal.y > .999 ? 16 : 0); } } if (performance.now() > fin) return; }
    X.T = ombrer(X.H, N, pas, X.S.lac ? X.S.waterY : null); X.teinte = () => X.V ??= colorer(X.T, X.F, ERAS[X.id]?.weather === 'snow', X.S.id); X.n = N; X.pas = pas; X.haut = X.H.reduce((a, b) => b > a ? b : a, -1e9); X.c.getContext('2d').putImageData(new ImageData(X.T, N, N), 0, 0); if (cartes.size > 2) cartes.delete(cartes.keys().next().value); cartes.set(X.id, X); chantier = null; }
  ctx.events.on('phase', e => { if (e.phase === 'countdown' || e.phase === 'menu') { traces.clear(); prochain = 0; } if (e.phase !== 'run' && e.phase !== 'paused' && e.phase !== 'countdown') bascule(false); });
  function bascule(v = !grande) { if (v && !cartes.has(ctx.era)) return void (attend = !attend); attend = false; if (v === grande) return; grande = v; taille = 0; el.classList.toggle('grande', v); document.getElementById('ui')?.classList.toggle('carte-3d', v); const I = ctx.player.input; if (I) I.carte = v ? { x: 0, y: 0 } : null; if (v) { M3.charge(cartes.get(ctx.era)); M3.ouvre(ctx.player); vuT = performance.now(); aide.textContent = ecran.mobile ? 'Glisse pour tourner, pince pour approcher, touche pour fermer' : I?.usingPad ? 'Stick droit : tourner' : 'Souris : tourner. Molette : approcher'; } }
  // au doigt : un appui bascule, glisser tourne la maquette, pincer approche
  const doigts = new Map(); let bouge = 0; el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!grande) return bascule(true); doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 1) bouge = 0; el.setPointerCapture?.(e.pointerId); });
  el.addEventListener('pointermove', e => { const q = doigts.get(e.pointerId); if (!q || !grande) return; const dx = e.clientX - q[0], dy = e.clientY - q[1], ecart = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; }, avant = doigts.size > 1 ? ecart() : 0; q[0] = e.clientX; q[1] = e.clientY; bouge += Math.abs(dx) + Math.abs(dy); if (avant) M3.approche(avant / ecart()); else M3.tourne(dx * .008, dy * .006); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { if (doigts.delete(e.pointerId) && !doigts.size && bouge < 9 && n === 'pointerup' && grande) bascule(false); });
  addEventListener('wheel', e => { if (!grande) return; e.stopImmediatePropagation(); e.preventDefault(); M3.approche(e.deltaY > 0 ? 1.12 : .89); }, { capture: true, passive: false });
  /** Qui est sur la carte : { a, c, nom, cible }. */
  function monde(engins) {
    const L = [], A = ctx.actors, multi = ctx.game.state.mode === 'multi'; for (const a of A?.list ?? []) if (a.pos && a.alive !== false) { if (a.kind === 'ghost') L.push({ a, c: a.trouble ? T.violet : T.trace, nom: a.label ?? '', petit: multi }); else if (a.kind === 'remote') L.push({ a, c: color(a.color, '#e9e4da'), nom: a.label ?? '', ami: true }); }
    if (engins) for (const v of ctx.vehicles?.list ?? []) if (v.signale && v.alive && !v.driver) L.push({ a: v, c: '#ffb22e', nom: '', engin: true, petit: true }); const C = A?.target; if (C?.pos && C.alive !== false && !C.cache) L.push({ a: C, c: T.cible, nom: 'Cible', cible: true }); return L;
  }
  const forme = { cible(x, y, r) { g.moveTo(x, y - r * 1.35); g.lineTo(x + r * 1.35, y); g.lineTo(x, y + r * 1.35); g.lineTo(x - r * 1.35, y); }, ami(x, y, r) { g.rect(x - r, y - r, 2 * r, 2 * r); }, trace(x, y, r) { g.arc(x, y, r, 0, 7); } };
  function point(q, x, y, r, dy, k) {
    if (q.engin) { g.beginPath(); g.arc(x, y, r * .95, 0, 7); g.moveTo(x - r * .95, y); g.lineTo(x + r * .95, y); g.moveTo(x, y); g.lineTo(x, y + r * .95); g.lineWidth = 4.5 * k; g.strokeStyle = '#0b0d10'; g.stroke(); g.lineWidth = 2 * k; g.strokeStyle = q.c; g.stroke(); return; } // un volant : engin à prendre
    g.beginPath(); forme[q.cible ? 'cible' : q.ami ? 'ami' : 'trace'](x, y, r); g.closePath(); g.fillStyle = q.c; g.strokeStyle = '#0b0d10'; g.lineWidth = 2 * k; g.stroke(); g.fill(); const e = etage(dy); if (!e) return;
    const s = r * .95, X = x + r + s * 1.35, Y = y; g.beginPath(); g.moveTo(X - s, Y + e * s * .6); g.lineTo(X + s, Y + e * s * .6); g.lineTo(X, Y - e * s * .85); g.closePath(); g.stroke(); g.fill();
  }
  /** La maquette, puis par-dessus : les trajets, les repères plantés comme des épingles, les noms. Derrière un bâtiment, un repère pâlit. */
  function dessine3() {
    const P = ctx.player, k = Math.min(2, devicePixelRatio || 1), b = cv.getBoundingClientRect(), W = Math.round(b.width * k), H = Math.round(b.height * k); if (!W) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const n = performance.now(), dt = Math.min(.1, (n - vuT) / 1000); vuT = n;
    const J = P.input?.carte; if (J && (J.x || J.y)) { M3.tourne(J.x * .004, J.y * .003); J.x = J.y = 0; } M3.charge(cartes.get(ctx.era)); M3.place(P, dt, b, innerWidth, innerHeight); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); const pr = (x, y, z) => { M3.projette(x, y, z, o3); return o3.z < 1 ? [o3.x * W, o3.y * H] : null; }, L = monde(true); g.lineJoin = g.lineCap = 'round';
    for (const [a, t] of traces) { const q = a === P ? { c: '#e9e4da' } : L.find(x => x.a === a); if (!q || q.cible) continue; g.beginPath(); let mv = true; for (let i = 0; i < t.length; i += 3) { const s = pr(t[i], t[i + 1] + .5, t[i + 2]); if (!s) { mv = true; continue; } if (mv) g.moveTo(s[0], s[1]); else g.lineTo(s[0], s[1]); mv = false; } g.strokeStyle = q.c; g.globalAlpha = a === P ? .5 : .75; g.lineWidth = 2.2 * k; g.stroke(); g.globalAlpha = 1; }
    if (ctx.game.state.mode === 'career') for (const l of ctx.level?.lore ?? []) if (!l.off && l.pos && Math.hypot(l.pos[0] - P.pos.x, l.pos[2] - P.pos.z) < 70) { const s = pr(l.pos[0], l.pos[1], l.pos[2]); if (!s) continue; g.fillStyle = '#0b0d10'; g.fillRect(s[0] - 5 * k, s[1] - 4 * k, 10 * k, 8 * k); g.fillStyle = '#e9e4da'; g.fillRect(s[0] - 3.5 * k, s[1] - 2.5 * k, 7 * k, 5 * k); }
    g.font = `600 ${Math.round(Math.max(13, b.height / 42) * k)}px "Hier Texte", system-ui, sans-serif`; g.textBaseline = 'middle'; const pris = [], r = 6.5 * k; L.sort((a, b) => !!a.cible - !!b.cible);
    for (const q of L) { const p = q.a.pos, pied = pr(p.x, p.y, p.z); if (!pied) continue; const tete = [pied[0], pied[1] - (q.cible ? 46 : q.engin ? 20 : 34) * k], masque = M3.cache(p.x, p.y + 1, p.z), dy = p.y - P.pos.y; g.globalAlpha = (q.petit && !q.engin ? .6 : 1) * (masque ? .55 : 1);
      g.beginPath(); g.ellipse(pied[0], pied[1], 5 * k, 2.6 * k, 0, 0, 7); g.fillStyle = q.c; g.fill(); g.beginPath(); g.moveTo(...pied); g.lineTo(...tete); g.lineWidth = 4 * k; g.strokeStyle = '#0b0d10'; g.stroke(); g.lineWidth = 2 * k; g.setLineDash(masque ? [4 * k, 4 * k] : []); g.strokeStyle = q.c; g.stroke(); g.setLineDash([]); point(q, tete[0], tete[1], r, 0, k); if (q.petit) { g.globalAlpha = 1; continue; }
      const e = etage(dy), t = q.nom + (e ? `  ${dy > 0 ? '+' : '−'}${Math.abs(Math.round(dy))} m` : ''), w = g.measureText(t).width, tx = tete[0] + r * 2.2 + w > W ? tete[0] - r * 2.2 - w : tete[0] + r * 2.2, ht = b.height / 36 * k + 8 * k; let y = tete[1]; for (let s = 0; s < 8 && pris.some(c => Math.abs(c[1] - y) < ht && tx < c[0] + c[2] && c[0] < tx + w); s++) y -= ht * .6; pris.push([tx, y, w]); g.lineWidth = 3.5 * k; g.strokeStyle = '#0b0d10'; g.strokeText(t, tx, y); g.fillStyle = q.c; g.fillText(t, tx, y); g.globalAlpha = 1; }
    // toi : une flèche couchée dans la maquette, qui montre où tu regardes
    { const p = P.pos, y = p.y + .6, t = Math.max(5, M3.vue.d * .034), s = Math.sin(P.yaw), c = Math.cos(P.yaw), f = (a, b) => pr(p.x - s * b + c * a, y, p.z - c * b - s * a), T4 = [f(0, t), f(t * .68, -t * .72), f(0, -t * .34), f(-t * .68, -t * .72)]; if (T4.every(Boolean)) { g.beginPath(); T4.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.lineWidth = 3.5 * k; g.strokeStyle = '#0b0d10'; g.stroke(); g.fillStyle = '#fff'; g.fill(); } }
  }
  function dessine() {
    if (grande) return dessine3();
    const P = ctx.player, S = ERAS[ctx.era] ? siteDe(ctx.era) : null; if (!S) return; const cote = cv.clientWidth, k = Math.min(2, devicePixelRatio || 1), W = Math.round(cote * k); if (!W) return; if (taille !== W) { taille = W; cv.width = cv.height = W; }
    const R = S.size / 2, X = cartes.get(ctx.era), z = W / 2 / PORTEE, cs = Math.cos(P.yaw), sn = Math.sin(P.yaw), M = W / 2;
    /** Du monde à l'image : le haut est devant toi. */
    const pose = (x, zz) => { x -= P.pos.x; zz -= P.pos.z; return [M + (x * cs - zz * sn) * z, M + (x * sn + zz * cs) * z]; };
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#12161b'; g.fillRect(0, 0, W, W); if (X) { g.imageSmoothingEnabled = true; { g.setTransform(z * cs, z * sn, -z * sn, z * cs, M - (P.pos.x * cs - P.pos.z * sn) * z, M - (P.pos.x * sn + P.pos.z * cs) * z); g.drawImage(X.c, -R, -R, S.size, S.size); g.setTransform(1, 0, 0, 1, 0, 0); } }
    const L = monde(); for (const [a, t] of traces) { const q = a === P ? { c: '#e9e4da' } : L.find(x => x.a === a); if (!q || q.cible) continue; g.beginPath(); let mv = true; for (let i = 0; i < t.length; i += 3) { const [x, y] = pose(t[i], t[i + 2]); if (mv) g.moveTo(x, y); else g.lineTo(x, y); mv = false; } g.strokeStyle = q.c; g.globalAlpha = a === P ? .4 : .6; g.lineWidth = 1.6 * k; g.stroke(); g.globalAlpha = 1; }
    if (ctx.game.state.mode === 'career') for (const l of ctx.level?.lore ?? []) if (!l.off && l.pos && Math.hypot(l.pos[0] - P.pos.x, l.pos[2] - P.pos.z) < 70) { const [x, y] = pose(l.pos[0], l.pos[2]); g.fillStyle = '#0b0d10'; g.fillRect(x - 5 * k, y - 4 * k, 10 * k, 8 * k); g.fillStyle = '#e9e4da'; g.fillRect(x - 3.5 * k, y - 2.5 * k, 7 * k, 5 * k); }
    const r = 4.6 * k, bord = 9 * k; L.sort((a, b) => !!a.cible - !!b.cible); for (const q of L) {
      const p = q.a.pos, dy = p.y - P.pos.y; let [x, y] = pose(p.x, p.z), loin = false; const dx = x - M, dv = y - M, d = Math.max(Math.abs(dx), Math.abs(dv)) / (M - bord); if (d > 1) { loin = true; x = M + dx / d; y = M + dv / d; }
      g.globalAlpha = q.petit ? .55 : 1; point(q, x, y, loin ? r * .72 : r, dy, k); g.globalAlpha = 1;
    }
    // toi : une flèche, toujours au-dessus du reste
    const [x, y] = pose(P.pos.x, P.pos.z), f = 7 * k; g.save(); g.translate(x, y); g.beginPath(); g.moveTo(0, -f * 1.15); g.lineTo(f * .8, f * .85); g.lineTo(0, f * .4); g.lineTo(-f * .8, f * .85); g.closePath(); g.lineWidth = 2.5 * k; g.strokeStyle = '#0b0d10'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore();
  }
  function noter() { const t = ctx.clock.t; if (t < prochain) return; prochain = t + PAS; const m = a => { let L = traces.get(a); if (!L) traces.set(a, L = []); L.push(a.pos.x, a.pos.y, a.pos.z); if (L.length > LONG * 3) L.splice(0, 3); }; m(ctx.player); for (const a of ctx.actors?.list ?? []) if ((a.kind === 'ghost' || a.kind === 'remote') && a.alive !== false && a.pos) m(a); for (const a of traces.keys()) if (a !== ctx.player && a.alive === false) traces.delete(a); }
  return {
    /** Tout le relief d'un coup, sous l'écran de chargement. */ async prepare() { while (chantier) { creuser(14); await new Promise(r => setTimeout(r, 0)); } },
    /** La touche de la carte. */ demande() { if (!el.hidden) bascule(); },
    el, bascule, maquette: M3, /** Après l'image du jeu. */ apres() { if (grande && !el.hidden) M3.dessine(); }, get grande() { return grande; }, get pret() { return cartes.has(ctx.era); }, dessine,
    /** montre : l'affichage de jeu est à l'écran. */
    update(montre) {
      if (chantier) creuser(montre ? 1.5 : 5); const G = ctx.game, ph = G?.state?.phase, I = ctx.player?.input, la = montre && (ph === 'run' || ph === 'countdown') && ctx.settings.mini !== 'non' && !ctx.ui.current && !G.cinema?.active && !G.scenes?.active && !document.documentElement.classList.contains('au-ralenti');
      if (el.hidden === la) { el.hidden = !la; if (!la) bascule(false); } if (!la) return; if (attend && cartes.has(ctx.era)) bascule(true); if (ph === 'run') noter(); if (performance.now() > tCle) { tCle = performance.now() + 900; const t = ecran.mobile || I?.usingPad ? '' : toucheDe(ctx, 'carte'); if (touche.textContent !== t) touche.textContent = t; } dessine();
    },
  };
}
