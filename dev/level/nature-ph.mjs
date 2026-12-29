// Vrais rochers, bois et sapins lus sur le disque, pour les outils sans navigateur : mêmes formes, donc mêmes collisions que dans le jeu.
import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { lisRoches, compacte } from '../../src/world/roches.js'; import { lisLot } from '../../src/world/lots-ph.js'; import { lisSapins } from '../../src/world/sapins.js';
const lire = n => { const b = readFileSync(fileURLToPath(new URL('../../public/assets/world/' + n + '.bin', import.meta.url))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
export const roches = { formes: lisRoches(lire('roches-foret')) }, rochesDesert = { formes: lisRoches(lire('roches-desert')) }, bois = { formes: lisLot(lire('ph-sousbois')) }, sapins = lisSapins(lire('sapins'));
/** Formes de contrôle d'un bloc, au même palier que ce qu'on voit à quelques mètres. */
export const formeBloc = v => compacte(roches.formes[v].l[1]), formeBlocDesert = v => compacte(rochesDesert.formes[v].l[1]);
