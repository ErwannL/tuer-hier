// Remplace « fetch » dans le jeu construit (option inject de tools/build.mjs) : un fichier rangé dans un paquet y est lu, le reste part sur le réseau.
import { fichier } from './ressources.js';
export const fetch = (q, o) => fichier(q)?.then(b => new Response(b)) ?? globalThis.fetch(q, o);
