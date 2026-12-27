// Fiche du site « desert » : plan et relief, sans three. Toujours là ; la nature et le bâti (index.js) ne se chargent qu'à la première visite.
import { DESERT } from './plan.js'; import { height, pathDistance, occupied } from './relief.js';
export const site = { ...DESERT.site, height, pathDistance, occupied, pads: [], naturel: new Set() };
