// Ateliers des sites autres que l'Institut : { site, nature(ctx, outils), niveau } ; voir docs/CONTRATS.md, « Sites ».
// `site` (plan et relief) est toujours là ; `nature` et `niveau` arrivent avec charger(id), un morceau de programme par site.
import { site as ville } from './ville/site.js'; import { site as desert } from './desert/site.js';
export const ATELIERS = { ville: { site: ville }, desert: { site: desert } };
const LIRE = { ville: async () => (await import('./ville/index.js')).ville, desert: async () => (await import('./desert/index.js')).desert };
/** Va chercher un site ; sans effet pour l'Institut, qui fait partie du jeu. */
export async function charger(id) { const A = ATELIERS[id]; if (A && !A.nature) for (let essai = 0; ; essai++) try { return Object.assign(A, await LIRE[id]()); } catch (e) { if (essai > 2) throw e; await new Promise(r => setTimeout(r, 600 * 2 ** essai)); } return A; }
if (typeof window === 'undefined') await Promise.all(Object.keys(LIRE).map(charger)); // outils sans navigateur : tout est là dès l'import
