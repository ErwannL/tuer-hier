// Temps du jeu. realDt : temps réel ; dt : temps simulé (ralenti, arrêt sur impact) ; t : chrono de la course.
export class Clock {
  /** Secondes pendant lesquelles le chrono, donc la cible et les traces, reste suspendu ; le joueur, lui, bouge. */
  hold = 0;
  t = 0; dt = 0; realDt = 0; real = 0; scale = 1; running = false;
  #stop = 0; #slow = []; #base = 1;
  hitstop(ms) { this.#stop = Math.max(this.#stop, ms / 1000); }
  /** Ralenti temporaire, avec retour progressif. */
  slowmo(scale, ms, ease = 0.25) { this.#slow.push({ scale, left: ms / 1000, ease }); }
  setBase(s) { this.#base = s; }
  clearEffects() { this.#stop = 0; this.#slow.length = 0; this.#base = 1; this.hold = 0; }
  /** Le temps du monde avance-t-il ? */
  get flows() { return this.running && !(this.hold > 0); }
  tick(realDt) {
    this.realDt = Math.min(realDt, 0.05); this.real += this.realDt;
    let s = this.#base;
    for (const e of this.#slow) { e.left -= this.realDt; s = Math.min(s, e.left > e.ease ? e.scale : e.scale + (1 - e.scale) * (1 - Math.max(0, e.left) / e.ease)); }
    this.#slow = this.#slow.filter(e => e.left > 0);
    if (this.#stop > 0) { this.#stop -= this.realDt; s = 0.02; }
    this.scale = s; this.dt = this.realDt * s;
    if (this.running) { if (this.hold > 0) this.hold = Math.max(0, this.hold - this.realDt); else this.t += this.dt; }
    return this.dt;
  }
}
