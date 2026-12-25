// Postes de garde. m : difficulté à partir de laquelle le poste est tenu. Les rondes évitent celle de la cible.
import { pol } from './builder.js';
const P = (r, a, y) => { const [x, z] = pol(r, a); return [x, y, z]; };
const NOYAU = /^(terrasse|passerelle|esplanade|pilotis|toit|drone)/;
const LIST = [
  // Noyau : terrasse, passerelle, esplanade
  { id: 'terrasse-ne', type: 'garde', m: 0, route: [P(20.4, 30, 26), P(20.4, 49, 26)], yaw: -.8 },
  { id: 'terrasse-so', type: 'garde', m: 0, route: [P(20.4, 210, 26), P(20.4, 229, 26)], yaw: 2.3 },
  { id: 'terrasse-no', type: 'garde', m: .35, route: [P(20.4, 300, 26), P(20.4, 319, 26)], yaw: .8 },
  { id: 'terrasse-se', type: 'garde', m: .65, route: [P(20.4, 118, 26), P(20.4, 138, 26)], yaw: -2.4 },
  { id: 'passerelle', type: 'garde', m: .2, route: [P(13.6, 172, 34), P(13.6, 194, 34), P(13.6, 215, 34), P(13.6, 238, 34), P(13.6, 262, 34), P(13.6, 238, 34), P(13.6, 215, 34), P(13.6, 194, 34)], yaw: 3 },
  { id: 'esplanade-e', type: 'garde', m: 0, route: [P(35.6, 78, 20.02), P(33.4, 71, 20.02)], yaw: -1.4 },
  { id: 'esplanade-s', type: 'garde', m: .25, route: [P(37.4, 193, 20.02), P(37.4, 212, 20.02)], yaw: 3 },
  { id: 'esplanade-o', type: 'garde', m: .1, route: [P(34.6, 257, 20.02), P(34.6, 270, 20.02), P(34.6, 282, 20.02), P(34.6, 270, 20.02)], yaw: 1.5 },
  { id: 'pilotis', type: 'garde', m: .45, route: [P(39.4, -10, 20.05), P(39.4, 14, 20.05)], yaw: 0 },
  { id: 'toit', type: 'tourelle', m: .5, route: [P(38, 20, 35.32)], yaw: 0 },
  { id: 'toit-o', type: 'tourelle', m: .85, route: [P(38, -34, 35.32)], yaw: .6 },
  { id: 'drone-tour', type: 'drone', m: .15, route: [P(27, 45, 39), P(27, 135, 38), P(27, 225, 39), P(27, 315, 38)], yaw: 0 },
  { id: 'drone-haut', type: 'drone', m: .7, route: [P(34, 200, 31), P(34, 290, 32), P(34, 20, 42), P(34, 110, 31)], yaw: 0 },
  // approches
  { id: 'quai', type: 'garde', m: .1, route: [[-9.6, 2.05, 148], [7, 2.05, 146.8]], yaw: 3.1 },
  { id: 'quai-grue', type: 'drone', m: .55, route: [[-14, 10, 152], [16, 10, 152], [2, 9, 140]], yaw: 3.1 },
  { id: 'laby-cour', type: 'garde', m: 0, route: [[-100, 14.04, -84.8], [-95.2, 14.04, -80], [-100, 14.04, -75.2], [-104.8, 14.04, -80]], yaw: 0 },
  { id: 'laby-drone', type: 'drone', m: .4, route: [[-112, 22, -96], [-78, 22, -96], [-78, 22, -60], [-112, 22, -60]], yaw: 0 },
  { id: 'laby-sortie', type: 'garde', m: .3, route: [[-59, 14.05, -51.2]], yaw: 1.5 },
  { id: 'crete', type: 'garde', m: .1, route: [[48, 50.05, -152.6], [36, 50.05, -152.6]], yaw: 0 },
  { id: 'crete-drone', type: 'drone', m: .5, route: [[34, 52, -110], [14, 40, -84], [26, 44, -96]], yaw: 0 },
  { id: 'barrage', type: 'garde', m: .1, route: [[117, 38.05, -129.6], [110, 38.05, -133]], yaw: .4 },
  { id: 'barrage-voute', type: 'tourelle', m: .6, route: [[103.4, 41.4, -67.6]], yaw: .2 },
  { id: 'debris-quai', type: 'garde', m: 0, route: [[55, 20.72, -11.6], [55, 20.72, 0]], yaw: -1.57 },
  { id: 'debris-drone', type: 'drone', m: .3, route: [[92, 31, -22], [112, 33, -12], [100, 36, -34]], yaw: -1.57 },
  { id: 'hangar', type: 'garde', m: .1, route: [[106, 12.05, 112], [106, 12.05, 130]], yaw: -1.57 },
  { id: 'hangar-mezz', type: 'garde', m: .5, route: [[114, 16.85, 107.4], [128, 16.85, 107.4]], yaw: 3.1 },
  { id: 'foret', type: 'garde', m: .1, route: [[-163.4, 22, 57.4]], yaw: 1.57 },
  { id: 'foret-drone', type: 'drone', m: .55, route: [[-120, 30, 44], [-90, 29, 30], [-104, 31, 38]], yaw: 1.57 },
  { id: 'ravin', type: 'garde', m: .1, route: [[-85, 5.05, 137.4], [-90, 5.05, 134]], yaw: 2.6 },
  { id: 'ravin-drone', type: 'drone', m: .55, route: [[-62, 16, 90], [-48, 19, 74], [-38, 23, 56]], yaw: 2.6 },
];
/** Les postes sont recalés sur le sol réel de la construction ; un poste sans route est retiré par l'appelant. */
export function guardPosts(k) {
  for (const p of LIST) if (p.type !== 'drone') for (const q of p.route) if (/^(foret)$/.test(p.id)) q[1] = Math.max(q[1], k.H(q[0], q[2]));
  // spawn (facultatif) : ne garde que le Noyau et l'approche choisie, pour ne pas payer des gardes que personne ne croisera
  const zone = p => NOYAU.test(p.id) ? null : { laby: 'labyrinthe', debris: 'debris' }[p.id.split('-')[0]] || p.id.split('-')[0];
  return (era, d = .5, spawn = null) => LIST.filter(p => d >= p.m && (!spawn || !zone(p) || zone(p) === spawn)).map(p => ({ id: p.id, type: p.type, yaw: p.yaw, route: p.route.map(q => [...q]) }));
}
