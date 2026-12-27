// Postes de garde du Site 12. m : difficulté à partir de laquelle le poste est tenu ; préfixe : 'coeur' ou le point d'insertion dont c'est l'approche.
// y absent (deux nombres) : posé sur le relief. Les rondes évitent celle de la cible. Contrôle : node dev/desert/trajets.mjs <époque> -
import { pol } from '../../level/builder.js';
const P = (r, a, y = .05) => { const [x, z] = pol(r, a); return [x, y, z]; };
const LIST = [
  // cœur : les entrées de la dalle, l'arrière du bunker, les passerelles de la tour
  { id: 'coeur-nord', type: 'garde', m: 0, route: [P(33, -13), P(33, 13)], yaw: 0 },
  { id: 'coeur-est', type: 'garde', m: 0, route: [[27, .05, -1], [27, .05, 7]], yaw: -1.5 },
  { id: 'coeur-cour', type: 'garde', m: 0, route: [[-7, .06, 32], [7, .06, 32]], yaw: 0 },
  { id: 'coeur-ouest', type: 'garde', m: .1, route: [[-24, .05, -7], [-24, .05, 7]], yaw: 1.5 },
  { id: 'coeur-sud-ouest', type: 'garde', m: .35, route: [P(34, 236), P(34, 246)], yaw: 2.3 },
  { id: 'coeur-bunker', type: 'garde', m: .25, route: [[-22.6, 4.25, -23.4]], yaw: -2.3 },
  { id: 'coeur-energie', type: 'garde', m: .45, route: [[20.5, .05, -27], [27, .05, -33.5]], yaw: -.6 },
  { id: 'coeur-porte', type: 'garde', m: .55, route: [P(43.6, 39.5)], yaw: -.7 },
  { id: 'coeur-passerelle', type: 'garde', m: .2, route: [P(6.4, 72, 8), P(6.4, 90, 8), P(6.4, 108, 8), P(6.4, 90, 8)], yaw: -1.5 },
  { id: 'coeur-anneau', type: 'tourelle', m: .5, route: [P(3.6, 180, 18.67)], yaw: Math.PI },
  { id: 'coeur-anneau-n', type: 'tourelle', m: .85, route: [P(3.6, 0, 18.67)], yaw: 0 },
  { id: 'coeur-drone', type: 'drone', m: .15, route: [P(24, 45, 12), P(24, 135, 11), P(24, 225, 12), P(24, 315, 13)], yaw: 0 },
  { id: 'coeur-drone-haut', type: 'drone', m: .7, route: [P(31, 10, 19), P(31, 100, 17), P(31, 190, 19), P(31, 280, 17)], yaw: 0 },
  // piste
  { id: 'piste-epave', type: 'garde', m: .1, route: [[-3, .05, -284], [-3, .05, -270]], yaw: 0 },
  { id: 'piste-milieu', type: 'garde', m: 0, route: [[0, .05, -186], [-2, .05, -170]], yaw: 0 },
  { id: 'piste-tour', type: 'garde', m: .4, route: [[44, 19.08, -145.75]], yaw: .4 },
  { id: 'piste-chicane', type: 'garde', m: .3, route: [[-2, null, -76], [1.6, null, -68]], yaw: 0 },
  { id: 'piste-drone', type: 'drone', m: .5, route: [[-8, 9, -240], [10, 8, -210], [0, 10, -170]], yaw: 0 },
  // cimetière
  { id: 'cimetiere-allee', type: 'garde', m: 0, route: [[-206, null, -112], [-196, null, -108]], yaw: 1.8 },
  { id: 'cimetiere-fond', type: 'garde', m: .3, route: [[-222, null, -140]], yaw: 1.2 },
  { id: 'cimetiere-piste', type: 'garde', m: .15, route: [[-128, null, -90], [-116, null, -82]], yaw: 1 },
  { id: 'cimetiere-drone', type: 'drone', m: .5, route: [[-210, 14, -130], [-180, 13, -104], [-150, 12, -100]], yaw: 1 },
  // canyon
  { id: 'canyon-gue', type: 'garde', m: 0, route: [[-150, null, 175], [-138, null, 171]], yaw: 1.4 },
  { id: 'canyon-arche', type: 'garde', m: .15, route: [[-109, null, 118], [-109, null, 106]], yaw: 3 },
  { id: 'canyon-sortie', type: 'garde', m: .3, route: [[-74, null, 64]], yaw: 2.4 },
  { id: 'canyon-drone', type: 'drone', m: .5, route: [[-118, 2, 158], [-108, 3, 128], [-107, 3, 100]], yaw: 2.4 },
  // station-service
  { id: 'relais-route', type: 'garde', m: .1, route: [[226, null, 120], [220, null, 115]], yaw: -2 },
  { id: 'relais-carcasse', type: 'garde', m: 0, route: [[152, null, 82], [144, null, 79]], yaw: -2 },
  { id: 'relais-tranchee', type: 'garde', m: .35, route: [[84, null, 55], [76, null, 51]], yaw: -2 },
  { id: 'relais-drone', type: 'drone', m: .5, route: [[190, 12, 98], [160, 11, 86], [130, 11, 72]], yaw: -2 },
  // butte du radar
  { id: 'radar-lacet', type: 'garde', m: .1, route: [[209, null, -222], [208, null, -210]], yaw: -.4 },
  { id: 'radar-bas', type: 'garde', m: 0, route: [[104, null, -150], [92, null, -142]], yaw: -.6 },
  { id: 'radar-toit', type: 'tourelle', m: .6, route: [[167, 28.44, -232]], yaw: 2.4 },
  { id: 'radar-drone', type: 'drone', m: .4, route: [[124, 26, -186], [106, 18, -160], [82, 14, -126]], yaw: -.6 },
  // hangars
  { id: 'hangars-tarmac', type: 'garde', m: 0, route: [[176, .05, -58], [164, .05, -58]], yaw: -1.6 },
  { id: 'hangars-avion', type: 'garde', m: .2, route: [[136, .05, -66], [136, .05, -54]], yaw: -1.6 },
  { id: 'hangars-route', type: 'garde', m: .3, route: [[98, null, -28], [88, null, -25]], yaw: -1.6 },
  { id: 'hangars-drone', type: 'drone', m: .45, route: [[170, 13, -70], [140, 12, -48], [112, 12, -56]], yaw: -1.6 },
  // forage
  { id: 'forage-quai', type: 'garde', m: 0, route: [[-49.6, null, 264], [-44, null, 256]], yaw: 3 },
  { id: 'forage-plancher', type: 'tourelle', m: .6, route: [[-63, 8.04, 306.5]], yaw: -.5 },
  { id: 'forage-pont', type: 'garde', m: .15, route: [[-25, null, 134], [-22, null, 126]], yaw: 3 },
  { id: 'forage-conduite', type: 'garde', m: .35, route: [[-30, null, 78], [-26, null, 72]], yaw: 3 },
  { id: 'forage-drone', type: 'drone', m: .5, route: [[-44, 14, 222], [-34, 14, 190], [-24, 16, 158]], yaw: 3 },
  // convoi
  { id: 'convoi-tete', type: 'garde', m: 0, route: [[51.4, null, 238], [51.6, null, 224]], yaw: 3 },
  { id: 'convoi-pont', type: 'garde', m: .15, route: [[37, null, 138], [35, null, 130]], yaw: 3 },
  { id: 'convoi-sud', type: 'garde', m: .35, route: [[17, null, 74], [15, null, 66]], yaw: 3 },
  { id: 'convoi-drone', type: 'drone', m: .5, route: [[50, 11, 210], [44, 10, 178], [40, 12, 146]], yaw: 3 },
];
export function postes(k) {
  for (const p of LIST) for (const q of p.route) if (q[1] === null) q[1] = +(k.H(q[0], q[2]) + (p.sol ?? .02)).toFixed(3);
  return (era, d = .5, spawn = null) => LIST.filter(p => { const z = p.id.slice(0, p.id.indexOf('-')); return d >= p.m && (z === 'coeur' || !spawn || z === spawn); }).map(p => ({ id: p.id, type: p.type, yaw: p.yaw, route: p.route.map(q => [...q]) }));
}
export const lore = [
  { id: 'lore-15', lieu: 'Bunker de commandement, table des cartes', yaw: .5, at: () => [-26.3, .94, -24.7] },
  { id: 'lore-16', lieu: 'Butte du radar, salle d’exploitation', yaw: 1.2, at: () => [159.2, 25.16, -231.3] },
  { id: 'lore-17', lieu: 'Convoi, sur une malle', yaw: 1.6, at: () => [55.5, 1.58, 292.2] },
  { id: 'lore-18', lieu: 'Tour de contrôle, vigie météo', yaw: .9, at: () => [44, 19.08, -149] },
];
