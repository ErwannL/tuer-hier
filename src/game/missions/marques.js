// Repères d'objectif à l'écran, dans le calque de l'interface en jeu (même dessin que les repères d'amis), et une ligne de suivi sous le chrono.
import { ecran } from '../../core/ecran.js'; import { Vector3 } from 'three'; import { avecTouches, onLayout } from '../../ui/keys.js';
const OS = '#e9e4da';
export function createMarques(ctx) {
  const v = new Vector3(), L = []; let ligne = null, cible = null, sous = null, texte = '', chaud = false;
  const root = () => ctx.ui.hud.el, relire = () => { clavier = -1; }; onLayout(relire); ctx.events.on('settings', relire); // touche changée : les étapes la montrent aussitôt
  function el(i) {
    if (L[i]) return L[i]; const e = document.createElement('div'), a = document.createElement('i'), s = document.createElement('span'); e.className = 'ami-m'; e.append(a, s); e.style.color = OS; Object.assign(a.style, { width: '12px', height: '12px', left: '-6px', top: '-6px', background: 'none', border: `2px solid ${OS}`, transform: 'rotate(45deg)', boxSizing: 'border-box', boxShadow: '0 0 3px #0e1013' }); Object.assign(s.style, { bottom: '14px', textShadow: '0 0 4px #0e1013, 0 0 2px #0e1013, 0 1px 1px #0e1013' });
    root().append(e); return L[i] = { e, s, on: false, t: '', m: '' };
  }
  // la bulle d'aide, accrochée à l'objet le plus proche : quoi faire ici, et une jauge qui se remplit quand il faut tenir
  let info = null, pas = null, fiche = null, rangs = [], clavier = 0, rangee = -1, vk = -1; const crée = (nom, ...e) => { const d = document.createElement(nom.split('.')[0]); d.className = nom.split('.')[1] ?? ''; d.append(...e); return d; };
  function bulle(p, X, Y, H) {
    if (!p) { if (info?.on) { info.on = false; info.e.classList.remove('la'); } return; }
    if (!info) { const t = crée('b.'), j = crée('i.'); info = { e: crée('div.info-m', t, crée('div.info-j', j)), t, j, on: false, m: '', x: '', k: -1 }; root().append(info.e); }
    const k = p.k == null ? -1 : Math.round(p.k * 100) / 100, m = `translate(${(ecran.L / 2 + X).toFixed(1)}px,${(H / 2 + Math.min(-H * .1, Math.max(Y, -H * .5 + 250))).toFixed(1)}px) translate(-50%,-100%)`; if (info.m !== m) info.e.style.transform = info.m = m; if (info.x !== p.aide) info.t.textContent = info.x = p.aide;
    if (info.k !== k) { info.e.classList.toggle('jauge-m', k >= 0); info.j.style.transform = `scaleX(${Math.max(0, k)})`; info.k = k; } if (!info.on) { info.on = true; info.e.classList.add('la'); }
  }
  const montre = (o, on) => { if (o.on !== on) { o.on = on; o.e.classList.toggle('la', on); } };
  return {
    /** points : [{ pos:[x,y,z] ou Vector3, nom, haut, cache, aide : texte de la bulle, k : jauge 0..1, vue : distance (m) où elle paraît }] */
    update(points) {
      const W = ecran.L, H = ecran.H, C = ctx.camera, me = ctx.player.pos, rx = W / 2 - 70, ry = H / 2 - 90; cible ??= root().querySelector('.cible-m'); const dit = !!(sous ??= root().querySelector('.sous-titres'))?.firstChild; let n = 0, B = null, BD = 1e9, BX = 0, BY = 0;
      for (const p of points) {
        if (p.cache) continue; const q = p.pos, x = q.x ?? q[0], y = q.y ?? q[1], z = q.z ?? q[2], d = Math.round(Math.hypot(x - me.x, y - me.y, z - me.z)); const pres = d < 4; if (pres && !p.aide) continue;
        v.set(x, y + (p.haut ?? 1.9), z).applyMatrix4(C.matrixWorldInverse); const dos = v.z > -.05; v.applyMatrix4(C.projectionMatrix); let X = v.x * W / 2, Y = -v.y * H / 2; if (dos) { X = -X; Y = Math.abs(Y) + H * .2; } const k = Math.hypot(X / rx, Y / ry); if (dos || k > 1) { X /= k; Y /= k; if (Y < -H * .3 && Math.abs(X) < W * .11) X = X < 0 ? -W * .11 : W * .11; } const chrono = Y < -H * .34 && Math.abs(X) < W * .1; /* jamais sur le chrono */
        if (p.aide && d < p.vue && d < BD && (pres || !dos && k <= 1)) { B = p; BD = d; BX = dos ? 0 : X; BY = (dos ? 0 : Y) - 34; } if (pres) continue; const o = el(n++);
        const m = `translate(${(W / 2 + X).toFixed(1)}px,${(H / 2 + Y).toFixed(1)}px)`, t = `${p.nom} ${d} m`; if (o.m !== m) o.e.style.transform = o.m = m; if (o.t !== t) o.s.textContent = o.t = t; o.X = X; o.Y = Y; let libre = true; for (let j = 0; j < n - 1 && libre; j++) libre = L[j].muet || Math.abs(L[j].X - X) > 150 || Math.abs(L[j].Y - Y) > 20; if (cible?.X !== undefined && cible.classList.contains('la') && Math.abs(cible.X - X) < 130 && Math.abs(cible.Y - Y) < 24) libre = false; if (chrono) libre = false; if (Y > H * .2 && (Math.abs(X) > W * .28 || dit)) libre = false; /* en bas : place aux munitions, à la santé et aux sous-titres ; le losange reste */ if (o.muet !== !libre) o.s.style.visibility = (o.muet = !libre) ? 'hidden' : ''; montre(o, true);
      }
      for (; n < L.length; n++) montre(L[n], false); bulle(B, BX, BY, H);
    },
    suivi(t = '', urgent = false) {
      if (!ligne) { ligne = document.createElement('p'); ligne.className = 'suivi-m'; Object.assign(ligne.style, { position: 'absolute', left: '50%', top: 'calc(2.2rem + (max(32px, 4.8rem) + 3.4rem + max(14px, 1.1875rem) * 1.7) * var(--hud, 1))', transform: 'translateX(-50%)', margin: '0', fontWeight: '600', fontSize: 'max(14px, 1.0625rem)', whiteSpace: 'nowrap', textShadow: '0 0 4px #0e1013, 0 1px 1px #0e1013', padding: '.15em .6em', background: '#0e1013a6' }); root().append(ligne); }
      if (t !== texte) ligne.textContent = texte = t; if (urgent !== chaud) { chaud = urgent; ligne.style.color = urgent ? '#ff4b1f' : ''; }
    },
    /** Le repère de la cible existe déjà dans l'interface : on le masque quand la mission la cache. */
    cible(visible) { cible ??= root().querySelector('.cible-m'); const s = visible ? '' : 'hidden'; if (cible && cible.style.visibility !== s) cible.style.visibility = s; },
    /** Les étapes de la mission : f est une fiche d'etapes.js, i la ligne en cours, k son avancement (0..1) ou rien. */
    etapes(f, i = 0, k) {
      const mode = ctx.player.input?.usingPad ? ctx.player.input.volant ? 2 : 1 : ctx.player.input?.tactile ? ctx.player.input.volant ? 4 : 3 : 0; if (f !== fiche || mode !== clavier) {
        clavier = mode;
        fiche = f; rangee = vk = -1; if (!pas) { pas = crée('div.guide'); root().append(pas); } pas.classList.toggle('la', !!f); pas.classList.toggle('alterne', f?.suite === false); if (!f) return;
        rangs = f.L.map(t => { const j = crée('i.'), u = crée('u.', j); return { e: crée('div.pas', crée('i.'), crée('span.', ...avecTouches(ctx, t.replace(/ ([?!:;])/g, '\u00a0$1'), n => crée('kbd.', n))), u), u, j }; }); pas.replaceChildren(crée('p.guide-t', 'Objectif'), ...rangs.map(r => r.e));
      } if (!f) return;
      if (i !== rangee) { rangee = i; vk = -1; rangs.forEach((r, j) => { r.e.className = 'pas' + (j === i ? ' ici' : j < i && f.suite !== false ? ' fait' : ''); r.u.className = ''; }); }
      const q = !(k > 0) ? 0 : Math.round(Math.min(1, k) * 50) / 50; if (q !== vk) { vk = q; const r = rangs[i]; r.u.className = q > 0 ? 'la' : ''; r.j.style.transform = `scaleX(${q})`; }
    },
    clear() { this.etapes(null); bulle(null); for (const o of L) montre(o, false); this.suivi(); this.cible(true); },
  };
}
