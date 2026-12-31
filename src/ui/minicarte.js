// Mini-carte : le vrai relief vu de dessus (toits compris), toi au centre, tes traces en solo, tes amis en salon.
// ▲ ou ▼ à côté d'un point : il est plus haut ou plus bas que toi. Un appui (ou Tab) ouvre la grande carte, qui dit de combien.
import { h, color } from './dom.js'; import { ecran } from '../core/ecran.js'; import { ERAS, siteDe } from '../world/layout.js'; import { toucheDe } from './keys.js'; import { etage, ombrer } from './relief.js';
/** Cases de relief par côté ; mètres montrés dans le coin ; un point de passage toutes les PAS s. */
const N = 256, PORTEE = 62, PAS = .25, LONG = 320;

export function createMini(ctx, root) {
  const cv = h('canvas'), g = cv.getContext('2d'), touche = h('kbd'), nord = h('span', 'Carte'), el = h('div.mini', { hidden: true, 'aria-hidden': 'true' }, cv, h('p', nord, touche)); root.append(el);
  const cartes = new Map(); let chantier = null, grande = false, T = { }, taille = 0, traces = new Map(), prochain = 0, tCle = 0;
  const couleurs = () => { const c = getComputedStyle(document.documentElement), v = k => c.getPropertyValue(k).trim(); T = { cible: v('--sang') || '#ff4b1f', trace: v('--glace') || '#9fd8e6', violet: v('--violet') || '#b36bff' }; }; couleurs(); ctx.events.on('settings', () => { couleurs(); taille = 0; });
  /** Relief d'une époque : des rayons verticaux, quelques-uns par image, dès que le lieu est monté. Rien à télécharger, et toujours d'accord avec ce que l'on touche. */
  ctx.events.on('era', ({ id }) => { traces.clear(); if (cartes.has(id)) return void (chantier = null); const S = siteDe(id), c = document.createElement('canvas'); c.width = c.height = N; chantier = { id, S, c, H: new Float32Array(N * N).fill(NaN), k: 0 }; });
  function creuser(ms) { const X = chantier; if (!X || !ctx.physics.ground) return; const fin = performance.now() + ms, pas = X.S.size / N; while (X.k < N * N) { for (let q = 0; q < 24 && X.k < N * N; q++, X.k++) { const y = ctx.physics.ground((X.k % N + .5) * pas - X.S.size / 2, ((X.k / N | 0) + .5) * pas - X.S.size / 2, 260); if (y != null) X.H[X.k] = y; } if (performance.now() > fin) return; }
    X.c.getContext('2d').putImageData(new ImageData(ombrer(X.H, N, pas, X.S.lac ? X.S.waterY : null), N, N), 0, 0); if (cartes.size > 2) cartes.delete(cartes.keys().next().value); cartes.set(X.id, X); chantier = null; }
  ctx.events.on('phase', e => { if (e.phase === 'countdown' || e.phase === 'menu') { traces.clear(); prochain = 0; } if (e.phase !== 'run' && e.phase !== 'paused' && e.phase !== 'countdown') bascule(false); });
  function bascule(v = !grande) { if (v === grande) return; grande = v; taille = 0; el.classList.toggle('grande', v); }
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bascule(); });
  /** Qui est sur la carte : { a, c, nom, cible }. */
  function monde() {
    const L = [], A = ctx.actors, multi = ctx.game.state.mode === 'multi'; for (const a of A?.list ?? []) if (a.pos && a.alive !== false) { if (a.kind === 'ghost') L.push({ a, c: a.trouble ? T.violet : T.trace, nom: a.label ?? '', petit: multi }); else if (a.kind === 'remote') L.push({ a, c: color(a.color, '#e9e4da'), nom: a.label ?? '', ami: true }); }
    const C = A?.target; if (C?.pos && C.alive !== false && !C.cache) L.push({ a: C, c: T.cible, nom: 'Cible', cible: true }); return L;
  }
  const forme = { cible(x, y, r) { g.moveTo(x, y - r * 1.35); g.lineTo(x + r * 1.35, y); g.lineTo(x, y + r * 1.35); g.lineTo(x - r * 1.35, y); }, ami(x, y, r) { g.rect(x - r, y - r, 2 * r, 2 * r); }, trace(x, y, r) { g.arc(x, y, r, 0, 7); } };
  function point(q, x, y, r, dy, k) {
    g.beginPath(); forme[q.cible ? 'cible' : q.ami ? 'ami' : 'trace'](x, y, r); g.closePath(); g.fillStyle = q.c; g.strokeStyle = '#0b0d10'; g.lineWidth = 2 * k; g.stroke(); g.fill(); const e = etage(dy); if (!e) return;
    const s = r * .95, X = x + r + s * 1.35, Y = y; g.beginPath(); g.moveTo(X - s, Y + e * s * .6); g.lineTo(X + s, Y + e * s * .6); g.lineTo(X, Y - e * s * .85); g.closePath(); g.stroke(); g.fill();
  }
  function dessine() {
    const P = ctx.player, S = ERAS[ctx.era] ? siteDe(ctx.era) : null; if (!S) return; const cote = cv.clientWidth, k = Math.min(2, devicePixelRatio || 1), W = Math.round(cote * k); if (!W) return; if (taille !== W) { taille = W; cv.width = cv.height = W; }
    const R = S.size / 2, X = cartes.get(ctx.era), z = grande ? W / S.size : W / 2 / PORTEE, cs = Math.cos(P.yaw), sn = Math.sin(P.yaw), M = W / 2;
    /** Du monde à l'image. Dans le coin, le haut est devant toi ; en grand, le nord est en haut. */
    const pose = grande ? (x, zz) => [(x + R) * z, (zz + R) * z] : (x, zz) => { x -= P.pos.x; zz -= P.pos.z; return [M + (x * cs - zz * sn) * z, M + (x * sn + zz * cs) * z]; };
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#12161b'; g.fillRect(0, 0, W, W); if (X) { g.imageSmoothingEnabled = true; if (grande) g.drawImage(X.c, 0, 0, W, W); else { g.setTransform(z * cs, z * sn, -z * sn, z * cs, M - (P.pos.x * cs - P.pos.z * sn) * z, M - (P.pos.x * sn + P.pos.z * cs) * z); g.drawImage(X.c, -R, -R, S.size, S.size); g.setTransform(1, 0, 0, 1, 0, 0); } }
    const L = monde(); for (const [a, t] of traces) { const q = a === P ? { c: '#e9e4da' } : L.find(x => x.a === a); if (!q || q.cible) continue; g.beginPath(); let mv = true; for (let i = 0; i < t.length; i += 2) { const [x, y] = pose(t[i], t[i + 1]); if (mv) g.moveTo(x, y); else g.lineTo(x, y); mv = false; } g.strokeStyle = q.c; g.globalAlpha = a === P ? .4 : .6; g.lineWidth = (grande ? 2 : 1.6) * k; g.stroke(); g.globalAlpha = 1; }
    if (ctx.game.state.mode === 'career') for (const l of ctx.level?.lore ?? []) if (!l.off && l.pos && Math.hypot(l.pos[0] - P.pos.x, l.pos[2] - P.pos.z) < 70) { const [x, y] = pose(l.pos[0], l.pos[2]); g.fillStyle = '#0b0d10'; g.fillRect(x - 5 * k, y - 4 * k, 10 * k, 8 * k); g.fillStyle = '#e9e4da'; g.fillRect(x - 3.5 * k, y - 2.5 * k, 7 * k, 5 * k); }
    const r = (grande ? 6 : 4.6) * k, bord = 9 * k; if (grande) { g.font = `600 ${Math.round(Math.max(12, cote / 46) * k)}px "Hier Texte", system-ui, sans-serif`; g.textBaseline = 'middle'; }
    const pris = []; L.sort((a, b) => !!a.cible - !!b.cible); for (const q of L) {
      const p = q.a.pos, dy = p.y - P.pos.y; let [x, y] = pose(p.x, p.z), loin = false; const dx = x - M, dv = y - M, d = Math.max(Math.abs(dx), Math.abs(dv)) / (M - bord); if (!grande && d > 1) { loin = true; x = M + dx / d; y = M + dv / d; }
      g.globalAlpha = q.petit ? .55 : 1; point(q, x, y, loin ? r * .72 : r, dy, k); g.globalAlpha = 1; if (!grande || q.petit) continue; const e = etage(dy), t = q.nom + (e ? `  ${dy > 0 ? '+' : '−'}${Math.abs(Math.round(dy))} m` : ''), w = g.measureText(t).width, G = x + r * 4 + w > W; const tx = G ? x - r * 2 - w : x + r * (e ? 4 : 2), ht = cote / 40 * k + 8 * k; for (let s = 0; s < 6 && pris.some(b => Math.abs(b[1] - y) < ht && tx < b[0] + b[2] && b[0] < tx + w); s++) y += ht * .6; pris.push([tx, y, w]); /* deux noms ne se couvrent pas */ g.lineWidth = 3.5 * k; g.strokeStyle = '#0b0d10'; g.strokeText(t, tx, y); g.fillStyle = q.c; g.fillText(t, tx, y);
    }
    // toi : une flèche, toujours au-dessus du reste
    const [x, y] = pose(P.pos.x, P.pos.z), a = grande ? -P.yaw : 0, f = (grande ? 9 : 7) * k; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -f * 1.15); g.lineTo(f * .8, f * .85); g.lineTo(0, f * .4); g.lineTo(-f * .8, f * .85); g.closePath(); g.lineWidth = 2.5 * k; g.strokeStyle = '#0b0d10'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore();
  }
  function noter() { const t = ctx.clock.t; if (t < prochain) return; prochain = t + PAS; const m = a => { let L = traces.get(a); if (!L) traces.set(a, L = []); L.push(a.pos.x, a.pos.z); if (L.length > LONG * 2) L.splice(0, 2); }; m(ctx.player); for (const a of ctx.actors?.list ?? []) if ((a.kind === 'ghost' || a.kind === 'remote') && a.alive !== false && a.pos) m(a); for (const a of traces.keys()) if (a !== ctx.player && a.alive === false) traces.delete(a); }
  return {
    /** Tout le relief d'un coup, sous l'écran de chargement. */ async prepare() { while (chantier) { creuser(14); await new Promise(r => setTimeout(r, 0)); } },
    el, bascule, get grande() { return grande; }, get pret() { return cartes.has(ctx.era); }, dessine,
    /** montre : l'affichage de jeu est à l'écran. */
    update(montre) {
      if (chantier) creuser(montre ? 1.5 : 5); const G = ctx.game, ph = G?.state?.phase, I = ctx.player?.input, veut = I?.pressed?.('carte'), la = montre && (ph === 'run' || ph === 'countdown') && ctx.settings.mini !== 'non' && !ctx.ui.current && !G.cinema?.active && !G.scenes?.active && !document.documentElement.classList.contains('au-ralenti');
      if (el.hidden === la) { el.hidden = !la; if (!la) bascule(false); } if (!la) return; if (veut) bascule(); if (ph === 'run') noter(); if (performance.now() > tCle) { tCle = performance.now() + 900; const t = ecran.mobile || I?.usingPad ? '' : toucheDe(ctx, 'carte'); if (touche.textContent !== t) touche.textContent = t; } dessine();
    },
  };
}
