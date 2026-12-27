// Fantôme violet, partie pure : le tir de près, le freinage de l'engin qu'il quitte, le rythme de ses ratés.
/** Tir sur le joueur : rafales courtes et larges, long préavis. Il gêne, il ne tue pas. */
export const TIR = { rate: 7, n: 2, pause: 2, wind: .5 }, PORTEE = 22, RIPOSTE = 40, FREIN = 1.2;
/** Trajet d'engin interrompu à t0 : il suit encore sa route en freinant (FREIN secondes), puis reste là. À poser à la place du Trajet d'origine (src/vehicles/trace.js). */
export function freine(T, t0, retard = 0) {
  return Object.assign(Object.create(T), { fin: t0 + FREIN, b: t0, x: null, at(t, o) { const s = Math.max(0, Math.min(FREIN, t - t0)), k = 1 - s / FREIN; T.at(t0 - retard + s - s * s / (2 * FREIN), o); o.vx *= k; o.vy *= k; o.vz *= k; o.regime *= k; o.frein = k > 0; o.klaxon = false; return o; } });
}
/** Ratés de l'image : calme, puis une secousse brève. rend la force 0..1 à chaque pas. */
export class Rates {
  constructor(hasard = Math.random) { this.h = hasard; this.k = 0; this.dans = .6; this.choc = 0; }
  bascule() { this.choc = 1; this.k = 1; }
  pas(dt) { this.choc = Math.max(0, this.choc - dt * 1.3); this.k = Math.max(0, this.k - dt * 5.5); if ((this.dans -= dt) <= 0) { this.dans = .9 + this.h() * 2.6; this.k = .55 + this.h() * .45; } return this.k; }
}
