// Bus d'événements minimal. ctx.events.on(nom, fn) renvoie une fonction de désabonnement.
export class Emitter {
  #m = new Map();
  on(n, f) { let s = this.#m.get(n); if (!s) this.#m.set(n, s = new Set()); s.add(f); return () => s.delete(f); }
  emit(n, d) { const s = this.#m.get(n); if (s) for (const f of [...s]) f(d); }
}
