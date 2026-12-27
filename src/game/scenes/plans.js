// Plans des cinématiques. Un plan : { t secondes au moins, dit: rang de la réplique dans story.js, cam [départ, arrivée], vise [départ, arrivée] ou fonction,
// fov, main (tremblement), entre (raccord), acte(s) (qui est là et ce qu'il fait), pendant(s, t, dt) }. Le texte reste dans src/story/story.js.
import { PLANS2 } from './plans2.js';
const PI = Math.PI, B = [1.55, 20.03, -40.4]; // le bureau de Varga : sous l'aile nord, toujours au même endroit, d'une époque à l'autre
const dir = (x, z, X, Z) => Math.atan2(-(X - x), -(Z - z));

/** Deux chaises, un bureau, une feuille. La mauvaise chaise est celle de gauche en entrant (x plus grand). */
function bureau(s, { cafes = 0, feuille = true, masque = false, lampe = true } = {}) {
  const [x, y, z] = B; s.objet(lampe ? 'bureau' : 'bureauNu', x, y, z - 1.5, PI); s.objet('chaise', x - .62, y, z, PI - .12); s.objet('chaise', x + .62, y, z, PI + .15);
  if (feuille) { s.objet(feuille === 'blanche' ? 'feuilleBlanche' : 'formulaire', x + .42, y + .767, z - 1.32, .12, false); s.objet('stylo', x + .64, y + .766, z - 1.3, .5, false); }
  if (cafes > 0) s.objet('cafe', x + .15, y + .7655, z - 1.55, .4, false); if (cafes > 1) s.objet('cafe', x - .38, y + .7655, z - 1.38, 2.4, false);
  if (masque) s.masque(x - .02, y + .80, z - 1.42, [PI / 2 - .1, .5, 0]);
}
const assis = (s, kind, id, o = {}) => s.joue(kind, id, { x: B[0] + .62, y: B[1], z: B[2] - .02, yaw: .15, posture: 'assis', arme: false, ...o });
/** Le cadre qui revient : derrière le bureau, face aux deux chaises, la tour au fond. */
const FACE = { cam: [[B[0] - .5, B[1] + 1.5, B[2] - 3.7], [B[0] - .15, B[1] + 1.42, B[2] - 3.25]], vise: [[B[0] + .2, B[1] + 1.02, B[2]], [B[0] + .32, B[1] + 1.05, B[2]]], fov: [40, 37] };

