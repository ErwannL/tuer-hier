// L'Institut vu comme un site : ce que le terrain, le niveau et la météo ont besoin de savoir de lui.
import { PADS, SITES } from './layout.js';
import { terrainHeight, pathDistance } from './heightmap.js';
import { occupied } from '../level/footprint.js';
export const INSTITUT = { ...SITES.institut, height: terrainHeight, pathDistance, occupied, pads: PADS, naturel: new Set(['foret', 'ravin', 'crete']) }; // naturel : zones sans dalle, l'herbe y pousse
