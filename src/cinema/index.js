// La scène de fin de l'acte II, vue du jeu : quand elle commence, comment on la passe, comment on choisit, ce qui vient après.
// Le jeu garde la main sur les règles (sauvegarde, fin obtenue) ; ici on ne fait que tourner le film et rendre un choix.
import { ecran, point } from '../core/ecran.js';
import { h } from '../ui/dom.js'; import { createArrivee, dedans } from './arrivee.js'; // film.js et son.js ne se chargent qu'à la dernière boucle
 import { L, T, suite } from './partition.js';
const GARDE = 1.2, TENIR = 1.5, FOND = { tirer2: 33.4, poser2: 45, stable2: 32.4 };
const manette = i => { try { for (const p of navigator.getGamepads?.() ?? []) if (p?.connected) { const b = p.buttons[i]; if (b && (b.pressed || b.value > .5)) return true; } } catch { /* refusé */ } return false; };
const axe = i => { try { for (const p of navigator.getGamepads?.() ?? []) if (p?.connected) return Math.abs(p.axes[i] ?? 0) > .18 ? p.axes[i] : 0; } catch { /* refusé */ } return 0; };
export function createCinema(ctx, game) {
  const arrivee = createArrivee(ctx); let film = null, son = null, attente = null, etat = null, rate = false, ordre = [], rang = 0, fini = null, tenu = 0, choixT = 0, appuiT = 0, dernier = 0, souris = false, dit = 0, lent = 0, images = 0, grand = false, pauseVue = false; const touche = new Set(), avant = {};
  const who = h('span.nom'), text = h('p.replique', { 'aria-live': 'polite' }), noir = h('i.noir'), aideT = h('span'), aideJ = h('i'), bPasser = h('button', 'Passer la scène'), aide = h('p.passer', aideT, h('u', aideJ), bPasser), jauge = h('i'), bTirer = h('button.tirer', 'Tirer'), bPoser = h('button.poser', h('span', 'Poser l’arme'), jauge), mode = h('p.mode'), choix = h('div.choisir', { hidden: true, role: 'group', 'aria-label': 'À toi de choisir' }, h('div', bTirer, bPoser), mode);
  const el = h('section.grandfilm', { hidden: true, 'aria-label': 'Scène de fin' }, noir, h('i.large.haut'), h('i.large.bas'), text, aide, choix); document.body.insertBefore(el, document.getElementById('ui'));
  const libre = () => etat && !ctx.ui.current && !game.frozen();
  /** Charge le film sans gêner : appelé dès la dernière boucle. */
  const prepare = () => attente ??= (async () => {
    if (!ctx.acteurs3d) throw Error('acteurs absents'); const [{ createFilm }, { createSon }] = await Promise.all([import('./film.js'), import('./son.js')]); film = await createFilm(ctx); try { await ctx.renderer.compileAsync(film.D.scene, ctx.camera); } catch { /* au premier rendu */ } son = createSon(ctx); return film;
  })().catch(e => { rate = true; console.warn('[cinéma] scène de fin indisponible :', e?.message); return null; });
  function resolution(haute) { // la scène remplace le jeu : on rend à l'échantillonnage le plus fin que la carte tient
    const q = ctx.settings.quality; if (haute && (ctx.essai || q === 'low' || q === 'medium')) return; if (haute === grand) return; grand = haute; if (!haute) return ctx.resize(); const but = q === 'ultra' ? 2160 : 1440, r = Math.min(2, Math.max(ctx.renderer.getPixelRatio(), but / ecran.H)); if (r > ctx.renderer.getPixelRatio()) { ctx.renderer.setPixelRatio(r); ctx.renderer.setSize(ecran.L, ecran.H, false); ctx.post.resize(ecran.L, ecran.H); } }
  function joue(id, t = 0) {
    const cb = { stable: etat.stable, depuis: id, t, bobine: k => son.bobine(k, film.bobines[k], film.S.t), dit(q, x, d) { text.className = 'replique' + (q === T ? ' toi' : q === L ? '' : ' recit'); text.replaceChildren(h('span', x)); const seul = ctx.settings.dialogues === 'auto', S = film.S; S.lu = seul || S.b.choix ? 0 : S.reel + Math.max(d, 1.1 + x.length * .065); dit = S.reel + (seul ? d + .7 : Math.max(d + .7, 2.5 + x.length * .11)); void who; }, noir(k) { noir.style.opacity = k; }, suite: apres };
    if (film.active) film.va(id, t); else { film.ouvre(cb); } montre(id);
  }
  function montre(id) { const c = id === 'choix'; el.classList.toggle('au-choix', c); choix.hidden = !c; aide.hidden = c; tenu = 0; jauge.style.transform = 'scaleX(0)'; if (c) { choixT = 0; mode.textContent = ctx.player.input?.usingPad ? 'RT : tirer. Maintiens B : poser l’arme.' : ecran.mobile ? 'Maintiens pour poser l’arme.' : 'Clic : tirer. Maintiens X : poser l’arme.'; ctx.player.viewmodel.reset?.(); } film.S.armeVue = c; }
  function apres(id) { if (etat.epilogue) return finir(); const k = ordre[++rang]; if (k) joue(k); void id; }
  function finir() { const f = fini; if (!f) return; fini = null; etat.fige = true; film.S.t = FOND[film.S.id] ?? film.S.t; film.fige(true); text.replaceChildren(); aide.hidden = true; el.classList.add('fond'); f(); }
  function ouvre(o) { etat = { epilogue: false, fige: false, ...o }; el.hidden = false; el.classList.remove('fond'); aide.hidden = false; aideT.textContent = ctx.player.input?.usingPad ? 'A : suite. Garde A : passer la scène.' : ecran.mobile ? 'Touche l’écran pour continuer.' : 'Clic ou Espace : suite. Garde Espace : passer la scène.'; bPasser.hidden = !ecran.mobile; appuiT = 0; souris = false; dernier = performance.now(); text.replaceChildren(); choix.hidden = true; lent = images = 0; film.fige(false); son.ouvre(); ctx.player.viewmodel.visible = false; resolution(true); document.documentElement.dataset.film = '1'; }
  /** Le joueur avance : phrase ou plan suivant. À la fin de la bobine, la suivante. */
  function avance() { const n = performance.now(); if (!libre() || etat.fige || film.choix || n - dernier < 250) return; dernier = n; text.replaceChildren(); film.S.lu = 0; const t = film.apres(); if (t != null) joue(film.S.id, t); else apres(film.S.id); }
  /** Il passe toute la scène : droit au choix, ou au panneau de fin. */
  function passer() { if (!libre() || etat.fige || film.choix) return; appuiT = 0; text.replaceChildren(); if (etat.epilogue) return finir(); rang = ordre.length - 1; joue('choix'); }
  function choisir(tir) { if (!libre() || !film.choix || choixT < GARDE) return; choix.hidden = true; if (tir) son.tir(); ctx.player.input?.rumble?.(tir ? 1 : .15, tir ? .8 : .3, tir ? 300 : 120); etat.choisi = true; game.ending(tir); }
  // --- commandes. Tout est écouté ici : le joueur est immobile et son arme désactivée.
  addEventListener('keydown', e => { if (!libre()) return; touche.add(e.code); if (e.repeat || etat.fige) return; if (film.choix) { if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { (e.code === 'ArrowLeft' ? bTirer : bPoser).focus(); e.preventDefault(); } if (/^(Enter|Space)$/.test(e.code)) { e.preventDefault(); if (document.activeElement === bTirer) choisir(true); } } else if (/^(Space|Enter)$/.test(e.code)) { e.preventDefault(); avance(); } });
  addEventListener('keyup', e => touche.delete(e.code)); addEventListener('blur', () => touche.clear());
  let doigt = null, appui = false;
  addEventListener('mousedown', e => { if (!libre() || etat.fige || e.sourceCapabilities?.firesTouchEvents || e.target?.closest?.('.grandfilm button')) return; if (film.choix) { if (e.button === 0 && !ecran.mobile) choisir(true); } else if (e.button === 0) { souris = true; avance(); } }); addEventListener('mouseup', () => { souris = false; }); bPasser.addEventListener('click', e => { e.stopPropagation(); passer(); });
  addEventListener('mousemove', e => { if (libre() && film.choix && Math.abs(e.movementX) < 400) film.regarde(e.movementX * .0011 * (ctx.settings.sens ?? 1), e.movementY * .0011 * (ctx.settings.sens ?? 1)); });
  addEventListener('touchstart', e => { if (!libre() || etat.fige || e.target?.closest?.('.grandfilm button')) return; const t = e.changedTouches[0]; doigt = { id: t.identifier, ...point(t) }; if (!film.choix) avance(); }, { passive: true });
  addEventListener('touchmove', e => { if (!libre() || !film.choix || !doigt) return; for (const t of e.changedTouches) if (t.identifier === doigt.id) { const q = point(t); film.regarde((doigt.x - q.x) * .0022, (doigt.y - q.y) * .0022); doigt.x = q.x; doigt.y = q.y; } }, { passive: true });
  bTirer.addEventListener('click', () => choisir(true)); bPoser.addEventListener('pointerdown', e => { appui = true; e.preventDefault(); }); for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, () => { appui = false; }); bPoser.addEventListener('contextmenu', e => e.preventDefault());
  const front = (k, on) => { const v = on && !avant[k]; avant[k] = on; return v; };
  const api = {
    prepare, el, get active() { return !!etat; }, get choix() { return !!etat && !!film?.choix; }, get film() { return film; }, get etat() { return etat; }, passer, choisir,
    /** La cible du jeu laisse sa place au film, tant qu'il peut se jouer. */
    remplace: () => !rate, avance,
    /** Le joueur approche : si le film est prêt, on lui prend la main en douceur (arrivee.js), puis le film s'ouvre. stable : personne n'a été abattu dans l'acte. */
    approche(p, stable) { if (etat || arrivee.active || rate || !film || !son || !dedans(p)) return false; arrivee.commence(() => { ouvre({ stable }); ordre = suite(stable); rang = 0; joue(ordre[0]); }); return true; }, arrivee,
    /** Épilogue d'une des trois fins ; promesse tenue quand le panneau peut venir. */
    async epilogue(id) { if (!await prepare() || !film.bobines[id]) return false; if (!etat) ouvre({ stable: id === 'stable2' }); else if (etat.fige) { film.fige(false); etat.fige = false; el.classList.remove('fond'); } etat.epilogue = true; return new Promise(r => { fini = () => r(true); joue(id); }); },
    ferme() { arrivee.annule(); if (!etat) return; etat = null; fini = null; film.ferme(); son.ferme(); el.hidden = true; el.classList.remove('fond', 'au-choix'); resolution(false); delete document.documentElement.dataset.film; ctx.player.viewmodel.visible = true; touche.clear(); appui = false; },
    /** Pause vue de l'extérieur de la boucle : le son se tait, les sous-titres restent. */
    pause(p) { if (!etat || p === pauseVue) return; pauseVue = p; el.classList.toggle('en-pause', p); son.pause(p); touche.clear(); appui = false; },
    update(dt) {
      if (!etat) return false; const F = film, S = F.S; if (!etat.fige) { if (front('a', manette(0) || manette(9) && false)) { if (!F.choix) avance(); } const garde = !F.choix && (touche.has('Space') || touche.has('Enter') || souris || manette(0)); appuiT = garde ? appuiT + dt : 0; aideJ.style.transform = `scaleX(${appuiT < .25 ? 0 : Math.min(1, appuiT / 1.1).toFixed(3)})`; if (appuiT > 1.1) passer(); if (!etat) return true; }
      if (F.choix && !etat.choisi) { choixT += dt; const pret = choixT > GARDE; choix.classList.toggle('pret', pret); F.regarde(axe(2) * dt * .9, axe(3) * dt * .7); if (front('rt', manette(7)) && pret) { choisir(true); return true; }
        const tient = pret && (touche.has('KeyX') || manette(1) || appui || document.activeElement === bPoser && (touche.has('Enter') || touche.has('Space'))); tenu = tient ? tenu + dt : Math.max(0, tenu - dt * 2.5); F.pose(Math.min(1, tenu / TENIR)); jauge.style.transform = `scaleX(${Math.min(1, tenu / TENIR)})`; if (tenu >= TENIR) { choisir(false); return true; } }
      F.update(dt); if (!etat) return true; son.update(S.t, S.L.vent ?? 0, dt); if (text.firstChild && S.reel > dit) text.replaceChildren(); ctx.player.viewmodel.visible = F.choix; const st = ctx.post.state; st.danger = st.speed = st.scope = st.focus = st.rewind = 0; st.health = 1;
      if (grand && ++images > 20) { lent += (dt - lent) * .05; if (images > 80 && lent > .024) resolution(false); } return true;
    },
  };
  return api;
}
