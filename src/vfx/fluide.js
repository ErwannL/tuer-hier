// Fluidité : choix de la qualité au premier lancement, puis régulation en jeu. Pur (aucun accès au DOM ni à WebGL) : testé par fluide.test.js.

export const LEVELS = ['low', 'medium', 'high', 'ultra'];

/** Puissance estimée d'après le nom donné par le navigateur : 0 sans carte, 1 petite puce intégrée, 2 portable modeste, 3 milieu, 4 bonne, 5 très bonne, -1 inconnue. */
export function cardPower(name = '') {
  const s = String(name).toLowerCase(); let m;
  if (/swiftshader|llvmpipe|softpipe|basic render|software/.test(s)) return 0;
  if ((m = /rtx\s*(?:a|pro )?\s*(\d{4})/.exec(s))) { const g = +m[1][0], t = +m[1].slice(1) % 100; return m[1] < 2060 || t <= 50 && g <= 4 ? 3 : g >= 4 && t >= 70 || g === 3 && t >= 80 ? 5 : 4; }
  if ((m = /gtx?\s*(\d{3,4})/.exec(s))) { const n = +m[1]; return n >= 1000 ? (n < 1060 ? 2 : n === 1080 ? 4 : 3) : n >= 970 && n < 1000 ? 3 : n >= 950 ? 2 : 1; }
  if (/quadro|tesla/.test(s)) return 3; if (/\bmx\s?\d{3}/.test(s)) return 2; if (/nvidia|geforce/.test(s)) return 2;
  if ((m = /\brx\s*(\d{3,4})/.exec(s))) { const n = +m[1]; return n >= 9000 ? 5 : n >= 5000 ? (n % 1000 >= 800 ? 5 : n % 1000 >= 600 ? 4 : 3) : n >= 470 ? 3 : 2; }
  if (/\barc\b.*\b[ab]\d{3}/.test(s)) return 3; if (/\barc\b/.test(s)) return 2;
  if (/radeon.*(890m|880m|780m|760m|680m|660m)/.test(s)) return 2; if (/iris.*xe|iris\(r\) xe/.test(s)) return 2;
  if (/apple m\d+ (pro|max|ultra)/.test(s)) return 4; if (/apple m\d/.test(s)) return 3; if (/apple/.test(s)) return 2;
  if (/intel|hd graphics|uhd|vega|radeon|adreno|mali|powervr/.test(s)) return 1;
  return -1;
}
/** Qualité de départ. px : pixels réels de la fenêtre. */
export function pickQuality(name, px, cores = 8) {
  let p = cardPower(name); if (p < 0) p = cores >= 8 ? 3 : 2; const mp = px / 1e6;
  let q = p <= 1 ? 0 : p === 2 ? 1 : p === 5 ? 3 : 2;
  if (mp > 3 && p <= 3) q--; if (mp > 5 && p <= 4) q--; if (mp > 5 && p === 5) q = 2;
  return LEVELS[Math.max(0, q)];
}
/**
 * Verdict de la mesure sur l'écran titre : crans à monter ou descendre.
 * ms : durée médiane d'une image ; gpu : temps de la carte (0 si inconnu) ; sans temps de carte on ne monte jamais, l'écran bride peut-être.
 */
export function verdict(ms, gpu, q) {
  if (gpu > 0) return gpu > 26 ? -2 : gpu > 13.5 ? -1 : gpu < (q === 'high' ? 4 : 5) && ms < 18 && q !== 'ultra' ? 1 : 0;
  return ms > 34 ? -2 : ms > 19.5 ? -1 : 0;
}

/** Paliers en jeu, du moins au plus visible. Un palier sans effet dans la qualité courante est retiré. La sortie garde sa taille : seule la résolution interne baisse, l'anticrénelage temporel recompose.
 * fixe : résolution choisie par le joueur ; on allège d'abord les effets, et l'image interne ne descend jamais sous les deux tiers. */
