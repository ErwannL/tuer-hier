// Capture de la souris. Après Échap, Chrome la refuse un peu plus d'une seconde, puis exige un geste (Échap n'en est pas un). Le jeu n'attend pas et ne rouvre jamais la pause pour ça : on joue tout de suite, la souris tourne déjà la tête, et la capture revient dès que le navigateur l'accorde ou au premier clic, à la première touche.
import { ecran } from '../core/ecran.js';
import { h } from './dom.js';
export function createSouris(ctx, ui, root) {
  pleinAuto(ctx); let t = 0, essai = 0, dit = false; const live = () => !ui.current && ['intro', 'countdown', 'run'].includes(ctx.game?.state.phase), pad = () => ctx.player?.input?.usingPad || ui.nav.manette;
  const bulle = h('p.capture', { role: 'status', hidden: true }, 'Clique pour capturer la souris'); root?.append(bulle); const montre = v => { if (v !== dit) { dit = v; bulle.hidden = !v; } };
  // plein écran avec Échap gardé par le jeu : la pause s'ouvre sans quitter le plein écran. Un Échap déjà servi à fermer un écran (nav.js) ne rouvre rien.
  addEventListener('keydown', e => { if (e.code === 'Escape' && !e.repeat && !e.defaultPrevented && live() && ctx.game.state.phase !== 'intro') { e.stopPropagation(); ctx.game.pause(); } }, true);
  addEventListener('pointerdown', () => { if (live() && !ctx.player?.input?.locked) ctx.player?.lock?.(); });
  addEventListener('blur', () => { if (live() && !pad() && !ctx.player?.input?.locked && !(ctx.essai && !ctx.essaiSouris)) ctx.game.pause(); }); // on est parti dans une autre fenêtre pendant que la souris était libre
  return {
    update() {
      const I = ctx.player?.input; if (!live() || !I || I.locked || pad() || ctx.essai && !ctx.essaiSouris) { t = essai = 0; montre(false); return; }
      t += ctx.clock.realDt; if (t < 6 && (essai += ctx.clock.realDt) > .2) { essai = 0; I.lock(); } montre(t > 1.8);
    },
  };
}
export const enPlein = () => !!(document.fullscreenElement ?? document.webkitFullscreenElement);
export const pleinPossible = () => !!(document.fullscreenEnabled ?? document.webkitFullscreenEnabled);
/** Téléphone : plein écran et paysage au premier appui, puis à chaque retour dans un menu. Refusé deux fois, on n'insiste pas : la page se couche toute seule (core/ecran.js). */
export function pleinAuto(ctx) {
  if (!ecran.mobile) return; let refus = 0; addEventListener('click', () => { if (enPlein() || refus > 1 || !pleinPossible() || ctx.settings.pleinTact === false) return; pleinEcran(true).then(() => { refus = enPlein() ? 0 : refus + 1; }); }, true);
}
export async function pleinEcran(on) { try { if (on) { const r = document.documentElement; await (r.requestFullscreen ?? r.webkitRequestFullscreen).call(r, { navigationUI: 'hide' }); if (ecran.mobile) await screen.orientation?.lock?.('landscape')?.catch?.(() => {}); /* refusé sur iPhone : la page reste couchée par le jeu */ await navigator.keyboard?.lock?.(['Escape']); } else { navigator.keyboard?.unlock?.(); await (document.exitFullscreen ?? document.webkitExitFullscreen).call(document); } } catch { /* refusé dans une page intégrée */ } }
