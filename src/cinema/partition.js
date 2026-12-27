// La scène de fin de l'acte II, écrite comme un film court : jeu des deux hommes, répliques, plans, lumière, sons. Que des données.
// Une bobine : { duree, lum:[[t, état, fondu]], dits:[[t, qui, texte, durée]], plans:[...], lui:{...}, toi:{...}, sons:[[t, nom, {…}]] }.
// Plan : { t, cam:[départ, arrivée], vise:[départ, arrivée], f:[mm, mm], n: ouverture, net: au point sur, main: tremblé }. Un point : [x, y, z], ou ['lui'|'toi', dx, dy, dz] (suit la tête).
// On ne voit jamais un visage. Sous le masque il y a un masque, et sous le dernier il y a toi : il enfile ta tenue, de dos, et se retourne.
// L'idée : il fait tout avant toi. Ses pas sont creusés avant les tiens, sa phrase finit dans ta bouche, et la dernière image est la première, vue de sa chaise.
import { CHEMIN, ECART } from './decor.js';
export const L = 'Cible Zéro', T = 'Toi'; const PI = Math.PI, E = -ECART;
/** Marche le long du chemin : images clés [t, [x, z, cap], durée] à vitesse d'homme. */
function marche(t0, i0, i1, v = 1.05) { const K = []; let t = t0; for (let i = i0; i < i1; i++) { const [a, b] = CHEMIN[i], [c, d] = CHEMIN[i + 1], l = Math.hypot(c - a, d - b); K.push([t, [c, d, Math.atan2(-(c - a), -(d - b))], l / v]); t += l / v; } return K; }
const FACE = { cam: [['lui', .10, -.005, -.92], ['lui', .085, 0, -.84]], vise: [['lui', -.035, .094, 0], ['lui', -.030, .098, 0]], f: [70, 70], n: 2.4, net: 'lui', main: .55 };
const CONTRE = { cam: [['toi', -.10, -.005, .92], ['toi', -.085, 0, .84]], vise: [['toi', .035, .094, 0], ['toi', .030, .098, 0]], f: [70, 70], n: 2.4, net: 'toi', main: .55 }; // le même cadre, en miroir
const PROFIL = { cam: [[3.0, 1.02, E / 2 + .1], [2.75, 1.0, E / 2 + .1]], vise: [[0, .84, E / 2], [0, .86, E / 2]], f: [38, 38], n: 3.2, net: 3.0, main: .25 };
const DOS = { cam: [[.62, 1.52, 3.05], [.48, 1.46, 2.55]], vise: [[.10, 1.10, -.6], [.08, 1.12, -.6]], f: [42, 42], n: 2.8, net: 'lui', main: .7 };
const FENETRE = { cam: [[-.75, 1.50, 1.15], [-.70, 1.50, 1.05]], vise: [[2.6, 1.42, -5], [2.6, 1.42, -5]], f: [70, 70], n: 2.8, net: ['lui', 'fenetre', 1.2, 1.6], main: .5 };

/** L'accélération : les mêmes masques, de plus en plus vite. Au bout, la lampe s'éteint et tout se tait. */
const ORDRE = ['visiere', 'gaz', 'neige', 'soudeur', 'cheche', 'platre'], BATTEMENTS = []; export const BARRAGE = []; export let FIN_BARRAGE = 42.5;
for (let i = 0, d = .62; i < 14; i++, d *= .84) { BARRAGE.push([FIN_BARRAGE, ORDRE[i % 6]]); if (d > .33) BATTEMENTS.push([FIN_BARRAGE - .06, .05, .05], [FIN_BARRAGE + .03, 1.15, .10]); FIN_BARRAGE += Math.max(.09, d); }
BARRAGE.push([FIN_BARRAGE + .4, 'miroir']);

