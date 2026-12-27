// Plan de la carte, partagé par le terrain, le niveau, les personnages et les modes. Mètres ; x = est, z = sud, y = haut.
// yaw 0 regarde vers -z (nord), yaw positif tourne vers la gauche (convention three.js, camera.rotation.y).
import { VILLE } from '../sites/ville/plan.js'; import { DESERT } from '../sites/desert/plan.js';
export const MAP = { size: 480, waterY: 0, killY: -14 };

/** Zones aplanies par le terrain. r : demi-taille plate ; f : largeur du raccord ; shape 'c' cercle, 'b' boîte (hx, hz). */
export const PADS = [
  { id: 'noyau',     shape: 'c', x: 0,    z: 0,    y: 20, r: 46, f: 26 },               // l'Institut : esplanade et tour du Noyau
  { id: 'labyrinthe',shape: 'b', x: -98,  z: -78,  y: 14, hx: 40, hz: 40, f: 22 },       // labyrinthe de béton
  { id: 'debris',    shape: 'b', x: 108,  z: -18,  y: -8, hx: 42, hz: 34, f: 20 },       // gouffre : les débris figés flottent au-dessus
  { id: 'crete',     shape: 'b', x: 40,   z: -165, y: 50, hx: 26, hz: 14, f: 30 },       // crête des antennes
  { id: 'barrage',   shape: 'b', x: 125,  z: -138, y: 38, hx: 18, hz: 12, f: 26 },
  { id: 'hangar',    shape: 'b', x: 122,  z: 122,  y: 12, hx: 34, hz: 28, f: 24 },
  { id: 'quai',      shape: 'b', x: 0,    z: 158,  y: 2,  hx: 34, hz: 14, f: 20 },       // quai et conteneurs, au bord du lac
  { id: 'foret',     shape: 'c', x: -172, z: 58,   y: 22, r: 14, f: 24 },
  { id: 'ravin',     shape: 'b', x: -92,  z: 146,  y: 5,  hx: 14, hz: 14, f: 22 },
];
/** Lac au sud : le terrain y descend sous waterY. */
export const LAKE = { x: 0, z: 225, rx: 130, rz: 52, depth: 9 };

/** Points d'insertion (pieds du joueur). path : longueur approximative du trajet. */
const SPAWNS_INSTITUT = {
  quai:       { name: 'Quai Sud',            pos: [0, 2.1, 166],      yaw: 0 },
  labyrinthe: { name: 'Labyrinthe',          pos: [-132, 14.1, -112], yaw: -2.36 },
  crete:      { name: 'Crête des antennes',  pos: [40, 50.1, -170],   yaw: 2.9 },
  debris:     { name: 'Débris figés',        pos: [178, 30.1, -30],   yaw: 1.57 },
  hangar:     { name: 'Hangar 7',            pos: [140, 12.1, 132],   yaw: 0.8 },
  foret:      { name: 'Forêt noire',         pos: [-178, 22.1, 60],   yaw: -1.57 },
  ravin:      { name: 'Ravin',               pos: [-92, 5.1, 150],    yaw: -0.6 },
  barrage:    { name: 'Barrage',             pos: [128, 38.1, -140],  yaw: 2.4 },
};

/** Le Noyau : dalle ronde à y=20 (r 46), terrasse à y=26 (r 24) avec 4 rampes N/E/S/O, tour (r 9) au centre, passerelle haute y=34 (r 15). */
export const CORE = { x: 0, z: 0, plazaY: 20, terraceY: 26, terraceR: 24, towerR: 9, gantryY: 34, gantryR: 15 };

/** Époques, de la plus récente à la plus ancienne : chaque chapitre remonte plus loin. decay : 1 = ruine, 0 = neuf. */
const ERAS_INSTITUT = {
  nuit:       { name: 'J+0, 23 h 40',    label: 'Nuit d’orage',     time: 'night',   weather: 'storm', decay: 1.0 },
  crepuscule: { name: 'J−30, 20 h 10',   label: 'Crépuscule rouge', time: 'dusk',    weather: 'ash',   decay: 0.75 },
  zenith:     { name: 'J−180, 12 h 00',  label: 'Zénith',           time: 'noon',    weather: 'clear', decay: 0.45 },
  neige:      { name: 'J−300, 08 h 20',  label: 'Aube de neige',    time: 'winter',  weather: 'snow',  decay: 0.2 },
  aube:       { name: 'J−365, 06 h 05',  label: 'Le jour d’avant',  time: 'morning', weather: 'mist',  decay: 0.0 },
};

