// Enregistreurs vocaux : dix cachettes (identifiants de src/story/story.js), posées sur des appuis communs à toutes les époques.
import * as THREE from 'three';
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
/** Dictaphone à bande : boîtier, bobines, grille. */
export function loreGeometry() {
  const parts = [[.12, .05, .2, 0, .025, 0, [.05, .055, .06]], [.1, .006, .09, 0, .052, .04, [.02, .02, .022]], [.09, .008, .05, 0, .053, -.055, [.35, .33, .3]], [.012, .03, .06, .064, .03, -.02, [.5, .06, .03]]], P = [], N = [], C = [], U = [], I = [];
  for (const [w, h, d, x, y, z, c] of parts) { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), b = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); for (let i = 0; i < 24; i++) C.push(...c, 0); for (const i of g.index.array) I.push(i + b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); return g;
}