export const PLANS = {
  // ---------------------------------------------------------------- époque 1, la nuit
  'intro:c1': [
    { dit: 0, t: 5, ...FACE, acte(s) { bureau(s); assis(s, 'agent', 'toi'); } },
    { dit: 1, t: 6, cam: [[5.5, 27.2, 25.5], [2.6, 27.4, 22.2]], vise: [[0, 27.5, 17], [0, 27.62, 17.4]], fov: [44, 34], entre: 'impact', acte(s) { s.joue('cible', 'z', { x: 0, y: 26, z: 17.5, yaw: PI + .5, tourne: [3.2, dir(0, 17.5, 2.6, 22.2), 2.2] }); } },
    { dit: 2, t: 5, cam: [[62, 52, 34], [38, 38, 27]], vise: [[0, 34, 0], [0, 28, 14]], fov: [55, 46], entre: 'rembobine', acte(s) { s.joue('cible', 'z', { x: 0, y: 26, z: 17.5, yaw: PI }); } },
    { dit: 3, t: 6, cam: [[B[0] + 1.05, B[1] + 1.35, B[2] - 1.25], [B[0] + .95, B[1] + 1.28, B[2] - 1.05]], vise: [[B[0] + .6, B[1] + .86, B[2] - .3], [B[0] + .58, B[1] + .84, B[2] - .32]], fov: [46, 40], acte(s) { bureau(s, { lampe: false }); assis(s, 'agent', 'toi', { geste: 'paume' }); } },
  ],
  'outro:c1': [
    { dit: 0, t: 5, cam: [[-9.5, 21.5, -26.8], [-7.5, 22, -27]], vise: [[-5, 23.6, -36], [1, 24.6, -37]], fov: [54, 50], acte(s) { s.joue('agent', 'toi', { x: -7, y: 20, z: -32.4, vers: [2, -33.4], v: 1.25, regard: s.v(6, 34, -40), regardA: 1.4 }); s.eclair(1.2); } },
    { dit: 1, t: 6, cam: [[-2.4, 26.35, 21.4], [-1.9, 26.5, 21.7]], vise: [[.2, 26.8, 17], [.4, 27.1, 16.6]], fov: [48, 44], entre: 'impact', acte(s) { s.joue('cible', 'mort', { x: .4, y: 26, z: 18.6, yaw: PI, corps: [.2, 0, -.9] }); s.joue('agent', 'toi', { x: 1.9, y: 26, z: 18.2, yaw: dir(1.9, 18.2, .4, 18.7), vers: [6.4, 17.6], part: 2.8, v: 1.2 }); s.joue('cible', 'z', { x: -1.4, y: 26, z: 11.6, yaw: PI, regard: s.q('agenttoi') }); } },
    { dit: 2, t: 5, cam: [[8, 28, 30], [46, 62, 74]], vise: [[0, 27, 14], [0, 40, 0]], fov: [46, 58], entre: 'rembobine', rewind: .7, acte(s) { s.joue('cible', 'z', { x: 0, y: 26, z: 14, yaw: PI }); } },
  ],
  // ---------------------------------------------------------------- époque 2, la cendre
  'intro:c2': [
    { dit: 0, t: 5.5, cam: [[46, 32, 40], [36, 33, 36]], vise: [[0, 36, 0], [0, 38, 0]], fov: [56, 50], acte() {} },
    { dit: 1, t: 5.5, cam: [[1.2, 20.8, 42.4], [1.2, 21.1, 41.4]], vise: [[-2.6, 21, 36.8], [.5, 21.35, 36.8]], fov: [50, 42], entre: 'impact', acte(s) { s.joue('trace', 'a', { x: -16, y: 20, z: 36.5, vers: [30, 35], v: 7.4, echo: true }); s.joue('trace', 'b', { x: -24, y: 20, z: 34.5, vers: [30, 33], v: 7, echo: true }); s.joue('trace', 'c', { x: -13, y: 20, z: 37.6, vers: [.2, 37], v: 4.2, yaw2: dir(.2, 37, 1.6, 42), echo: true, regard: s.œil, regardA: 3 }); } },
    { dit: 2, t: 4.5, cam: [[15.6, 27.5, 5.6], [14.6, 27.45, 6.4]], vise: [[12.7, 27.3, 12], [12.7, 27.35, 12]], fov: [36, 30], acte(s) { s.joue('cible', 'z', { x: 12.6, y: 26, z: 12, yaw: dir(12.6, 12, 15.5, 6), geste: 'paume', gesteA: .9 }); } },
  ],
  'outro:c2': [
    { dit: 0, t: 5, cam: [[B[0] + 1.35, B[1] + 1.3, B[2] - 2.6], [B[0] + .7, B[1] + 1.2, B[2] - 2.55]], vise: [[B[0] - .1, B[1] + .82, B[2] - 1.4], [B[0] - .1, B[1] + .82, B[2] - 1.4]], fov: [40, 36], acte(s) { bureau(s, { cafes: 2, feuille: false }); } },
    { dit: 1, t: 5.5, ...FACE, acte(s) { bureau(s, { cafes: 2, feuille: false }); assis(s, 'cible', 'z'); } },
    { dit: 2, t: 5, ...FACE, entre: 'impact', acte(s) { bureau(s, { cafes: 1 }); assis(s, 'agent', 'toi'); } }, // même cadre, même chaise
  ],
  // ---------------------------------------------------------------- époque 3, plein soleil
  'intro:c3': [
    { dit: 0, t: 5, cam: [[-2.4, 20.9, 40.9], [2.2, 21, 40.7]], vise: [[-3.4, 21, 36.6], [2.4, 21.05, 36.6]], fov: [46, 42], acte(s) { s.joue('cible', 'z', { x: -4.6, y: 20, z: 36.4, vers: [8, 36.8], v: 1.35, boite: s.cote }); } },
    { dit: 1, t: 6, cam: [[-2.4, 20.9, 40.9], [2.2, 21, 40.7]], vise: [[-3.4, 21, 36.6], [2.4, 21.05, 36.6]], fov: [46, 42], entre: 'impact', acte(s) { s.joue('agent', 'toi', { x: -4.6, y: 20, z: 36.4, vers: [8, 36.8], v: 1.35, boite: s.cote }); } }, // même trajet, même pas
    { dit: 2, t: 5, cam: [[.45, 21.62, -36.9], [.85, 21.66, -37.5]], vise: [[1.6, 21.4, -40.6], [1.6, 21.5, -40.6]], fov: [44, 34], acte(s) { miroir(s); } },
  ],
  // Fausse fin : tout a l'air réglé. Le mot FIN s'affiche. Puis quelqu'un parle.
  'outro:c3': [
    { dit: 0, t: 5.5, cam: [[-2.6, 3.5, 160], [-1.6, 3.1, 166]], vise: [[0, 3, 172], [0, 2.7, 178]], fov: [50, 42], acte(s) { s.joue('agent', 'toi', { x: .62, y: 2.05, z: 166, vers: [.62, 188], v: 1.45, arme: false }); } },
    { t: 7.5, faux: true, cam: [[3.6, 3.4, 196.5], [2.4, 6.5, 201]], vise: [[0, 3.4, 176], [0, 13, 120]], fov: [44, 50], entre: 'noir', acte(s) { s.joue('agent', 'toi', { x: 0, y: 1.36, z: 179, vers: [0, 189.4], v: 1.2, arme: false }); } },
    { dit: 1, t: 4.5, cam: [[1.0, 2.95, 191.6], [.8, 2.95, 191.2]], vise: [[-.1, 2.85, 186], [-.1, 2.8, 184]], fov: [34, 26], entre: 'rembobine', rewind: .9, acte(s) { s.joue('agent', 'toi', { x: .35, y: 1.36, z: 189.2, yaw: PI, arme: false, tourne: [2.2, 0, 4] }); s.joue('cible', 'z', { x: -.35, y: 1.36, z: 180.5, yaw: PI }); s.son('cible_approche', { x: -.35, y: 2.8, z: 180.5 }, .5); } },
    { dit: 2, t: 6, ...FACE, entre: 'impact', acte(s) { bureau(s, { masque: true }); assis(s, 'cible', 'z', { regard: s.œil, regardA: 3 }); } },
    { dit: 3, t: 5, cam: [[20, 24, -56], [12, 27, -66]], vise: [[0, 34, -20], [0, 40, 0]], fov: [50, 54], acte(s) { s.joue('agent', 'toi', { x: 6, y: 20, z: -41, yaw: PI }); } },
  ],
  // ---------------------------------------------------------------- époque 4, la neige
  'intro:c4': [
    { dit: 0, t: 6.5, cam: [[1.2, 20.5, 38.4], [3.4, 21, 38.2]], vise: [[-2.6, 20.3, 36.5], [0, 20.85, 36.5]], fov: [52, 46], acte(s) { s.objet('pas', -8.5, 20, 36.4, -PI / 2); s.joue('agent', 'toi', { x: -7.5, y: 20, z: 36.4, vers: [6, 36.4], v: 1.3, regard: s.v(9, 19.5, 36.4) }); } },
    { dit: 1, t: 5, cam: [[-15.4, 27.3, 9.6], [-14.6, 27.25, 9.3]], vise: [[-15.6, 27.15, 6], [-15.7, 27.25, 6]], fov: [44, 38], entre: 'impact', acte(s) { s.objet('vannes', -14.6, 26, 5.2, .5); s.joue('cible', 'z', { x: -15.9, y: 26, z: 6.6, yaw: PI + .4, geste: 'main', gesteA: .4 }); } },
    { dit: 2, t: 5.5, cam: [[-1.0, 21.75, 31.2], [-.7, 21.7, 31.5]], vise: [[.05, 21.45, 33.2], [0, 21.42, 33.3]], fov: [40, 32], acte(s) { s.joue('agent', 'toi', { x: 0, y: 20, z: 33.6, yaw: .35, arme: false, geste: 'main', gesteA: .3, regard: s.v(-.35, 20.9, 32.7) }); } },
  ],
  'outro:c4': [
    { dit: 0, t: 5.5, cam: [[9, 4.6, 168], [6, 3.7, 171]], vise: [[-3, 2, 183], [-3, 2, 183]], fov: [52, 46], acte(s) { s.objet('sac', .3, 1.36, 177.5, .4); s.joue('cible', 'z', { x: -.1, y: 1.36, z: 184, vers: [0, 176], v: 1.0 }); } },
    { dit: 1, t: 5.5, cam: [[B[0] + 1.0, B[1] + 1.32, B[2] - .65], [B[0] + .85, B[1] + 1.22, B[2] - .8]], vise: [[B[0] + .2, B[1] + .78, B[2] - 1.42], [B[0] + .2, B[1] + .78, B[2] - 1.4]], fov: [42, 34], acte(s) { bureau(s, { masque: true }); } },
    { dit: 2, t: 4.5, cam: [[-34, 24, 46], [-30, 27, 42]], vise: [[0, 44, 0], [0, 48, 0]], fov: [54, 48], acte() {} },
    { dit: 3, t: 5, ...FACE, entre: 'impact', acte(s) { bureau(s); assis(s, 'cible', 'z', { x: B[0] - .62, yaw: -.1, regard: s.œil, regardA: 1.6 }); } }, // il t'a laissé la tienne
  ],
  // ---------------------------------------------------------------- époque 5, le matin
  'intro:c5': [
    { dit: 0, t: 6, cam: [[-44, 34, 40], [-35, 34.5, 33]], vise: [[0, 32, 0], [0, 34, 0]], fov: [56, 50], acte() {} },
    { dit: 1, t: 4.6, cam: [[3.2, 21.3, 42], [2.4, 21.4, 41.2]], vise: [[-.6, 21.2, 36.5], [-.6, 21.2, 36.5]], fov: [42, 36], coupe: true, acte(s) { s.joue('trace', 'n', { x: -.6, y: 20, z: 36.6, yaw: dir(-.6, 36.6, 2.6, 41.5), fondu: [2.7, 3.5], regard: s.œil, arme: false }); } },
    { dit: 2, t: 6, cam: [[2.6, 28.1, 11.2], [.8, 27.8, 12.6]], vise: [[0, 27.1, 18], [0, 27.4, 19]], fov: [50, 40], entre: 'noir', acte(s) { s.joue('cible', 'z', { x: 0, y: 26, z: 17.6, yaw: PI, geste: 'paume', gesteA: 2.6 }); } },
  ],
  // Le tournant : le même matin, encore. Quoi que tu aies choisi.
  'outro:c5': [
    { dit: 0, t: 6, cam: [[B[0] + 1.5, B[1] + 1.35, B[2] - 2.7], [B[0] + .8, B[1] + 1.2, B[2] - 2.5]], vise: [[B[0], B[1] + .82, B[2] - 1.4], [B[0] + .2, B[1] + .8, B[2] - 1.35]], fov: [42, 34], entre: 'noir', acte(s) { bureau(s, { cafes: 2, feuille: 'blanche' }); } },
    { dit: 1, t: 6, cam: [[4.2, 3.4, 170], [2.9, 3.1, 173]], vise: [[0, 2.7, 181], [0, 2.8, 179]], fov: [46, 38], entre: 'rembobine', rewind: .9, acte(s) { s.objet('sac', .55, 1.36, 178.2, .4); s.joue('cible', 'z', { x: -.1, y: 1.36, z: 184.5, vers: [0, 175], v: 1.1 }); } }, // il redescend de la navette
    { dit: 2, t: 5.5, ...FACE, acte(s) { bureau(s); assis(s, 'agent', 'toi'); } },
    { dit: 3, t: 6.5, cam: [[-3.2, 27.8, 24.5], [-2.2, 27.7, 23.4]], vise: [[0, 27.4, 17], [0, 27.5, 17.4]], fov: [44, 34], acte(s) { s.joue('cible', 'z', { x: 0, y: 26, z: 17.4, yaw: PI, geste: 'main', gesteA: 2.2, regard: s.v(-.3, 26.9, 18) }); } },
  ],
  // ---------------------------------------------------------------- les trois fins
  'fin:tirer': [
    { dit: 0, t: 5.5, cam: [[-1.05, 26.35, 16.9], [-.95, 26.5, 17.1]], vise: [[.1, 26.12, 15.7], [.2, 26.8, 15.1]], fov: [44, 52], entre: 'impact', acte(s) { const p = s.masque(.12, 26, 15.75, [1.3, .5, .1]); p.put(.12, p.sy + .1, 15.75, [1.3, .5, .1]); s.joue('agent', 'toi', { x: .55, y: 26, z: 13.2, vers: [.25, 14.75], v: 1, genouA: 2.6, arme: false }); } },
    { dit: 1, t: 5, cam: [[.5, 27.65, 17.4], [.25, 27.62, 16.4]], vise: [[.2, 27.55, 14], [.2, 27.62, 14]], fov: [40, 26], entre: 'noir', acte(s) { s.joue('cible', 'z', { x: .2, y: 26, z: 14, yaw: .1, tourne: [.5, PI, 2.2], regard: s.œil, regardA: 1.6 }); } }, // le masque, c'est toi qui le portes
    { dit: 2, t: 5, ...FACE, entre: 'noir', acte(s) { bureau(s); assis(s, 'agent', 'toi'); } }, // le tout premier plan du jeu
    { dit: 3, t: 4.8, tenir: true, cam: [[1.2, 27.75, 21.4], [1.0, 27.75, 21]], vise: [[0, 27.3, 11.5], [0, 27.4, 11.5]], fov: [46, 30], entre: 'rembobine', acte(s) { s.joue('cible', 'z', { x: 0, y: 26, z: 11.5, yaw: PI }); s.joue('agent', 'toi', { x: .35, y: 26, z: 19.2, yaw: dir(.35, 19.2, 0, 11.5), visee: true }); s.tir(3.7); } },
  ],
  'fin:poser': [
    { dit: 0, t: 5.5, cam: [[1.25, 26.28, 17.9], [1.05, 26.32, 17.6]], vise: [[0, 26.35, 16.3], [0, 26.5, 15.6]], fov: [46, 42], acte(s) { s.joue('cible', 'z', { x: -.1, y: 26, z: 14, yaw: PI, nu: true }); s.lache(.1, 16.7); } },
    { dit: 1, t: 5.5, cam: [[2.5, 27.55, 15.3], [2.2, 27.5, 15.4]], vise: [[0, 27.35, 15.3], [0, 27.4, 15.2]], fov: [44, 40], acte(s) { s.joue('cible', 'z', { x: 0, y: 26, z: 14.3, yaw: PI, nu: true, geste: 'repos' }); s.joue('agent', 'toi', { x: 0, y: 26, z: 16.3, yaw: 0, arme: false, regard: s.v(0, 27.6, 14.3) }); } },
    { dit: 2, t: 7, cam: [[-2.3, 3.6, 169], [-1.4, 3.3, 173]], vise: [[0, 2.8, 178], [0, 2.8, 184]], fov: [46, 38], entre: 'noir', acte(s) { s.joue('cible', 'z', { x: 0, y: 1.36, z: 176.5, vers: [0, 191], v: 1.35, nu: true }); s.joue('trace', 'toi', { x: -.5, y: 1.36, z: 174.8, vers: [-.4, 183], v: 1.2, arme: false, fondu: [2.4, 6] }); } },
    { dit: 3, t: 6, tenir: true, cam: [[B[0] - 1.1, B[1] + 1.5, B[2] - 2.9], [B[0] - .8, B[1] + 1.35, B[2] - 2.7]], vise: [[B[0] + .3, B[1] + .75, B[2] - .9], [B[0] + .3, B[1] + .8, B[2] - .9]], fov: [44, 38], entre: 'blanc', acte(s) { bureau(s, { cafes: 2 }); } }, // deux cafés, deux chaises, personne
  ],
  'fin:stable': [
    { dit: 0, t: 5.5, cam: [[2.3, 27.8, 11.2], [1.5, 27.75, 11.4]], vise: [[0, 27, 22], [0, 27.1, 20]], fov: [50, 46], acte(s) { for (let i = 0; i < 5; i++) s.joue('trace', 't' + i, { x: -1.8 + i * .9, y: 24, z: 26.2 + (i % 2) * 1.8, vers: [-3.4 + i * 1.7, 17.8 + (i % 2) * 1.2], v: 1.7, regard: s.v(0, 27.6, 14) }); s.joue('cible', 'z', { x: -.7, y: 26, z: 14, yaw: PI, nu: true, geste: 'repos' }); s.joue('agent', 'toi', { x: .7, y: 26, z: 14.4, yaw: PI, arme: false }); } },
    { dit: 1, t: 5.5, cam: [[7, 29.5, 24], [-3, 31.5, 26]], vise: [[0, 26.8, 14], [0, 26.8, 14]], fov: [52, 52], acte(s) { ronde(s); } },
    { dit: 2, t: 6, cam: [[13, 23, 42], [10.5, 23, 43]], vise: [[0, 46, 0], [0, 60, 0]], fov: [52, 56], entre: 'noir', acte(s) { s.arret(2.2); } },
    { dit: 3, t: 4.5, cam: [[.9, 3.15, 172.5], [.6, 3.05, 174]], vise: [[0, 2.85, 180], [0, 2.85, 183]], fov: [42, 36], entre: 'noir', acte(s) { quai(s, 175.2); } },
    { dit: 4, t: 6, tenir: true, cam: [[-.3, 3.05, 187.2], [.2, 3.35, 190]], vise: [[0, 2.9, 178], [0, 3.1, 176]], fov: [40, 36], acte(s) { quai(s, 175.4); for (let i = 0; i < 7; i++) s.joue('trace', 't' + i, { x: -4.4 + i * 1.35, y: 2.05, z: 171.2 + Math.abs(i - 3) * -.35, yaw: PI, geste: 'salut', gesteA: 1.6 + (i * 5 % 7) * .22, arme: false }); } },
  ],
};
function quai(s, z) { s.joue('cible', 'z', { x: -.6, y: 1.36, z, vers: [-.55, z + 9], v: 1.25, nu: true }); s.joue('agent', 'toi', { x: .6, y: 1.36, z: z + .1, vers: [.55, z + 9.1], v: 1.25, arme: false }); }
function ronde(s) { s.joue('cible', 'z', { x: -.55, y: 26, z: 14, yaw: PI, nu: true, geste: 'repos' }); s.joue('agent', 'toi', { x: .55, y: 26, z: 14, yaw: PI, arme: false }); for (let i = 0; i < 9; i++) { const a = -1.75 + i * .4375, r = 4.6, x = Math.sin(a) * r, z = 14 + Math.cos(a) * r; s.joue('trace', 't' + i, { x, y: 26, z, yaw: dir(x, z, 0, 14), arme: i % 3 === 0 ? undefined : false, regard: s.v(0, 27.5, 14) }); } }
/** Le reflet : devant le cadre, l'agent ; dedans, les mêmes gestes, un masque blanc. */
function miroir(s) { const x = 1.6, z = -40.6; s.objet('miroir', x, 20, z, 0); s.objet('fond', x, 20, z - 3.2, 0); s.joue('agent', 'toi', { x: x - .05, y: 20, z: z + .95, yaw: 0, arme: false, geste: 'main', gesteA: 1.2, gesteB: 3.6 }); s.joue('cible', 'reflet', { x: x - .05, y: 20, z: z - .95, yaw: PI, geste: 'main', gesteA: 1.2, gesteB: 3.6 }); }
// Première partie : deux phrases, on court. Le reste de l'ouverture vient après la première cible.
Object.assign(PLANS, PLANS2); // l'acte II
PLANS['intro:c1:court'] = PLANS['intro:c1'].slice(1, 3); PLANS['suite:c1'] = [PLANS['intro:c1'][0], PLANS['intro:c1'][3]];
