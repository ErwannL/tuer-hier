// Cinématiques de l'acte II (chapitres 6 à 9 et leurs trois fins). Même format que plans.js, mais chaque scène tient sur un petit plateau :
// LIEUX dit où il se trouve sur la carte, tout le reste est écrit en mètres autour de lui. Le bâti bouge ? On déplace le plateau, la scène suit.
// Les plans « fin:…2 » sont provisoires : l'agent « final » les remplace.
import { sol } from '../../sites/ville/relief.js'; import { height } from '../../sites/desert/relief.js';
const PI = Math.PI;
/** Plateau : x est, z sud, tourné de ry ; L(a, b, c) rend le point du monde (a droite, b haut, c devant). */
function lieu(site, x, z, ry) { const y = site === 'ville' ? sol(z) : height(x, z), c = Math.cos(ry), s = Math.sin(ry), L = (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c]; return Object.assign(L, { site, ry, o: [x, y, z] }); }
export const LIEUX = {
  banc: lieu('ville', 14, 14, -2.356), arret: lieu('ville', 4, 120.25, PI / 2), seuil: lieu('ville', -26, -26, PI / 4), atelier: lieu('ville', 26, -26, -PI / 4), rue: lieu('ville', 110.2, -30, PI),
  tour: lieu('desert', 0, 0, 0), cour: lieu('desert', 0, 27, PI), camion: lieu('desert', -28, 28, .9), fenetre: lieu('desert', 54, 64, -PI / 2 - .3), table: lieu('desert', -24, -26, .8),
};
const { banc, arret, seuil, atelier, rue, tour, cour, camion, fenetre, table } = LIEUX;
/** Écrit un plan en coordonnées du plateau. */
const p = (L, o, acte) => ({ ...o, cam: o.cam.map(q => L(...q)), vise: o.vise.map(q => L(...q)), acte: s => acte?.(outils(s, L)) });
/** Le monde entier : pour les plans d'ensemble. */
const vol = (o, acte) => ({ ...o, acte: s => acte?.(outils(s, tour)) });
function outils(s, L) {
  const pt = q => { const [x, , z] = L(q[0], 0, q[1]); return [x, z]; };
  return { s, ob: (nom, a = 0, b = 0, c = 0, ry = 0, sur = false) => s.objet(nom, ...L(a, b, c), L.ry + ry, sur), v: (a, b, c) => s.v(...L(a, b, c)), son: (n, a, b, c, d) => { const [x, y, z] = L(a, b, c); s.son(n, { x, y, z }, d); },
    /** at : [a, c] ; yaw 0 regarde devant (vers +c du plateau). */
    j: (kind, id, at, yaw = 0, o = {}) => { const [x, y, z] = L(at[0], o.haut ?? 0, at[1]); return s.joue(kind, id, { ...o, x, y, z, yaw: L.ry + PI + yaw, ...(o.vers ? { vers: pt(o.vers) } : null), ...(o.tourne ? { tourne: [o.tourne[0], L.ry + PI + o.tourne[1], o.tourne[2]] } : null) }); } };
}
const SIEGE = { posture: 'assis', arme: false, haut: 0 };
/** Le banc, et ses deux gobelets. Le sien est à droite, l'autre à gauche, toujours. */
function soirBanc(o, { bus = false, un = true, deux = true } = {}) { o.ob('banc'); if (un) o.ob('cafeBanc', .12, bus ? 0 : .465, .12, .5); if (deux) o.ob('cafeBanc', -.62, .465, .1, 2.2); }
const FACE = { cam: [[-.55, 1.42, 3.7], [-.3, 1.36, 3.25]], vise: [[-.1, .95, 0], [.05, .98, 0]], fov: [40, 36] }; // le cadre des deux chaises, déplacé sur un banc
function bureau(o, { mask = false, signe = false } = {}) { o.ob('bureau', 0, 0, 1.5); o.ob('chaise', .62, 0, 0, .12); o.ob('chaise', -.62, 0, 0, -.15); o.ob(signe ? 'formulaireSigne' : 'formulaire', -.42, .767, 1.32, PI + .12); o.ob('stylo', -.64, .766, 1.3, .5); if (mask) { const q = o.v(.02, .8, 1.42); o.s.masque(q.x, q.y, q.z, [PI / 2 - .1, .5, 0]); } }
/** Irène : une silhouette dans une pièce claire. On ne la voit jamais mieux. */
const irene = (o, x = -.2, g = {}) => { o.ob('fenetre'); return o.j('agent', 'irene', [x, -1.25], .5, { arme: false, ...g }); };

