// Îlots de la ville, quartier par quartier. Les lieux à part (halles, dépôt, église, chantier, tours) ont leur fichier.
import { ilot, immeuble } from './immeuble.js';
import { sol, T0 } from './outils.js';

const H = 'haussmann', A = 'alpin', S7 = 'sept';
/** Front de la place : quatre rangées doubles qui se font face, enseignes du bourg. */
export function front(k) {
  k.zone('front'); const c = { n: 1, s: 1, e: 0, o: 0 }, o = { cour: 'mur', d: 14.5, c, lot: 17, vari: 0, n: 4, boutique: 1 };
  ilot(k, { ...o, x0: -106, x1: -38, z0: 7, z1: 36, seed: 11, noms: ['brasserie', 'horloger', 'modiste', 'librairie', 'chapelier', 'optique'].filter(n => n !== 'chapelier'), plaques: { n: 'r2', s: 'r5' }, porches: [{ cote: 'n', u: -72 }, { cote: 's', u: -72 }] });
  ilot(k, { ...o, x0: 38, x1: 105, z0: 7, z1: 36, seed: 12, noms: ['cafe', 'fleurs', 'boulanger', 'pharmacie', 'tabac', 'coiffeur'], plaques: { n: 'r2', s: 'r6' }, porches: [{ cote: 'n', u: 72 }, { cote: 's', u: 72 }] });
  ilot(k, { ...o, x0: -106, x1: -38, z0: -36, z1: -7, seed: 13, noms: ['quincaille', 'poisson', 'epicerie', 'banque', 'laverie', 'tabac'], plaques: { s: 'r2' } });
  ilot(k, { ...o, x0: 38, x1: 105, z0: -36, z1: -7, seed: 14, noms: ['librairie', 'optique', 'modiste', 'horloger', 'epicerie', 'fleurs'], plaques: { s: 'r2' } });
}
export function coeur(k) {
  k.zone('coeur');
  ilot(k, { x0: -106, x1: -46, z0: 42, z1: 110, seed: 21, style: H, lot: 18, porches: [{ cote: 'n', u: -76 }, { cote: 's', u: -76 }], boutiques: { s: .8, n: .7, e: .5, o: .5 } });
  ilot(k, { x0: 46, x1: 105, z0: 42, z1: 110, seed: 22, style: H, lot: 18, porches: [{ cote: 'n', u: 76 }, { cote: 's', u: 76 }], boutiques: { s: .8, n: .7, e: .7, o: .5 } });
  k.zone('coeur-nord');
  ilot(k, { x0: -106, x1: -46, z0: -106, z1: -42, seed: 23, style: [A, A, H], n: 3, lot: 18, porches: [{ cote: 'n', u: -76 }, { cote: 's', u: -76 }] });
  ilot(k, { x0: 46, x1: 105, z0: -106, z1: -42, seed: 24, style: [A, H, A], n: 3, lot: 18, porches: [{ cote: 'n', u: 76 }, { cote: 's', u: 76 }] });
  ilot(k, { x0: -40, x1: -6, z0: -106, z1: -42, d: 12, seed: 25, style: [A, H], n: 3, lot: 17, porches: [{ cote: 'e', u: -74 }, { cote: 'o', u: -74 }], boutiques: { s: 1, e: .7, n: .4, o: .3 } });
  ilot(k, { x0: 6, x1: 40, z0: -106, z1: -42, d: 12, seed: 26, style: [H, A], n: 3, lot: 17, porches: [{ cote: 'o', u: -74 }, { cote: 'e', u: -74 }], boutiques: { s: 1, o: .7, n: .4, e: .3 } });
}
/** Vieux quartier ouvrier au nord-ouest : pignons de bois, grande cour jardin. L'immeuble du sommet est dans toits.js. */
export function faubourg(k) {
  k.zone('faubourg');
  ilot(k, { x0: -206, x1: -118, z0: -106, z1: -7, c: { n: 0 }, cour: 'fond', seed: 31, style: A, n: 3, lot: 18, porches: [{ cote: 's', u: -162 }, { cote: 'e', u: -56 }, { cote: 'o', u: -56 }], boutiques: { s: .6, e: .4, o: .3 } });
  for (const [a, b, f, s] of [[-206, -189, 'o', 1], [-189, -172, 0, 2], [-136, -118, 'e', 3]]) immeuble(k, { x0: a, x1: b, z0: -106, z1: -93.5, style: A, n: 3, seed: 310 + s, f: { n: 'rue', s: 'cour', o: f === 'o' ? 'rue' : 'mur', e: f === 'e' ? 'rue' : 'mur' } });
}
/** Hôtels et immeubles des quais. */
export function quais(k) {
  k.zone('quais-o'); const o = { cour: 'fond', z0: 134, z1: 204, style: H, n: 4, lot: 20, boutiques: { n: .9, s: .7, e: .4, o: .4 } };
  ilot(k, { ...o, x0: -206, x1: -118, seed: 41, porches: [{ cote: 'n', u: -150 }, { cote: 's', u: -150 }] }); ilot(k, { ...o, x0: -106, x1: -9, seed: 42, n: 5, porches: [{ cote: 'n', u: -40 }, { cote: 's', u: -40 }] });
  k.zone('quais-e'); ilot(k, { ...o, x0: 9, x1: 105, seed: 43, n: 5, porches: [{ cote: 'n', u: 50 }, { cote: 's', u: 50 }] }); ilot(k, { ...o, x0: 119, x1: 206, seed: 44, style: [S7, H], porches: [{ cote: 'n', u: 160 }, { cote: 's', u: 160 }, { cote: 'e', u: 170 }] });
}
export function haut(k) {
  k.zone('haut-o'); const o = { cour: 'fond', z0: -198, z1: -118, style: A, n: 3, lot: 19, boutique: .3 };
  ilot(k, { ...o, x0: -206, x1: -118, seed: 51, porches: [{ cote: 'n', u: -160 }, { cote: 's', u: -160 }, { cote: 'e', u: -160 }] });
  k.zone('haut-e'); ilot(k, { ...o, x0: 6, x1: 105, seed: 52, porches: [{ cote: 'n', u: 56 }, { cote: 's', u: 56 }, { cote: 'e', u: -158 }] });
}
/** Rangées de fond : elles ferment la vue avant les falaises. */
export function fond(k) {
  const rang = (x0, z0, x1, z1, axe, vers, style, n, pas, seed) => { const L = axe === 'x' ? x1 - x0 : z1 - z0, N = Math.round(L / pas), dos = { n: 's', s: 'n', e: 'o', o: 'e' }[vers]; for (let i = 0; i < N; i++) { const a = i * L / N, b = (i + 1) * L / N, R = axe === 'x' ? { x0: x0 + a, x1: x0 + b, z0, z1 } : { x0, x1, z0: z0 + a, z1: z0 + b }; const [u, v] = axe === 'x' ? ['o', 'e'] : ['n', 's']; immeuble(k, { ...R, style: Array.isArray(style) ? style[(i * 7 + seed) % style.length] : style, n: n + ((i * 5 + seed) % 3) - 1, seed: seed * 50 + i, f: { [vers]: 'fond', [dos]: 'mur', [u]: i ? 'mur' : 'fond', [v]: i < N - 1 ? 'mur' : 'fond' } }); } };
  k.zone('fond-n'); rang(-284, -226, -226, -212, 'x', 's', [A, S7, A], 3, 19, 1); rang(-222, -226, -8, -212, 'x', 's', [A, A, H], 3, 19, 2); rang(8, -226, 222, -212, 'x', 's', [A, H, A], 4, 19, 3); rang(-284, -262, 236, -249, 'x', 's', [A, S7], 5, 24, 4);
  k.zone('fond-o'); rang(-236, -196, -222, 106, 'z', 'e', [H, A, H, S7], 4, 19, 5); rang(-236, 138, -222, 202, 'z', 'e', [H, H], 4, 20, 6); rang(-274, -198, -260, 104, 'z', 'e', [S7, A], 6, 25, 7);
  k.zone('fond-e'); rang(266, -196, 280, 106, 'z', 'o', [S7, H, A], 5, 21, 8); rang(266, 138, 280, 202, 'z', 'o', [S7, H], 5, 21, 9);
}
void sol; void T0;
