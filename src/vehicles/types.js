// Fiches des véhicules : données pures (aucun import), lues par la conduite, le modèle, le son, l'enregistrement et le contrôle réseau.
// Repère d'un engin : origine au sol entre les roues, x droite, y haut, avant vers -z. Mètres, secondes. Les forces sont rapportées à une masse de 1.
/**
 * roues : [x, y du moyeu au repos, z, rayon, braque, tire, frein à main].  coque : boules [x, y, z, r] qui touchent le décor.  boites : [cx, cy, cz, lx, ly, lz] pour les balles et le joueur à pied.
 * caisse : souplesse vue de la carrosserie [tangage, roulis (rad par m/s²), pulsation du ressort].
 * a : accélération au départ ; vmax ; frein ; adh : adhérence générale ; surf : facteurs propres par sol ; ressort (Hz), amorti (0..1), course (m) ; cdg : hauteur du centre de masse ; roulis : 0 (à plat) .. 1 (franc) ; inertie : rayons de giration.
 * oeil : place des yeux ; siege : bassin du conducteur ; volant : [x, y, z, rayon, inclinaison] ; sortie : portière à gauche (-1) ou à droite.
 */
export const TYPES = {
  berline: {
    caisse: [.0036, .0052, 9.5], nom: 'Berline Orsay 1600', masse: 1250, taille: [1.8, 1.43, 4.55], roues: [[-.76, .325, -1.38, .325, 1, 0, 0], [.76, .325, -1.38, .325, 1, 0, 0], [-.76, .325, 1.32, .325, 0, 1, 1], [.76, .325, 1.32, .325, 0, 1, 1]],
    coque: [[-.45, .62, -1.82, .42], [.45, .62, -1.82, .42], [-.47, .62, -.6, .42], [.47, .62, -.6, .42], [-.47, .62, .6, .42], [.47, .62, .6, .42], [-.45, .62, 1.82, .42], [.45, .62, 1.82, .42], [-.32, 1.08, -.1, .33], [.32, 1.08, -.1, .33], [-.32, 1.08, .75, .33], [.32, 1.08, .75, .33]],
    boites: [[0, .6, 0, 1.76, .72, 4.45], [0, 1.16, .32, 1.4, .5, 2.1]], a: 11.5, vmax: 41, arriere: 11, frein: 21, adh: 1.28, ressort: 2.1, amorti: .42, course: .17, cdg: .42, roulis: .5, inertie: [1.35, 1.45, .75], braque: .6, surf: { snow: .92 },
    oeil: [-.36, 1.17, .16], siege: [-.36, .46, .3], volant: [-.36, .86, -.42, .185, .42], pedales: [-.36, .3, -.98], places: 1, vie: 100, rapports: 5, regimes: [900, 6400], son: 'quatre',
  },
  '4x4': {
    caisse: [.0046, .0068, 8], nom: 'Tout-terrain Mistral', masse: 1750, taille: [1.86, 1.88, 4.2], roues: [[-.79, .4, -1.3, .4, 1, 1, 0], [.79, .4, -1.3, .4, 1, 1, 0], [-.79, .4, 1.25, .4, 0, 1, 1], [.79, .4, 1.25, .4, 0, 1, 1]],
    coque: [[-.46, .82, -1.62, .42], [.46, .82, -1.62, .42], [-.5, .82, -.5, .42], [.5, .82, -.5, .42], [-.5, .82, .6, .42], [.5, .82, .6, .42], [-.46, .82, 1.62, .42], [.46, .82, 1.62, .42], [-.42, 1.46, -.3, .4], [.42, 1.46, -.3, .4], [-.42, 1.46, 1.3, .4], [.42, 1.46, 1.3, .4]],
    boites: [[0, .82, 0, 1.8, .84, 4.1], [0, 1.54, .62, 1.62, .64, 2.7]], a: 10.5, vmax: 34, arriere: 10, frein: 19, adh: 1.22, ressort: 1.75, amorti: .38, course: .3, cdg: .56, roulis: .62, inertie: [1.3, 1.4, .8], braque: .62, surf: { dirt: 1.18, sable: 1.3, snow: 1.3, grass: 1.15, rock: 1.1 },
    oeil: [-.4, 1.56, .12], siege: [-.4, .84, .28], volant: [-.4, 1.23, -.42, .2, .5], pedales: [-.4, .62, -.92], places: 1, vie: 140, rapports: 4, regimes: [750, 4800], son: 'six',
  },
  moto: {
    caisse: [.0026, 0, 10], nom: 'Moto Aubrac 650', masse: 210, taille: [.78, 1.18, 2.16], roues: [[0, .32, -.74, .32, 1, 0, 0], [0, .32, .7, .32, 0, 1, 1]],
    coque: [[0, .62, -.72, .3], [0, .7, 0, .32], [0, .72, .72, .28], [0, 1.2, .12, .27]], boites: [[0, .62, 0, .42, .72, 1.9]], a: 15.5, vmax: 45, arriere: 4, frein: 20, adh: 1.32, ressort: 2.2, amorti: .5, course: .2, cdg: .55, roulis: 0, inertie: [.75, .75, .45], braque: .62, deux: true, surf: { dirt: 1.12, snow: .85 },
    oeil: [0, 1.5, .08], siege: [0, .82, .3], volant: [0, 1.02, -.36, .33, 1.2], pedales: [0, .34, .22], places: 1, vie: 70, rapports: 6, regimes: [1300, 9800], son: 'mono',
  },
  camion: {
    caisse: [.0050, .0062, 6.2], nom: 'Camion Vercors 7 t', masse: 7000, taille: [2.4, 2.92, 6.9], roues: [[-1.0, .5, -2.15, .5, 1, 0, 0], [1.0, .5, -2.15, .5, 1, 0, 0], [-1.0, .5, 1.85, .5, 0, 1, 1], [1.0, .5, 1.85, .5, 0, 1, 1]],
    coque: [[-.62, 1.0, -2.88, .55], [.62, 1.0, -2.88, .55], [-.62, 1.0, -1.2, .52], [.62, 1.0, -1.2, .52], [-.65, 1.05, .6, .52], [.65, 1.05, .6, .52], [-.65, 1.05, 2.9, .52], [.65, 1.05, 2.9, .52], [-.62, 2.3, -2.7, .55], [.62, 2.3, -2.7, .55], [-.66, 2.3, -.6, .52], [.66, 2.3, -.6, .52], [-.66, 2.3, 2.85, .52], [.66, 2.3, 2.85, .52]],
    boites: [[0, 1.7, -2.6, 2.3, 2.3, 1.75], [0, 1.85, 1.0, 2.38, 2.1, 4.9]], a: 6.8, vmax: 27, arriere: 7, frein: 15, adh: 1.12, ressort: 1.7, amorti: .5, course: .24, cdg: .8, roulis: .45, inertie: [2.0, 2.1, 1.05], braque: .58, surf: { snow: 1.05 },
    oeil: [-.62, 2.25, -2.17], siege: [-.62, 1.58, -2.08], volant: [-.62, 1.92, -2.74, .25, .95], pedales: [-.62, 1.28, -3.0], places: 1, vie: 260, rapports: 6, regimes: [550, 2500], son: 'diesel',
  },
  motoneige: {
    caisse: [.0034, .0040, 10], nom: 'Motoneige Névé 600', masse: 260, taille: [1.14, 1.24, 3.0], roues: [[-.47, .2, -1.02, .2, 1, 0, 0], [.47, .2, -1.02, .2, 1, 0, 0], [-.2, .24, .72, .24, 0, 1, 1], [.2, .24, .72, .24, 0, 1, 1]], glisse: true,
    coque: [[-.3, .5, -.95, .28], [.3, .5, -.95, .28], [0, .58, -.2, .36], [0, .58, .6, .33], [0, .56, 1.1, .3], [0, 1.12, .1, .27]], boites: [[0, .56, .1, .62, .66, 2.5]], a: 14, vmax: 38, arriere: 5, frein: 17, adh: 1.12, ressort: 2.0, amorti: .5, course: .24, cdg: .42, roulis: .1, inertie: [.95, .95, .5], braque: .6, surf: { snow: 2.05, dirt: .9, grass: 1.0, concrete: .62, metal: .55, rock: .62 },
    oeil: [0, 1.5, .28], siege: [0, .84, .5], volant: [0, 1.06, -.22, .32, 1.15], pedales: [0, .36, .02], places: 1, vie: 80, rapports: 1, regimes: [1500, 8200], son: 'deuxtemps',
  },
};
export const TYPES_PERMIS = Object.keys(TYPES);

