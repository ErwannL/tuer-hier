// Postes de garde et enregistreurs de la ville. m : difficulté à partir de laquelle le poste est tenu ; les points sont donnés en plan,
// avec une altitude approchée : ils sont posés sur la construction réelle. Les rondes de la place évitent celle de la cible (rayon 13).
import { sol, T0 } from './outils.js';
import { QUAIM } from './metro.js'; import { NEF } from './eglise.js'; import { BASE, ETAGE } from './chantier.js'; import { tablier } from './rocade.js';
const P = 8.14, t = z => sol(z) + T0, D = 8.14;
const LIST = [
  // Place de l'Horloge
  { id: 'place-ne', type: 'garde', m: 0, route: [[18, P, -22.6], [23.4, P, -7]], yaw: -.8 },
  { id: 'place-so', type: 'garde', m: 0, route: [[-14, P, 23.6], [-4, P, 23.6]], yaw: 2.3 },
  { id: 'place-no', type: 'garde', m: .3, route: [[-23.4, P, -6], [-19.6, P, -21.6]], yaw: .8 },
  { id: 'place-se', type: 'garde', m: .6, route: [[23.4, P, 7], [18.6, P, 22.8]], yaw: -2.4 },
  { id: 'place-facade-e', type: 'garde', m: .1, route: [[34.4, P, 8], [34.4, P, 24]], yaw: -1.57 },
  { id: 'place-facade-o', type: 'garde', m: .45, route: [[-34.4, P, -9], [-34.4, P, -25]], yaw: 1.57 },
  { id: 'place-passage', type: 'garde', m: .2, route: [[-2.5, P, 35], [3, P, 35]], yaw: 3.1 },
  { id: 'place-toit', type: 'tourelle', m: .5, route: [[46, 27, -20]], yaw: 1.1 },
  { id: 'place-toit-o', type: 'tourelle', m: .85, route: [[-46, 27, 20]], yaw: -2 },
  { id: 'place-drone', type: 'drone', m: .15, route: [[25, 21, 0], [0, 22, 26], [-25, 21, 0], [0, 22, -26]], yaw: 0 },
  { id: 'place-drone-haut', type: 'drone', m: .7, route: [[-30, 34, -30], [30, 33, -30], [30, 34, 30], [-30, 33, 30]], yaw: 0 },
  // approches : l'identifiant du poste commence par celui du point d'insertion
  { id: 'embarcadere-quai', type: 'garde', m: .1, route: [[-7.6, t(203), 203], [-7.6, t(186), 186]], yaw: 3.1 },
  { id: 'embarcadere-boulevard', type: 'garde', m: 0, route: [[7, t(133), 133], [7, t(150), 150]], yaw: 3.1 },
  { id: 'embarcadere-passage', type: 'garde', m: .35, route: [[1.6, D, 76], [1.6, D, 69]], yaw: 3.1 },
  { id: 'embarcadere-drone', type: 'drone', m: .55, route: [[-4, 12, 196], [4, 12, 196], [0, 14, 170]], yaw: 3.1 },
  { id: 'toits-terrasse', type: 'garde', m: .1, route: [[-124, 25, -98]], yaw: 1.2 },
  { id: 'toits-chats', type: 'garde', m: .3, route: [[-80, D, -39], [-60, D, -39]], yaw: 1.2 },
  { id: 'toits-drone', type: 'drone', m: .4, route: [[-112, 32, -84], [-96, 33, -62], [-118, 34, -52]], yaw: .9 },
  { id: 'metro-quai', type: 'garde', m: 0, route: [[-98, QUAIM, 118.4], [-88, QUAIM, 118.4]], yaw: 1.57 },
  { id: 'metro-couloir', type: 'garde', m: .3, route: [[-112, QUAIM, 112.4], [-120, QUAIM, 112.4]], yaw: 1.57 },
  { id: 'metro-bouche', type: 'garde', m: .15, route: [[-58.5, t(112), 112.4], [-52, t(112), 113]], yaw: 1.57 },
  { id: 'metro-tourelle', type: 'tourelle', m: .65, route: [[-66, QUAIM, 121]], yaw: 1.57 },
  { id: 'chantier-portail', type: 'garde', m: 0, route: [[132, sol(-112), -112], [120, sol(-112), -112]], yaw: -2 },
  { id: 'chantier-dalle', type: 'garde', m: .35, route: [[156, BASE + ETAGE, -156], [164, BASE + ETAGE, -156]], yaw: 3 },
  { id: 'chantier-tours', type: 'garde', m: .2, route: [[116, t(-46), -46], [116, t(-30), -30]], yaw: 0 },
  { id: 'chantier-drone', type: 'drone', m: .5, route: [[142, 27, -134], [160, 30, -140], [150, 28, -112]], yaw: 0 },
  { id: 'depot-cour', type: 'garde', m: 0, route: [[141, D, 5], [141, D, 15]], yaw: 3.1 },
  { id: 'depot-passerelle', type: 'garde', m: .3, route: [[142.55, 11.84, 54], [142.55, 11.84, 70]], yaw: -1.2 },
  { id: 'depot-ruelle', type: 'garde', m: .15, route: [[60, D, 39], [80, D, 39]], yaw: -1.57 },
  { id: 'depot-drone', type: 'drone', m: .55, route: [[134, 21, 24], [160, 22, 22], [148, 20, 2]], yaw: 3.1 },
  { id: 'clocher-nef', type: 'garde', m: .1, route: [[-60, NEF, -152], [-60, NEF, -166]], yaw: 0 },
  { id: 'clocher-parvis', type: 'garde', m: .25, route: [[-52, t(-122), -122.4], [-67, t(-122), -122.4]], yaw: 0 },
  { id: 'clocher-escalier', type: 'garde', m: .45, route: [[-43, t(-46), -48], [-43, t(-41), -40.4]], yaw: 0 },
  { id: 'clocher-drone', type: 'drone', m: .5, route: [[-46, 34, -130], [-74, 35, -128], [-60, 33, -112]], yaw: 0 },
  { id: 'rocade-tablier', type: 'garde', m: 0, route: [[249, tablier(8), 8], [254, tablier(16), 16]], yaw: 0 },
  { id: 'rocade-tours', type: 'garde', m: .3, route: [[207.6, D, 5.6], [207.6, D, -5.6]], yaw: -1.57 },
  { id: 'rocade-rue', type: 'garde', m: .15, route: [[120.6, D, 5.6], [120.6, D, -5.6]], yaw: -1.57 },
  { id: 'rocade-drone', type: 'drone', m: .5, route: [[236, 28, 0], [224, 26, -10], [216, 25, 8]], yaw: -1.57 },
  { id: 'halles-nef', type: 'garde', m: 0, route: [[-139, D, 46], [-150, D, 42]], yaw: 1.57 },
  { id: 'halles-galerie', type: 'garde', m: .35, route: [[-160, 12.54, 27.8], [-174, 12.54, 27.8]], yaw: 2.6 },
  { id: 'halles-tanneurs', type: 'garde', m: .15, route: [[-78, D, 39], [-62, D, 39]], yaw: 1.57 },
  { id: 'halles-drone', type: 'drone', m: .55, route: [[-112, 22, 40], [-100, 34, 8], [-114, 22, 0]], yaw: 1.57 },
];
/** Altitude du dessus de la construction sous chaque point (à moins de 1,6 m), lue dans les triangles de collision. */
function poser(k, pts) {
  const best = pts.map(() => null); for (const b of [...k.coll.values(), ...k.collC.values()]) { const a = b.a; for (let i = 0; i < b.n; i += 9) { const ax = a[i], az = a[i + 2], bx = a[i + 3], bz = a[i + 5], cx = a[i + 6], cz = a[i + 8], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-5) continue; const x0 = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx), z0 = Math.min(az, bz, cz), z1 = Math.max(az, bz, cz);
    for (let q = 0; q < pts.length; q++) { const [x, y, z] = pts[q]; if (x < x0 || x > x1 || z < z0 || z > z1) continue; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const h = u * a[i + 1] + v * a[i + 4] + (1 - u - v) * a[i + 7]; if (Math.abs(h - y) < 1.6 && (best[q] === null || h > best[q])) best[q] = h; } } }
  pts.forEach((p, q) => { if (best[q] !== null) p[1] = +best[q].toFixed(3); }); return best;
}
/** Gardes de la place, plus ceux de l'approche choisie (spawn facultatif). */
export function postes(k) {
  const L = LIST.map(p => ({ ...p, route: p.route.map(q => [...q]) })), pts = L.filter(p => p.type !== 'drone').flatMap(p => p.route), ok = poser(k, pts); L.manque = pts.filter((_, i) => ok[i] === null);
  const f = (era, d = .5, spawn = null) => L.filter(p => { const z = p.id.split('-')[0]; return d >= p.m && (z === 'place' || !spawn || z === spawn); }).map(p => ({ id: p.id, type: p.type, yaw: p.yaw, route: p.route.map(q => [...q]) })); f.manque = L.manque; return f;
}
export const lore = [
  { id: 'lore-11', lieu: 'Dépôt des trams, mezzanine des bureaux', yaw: 1.2, at: () => [201, 8.14 + 3.75, 50.6] },
  { id: 'lore-12', lieu: 'Halles, galerie haute, au bout', yaw: .5, at: () => [-198.4, 12.55, 28.4] },
  { id: 'lore-13', lieu: 'Chantier, dernier étage, au bord du vide', yaw: 2.2, at: () => [153, BASE + 5 * ETAGE + .01, -154.4] },
  { id: 'lore-14', lieu: 'Église, sur l’autel', yaw: -.4, at: () => [-62.4, NEF + .95, -145] },
];
