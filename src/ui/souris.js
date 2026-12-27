// Perte de la souris : si le navigateur refuse ou reprend le pointeur en course, on met en pause et on dit quoi faire, sans jamais laisser courir un joueur aveugle.
import { ecran } from '../core/ecran.js';
export function createSouris(ctx, ui) {
  pleinAuto(ctx); let t = 0; const live = () => !ui.current && ['intro', 'countdown', 'run'].includes(ctx.game?.state.phase), pad = () => ctx.player?.input?.usingPad || ui.nav.manette;
  // plein écran avec Échap gardé par le jeu : la pause s'ouvre sans quitter le plein écran
  addEventListener('keydown', e => { if (e.code === 'Escape' && !e.repeat && live() && ctx.game.state.phase !== 'intro') { e.stopPropagation(); ctx.game.pause(); } }, true);
  addEventListener('pointerdown', () => { if (live() && !ctx.player?.input?.locked) ctx.player?.lock?.(); });
  return {
    update() {
      const I = ctx.player?.input; if (!live() || !I || I.locked || pad() || ctx.essai && !ctx.essaiSouris) { t = 0; return; }
      if ((t += ctx.clock.realDt) < .5) return; t = 0; ctx.game.pause(); if (ui.current === 'pause') ui.show('pause', { souris: true });
    },
    /** Redemande la souris, puis relance. dire(texte) informe ; rend false s'il faut un clic du joueur. */
    async reprendre(dire, encore) {
      const g = ctx.game; if (pad() || ctx.essai && !ctx.essaiSouris) { g.resume(); return true; } const t0 = performance.now();
      for (;;) {
        if (await ctx.player.lock() !== false) { if (encore()) g.resume(); else ctx.player.unlock(); return true; }
        if (!encore()) return true; if (navigator.userActivation && !navigator.userActivation.isActive || performance.now() - t0 > 1900) return false;
        dire('Une seconde, le navigateur rend la souris…'); await new Promise(r => setTimeout(r, 140)); // Chrome refuse pendant un peu plus d'une seconde après Échap
      }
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