export const BOBINES = {
  // ------------------------------------------------------------------ la tempête, son dos, son masque
  ouverture: {
    duree: 57.4,
    lum: [[0, 'tempete', 0], [12.6, 'tombe', 6.5], [46, 'calme', 11]],
    dits: [
      [21.2, L, 'Encore deux pas.', 1.5], [27.3, L, 'Là.', .7], [30.0, L, 'C’est toujours là qu’on s’arrête.', 2.4],
      [35.6, L, 'Parle bas. Elle travaille.', 2.6], [41.4, L, 'Assieds-toi.', 1.1], [44.4, L, 'Non. L’autre chaise.', 1.9], [48.2, L, 'Bon. Comme tu veux.', 1.8], [53.4, L, 'Tu veux savoir qui c’est.', 1.9],
    ],
    plans: [
      { t: 0, cam: [[-1.5, 1.35, 14.2], [-.9, 1.5, 11.6]], vise: [[.9, 2.0, -3], [.8, 1.75, -3]], f: [30, 34], n: 5.6, net: 12, main: .9 },
      { t: 8.4, pov: 'toi', vise: [['lui', .15, -.12, 0], ['lui', .05, -.02, 0]], f: [27, 30], n: 4, net: 'lui', main: 2.2 },
      { t: 14.4, cam: [[-.30, .74, -.18], [-.36, .72, -.26]], vise: [[-.735, .555, -.92], [-.735, .56, -.92]], f: [60, 60], n: 2.8, net: 'lampe', main: .35 },
      { t: 19.6, ...DOS },
      { t: 24.8, cam: [[.98, .34, 1.72], [.94, .33, 1.76]], vise: [[.30, .10, 2.36], [.30, .06, 2.36]], f: [44, 44], n: 3.2, net: 1.0, main: .4 },
      { t: 28.9, cam: [['lui', -.86, -.08, -.40], ['lui', -.80, -.06, -.46]], vise: [['lui', -.02, .05, -.05], ['lui', -.02, .055, -.05]], f: [75, 75], n: 2.6, net: 'face', main: .5 },
      { t: 33.8, ...FENETRE },
      { t: 40.2, ...PROFIL, cam: [[3.7, 1.18, -.75], [3.35, 1.10, -.80]], f: [32, 34], net: 'lui' },
      { t: 50.6, ...FACE, cam: [['lui', .24, -.05, -1.30], ['lui', .16, .0, -1.02]], vise: [['lui', -.05, .03, 0], ['lui', -.03, .06, 0]], f: [56, 62] },
    ],
    lui: {
      regard: [[0, 'fenetre', .8], [29.4, [-.5, .9, -1.2], .5], [32.6, 'fenetre', .8], [44.0, 'chaise', .5], [45.8, 'fenetre', .7], [51.8, 'toi', .85, 4.5]],
      buste: [[0, [.10, 0, 0]], [30, [.13, .06, 0], 2], [44, [.09, 0, 0], 1.5], [52, [.14, 0, 0], 2]], tete: [[0, [0, .02, 0]], [30, [0, -.06, .03], 1.2], [52.6, [0, .0, -.05], 1.4]],
      mains: [[0, 'jointes'], [54.2, 'cuisses', 2.0]], masque: [[0, 'porte']], souffle: [[0, .8]],
    },
    toi: {
      pos: [[0, [.45, 9.4, 0]], ...marche(.2, 0, 1, .95).map(([t, p, d]) => [t, p, d]), ...marche(4.8, 1, 2, .9), ...marche(22.4, 2, 3, .8).map(([t, p]) => [t, p, 3.6]), ...marche(41.6, 3, 7, 1.0), [50.59, [0, E, PI], .01]],
      assis: [[0, 0], [50.59, 1, .01]], armeP: [[0, true], [50.59, false]], regard: [[0, 'lui', .6], [34.6, 'fenetre', .7], [39, 'lui', .7], [50.6, 'lui', .8]],
      buste: [[0, [.06, 0, 0]], [51, [.10, 0, 0], 1]], tete: [[0, [0, 0, 0]]], mains: [[0, 'debout'], [50.59, 'cuisses', .01]], souffle: [[0, 1.4], [30, 1, 4]],
    },
    qui: [[0, [.30, 0, 1, .9]], [20, [.42, 0, 1, .6], 3], [34, [.42, 0, 1, .75], 2], [36.8, [.78, 0, 1, -.1], 2.4], [39, [.80, 0, 1, -.7], 1]],
  },
  // ------------------------------------------------------------------ sous le masque, un masque. Le rythme accélère, puis tout s'arrête.
  masques: {
    duree: 60, eteint: .10, lum: [[0, 'calme', 0], [6, 'nuit', 30]],
    dits: [
      [5.4, L, 'Ça fait drôle, hein ?', 1.7], [8.9, L, 'Moi aussi, la première fois.', 2.3],
      [15.6, L, 'Demain, à treize heures quarante et une, elle entre là-dedans. À ma place.', 5.6], [26.0, L, 'Alors je recommence hier.', 2.0],
      [31.4, L, 'Chaque fois, je me dis :', 1.5], [33.3, T, 'ce soir, je lui parle.', 1.8], [39.0, L, 'Et chaque fois, je la regarde travailler.', 2.9], [54.2, L, 'J’ai fini par avoir ton âge.', 2.3],
    ],
    plans: [
      { t: 0, ...FACE, cam: [['lui', .20, -.03, -1.16], ['lui', .15, -.02, -1.08]], vise: [['lui', -.03, .015, 0], ['lui', -.03, .02, 0]], f: [58, 58] },
      { t: 4.5, ...FACE, cam: [['lui', .05, .03, -.88], ['lui', .04, .04, -.78]], vise: [['lui', -.012, .075, 0], ['lui', -.010, .076, 0]], f: [70, 70] },
      { t: 8.3, cam: [['lui', -.60, .02, -.62], ['lui', -.52, .04, -.66]], vise: [['lui', .0, .070, -.05], ['lui', .0, .072, -.05]], f: [72, 72], n: 2.8, net: 'face', main: .5 },
      { t: 12.0, ...FACE, cam: [['lui', .14, .02, -.98], ['lui', .10, .03, -.90]], vise: [['lui', -.02, .06, 0], ['lui', -.02, .06, 0]], f: [64, 64], n: 3.2, main: .5 },
      { t: 17.4, cam: [['lui', -.46, -.07, -.70], ['lui', -.36, -.05, -.74]], vise: [['lui', -.01, .060, -.05], ['lui', -.01, .062, -.05]], f: [68, 68], n: 2.8, net: 'face', main: .5 },
      { t: 22.0, ...FACE, cam: [['lui', -.08, .03, -1.06], ['lui', -.05, .03, -.98]], vise: [['lui', .05, .055, 0], ['lui', .04, .06, 0]], f: [60, 60], n: 3.4, main: .5 },
      { t: 28.0, ...FACE, cam: [['lui', .34, .05, -.80], ['lui', .30, .05, -.76]], vise: [['lui', -.01, .070, -.03], ['lui', -.01, .070, -.03]], f: [62, 62], n: 3.2, main: .5 },
      { t: 31.2, cam: [['lui', .20, .01, -.46], ['lui', .10, .00, -.44]], vise: [['lui', .025, .010, -.13], ['lui', -.035, .005, -.13]], f: [62, 62], n: 6.5, net: 'menton', main: .35 },
      { t: 33.15, ...CONTRE, cam: [['toi', -.16, .0, .96], ['toi', -.13, .02, .90]], f: [68, 68] },
      { t: 35.3, ...FACE, cam: [['lui', .10, .03, -.92], ['lui', .07, .03, -.86]], vise: [['lui', -.015, .068, 0], ['lui', -.015, .068, 0]], f: [66, 66], n: 3.2, main: .45 },
      { t: 38.6, cam: [['lui', -.40, .06, -.72], ['lui', -.30, .06, -.78]], vise: [['lui', .0, .070, -.04], ['lui', .0, .070, -.04]], f: [66, 66], n: 2.8, net: 'face', main: .5 },
      { t: 40.3, ...FACE, cam: [['lui', .02, .05, -.96], ['lui', .015, .055, -.92]], vise: [['lui', -.004, .068, 0], ['lui', -.004, .068, 0]], f: [66, 66], n: 3.0, main: .15 },
      { t: 47.0, ...FACE, cam: [['lui', .012, .055, -.86], ['lui', .006, .064, -.50]], vise: [['lui', -.003, .070, 0], ['lui', -.002, .073, 0]], f: [66, 70], n: 3.4, main: .12 },
    ],
    lui: {
      masques: [[0, 'platre'], [2.0, 'visiere', 'main', 2.2], [12.7, 'gaz', 'eclats', 2.3], [22.6, 'neige', 'sable', 3.0], [28.2, 'soudeur', 'rembobine', 2.4], [35.7, 'cheche', 'metal', 2.7], [41.35, 'platre'], ...BARRAGE],
      masque: [[0, 'porte'], [2.05, 'main'], [4.6, 'absent']],
      regard: [[0, 'toi', .85], [2.8, 'lampe', .35], [4.4, 'toi', .85, 5], [13, 'toi', .8], [22.4, 'toi', .8], [31, 'toi', .8], [39.4, 'fenetre', 1.0], [40.5, [9, 1.2, .8], 1.0, 9], [41.45, 'toi', .85, 10]],
      buste: [[0, [.14, 0, 0]], [3.0, [.17, 0, .02], 1.2], [8.6, [.12, 0, 0], 2], [16, [.17, 0, 0], 2], [26, [.12, 0, -.02], 2], [35.4, [.15, 0, 0], 1.5], [46, [.15, 0, 0], .5]],
      tete: [[0, [0, 0, 0]], [2.1, [0, -.10, 0], .8], [3.6, [0, .02, 0], .9], [5.4, [0, .02, .07], .9], [8.8, [0, 0, -.04], 1], [15.6, [0, -.04, 0], 1.4], [26, [0, .03, .04], 1], [31.4, [0, -.05, 0], 1.2], [38.0, [0, 0, 0], .8]],
      mains: [[0, 'cuisses'], [.3, 'menton', 1.5], [2.1, 'tire', 1.1], [3.3, 'masque', 1.4], [5.2, 'cuisses', 2.2], [15.4, 'jointes', 2.4], [35.2, 'cuisses', 1.8]], souffle: [[0, 1], [15, 1.7, 1], [23, .9, 1], [46, .0, .1], [50, .5, 3]],
    },
    led: [[0, 0], [3.2, 4, .04], [3.32, .3, .05], [3.55, 5.5, .05], [3.7, 1.5, .1], [4.0, 5, .5]],
    lampe: [[0, 1], ...BATTEMENTS, [FIN_BARRAGE, 0, .02], [FIN_BARRAGE + 1.55, 1, 1.9]], barrage: [42.3, FIN_BARRAGE], lampeDouce: [[0, 1], [FIN_BARRAGE - .1, 0, .9], [FIN_BARRAGE + 1.55, 1, 1.9]], // sans flashes : la lampe ne bat pas, elle baisse
    toi: { assis: [[0, 1]], regard: [[0, 'lui', .8], [40.6, 'lui', .8]], buste: [[0, [.10, 0, 0]], [12.8, [.02, 0, 0], .5], [16, [.12, 0, 0], 2], [47, [.12, 0, 0], .1]], tete: [[0, [0, 0, 0]], [33.4, [0, .02, .04], .8], [51.0, [0, 0, .10], 1.4]], mains: [[0, 'cuisses']] },
    qui: [[0, [.42, 0, 1, .5]], [38, [.45, 0, 1, .85], 1]],
  },
  // ------------------------------------------------------------------ de dos, à contre-jour : il enfile la tenue. La tienne.
  tenue: {
    duree: 46.5, tenue: true, dos: [[-1.75, 3.35, -17.5], [-.30, 1.15, -3.9]], lum: [[0, 'dos', 0]], miroirPose: [.0, .575, .02, .80, .10, .06, 3.0], moi: 32,
    dits: [[24.0, L, 'La gauche, ça viendra.', 1.8], [38.6, L, 'Regarde bien.', 1.2], [41.6, L, 'Il n’y a jamais eu personne d’autre.', 2.6]],
    plans: [
      { t: 0, cam: [[.46, .98, -.88], [.36, .94, -.80]], vise: [[-.02, .57, -.02], [-.02, .575, -.02]], f: [46, 48], n: 2.8, net: 'siege', main: .35 },
      { t: 3.0, cam: [[.66, 1.46, -1.05], [.52, 1.44, -1.32]], vise: [[-.20, 1.33, -3.9], [-.24, 1.36, -3.9]], f: [44, 46], n: 3.2, net: 'lui', main: .5 },
      { t: 9.7, cam: [['buste', .40, -.02, -.62], ['buste', .34, .08, -.60]], vise: [['buste', .01, -.05, 0], ['buste', .01, .05, 0]], f: [52, 52], n: 3.0, net: 'mainD', main: .5, k: { contreT: .22, airT: .12 } },
      { t: 12.4, cam: [[1.10, 1.50, -4.86], [1.02, 1.48, -4.70]], vise: [[-.34, 1.36, -4.08], [-.34, 1.36, -4.06]], f: [44, 44], n: 3.4, net: 'lui', main: .4, k: { contreT: .55, airT: .2 } },
      { t: 15.0, cam: [['cote', .17, .09, -.27], ['cote', .15, .07, -.25]], vise: [['cote', 0, .004, 0], ['cote', 0, .004, 0]], f: [58, 58], n: 5.0, net: 'cote', main: .3, k: { contreT: .30, airT: .08, cle: 3.0 } },
      { t: 17.0, cam: [['anneau', .22, .10, 1.55], ['anneau', .06, .05, .72]], vise: [['anneau', .0, .04, 0], ['anneau', 0, .02, 0]], f: [50, 56], n: 3.0, net: 'anneau', main: .4 },
      { t: 21.4, cam: [['mainG', -.22, .12, -.46], ['mainG', -.17, .09, -.42]], vise: [['mainG', .01, .0, 0], ['mainG', .01, -.01, 0]], f: [48, 48], n: 3.4, net: 'mainG', main: .45, k: { contreT: .16, airT: .08 } },
      { t: 26.3, cam: [['lui', .36, .00, 1.72], ['lui', .24, .02, 1.30]], vise: [['lui', -.01, .20, 0], ['lui', -.01, .06, 0]], f: [44, 48], n: 3.0, net: 'nuque', main: .45 },
      { t: 30.2, cam: [['nuque', .30, .08, .50], ['nuque', .22, .05, .44]], vise: [['nuque', 0, .0, 0], ['nuque', 0, .01, 0]], f: [54, 54], n: 3.2, net: 'nuque', main: .3 },
      { t: 32.4, cam: [[.06, 1.50, -2.25], [-.12, 1.54, -2.55]], vise: [['lui', .02, -.04, 0], ['lui', .0, .02, 0]], f: [44, 48], n: 3.0, net: 'lui', main: .5 },
      { t: 37.8, cam: [['lui', .05, .07, .90], ['lui', .015, .088, .46]], vise: [['lui', .0, .07, 0], ['lui', .0, .088, 0]], f: [62, 62], n: 3.4, net: 'face', main: .3 },
    ],
    lui: {
      pos: [[0, [-.30, -3.9, 0]], [33.2, [-.28, -3.88, PI], 3.4]], assis: [[0, 0]],
      regard: [[0, [-.6, 1.4, -9], .4], [9.6, [-.3, 1.0, -4.9], .5], [12.5, [-.3, 1.25, -5], .5], [17, [-.5, 1.5, -9], .4], [21.2, 'mainG', .6], [26, [-.3, 1.5, -9], .3], [32.6, [-.6, 1.5, -9], .3], [33.0, 'toi', .95, 2.6]],
      buste: [[0, [.12, 0, 0]], [3.3, [.10, .14, .05], .9], [5.0, [.08, -.16, -.05], .9], [6.8, [-.04, 0, 0], .8], [8.2, [.02, 0, .02], 1], [9.7, [.06, 0, 0], .6], [13.2, [-.02, 0, 0], .8], [17.0, [.10, 0, 0], .5], [18.7, [-.04, 0, 0], .5], [21.2, [.05, .05, 0], .8], [26.2, [.08, 0, 0], .6], [29.2, [-.03, 0, 0], .8], [33, [0, 0, 0], 1]],
      tete: [[0, [0, -.12, 0]], [3.3, [.12, -.14, .06], .8], [5.0, [-.12, -.12, -.06], .8], [6.9, [0, .08, 0], .7], [8.0, [0, .0, .09], .6], [8.8, [0, .0, -.06], .5], [9.6, [0, -.10, 0], .5], [17, [0, -.05, 0], .5], [26.4, [0, -.14, 0], .7], [29.0, [0, .10, 0], .6], [30, [0, 0, 0], .8], [44.0, [0, 0, .07], 1.2]],
      mains: [[0, 'taille'], [3.1, 'mancheG', .6], [4.0, 'epauleG', .9], [5.0, 'mancheD', .6], [5.9, 'epauleD', .9], [6.9, 'col', .6], [8.2, 'roule', .8], [9.3, 'zipBas', .4], [10.0, 'zipHaut', 1.6], [11.9, 'plastronLoin', .5], [13.2, 'plastron', .6], [14.5, 'boucleHaut', .5], [15.5, 'boucle', .4], [16.8, 'bretelles', .5], [20.6, 'gantG', .8], [24.3, 'poingG', .9], [26.0, 'casqueLeve', .3], [27.5, 'casque', 1.5], [29.9, 'nuque2', .6], [31.3, 'debout', 1.1]],
      souffle: [[0, 1.2], [29.2, .1, .3], [30.4, 1.8, .4], [36, 1, 3]], brule: [[0, 0], [24.0, 1, 1.9]],
    },
    cagoule: [[0, true], [28.9, false]], boucle: [[15.0, 0], [15.55, 1, .45]], boucleFin: 17.0,
    pieces: { torse: [[0, .04], [6.3, .9, .8], [6.9, 1, .5]], brasG: [[0, 0], [3.5, .94, 1.2], [6.9, 1, .4]], brasD: [[0, 0], [5.3, .94, 1.2], [6.9, 1, .4]], zip: [[0, .02], [10.05, 1, 1.55]], plastron: [[0, 0], [12.35, .02, .01], [13.15, 1, .65]], armure: [[0, 0], [15.6, 1, .01]], ceinture: [[0, 1]], cuisses: [[0, 1]], dos: [[0, 0], [17.05, .02, .01], [17.2, 1, 1.35]], anneau: [[0, 0], [19.0, .7, .04], [19.1, .05, .06], [19.35, .9, .04], [19.5, .25, .1], [19.8, 1, 1.0]], gantG: [[0, 0], [22.0, .55, .8], [23.0, 1, .5]], gantD: [[0, 0], [26.1, 1, .01]], casque: [[0, 0], [26.2, .02, .01], [27.55, 1, 1.45]], tuyau: [[0, 0], [30.45, 1, .55]], buee: [[0, 0], [33.4, .62, 1.1], [37.2, 0, 5.0]], moi: [[0, 1]] },
    toi: { assis: [[0, 1]], pos: [[0, [0, E, 0]]], regard: [[0, 'lui', .9]], buste: [[0, [.06, 0, 0]]], tete: [[0, [0, 0, 0]]], mains: [[0, 'cuisses']], invisible: true },
    qui: [[0, [.52, .02, 1, .5]]],
  },
  // ------------------------------------------------------------------ l'arme
  arme: {
    duree: 7.4, tenue: true, lum: [[0, 'nuit', 2]], dits: [[.9, L, 'Il te reste vingt-neuf balles.', 2.1], [4.0, L, 'Tu recharges trop tôt.', 1.7]],
    plans: [{ t: 0, cam: [[-.62, 1.12, -.86], [-.56, 1.09, -.90]], vise: [[.02, .62, -1.56], [.02, .63, -1.56]], f: [46, 46], n: 3.6, net: 'arme', main: .5 }, { t: 3.5, ...FACE, f: [78, 78] }],
    lui: { regard: [[0, 'arme', .6], [2.8, 'toi', .8]], buste: [[0, [.22, 0, 0]]], tete: [[0, [0, .02, .03]], [3.8, [0, 0, -.04], 1]], mains: [[0, 'jointes']] },
    toi: { assis: [[0, 1]], regard: [[0, 'arme', .7], [3.0, 'lui', .8]], buste: [[0, [.16, 0, 0]]], tete: [[0, [0, 0, 0]]], mains: [[0, 'arme']], armeG: [[0, true]] },
    qui: [[0, [.52, .02, 1, .5]]],
  },
  // ------------------------------------------------------------------ les traces (aucune abattue)
  traces: {
    duree: 17, tenue: true, lum: [[0, 'nuit', 2]], traces: [[1.0, 7.5]],
    dits: [[1.4, L, 'Retourne-toi.', 1.1], [6.6, L, 'Quinze. Tu n’en as pas abattu une seule.', 3.4], [11.8, L, 'Il manquait toujours quelqu’un à une vanne. Compte.', 3.8]],
    plans: [{ t: 0, ...FACE, f: [78, 78] }, { t: 3.2, ...CONTRE, cam: [['toi', -.42, .02, 1.30], ['toi', -.34, .03, 1.12]], vise: [['toi', .20, .03, -1], ['toi', .16, .03, -1]], f: [48, 50], net: ['toi', 5.6, 1.6, 1.4] }, { t: 10.8, ...FACE }],
    lui: { regard: [[0, 'toi', .8], [.8, [1.4, 1.4, -6], .75], [5.8, 'toi', .8], [8, [1.4, 1.4, -6], .6], [11.2, 'toi', .8], [15.4, [1.4, 1.4, -6], .5]], buste: [[0, [.22, 0, 0]], [1, [.12, 0, 0], 1.6]], tete: [[0, [0, .02, .03]], [1, [0, .04, 0], 1.2]], mains: [[0, 'jointes']] },
    toi: { assis: [[0, 1]], regard: [[0, 'lui', .8], [2.8, [2.6, 1.3, -1.2], .9, 5], [8.4, 'lui', .8]], buste: [[0, [.16, 0, 0]], [2.6, [.08, -.45, 0], 1.6], [8.2, [.14, 0, 0], 1.6]], tete: [[0, [0, 0, 0]]], mains: [[0, 'cuisses']] },
    qui: [[0, [.52, .02, 1, .5]]],
  },
  // ------------------------------------------------------------------ la question
  question: {
    duree: 17.6, tenue: true, lum: [[0, 'nuit', 2]],
    dits: [[1.0, L, 'Si tu tires, quelqu’un reprendra cette chaise.', 3.2], [6.0, L, 'Si tu poses ça…', 1.4], [11.4, L, 'Je n’ai jamais essayé.', 1.8]],
    plans: [{ t: 0, ...FACE, cam: [['lui', .16, -.01, -.95], ['lui', .10, .01, -.80]] }, { t: 14.4, ...CONTRE, cam: [['toi', -.08, 0, .80], ['toi', -.06, .01, .72]] }],
    lui: { regard: [[0, 'toi', .8], [3.6, 'chaise0', .4], [5.4, 'toi', .8], [7.6, 'fenetre', .7, 4], [10.6, 'toi', .82, 5]], buste: [[0, [.22, 0, 0]], [7.4, [.14, 0, 0], 2.4], [11, [.20, 0, 0], 2]], tete: [[0, [0, 0, -.02]], [6, [0, -.02, .03], 1], [11, [0, -.03, .02], 1.2]], mains: [[0, 'jointes'], [8, 'cuisses', 2.4]], souffle: [[0, 1], [10, 1.5, 1.5]] },
    toi: { assis: [[0, 1]], regard: [[0, 'lui', .8], [15.4, 'arme', .45, 4], [16.9, 'lui', .8]], buste: [[0, [.16, 0, 0]]], tete: [[0, [0, 0, 0]]], mains: [[0, 'arme']], armeG: [[0, true]], souffle: [[0, 1], [14, 1.7, .8]] },
    qui: [[0, [.52, .02, 1, .8]], [7, [.42, 0, 1, .3], 2]],
  },
  // ------------------------------------------------------------------ à toi. Le temps s'étire tant que rien n'est décidé.
  choix: {
    duree: Infinity, tenue: true, lum: [[0, 'nuit', 2]], choix: true, dits: [[14, L, 'Prends ton temps. Pour une fois.', 2.4], [32, L, 'Ne me demande pas. Je ne m’écoute jamais.', 3.0], [58, L, 'Le café va être froid.', 1.7]],
    plans: [{ t: 0, pov: 'toi', libre: true, vise: [['lui', 0, -.02, 0], ['lui', 0, -.02, 0]], f: [36, 40], n: 3.2, net: 'lui', main: 1.1 }],
    lui: { regard: [[0, 'toi', .8], [9, 'fenetre', .6, 4], [12.6, 'toi', .8], [24, 'lampe', .4], [27, 'toi', .8], [40, 'fenetre', .7], [46, 'toi', .8]], buste: [[0, [.18, 0, 0]], [20, [.24, .02, 0], 3], [44, [.16, 0, 0], 3]], tete: [[0, [0, -.02, 0]], [14, [0, 0, .05], 1.4], [32, [0, -.02, -.04], 1.2]], mains: [[0, 'cuisses'], [18, 'jointes', 2.4], [48, 'cuisses', 2.4]] },
    toi: { assis: [[0, 1]], regard: [[0, 'lui', .8]], buste: [[0, [.14, 0, 0]]], tete: [[0, [0, 0, 0]]], mains: [[0, 'arme']], invisible: true },
    qui: [[0, [.42, 0, 1, .3]]],
  },
  // ------------------------------------------------------------------ TIRER : « La veille ». Sa chaise ne reste jamais vide.
  tirer2: {
    duree: 38, noir: [[0, 1, 0], [3.4, 0, 1.2], [36.6, 1, .05]], lum: [[0, 'nuit', 0], [14, 'nuit', 0], [20, 'tempete', 16]],
    dits: [[5.6, '', 'Demain, à 13 h 41, elle entre quand même.', 3.4], [31.6, T, 'Encore deux pas.', 1.5]],
    plans: [{ t: 0, ...FENETRE, cam: [[.45, 1.30, .3], [.52, 1.30, .1]], vise: [[2.75, 1.42, -5], [2.75, 1.42, -5]], f: [80, 84], net: 'fenetre' }, { t: 10.4, cam: [[-.44, 1.20, -.98], [-.40, 1.17, -.95]], vise: [[0, .80, -.46], [0, .80, -.46]], f: [46, 46], n: 3.6, net: .76, main: .6 }, { t: 15.6, ...FACE, cam: [['lui', .20, -.14, -1.75], ['lui', .14, -.08, -1.35]], vise: [['lui', -.02, -.10, 0], ['lui', -.03, -.03, 0]], f: [56, 60] }, { t: 26.6, ...DOS, cam: [[-.62, 1.55, 5.3], [-.50, 1.5, 4.5]], vise: [[.22, 1.12, 0], [.20, 1.12, 0]], f: [46, 46], main: .9 }],
    lui: { regard: [[0, 'mains', .8], [15.6, 'fenetre', .7], [18.4, 'lampe', .5], [20.4, 'toi0', .7, 4], [22.4, [0, .7, -.6], .6], [27, 'fenetre', .8]], buste: [[0, [.26, 0, 0]], [16, [.14, 0, 0], 2]], tete: [[0, [0, -.05, 0]], [22, [0, -.08, 0], 1], [27, [0, 0, 0], 1]], mains: [[0, 'paume'], [16.4, 'masque', 1.6], [22.2, 'tire', 1.4], [23.8, 'menton', 1.3], [26.4, 'jointes', 1.4]], masque: [[0, 'absent'], [15.6, 'genoux2'], [22.4, 'remet'], [25.1, 'porte']], brule: true },
    toi: { absent: true }, passant: [[27.4, [.95, 6.4, .06], .01], [27.4, [.45, 2.45, .06], 3.9]],
    qui: [[0, [.29, 0, 1, .8]], [4.6, [.37, .02, 1, 0], .5]], fenetre: [[0, 1], [8.6, 0, .08]],
  },
  // ------------------------------------------------------------------ POSER : « Une seule fois »
  poser2: {
    duree: 48, tenue: true, noir: [[0, 0, 0], [34.6, 1, 1.4], [37.0, 0, 2.4], [46.8, 1, 1.0]], lum: [[0, 'nuit', 0], [36.4, 'aube', .1]],
    dits: [[7.0, L, 'Ah.', .7], [10.0, L, 'Et maintenant ?', 1.3], [14.4, T, 'Maintenant, on la laisse dormir.', 2.4], [20.6, L, 'On ne reviendra pas.', 1.7], [24.8, T, 'Une seule fois.', 1.5], [38.6, '', 'À 13 h 41, elle est entrée. Une fois.', 3.0], [42.8, '', 'Il reste deux cafés, dont un pour rien.', 3.0]],
    plans: [{ t: 0, cam: [[-.20, .98, -.34], [-.26, .95, -.40]], vise: [[-.76, .50, -.96], [-.76, .50, -.96]], f: [46, 46], n: 3.5, net: .80, main: .45 }, { t: 5.0, ...FACE }, { t: 13.4, ...CONTRE }, { t: 18.2, cam: [[.30, 1.42, 3.0], [.36, 1.40, 2.75]], vise: [[.62, 1.12, -2], [.66, 1.12, -2]], f: [40, 40], n: 3.2, net: 2.8, main: .45 }, { t: 28.4, ...FENETRE, cam: [[.45, 1.30, .3], [.52, 1.30, .1]], vise: [[2.75, 1.42, -5], [2.75, 1.42, -5]], f: [80, 82], net: 'fenetre' }, { t: 36.4, cam: [[.95, .52, 1.35], [.60, .60, 1.70]], vise: [[-.15, .52, -1.2], [-.10, .62, -1.6]], f: [30, 30], n: 4.5, net: 2.4, main: .2 }],
    lui: { regard: [[0, 'arme2', .7], [5.4, 'toi', .8], [8.6, 'fenetre', .5], [9.8, 'toi', .8], [18.2, 'fenetre', .85], [23.6, 'toi', .5], [26.2, 'fenetre', .85]], buste: [[0, [.22, 0, 0]], [6.6, [.10, 0, 0], 2.2], [18, [.06, 0, 0], .1]], tete: [[0, [0, -.02, 0]], [6.6, [0, .05, 0], 1.6], [10, [0, 0, .06], 1]], mains: [[0, 'cuisses'], [18, 'tasse', .1]], souffle: [[0, 1], [5.6, 2.1, .7], [9, 1, 2]], sort: 36.2 },
    toi: { assis: [[0, 1]], pos: [[0, [0, E, PI]], [18.1, [1.02, .05, .02], .05]], regard: [[0, 'arme2', .7], [5, 'lui', .8], [18.2, 'fenetre', .85], [22.6, 'lui', .4], [24.4, 'fenetre', .85]], buste: [[0, [.20, 0, 0]], [18, [.08, 0, 0], .1]], tete: [[0, [0, 0, 0]], [14.4, [0, .02, .03], 1]], mains: [[0, 'cuisses']], sort: 36.2 },
    arme2: [[0, true], [36.3, false]], casques: 36.3, qui: [[0, [.29, 0, 1, .7]], [28, [.29, 0, 1, .8]], [30.2, [.36, .02, 1, 0], 1.4]], fenetre: [[0, 1], [32.4, 0, .08]], chaise2: [[0, 0], [18.1, 1]],
  },
  // ------------------------------------------------------------------ SANS UNE TRACE ABATTUE : « Un nom dans le vent »
  stable2: {
    duree: 36, tenue: true, noir: [[0, 0, 0], [34.2, 1, .04]], lum: [[0, 'nuit', 0], [15.4, 'phares', .8]], traces: [[0, 0], [5.2, 4, 'partent']],
    dits: [[7.4, L, 'Une vanne chacun.', 1.4], [11.2, '', 'Cette fois, il ne manque personne.', 2.8], [26.0, 'Irène', '(un nom, dans le vent)', 2.4]],
    plans: [{ t: 0, cam: [[-.20, .98, -.34], [-.26, .95, -.40]], vise: [[-.76, .50, -.96], [-.76, .50, -.96]], f: [46, 46], n: 3.5, net: .80, main: .45 }, { t: 4.6, cam: [[-2.6, 1.55, 3.4], [-2.2, 1.5, 3.0]], vise: [[.6, 1.15, -3.2], [.9, 1.2, -3.4]], f: [32, 32], n: 4, net: 4.2, main: .6 }, { t: 15.4, cam: [[.36, 1.62, -1.75], [.34, 1.62, -1.55]], vise: [[.32, 1.60, 0], [.32, 1.61, 0]], f: [62, 62], n: 3.4, net: 1.62, main: .6 }],
    lui: { assis: [[0, 1], [15.3, 0, .05]], pos: [[0, [0, 0, 0]], [15.3, [.02, .04, -.08], .05]], regard: [[0, 'arme2', .7], [4.8, [2, 1.4, -5], .7], [15.4, 'fenetre', .7], [19, [3.6, 1.3, -6], .6], [23.0, [5.5, 1.3, -1.5], .75, 3], [26.3, [7, 1.5, 1.6], .92, 6.5]], buste: [[0, [.20, 0, 0]], [15.3, [.02, 0, 0], .05], [26.4, [0, -.35, 0], 1.2]], tete: [[0, [0, 0, 0]], [20, [0, 0, .03], 1.4]], mains: [[0, 'cuisses'], [15.2, 'debout', .1]] },
    toi: { assis: [[0, 1], [15.3, 0, .05]], pos: [[0, [0, E, PI]], [15.3, [.62, .02, -.02], .05]], regard: [[0, 'arme2', .7], [4.8, [3, 1.4, -4], .7], [15.4, 'fenetre', .7], [19.3, [3.6, 1.3, -6], .6], [23.1, [5.5, 1.3, -1.5], .75, 3], [26.3, [7, 1.5, 1.6], .92, 6.5]], buste: [[0, [.20, 0, 0]], [15.3, [.02, 0, 0], .05], [26.4, [0, -.35, 0], 1.2]], tete: [[0, [0, 0, 0]], [20, [0, 0, -.02], 1.4]], mains: [[0, 'cuisses'], [15.2, 'debout', .1]] },
    arme2: [[0, true]], phares: [[0, 0], [17, 1, 2], [30, 0, 3]], qui: [[0, [.29, 0, 1, .4]], [14, [.95, 0, 1, 0], 1]], fenetre: [[0, 1], [16.4, .25, .3]],
  },
};
/** Ordre du film. */
export const suite = stable => ['ouverture', 'masques', 'tenue', stable ? 'traces' : 'arme', 'question', 'choix'];
export const DUREE = ['ouverture', 'masques', 'tenue', 'arme', 'question'].reduce((n, k) => n + BOBINES[k].duree, 0);
