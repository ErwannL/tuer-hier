// Interface de TUER HIER. createUI(ctx) -> { show, hide, current, hud, loading, cutscene }
import { h, store, calm } from './dom.js';
import { friseScreen } from './frise.js'; import { createNav } from './nav.js';
import { createHud, chapterIndex } from './hud.js';
import { screens } from './screens.js';
import { settingsScreen } from './settings.js';
import { playLines } from './lines.js';
import { aide, cinema, pose, sceneScreens } from './scenes.js';
import { enrolementScreens } from './enrolement.js'; import { createJuice } from './juice.js'; import { createCoach } from './coach.js'; import { agentScreen } from './agent.js';
import { createLook } from './look.js'; import { createSouris, pleinEcran } from './souris.js'; import { createManche } from './manche.js'; import { createMini } from './minicarte.js'; import { createTactile } from './tactile.js'; import { ecran } from '../core/ecran.js';
import { CHAPTERS, ENDINGS, finaleDe } from '../story/story.js';
import { ERAS } from '../world/layout.js';

export function createUI(ctx) {
  const root = document.getElementById('ui') ?? document.body.appendChild(h('div', { id: 'ui' }));
  const hudRoot = h('div'), stage = h('div.scene-ui'); const over = h('div'); root.replaceChildren(hudRoot, over, stage);
  const nav = createNav(ctx, root), hud = createHud(ctx, hudRoot); let live = null;
  const juice = createJuice(ctx, over, () => ui.current), coach = createCoach(ctx, over), hudUpdate = hud.update; const manche = createManche(ctx, hudRoot); hud.update = dt => { hudUpdate(dt); juice.update(dt); coach.update(dt); manche.update(); souris.update(); tactile.update(); mini.update(!hud.el.hidden); };
  let boot = true, floor = 0; const look = createLook(ctx, root);
  const kit = {
    ctx, nav, pleinEcran, get calm() { return calm(); }, show: (n, d) => ui.show(n, d), hide: () => ui.hide(), back: () => ui.show('title'),
    /** Écran d'où une boucle est rejouée ('career' ou 'frise') : on y revient en quittant. Le menu principal l'oublie. */
    depuis: null, lance(c, l, depuis) { kit.depuis = depuis; return ctx.game?.startCareer?.(c, l); },
    backBtn: (fn = kit.back, t = 'Retour') => h('button.retour', { 'data-retour': true, on: { click: () => fn() } }, h('span', { 'aria-hidden': 'true' }, '←'), t),
    apply(patch) { if (ctx.game?.applySettings) ctx.game.applySettings(patch); else { Object.assign(ctx.settings ??= {}, patch); ctx.events?.emit('settings', { settings: ctx.settings }); } },
  };
  /** L'écran de chargement s'efface sur ce qui le suit, au lieu de claquer. */
  const estompe = () => { const e = live?.el; if (ui.current !== 'loading' || !e || calm()) return; const x = e.cloneNode(true); x.classList.add('part-c'); x.inert = true; over.after(x); setTimeout(() => x.remove(), 750); };
  const drop = () => { estompe(); live?.off?.(); live = null; stage.replaceChildren(); nav.close(); };
  const fondu = h('i.fondu', { 'aria-hidden': 'true' }); let teinte = 0;
  const mount = (name, o) => { drop(); live = o; ui.current = name; stage.append(o.el); document.documentElement.dataset.ecran = name; nav.open(o.el, o); o.after?.(); };
  const ui = {
    current: null, hud, nav,
    show(name, data) {
      if (name !== 'loading') boot = false;
      if (name === 'title' && !store.get('alerte')) return mount('alerte', screens.alerte(kit, { then: () => ui.show('title', data) }));
      const f = name === 'settings' ? settingsScreen : name === 'agent' ? agentScreen : name === 'frise' ? friseScreen : sceneScreens[name] ?? enrolementScreens[name] ?? screens[name]; if (!f) return console.warn('[ui] écran inconnu', name);
      nav.emit('open'); mount(name, f(kit, data ?? {}));
    },
    /** En quittant la carrière : l'écran où la boucle a été choisie, sur son chapitre ; sinon le menu principal. */
    menu(chapitre) { ui.show(kit.depuis ?? 'title', { chapitre }); },
    hide() { if (boot && ui.current === 'loading') return; drop(); ui.current = null; delete document.documentElement.dataset.ecran; },
    /** Barre de chargement. p de 0 à 1 ; 0 avec un texte : panne. La barre ne recule jamais : pendant le démarrage, l'étape « époque » (0 à 1) n'avance que dans sa part. */
    loading(p, txt) {
      if (ui.current !== 'loading') { floor = 0; ui.show('loading'); } if (!(p > 0)) return kit.setLoading(floor, txt, true); if (boot && p >= 1 && !txt) return;
      p = Math.min(1, p); if (p < floor) p = floor + (boot ? p * .1 : 0); else floor = p; kit.setLoading(p, txt);
    },
    /**
     * Dialogue par-dessus la scène vivante. id : 'intro:c3', 'outro:c3', 'after:c3:1' (boucle 1), 'fin:tirer', 'finale:unmask',
     * ou directement [{ who, text }]. Un numéro nu ('intro-0') est un index de chapitre. Promesse tenue à la fin ou si on passe.
     */
    async cutscene(id) {
      const c = resolve(id); if (!c?.lines?.length) return; const attend = { el: h('section.ecran') }; mount('cutscene', attend); await ui.couvre(420); if (live !== attend) return void ui.decouvre(300); queueMicrotask(() => ui.decouvre(650)); // on ferme les yeux sur le jeu, on les rouvre sur la scène
      if (ctx.game?.scenes?.has(id)) { const o = cinema(kit, id, c); mount('cutscene', o); await o.fini; if (live === o) { ui.couvre(0); ui.hide(); ui.decouvre(600); } return; } // plans en 3D ; sinon, texte seul
      const ctl = {}, host = h('div.paroles'), el = h('section.ecran.scene', { class: c.title ? 'titree' : '' }, c.title && h('header', h('p', c.over), h('h1', c.title)), host, aide(() => ctl.skip())), suite = pose(() => ctl.next());
      el.addEventListener('click', suite); const o = { el, back: () => ctl.skip(), enter: suite, keys: k => { if (k === 'PadStart') ctl.skip(); else if (/Space|Enter|PadA|ArrowRight/.test(k)) suite(); } };
      mount('cutscene', o); await playLines(host, c.lines, ctl, { auto: ctx.settings?.dialogues === 'auto' }); if (live === o) { ui.couvre(0); ui.hide(); ui.decouvre(600); }
    },
    /** Voile entre le jeu et une scène : couvre(ms, 'noir' | 'sable') tient sa promesse quand l'image est cachée ; decouvre(ms) la rend. Le dernier appel gagne. */
    couvre(ms = 400, ton = 'noir') { const n = ++teinte; if (!fondu.isConnected) root.append(fondu); fondu.className = 'fondu ' + ton; fondu.style.transition = `opacity ${ms}ms ease-in`; void fondu.offsetWidth; fondu.style.opacity = 1; return new Promise(r => setTimeout(() => r(n === teinte), ms)); },
    decouvre(ms = 600) { teinte++; fondu.style.transition = `opacity ${ms}ms ease-out`; void fondu.offsetWidth; fondu.style.opacity = 0; },
  };
  const doigts = h('div'); root.insertBefore(doigts, stage); if (ecran.mobile) root.append(h('p.tourne', { 'aria-hidden': 'true' }, 'Tourne ton téléphone')); const tactile = createTactile(ctx, ui, doigts), mini = ui.mini = createMini(ctx, doigts), souris = createSouris(ctx, ui, over); look.apply();
  function resolve(id) {
    if (Array.isArray(id)) return { lines: id }; if (id?.lines) return id; const s = String(id ?? '').toLowerCase();
    if (/finale/.test(s)) { const F = finaleDe(chapterIndex(ctx.game?.state?.chapter)); return { lines: F[Object.keys(F).find(k => s.includes(k)) ?? 'unmask'] }; }
    const e = Object.keys(ENDINGS).reverse().find(k => s.includes(k)); if (e) return { lines: ENDINGS[e].lines };
    const m = /c(\d)/.exec(s), era = CHAPTERS.findIndex(c => s.includes(c.era)), i = m ? m[1] - 1 : era >= 0 ? era : /\d/.test(s) ? parseInt(s.match(/\d/)[0], 10) : chapterIndex(ctx.game?.state?.chapter), C = CHAPTERS[i]; if (!C) return null;
    if (/after|apres/.test(s)) return { lines: C.loops[parseInt(s.match(/(\d+)\D*$/)?.[1] ?? '0', 10)]?.after };
    return /outro/.test(s) ? { lines: C.outro } : { lines: C.intro, title: C.title, over: `Chapitre ${i + 1}. ${ERAS[C.era].name}` };
  }
  return ui;
}
