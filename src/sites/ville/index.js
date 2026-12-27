// Atelier du site « ville » : relief et nature (nature.js), bâti (niveau.js). Le plan (plan.js) reste une donnée pure.
import { site } from './site.js'; import { nature } from './nature.js'; import { zones, decor, postes, lore } from './niveau.js';
export const ville = { site, nature: (ctx, o) => nature(ctx, { ...o, site }), niveau: { zones, decor, postes, lore } };
