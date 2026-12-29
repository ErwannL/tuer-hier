// Points de passage : des cercles autour du Noyau. Deux parcours partis d'endroits différents s'y comparent quand même.
import { Playback } from './recorder.js';
export const RINGS = [120, 100, 80, 62, 46, 34, 24];
/** Heure du premier passage dans chaque cercle, ou null. */
export function ringTimes(rec) {
  const out = RINGS.map(() => null); let P; try { P = new Playback(rec); } catch { return out; } const o = {}, end = Math.min(rec.time, P.n / 15); let i = 0;
  P.at(0, o); while (i < RINGS.length && Math.hypot(o.x, o.z) < RINGS[i]) i++; // déjà dedans au départ : ce cercle ne compte pas
  let avant = Math.hypot(o.x, o.z); for (let t = 0; t <= end && i < RINGS.length; t += 1 / 15) { P.at(t, o); const d = Math.hypot(o.x, o.z); while (i < RINGS.length && d < RINGS[i]) { out[i] = Math.max(0, t - Math.max(0, Math.min(1, (RINGS[i] - d) / (avant - d || 1))) / 15); i++; } avant = d; } // l'instant exact entre deux images enregistrées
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

// ---------- tronçons ----------
/** Durée de chaque tronçon d'une course : c[i] pour aller jusqu'au cercle i, puis f = [cercles passés, temps jusqu'au coup final]. */
export function troncons(T, time) {
  let avant = 0, n = 0; const c = T.map((t, i) => { if (t == null) return null; const d = t - avant; avant = t; n = i + 1; return d; }); return { c, f: [n, time - avant] };
}
export const emptyTroncons = () => ({ c: RINGS.map(() => null), f: Array(RINGS.length + 1).fill(null) });
const plus = (a, b) => a == null ? b : b == null ? a : Math.min(a, b);
/** Garde le meilleur de chaque tronçon. Le dernier ne se compare qu'à ceux tirés depuis le même cercle. */
export function mieux(best, tr) { const B = best ?? emptyTroncons(), o = { c: B.c.map((x, i) => plus(x, tr.c[i])), f: [...B.f] }; o.f[tr.f[0]] = plus(o.f[tr.f[0]], tr.f[1]); return o; }
/** Deux jeux de meilleurs tronçons en un seul. */
export const joindre = (a, b) => a && b ? { c: a.c.map((x, i) => plus(x, b.c[i])), f: a.f.map((x, i) => plus(x, b.f[i])) } : a ?? b;
/** Ce que la course a fait de chaque tronçon : [{ nom, t, gap, record }], gap null la première fois. */
export function bilanTroncons(tr, best) {
  const L = [], un = (nom, t, b) => L.push({ nom, t, gap: b == null ? null : t - b, record: b != null && t < b - .02 }); tr.c.forEach((t, i) => { if (t != null) un(RINGS[i] + ' m', t, best?.c[i]); }); un('Tir', tr.f[1], best?.f[tr.f[0]]); return L;
}
/** Tous tes meilleurs tronçons bout à bout : un temps que tu sais déjà faire, morceau par morceau. null s'il en manque. */
export function ideal(B) { if (!B) return null; let s = 0, m = null; for (let i = 0; i <= RINGS.length; i++) { if (B.f[i] != null) m = plus(m, s + B.f[i]); if (i < RINGS.length) s += B.c[i] ?? 0; } return m; }
export function cleanTroncons(x) { const ok = (L, n) => Array.isArray(L) && L.length === n, v = q => Number.isFinite(q) && q >= 0 && q < 600 ? q : null; return x && ok(x.c, RINGS.length) && ok(x.f, RINGS.length + 1) ? { c: x.c.map(v), f: x.f.map(v) } : null; }
