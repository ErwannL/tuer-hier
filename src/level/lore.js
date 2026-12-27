// Enregistreurs vocaux : dix cachettes (identifiants de src/story/story.js), posées sur des appuis communs à toutes les époques.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'; import { Kit } from './builder.js'; import { IMPRIMES, TAILLE_IMPRIMES } from './imprimes.js'; import { dictaphone } from './props/papiers.js';
import { MAZE, mazeLayout } from './zones/labyrinthe.js';
const cell = (i, j, dx = 0, dz = 0) => [MAZE.x0 + (i + .5) * 4 + dx, MAZE.y, MAZE.z0 + (j + .5) * 4 + dz];
let far; // impasse la plus éloignée du départ
const deadEnd = () => { if (far) return far; const m = mazeLayout(); let b = -1; for (let i = 0; i < MAZE.n; i++) for (let j = 0; j < MAZE.n; j++) if ([0, 1, 2, 3].filter(d => m.get(i, j, d)).length === 3 && m.dist[i][j] > b) { b = m.dist[i][j]; far = [i, j]; } return far; };
export const LORE_SPOTS = [
  { id: 'lore-1', lieu: 'Ravin, au fond des collecteurs', yaw: .4, at: () => [-105.9, 5.05, 158.6] },
  { id: 'lore-2', lieu: 'Terrasse, au pied de la tour, porte nord', yaw: 1.2, at: () => [-9.9, 26, 3.2] },
  { id: 'lore-3', lieu: 'Toit des bureaux, derrière l’édicule', yaw: 2.1, at: () => [1.4, 35.32, -43.6] },
  { id: 'lore-4', lieu: 'Quai, entre deux conteneurs', yaw: .2, at: () => [-26.2, 2.05, 156.8] },
  { id: 'lore-5', lieu: 'Débris, bout de la voie haute', yaw: .9, at: () => [98.6, 33.2, -43] },
  { id: 'lore-6', lieu: 'Labyrinthe, l’impasse la plus profonde', yaw: 0, at: () => cell(...deadEnd(), .2, -.2) },
  { id: 'lore-7', lieu: 'Barrage, couronnement de la voûte', yaw: 2.6, at: () => [146.6, 41.42, -57.4] },
  { id: 'lore-8', lieu: 'Hangar 7, mezzanine', yaw: 1.7, at: () => [146.6, 16.85, 104.2] },
  { id: 'lore-9', lieu: 'Mirador de la forêt', yaw: .6, at: () => [-167.7, 29.6, 49.2] },
  { id: 'lore-10', lieu: 'Crête, toit des relais', yaw: 2.9, at: () => [51.6, 54.61, -161.2] },
];
/** Dictaphone à bande (props/papiers.js) : une seule géométrie pour la pose en série. Matière `paint`, ou `imprime` : les étiquettes et le vumètre se lisent alors, le reste vise un blanc de la planche. */
export function loreGeometry() {
  const k = new Kit({ era: 'aube', decay: 0, seed: 1, H: () => 0 }); k.zone('x'); k.inside(dictaphone); const [x, y, , h] = IMPRIMES.carteAs, G = [...k.buckets.values()].map(b => { const g = b.geometry(); if (b.mat !== 'imprime') { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (x + 9) / TAILLE_IMPRIMES, 1 - (y + h / 2) / TAILLE_IMPRIMES); } return g; });
  const g = mergeGeometries(G); for (const a of G) a.dispose(); g.computeBoundingSphere(); return g;
}