/** Ronde de la cible (boucle fermée, positions des pieds, wait en secondes). Dépend seulement du chrono t : identique pour tous les fantômes. */
const ROUTES_INSTITUT = {
  nuit:       [{ p: [0, 26, 18], wait: 3 }, { p: [18, 26, 0], wait: 2 }, { p: [0, 26, -18], wait: 3 }, { p: [-18, 26, 0], wait: 2 }],
  crepuscule: [{ p: [13, 26, 13], wait: 4 }, { p: [18, 26, 0], wait: 0 }, { p: [13, 26, -13], wait: 4 }, { p: [18, 26, 0], wait: 0 }],
  zenith:     [{ p: [0, 20, 34], wait: 2 }, { p: [24, 20, 24], wait: 2 }, { p: [34, 20, 0], wait: 2 }, { p: [24, 20, 24], wait: 0 }],
  neige:      [{ p: [-18, 26, 0], wait: 3 }, { p: [-13, 26, -13], wait: 1 }, { p: [0, 26, -18], wait: 3 }, { p: [-13, 26, -13], wait: 1 }],
  aube:       [{ p: [0, 26, 14], wait: 8 }, { p: [6, 26, 13], wait: 3 }],
};

// ---------- les sites : chaque époque appartient à un site, chaque point d'insertion aussi. Convention : la cible reste à moins de 40 m de l'origine.
/** Meilleur trajet à pied (s) depuis chaque point : base des rangs. */
const PAR_INSTITUT = { quai: 23.6, labyrinthe: 26, crete: 24.7, debris: 24, hangar: 24.8, foret: 24.8, ravin: 25.9, barrage: 28 };
/** Véhicules garés : { id, type, pos, yaw, eras? } (eras absent : à toutes les époques du site). */
const VEHICULES_INSTITUT = [ // places calculées par dev/level/garer.mjs : sol plat, volume libre, hors des trajets et des rondes, 45 m d'élan devant le capot
  { id: 'quai-4x4', type: '4x4', pos: [-19.4, 2.05, 168.4], yaw: 2.094 },
  { id: 'quai-camion', type: 'camion', pos: [23.1, 2.05, 167.5], yaw: -2.094, eras: ['nuit', 'crepuscule', 'zenith', 'aube'] },
  { id: 'ravin-4x4', type: '4x4', pos: [-90.8, 5.05, 140.4], yaw: 0.785 },
  { id: 'hangar-camion', type: 'camion', pos: [116.9, 12.05, 114.9], yaw: 2.356, eras: ['crepuscule', 'zenith', 'neige', 'aube'] },
  { id: 'hangar-4x4', type: '4x4', pos: [110, 12.05, 118.2], yaw: 2.356 },
  { id: 'foret-motoneige', type: 'motoneige', pos: [-173.9, 22, 71.8], yaw: -1.832, eras: ['neige', 'aube'] },
  { id: 'foret-4x4', type: '4x4', pos: [-173.9, 22, 71.8], yaw: -1.832, eras: ['nuit', 'crepuscule', 'zenith'] },
  { id: 'crete-motoneige', type: 'motoneige', pos: [43.6, 50.05, -155.1], yaw: 2.094 },
  { id: 'barrage-4x4', type: '4x4', pos: [126.2, 38.05, -130.3], yaw: -2.356 },
  { id: 'noyau-4x4', type: '4x4', pos: [41.3, 20, 24.6], yaw: 2.88 },
  { id: 'noyau-motoneige', type: 'motoneige', pos: [-29, 20.02, 28], yaw: -1.92, eras: ['neige'] },
];
const marque = (o, site) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { ...v, site }]));
/** Fiche d'un site : id, name, size (côté en m), waterY, killY, coeur { r }, lac { x, z, rx, rz } si l'on peut s'y noyer. */
export const SITES = { institut: { id: 'institut', name: 'Institut Lété', ...MAP, coeur: { r: 46 }, lac: LAKE }, ville: VILLE.site, desert: DESERT.site };
export const ERAS = { ...marque(ERAS_INSTITUT, 'institut'), ...marque(VILLE.eras, 'ville'), ...marque(DESERT.eras, 'desert') };
export const SPAWNS = { ...marque(SPAWNS_INSTITUT, 'institut'), ...marque(VILLE.spawns, 'ville'), ...marque(DESERT.spawns, 'desert') };
export const TARGET_ROUTES = { ...ROUTES_INSTITUT, ...VILLE.routes, ...DESERT.routes };
export const PAR = { ...PAR_INSTITUT, ...VILLE.par, ...DESERT.par };
export const VEHICULES = [...VEHICULES_INSTITUT.map(v => ({ ...v, site: 'institut' })), ...VILLE.vehicules.map(v => ({ ...v, site: 'ville' })), ...DESERT.vehicules.map(v => ({ ...v, site: 'desert' }))];
export const siteDe = era => SITES[ERAS[era]?.site] ?? SITES.institut;
/** Points d'insertion du site de cette époque. */
export const spawnsDe = era => Object.keys(SPAWNS).filter(k => SPAWNS[k].site === siteDe(era).id);
/** Époques où l'on peut vraiment jouer (un site encore vide n'est pas proposé). */
export const erasPretes = () => Object.keys(ERAS).filter(e => TARGET_ROUTES[e] && spawnsDe(e).length > 1);
