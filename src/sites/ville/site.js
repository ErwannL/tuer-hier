// Fiche du site « ville » : plan et relief, sans three. Toujours là ; la nature et le bâti (index.js) ne se chargent qu'à la première visite.
import { VILLE } from './plan.js'; import { height, pathDistance, occupied } from './relief.js';
export const site = { ...VILLE.site, height, pathDistance, occupied, pads: [], naturel: new Set() };
