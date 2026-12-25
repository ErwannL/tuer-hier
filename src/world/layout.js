// Plan de la carte, partagé par le terrain, le niveau, les personnages et les modes. Mètres ; x = est, z = sud, y = haut.
// yaw 0 regarde vers -z (nord), yaw positif tourne vers la gauche (convention three.js, camera.rotation.y).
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
export const SPAWNS = {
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
export const ERAS = {
  nuit:       { name: 'J+0, 23 h 40',    label: 'Nuit d’orage',     time: 'night',   weather: 'storm', decay: 1.0 },
  crepuscule: { name: 'J−30, 20 h 10',   label: 'Crépuscule rouge', time: 'dusk',    weather: 'ash',   decay: 0.75 },
  zenith:     { name: 'J−180, 12 h 00',  label: 'Zénith',           time: 'noon',    weather: 'clear', decay: 0.45 },
  neige:      { name: 'J−300, 08 h 20',  label: 'Aube de neige',    time: 'winter',  weather: 'snow',  decay: 0.2 },
  aube:       { name: 'J−365, 06 h 05',  label: 'Le jour d’avant',  time: 'morning', weather: 'mist',  decay: 0.0 },
};

/** Ronde de la cible (boucle fermée, positions des pieds, wait en secondes). Dépend seulement du chrono t : identique pour tous les fantômes. */
export const TARGET_ROUTES = {
  nuit:       [{ p: [0, 26, 18], wait: 3 }, { p: [18, 26, 0], wait: 2 }, { p: [0, 26, -18], wait: 3 }, { p: [-18, 26, 0], wait: 2 }],
  crepuscule: [{ p: [13, 26, 13], wait: 4 }, { p: [18, 26, 0], wait: 0 }, { p: [13, 26, -13], wait: 4 }, { p: [18, 26, 0], wait: 0 }],
  zenith:     [{ p: [0, 20, 34], wait: 2 }, { p: [24, 20, 24], wait: 2 }, { p: [34, 20, 0], wait: 2 }, { p: [24, 20, 24], wait: 0 }],
  neige:      [{ p: [-18, 26, 0], wait: 3 }, { p: [-13, 26, -13], wait: 1 }, { p: [0, 26, -18], wait: 3 }, { p: [-13, 26, -13], wait: 1 }],
  aube:       [{ p: [0, 26, 14], wait: 8 }, { p: [6, 26, 13], wait: 3 }],
};