export const PLANS2 = {
  // ---------------------------------------------------------------- époque 6, l'averse
  'intro:c6': [
    vol({ dit: 0, t: 6, cam: [[34, 74, 262], [12, 58, 232]], vise: [[0, 16, 90], [0, 12, 40]], fov: [54, 48] }, o => o.s.eclair(2.4)),
    p(arret, { dit: 1, t: 6.5, cam: [[4.6, 1.5, 4.4], [4.9, 1.45, 2.6]], vise: [[.9, 1.35, .6], [2.6, 1.2, -.4]], fov: [50, 42], entre: 'impact' }, o => { o.ob('tram'); o.j('cible', 'z', [.5, 0], PI / 2, { vers: [4.4, -2.6], v: 1.15, part: 1.1 }); o.son('porte', 1.1, 1, 0, .3); }),
    p(banc, { dit: 2, t: 5.5, ...FACE }, o => { soirBanc(o); o.j('cible', 'z', [.5, .02], 0, SIEGE); }),
    p(banc, { dit: 3, t: 4.8, cam: [[-.9, 1.3, 1.5], [-.62, 1.26, 1.2]], vise: [[.42, 1.2, .05], [.46, 1.27, .05]], fov: [38, 30], entre: 'impact' }, o => { soirBanc(o); o.j('cible', 'z', [.5, .02], 0, { ...SIEGE, regard: o.s.œil, regardA: 1.7 }); }),
  ],
  'outro:c6': [
    p(banc, { dit: 0, t: 6, cam: [[-.08, .96, .62], [-.17, .70, .30]], vise: [[-.2, .455, .04], [-.205, .462, .062]], fov: [36, 24] }, o => { soirBanc(o, { un: false }); o.ob('photo', -.22, .468, .06, .3); }),
    p(atelier, { dit: 1, t: 6.5, cam: [[.9, 1.5, 1.7], [.2, 1.2, 1.0]], vise: [[-.1, 1.0, -.2], [-.36, .95, -.1]], fov: [48, 34], entre: 'noir' }, o => { o.ob('atelier'); o.son('tic', -.4, 1, 0, 1.2); }),
    p(banc, { dit: 2, t: 5.5, cam: [[-1.5, .95, 1.3], [-1.35, .85, 1.1]], vise: [[.2, .75, .3], [1.2, .95, 2.4]], fov: [44, 40] }, o => { soirBanc(o, { un: false }); o.j('cible', 'z', [.9, 1.1], .4, { vers: [6.5, 8], v: 1.15, part: .5 }); }),
    vol({ dit: 3, t: 5, cam: [[4, 17, 40], [30, 66, 190]], vise: [[0, 9, 6], [0, 14, 40]], fov: [48, 60], entre: 'rembobine', rewind: .8 }),
  ],
  // ---------------------------------------------------------------- époque 7, le beau soir
  'intro:c7': [
    vol({ dit: 0, t: 5.5, cam: [[-120, 52, 176], [-92, 44, 150]], vise: [[0, 14, 30], [0, 14, 0]], fov: [50, 44] }),
    p(banc, { dit: 1, t: 7, cam: [[2.7, 1.1, 1.9], [2.2, 1.15, 1.7]], vise: [[.2, .85, 0], [.1, .95, 0]], fov: [42, 34], entre: 'impact' }, o => { soirBanc(o); o.ob('photo', -.24, .468, .08, -.2); o.j('cible', 'z', [.5, .02], 0, { ...SIEGE, regard: o.v(-.24, .5, .1), regardA: 1.6 }); }),
    p(arret, { dit: 2, t: 5.5, cam: [[.1, .22, -13.5], [.1, .3, -11.6]], vise: [[0, 1.4, -5], [0, 1.6, -5]], fov: [44, 32] }, o => { o.ob('tram'); o.j('cible', 'z', [0, -5], PI, { haut: .62 }); }), // au ras des rails, il est au bout
  ],
  'outro:c7': [
    p(seuil, { dit: 0, t: 5.5, cam: [[-.72, 1.62, 3.75], [-.6, 1.55, 3.45]], vise: [[.25, 1.12, .5], [.25, 1.0, .4]], fov: [50, 46] }, o => { o.ob('seuil'); o.ob('colis', .05, .165, .4, .2); o.j('cible', 'z', [.62, 1.3], PI + .45, { regard: o.v(.05, .2, .4) }); }),
    p(seuil, { dit: 1, t: 8, cam: [[.5, .95, 1.5], [.22, .6, .95]], vise: [[.05, .26, .4], [.02, .24, .38]], fov: [36, 27] }, o => { o.ob('seuil'); o.ob('colis', .05, .165, .4, .2); o.son('charg_entre', 0, .3, .4, .4); }),
    p(seuil, { dit: 2, t: 6, cam: [[2.6, 1.6, 4.4], [2.2, 1.6, 4.8]], vise: [[-.2, 1.1, 1.2], [-1.4, 1.1, 2.4]], fov: [44, 44], entre: 'impact' }, o => { o.ob('seuil'); o.ob('colis', .05, .165, .4, .2); o.j('cible', 'z', [.45, 1.5], -PI / 2, { vers: [-6, 6], v: 1.1, part: 1.2 }); }), // il s'en va, le paquet reste
    p(rue, { dit: 3, t: 6, cam: [[3.4, 1.5, 8.5], [2.9, 2.6, 10.5]], vise: [[.2, 1.6, 0], [0, 3, -14]], fov: [48, 54], entre: 'rembobine', rewind: .8 }, o => { o.ob('camionPhares'); }),
  ],
  // ---------------------------------------------------------------- époque 8, plein désert
  'intro:c8': [
    vol({ dit: 0, t: 6, cam: [[-70, 46, 128], [-44, 31, 92]], vise: [[0, 16, 0], [0, 15, 0]], fov: [52, 44] }),
    p(table, { dit: 1, t: 5, cam: [[.7, 1.5, 2.7], [.5, 1.32, 2.35]], vise: [[-.1, .85, 1.4], [-.15, .82, 1.4]], fov: [40, 32], entre: 'impact' }, o => { o.ob('tole', 0, 0, -1.6); bureau(o, { mask: true }); }),
    p(tour, { dit: 2, t: 6.5, cam: [[21, 1.0, 27], [20.2, 1.15, 25.4]], vise: [[15, 1.35, 17], [15, 1.4, 17]], fov: [32, 23] }, o => { o.j('cible', 'z', [15, 17], .35, { regard: o.s.œil, regardA: 3.4 }); }), // immobile, au bout de l'air qui tremble
    p(camion, { dit: 3, t: 5.5, cam: [[4.6, 1.5, 4.6], [3.5, 1.55, 3.0]], vise: [[1.1, 1.3, 1.2], [1.15, 1.25, 1.4]], fov: [44, 34] }, o => { o.ob('camion'); }),
  ],
  'outro:c8': [
    p(camion, { dit: 0, t: 5.5, cam: [[3.1, 1.2, 2.4], [2.7, 1.55, 1.7]], vise: [[1.15, 1.12, 1.42], [1.1, 1.9, 1.2]], fov: [36, 40] }, o => { o.ob('camion'); }),
    p(tour, { dit: 1, t: 6, cam: [[17.6, .75, 19.4], [17.2, .55, 18.7]], vise: [[16.2, .15, 17], [16.2, .12, 17]], fov: [38, 27], entre: 'impact' }, o => { const q = o.v(16.2, .02, 17); const r = [1.38, .4, .1], m = o.s.masque(q.x, q.y, q.z, r); m.put(q.x, m.sy + .045, q.z, r); }), // le masque dans le sable, rien d'autre
    p(tour, { dit: 2, t: 6, cam: [[7, 1.5, 38], [5, 1.7, 34]], vise: [[2, 1.4, 26], [0, 5, 0]], fov: [50, 56] }, o => { o.j('agent', 'petit', [2.5, 32], PI, { vers: [0, 13], v: 7.2, arme: false }); }),
    p(tour, { dit: 3, t: 6, cam: [[4.5, 1.7, 30], [6.5, 3.4, 36]], vise: [[0, 1.6, 18], [0, 3, 14]], fov: [40, 50], entre: 'rembobine', rewind: .9 }, o => { o.j('trace', 'petit', [0, 13.5], 0, { vers: [.4, 24], v: 1.6, arme: false, echo: true }); }), // il ressort, la veille
    p(table, { dit: 4, t: 6, cam: [[.9, 1.15, 2.1], [.45, .95, 1.35]], vise: [[0, .75, 0], [.08, .74, .1]], fov: [40, 28], entre: 'noir' }, o => { o.ob('tole', 0, 0, -1.2); o.ob('zero'); o.son('tic', .1, .8, .1, 1); }),
  ],
  // ---------------------------------------------------------------- époque 9, la veille
  'intro:c9': [
    p(fenetre, { dit: 0, t: 6, cam: [[4.5, 1.9, 11], [2.6, 1.75, 7.6]], vise: [[0, 1.5, 0], [-.1, 1.5, 0]], fov: [46, 36] }, o => { irene(o, -.25, { geste: 'main', gesteA: 2 }); }),
    p(tour, { dit: 1, t: 6, cam: [[5.5, 1.4, 36], [6.6, 1.55, 35]], vise: [[0, 1.4, 28], [13, 1.5, 25]], fov: [48, 44], entre: 'impact' }, o => { o.j('cible', 'z', [-2, 29], PI / 2, { vers: [22, 24], v: 4.2 }); }),
    p(table, { dit: 2, t: 5.5, cam: [[.1, 1.45, 2.25], [-.15, 1.25, 1.95]], vise: [[-.42, .78, 1.34], [-.44, .78, 1.33]], fov: [38, 28] }, o => { o.ob('tole', 0, 0, -1.6); bureau(o, { signe: true }); }),
    p(fenetre, { dit: 3, t: 5, cam: [[-2.6, 1.7, 2.7], [-2.2, 1.68, 2.3]], vise: [[.6, 1.5, .5], [1.0, 1.55, .5]], fov: [44, 36] }, o => { irene(o, .62); o.j('cible', 'z', [1.35, .75], PI - .5, { regard: o.v(.62, 1.5, -1.2), tourne: [2.6, .3, 2.4] }); }), // il la regardait ; il se tourne vers toi
  ],
  // ---------------------------------------------------------------- les trois fins de l'acte II (provisoires)
  'fin:tirer2': [
    p(fenetre, { dit: 0, t: 6, cam: [[2.9, .8, 6.4], [2.4, .95, 5.9]], vise: [[.4, .7, 2.6], [.1, 1.3, .6]], fov: [46, 42], entre: 'impact' }, o => { irene(o, -.2); o.j('cible', 'mort', [.6, 3], 0, { corps: [.3, 0, -.8] }); o.j('agent', 'toi', [-.7, 4.2], PI - .4, { regard: o.v(-.2, 1.5, -1) }); }),
    p(camion, { dit: 1, t: 6.5, cam: [[3.2, 1.15, 2.6], [2.7, 1.5, 1.8]], vise: [[1.15, 1.12, 1.42], [1.1, 1.85, 1.25]], fov: [36, 38], entre: 'noir' }, o => { o.ob('camion'); o.son('tonnerre_pres', 20, 4, -20, 2.4); }),
    p(tour, { dit: 2, t: 5.5, cam: [[6.4, 1.4, 37], [4.6, 1.6, 32.5]], vise: [[2, 1.4, 26], [0, 5, 0]], fov: [48, 56], entre: 'impact' }, o => { o.j('agent', 'petit', [2.5, 32], PI, { vers: [0, 13], v: 7.2, arme: false }); }),
    p(table, { dit: 3, t: 6, tenir: true, cam: [[.5, 1.5, 3.7], [.15, 1.42, 3.25]], vise: [[-.2, 1.02, 0], [-.32, 1.05, 0]], fov: [40, 36], entre: 'noir' }, o => { o.ob('tole', 0, 0, -1.6); bureau(o); o.j('agent', 'toi', [-.62, .02], .15, { ...SIEGE }); }), // le tout premier plan du jeu
  ],
  'fin:poser2': [
    p(fenetre, { dit: 0, t: 6, cam: [[.5, 1.75, 7.2], [.3, 1.6, 6.3]], vise: [[0, 1.25, 0], [0, 1.3, 0]], fov: [42, 36] }, o => { irene(o, -.1); for (const x of [-.7, .75]) o.ob('chaise', x, 0, 3.2, PI); o.j('cible', 'z', [.75, 3.2], PI, { ...SIEGE, nu: true }); o.j('agent', 'toi', [-.7, 3.2], PI, { ...SIEGE }); }), // deux dos, une fenêtre
    p(fenetre, { dit: 1, t: 6, cam: [[-.9, 1.6, 2.6], [-.5, 1.56, 1.9]], vise: [[-.1, 1.5, -1], [-.1, 1.5, -1]], fov: [40, 30] }, o => { irene(o, -.1, { geste: 'salut', gesteA: 3.2 }); }),
    p(tour, { dit: 2, t: 6.5, cam: [[4.4, 1.5, 33], [3.6, 1.7, 31]], vise: [[0, 1.6, 20], [0, 9, 0]], fov: [44, 52], entre: 'blanc' }, o => { o.j('cible', 'irene', [.4, 24], PI, { vers: [0, 14], v: 1.3, fondu: [4.4, 6.4] }); }),
    p(cour, { dit: 3, t: 7, tenir: true, cam: [[-1.5, 1.0, 1.7], [-1.2, .85, 1.4]], vise: [[0, .5, 0], [.1, .55, 0]], fov: [42, 34], entre: 'noir' }, o => { soirBanc(o); o.j('cible', 'z', [1.0, 1.3], .3, { vers: [5, 9], v: 1.1, part: 2.2, nu: true }); }),
  ],
  'fin:stable2': [
    p(cour, { dit: 0, t: 6, cam: [[7, 2.1, 8], [-5, 2.5, 8.5]], vise: [[0, 1.4, -1], [0, 1.4, -1]], fov: [54, 54] }, o => { o.j('agent', 'toi', [0, 0], 0, { arme: false, geste: 'salut', gesteA: 1 }); for (let i = 0; i < 15; i++) { const r = 1 + (i / 5 | 0), x = (i % 5 - 2) * 1.35 + (r % 2 ? .6 : 0); o.j('trace', 't' + i, [x, -r * 1.25], 0, { arme: false, geste: 'salut', gesteA: 1.2 + (i * 7 % 15) * .16 }); } }),
    p(tour, { dit: 1, t: 6.5, cam: [[15, 1.8, 34], [12, 2.2, 32]], vise: [[0, 12, 0], [0, 9, 0]], fov: [54, 48], entre: 'noir' }, o => { o.s.arret(2.4); }),
    p(camion, { dit: 2, t: 5.5, cam: [[4.4, 1.3, 7.2], [3.6, 1.5, 6.4]], vise: [[.8, 1.5, 2], [.9, 1.5, 1.6]], fov: [44, 36], entre: 'impact' }, o => { o.ob('camionPhares'); }),
    p(camion, { dit: 3, t: 5, cam: [[3.0, 1.7, 2.2], [2.5, 1.85, 1.75]], vise: [[1.1, 1.75, 1.3], [1.1, 1.85, 1.25]], fov: [38, 30] }, o => { o.ob('camionPhares'); }),
    p(cour, { dit: 4, t: 6.5, tenir: true, cam: [[.3, 1.65, 5.2], [.15, 1.62, 3.6]], vise: [[0, 1.45, 0], [0, 1.55, 0]], fov: [42, 34] }, o => { o.j('agent', 'toi', [-.55, 0], PI, { arme: false, tourne: [2.4, 0, 3.4], regard: o.s.œil, regardA: 2.5 }); o.j('cible', 'z', [.55, .1], PI, { nu: true, tourne: [2.55, 0, 3.4], regard: o.s.œil, regardA: 2.6 }); }),
  ],
};
