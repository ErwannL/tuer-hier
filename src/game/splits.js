// Points de passage : des cercles autour du Noyau. Deux parcours partis d'endroits différents s'y comparent quand même.
import { Playback } from './recorder.js';
export const RINGS = [120, 100, 80, 62, 46, 34, 24];
/** Heure du premier passage dans chaque cercle, ou null. */
export function ringTimes(rec) {
  const out = RINGS.map(() => null); let P; try { P = new Playback(rec); } catch { return out; } const o = {}, end = Math.min(rec.time, P.n / 15); let i = 0;
  P.at(0, o); while (i < RINGS.length && Math.hypot(o.x, o.z) < RINGS[i]) i++; // déjà dedans au départ : ce cercle ne compte pas
  for (let t = 0; t <= end && i < RINGS.length; t += 1 / 15) { P.at(t, o); while (i < RINGS.length && Math.hypot(o.x, o.z) < RINGS[i]) out[i++] = t; }
  return out;
}
export class Splits {
  /** refs : temps de passage de la trace à battre, changés en course si elle tombe. */
  start(x, z) { this.i = 0; this.last = null; const d = Math.hypot(x, z); while (this.i < RINGS.length && d < RINGS[this.i]) this.i++; }
  /** Rend { gap, ring } quand un cercle vient d'être franchi et que la référence y est passée. */
  step(t, x, z, ref) {
    const d = Math.hypot(x, z); let r = null; while (this.i < RINGS.length && d < RINGS[this.i]) { const k = ref?.[this.i]; if (k != null) r = { gap: t - k, ring: RINGS[this.i] }; this.i++; }
    if (r) this.last = r; return r;
  }
}
