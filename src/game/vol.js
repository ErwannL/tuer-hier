// Vol d'ouverture : de la cible au point d'insertion, le long d'une courbe qui ne traverse ni mur, ni toit, ni relief.
import * as THREE from 'three';
const N = 48, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
export const doux = k => k * k * k * (k * (k * 6 - 15) + 10);
/** Position sur la courbe à l'avancement e (0..1). */
export function surVol(p, e, out) { C.lerpVectors(p.p0, p.p1, e); D.lerpVectors(p.p1, p.p2, e); return out.lerpVectors(C, D, e); }
const HAUT = [34, 24, 48, 16, 64, 8, -8, -13], COTE = [0, .3, -.3, .6, -.6, 1, -1], TOUR = [0, .7, -.7, 1.4, -1.4, 2.2, -2.2, 3.1];
/**
 * Règle p0 et p1 (p2 = œil du joueur) pour la cible T. libre(a, b) : rien entre ces deux points.
 * Le premier tracé libre gagne, dans l'ordre du plus simple au plus tordu ; à défaut, celui qui traverse le moins.
 */
export function traceVol(p, T, oeil, libre) {
  p.p2.copy(oeil); const x0 = Math.hypot(T.x, T.z) < 5 ? T.x * 1.35 : T.x * .35, z0 = Math.hypot(T.x, T.z) < 5 ? T.z * .35 + 6 : T.z * .35, dx = oeil.x - T.x, dz = oeil.z - T.z; let best = 1e9, bi = 0;
  const regle = i => { const h = HAUT[i % 8], c = COTE[(i / 8 | 0) % 7], t = TOUR[i / 56 | 0], s = Math.sin(t), k = Math.cos(t);
    p.p0.set(T.x + x0 * k - z0 * s, T.y + 3.2, T.z + x0 * s + z0 * k); p.p1.addVectors(p.p0, oeil).multiplyScalar(.5); p.p1.x -= dz * c; p.p1.z += dx * c; p.p1.y = Math.max(p.p0.y, oeil.y) + h; };
  for (let i = 0; i < 448; i++) { regle(i); let n = libre(A.copy(T).setY(T.y + 1.5), p.p0) ? 0 : 1; surVol(p, 0, A); for (let j = 1; j <= N && n < best; j++) { surVol(p, j / N, B); if (!libre(A, B)) n++; A.copy(B); } if (n < best) { best = n; bi = i; if (!n) break; } }
  regle(bi); return best;
}
