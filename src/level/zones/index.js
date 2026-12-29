import { noyau } from './noyau.js';
import { labyrinthe } from './labyrinthe.js';
import { debris } from './debris.js';
import { hauteurs } from './hauteurs.js';
import { sud } from './sud.js';
import { ouest } from './ouest.js';
import { lieux } from '../secrets-lieux.js';
import { decor } from '../props/placement.js'; import { bords } from '../bords.js'; import { epoques } from './epoques.js';
export const ZONES = [noyau, labyrinthe, debris, hauteurs, sud, ouest, lieux];
export const DECOR = [decor, bords, epoques]; // après tout le reste : ne décale ni le hasard ni les mobiles des zones
