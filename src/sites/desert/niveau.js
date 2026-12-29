// Bâti du Site 12 : zones et décor (fonctions de la trousse src/level/builder.js), postes de garde, enregistreurs. Un fichier par quartier dans bati/.
import { coeur } from './bati/coeur.js'; import { nord, est, cimetiere } from './bati/nord.js';
import { relais, sud, canyon } from './bati/sud.js'; import { radar, lignes } from './bati/radar.js';
import { details } from './bati/details.js';
export const zones = [coeur, nord, est, cimetiere, relais, sud, canyon, radar, lignes, details];
export const decor = [];
export { postes, lore } from './postes.js';