export function ladder(Q, fixe = false) {
  const L = fixe ? [{ s: 1 }, { s: .9 }, { s: .9, vol: false }, { s: .8, vol: false }, { s: .8, vol: false, ao: false }, { s: .67, vol: false, ao: false }]
    : [{ s: 1 }, { s: .9 }, { s: .82 }, { s: .75 }, { s: .75, vol: false }, { s: .75, vol: false, ao: false }, { s: .64, vol: false, ao: false }, { s: .55, vol: false, ao: false }];
  const out = []; let last = ''; for (const x of L) { const o = { s: x.s, vol: Q.vol > 0 && x.vol !== false, ao: !!Q.ao && x.ao !== false }, k = JSON.stringify(o); if (k !== last) out.push(o); last = k; } return out;
}

/** Choix de résolution : rapport pixels / points CSS. 'auto' suit l'écran selon la qualité ; sinon la hauteur demandée, au plus 3840 de large (au-dessus de l'écran, l'image est réduite par le navigateur : suréchantillonnage). */
export function densite(choix, qualite, larg, haut, ecran = 1, max = 16384, mobile = false) {
  const H = { '1080': 1080, '1440': 1440, '2160': 2160 }[choix], k = H ? Math.min(H / haut, H * 16 / 9 / larg) : Math.min(ecran, (mobile ? { low: 1.5, medium: 2, high: 2.5, ultra: 3 } /* un point de téléphone est tout petit : l'image compte trois pixels par point */ : { low: 1, medium: 1.25, high: 1.5, ultra: 2 })[qualite] ?? 1.5);
  return Math.min(k, max / Math.max(larg, haut));
}

/**
 * Régulateur : feed(dt, gpu) à chaque image, en secondes et ms ; rend -1 (alléger), +1 (enrichir) ou 0.
 * But : 60 images par seconde au moins. Un écran rapide n'est ni bridé ni poussé : on n'enrichit que s'il reste une vraie marge.
 */
export class Governor {
  constructor(steps = 8) { this.steps = steps; this.level = 0; this.reset(); }
  reset() { this.avg = 1 / 60; this.slow = this.good = 0; this.wait = 10; this.rest = .8; this.stuck = 0; this.before = 0; this.vain = 0; this.vainFor = 0; this.lo = this.hi = 1; this.n = 0; this.refresh = 1 / 60; this.lower = false; }
  /** Images à ignorer (chargement, reprise). */
  hold(s = 1) { this.rest = Math.max(this.rest, s); this.slow = this.good = 0; }
  feed(dt, gpu = 0) {
    if (dt <= 0) return 0; if (dt > .004 && dt < this.lo) this.lo = dt; if (++this.n % 90 === 0) { this.refresh = Math.min(this.lo, this.hi); this.hi = this.lo; this.lo = 1; }
    if (this.rest > 0) { this.rest -= dt; this.avg += (Math.min(dt, .1) - this.avg) * .3; return 0; }
    this.avg += (Math.min(dt, .1) - this.avg) * .06; if (this.vainFor > 0) this.vainFor -= dt;
    const a = this.avg;
    if (a > 1 / 53) {
      this.good = 0; this.slow += dt;
      const cpu = gpu > 0 && gpu < 8 || this.vainFor > 0; // la carte attend le processeur : baisser l'image ne servirait à rien
      if (cpu || this.level >= this.steps - 1) { if (this.slow > 6) this.lower = true; return 0; }
      if (this.slow < (a > 1 / 36 ? .7 : 1.4)) return 0;
      if (this.before && a < .085 && a > this.before * .93) { if (++this.vain >= 2) { this.vain = 0; this.vainFor = 45; this.before = 0; this.slow = 0; return 0; } } else this.vain = 0;
      this.before = a; return this.#move(-1);
    }
    this.slow = 0; if (!this.level) return 0;
    const room = gpu > 0 ? gpu * 1.3 < 12.5 : this.refresh < 1 / 75 ? a < 1 / 82 : a < 1 / 57;
    this.good = room ? this.good + dt : 0; if (this.good < this.wait) return 0;
    this.wait = Math.min(90, this.wait * 1.7); this.before = 0; return this.#move(1); // l'attente s'allonge à chaque remontée : pas d'oscillation
  }
  #move(d) { this.level -= d; this.slow = this.good = 0; this.rest = .35; return d; }
}