/** Adhérence de base par surface, frottement de roulement (m/s² par m/s), poussière soulevée. « sable » : la terre du désert ; « glace » : le lac gelé. */
export const SOLS = {
  concrete: { mu: 1, roul: .012, bruit: 'dur' }, metal: { mu: .86, roul: .012, bruit: 'dur' }, wood: { mu: .85, roul: .02, bruit: 'dur' }, rock: { mu: .88, roul: .03, bruit: 'gravier' }, glass: { mu: .6, roul: .01, bruit: 'dur' },
  dirt: { mu: .76, roul: .035, bruit: 'gravier' }, sable: { mu: .68, roul: .06, bruit: 'mou' }, grass: { mu: .7, roul: .045, bruit: 'mou' }, snow: { mu: .5, roul: .06, bruit: 'mou' }, glace: { mu: .3, roul: .004, bruit: 'dur' }, water: { mu: .55, roul: .35, bruit: 'eau' },
};
/** Perte d'adhérence quand il pleut (sol dur ; la terre et la neige n'en perdent presque pas). */
export const MOUILLE = { concrete: .8, metal: .7, wood: .75, rock: .8, glass: .7, dirt: .92, grass: .86 };

/** Bornes larges d'un trajet en véhicule, pour le contrôle réseau (m par échantillon à 15 Hz, m sur une seconde, moyenne). */
export const BORNES = { pas: 7, seconde: 62, monte: 34, moyenne: 48 };
