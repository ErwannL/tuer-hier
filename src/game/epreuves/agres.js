// Agrès de l'enrôlement : portiques à passer en glissant, blocs où se hisser. Pleins : on bute dessus, on monte dessus. Tout le long de x.
import { FORMES, PLEINS } from '../missions/objets.js'; import { bloc, tour, vis, conge } from '../../level/props/fin.js'; import { bloc as beton } from '../../level/props/fins.js'; import { C } from '../../level/parts.js';
const SANG = [1, .30, .10], JAUNE = [.92, .62, .10], NOIR = [.07, .07, .075], L = 4.6, P = 1.28, H = 2.75;
FORMES.portique = k => { // deux poteaux sur platine, panneau rayé suspendu : 1,28 m de passage
  for (const s of [-1, 1]) { const z = s * (L / 2 + .09); bloc(k, 'steel', 0, 0, z, .5, .02, .36, .005, 1, { col: C.dark }); for (const x of [-.18, .18]) for (const q of [-.12, .12]) k.at(x, .02, z + q, 0, () => vis(k, 0, 0, 0, .016, { t: 'hex' })); bloc(k, 'paint', 0, .02, z, .13, H, .13, .01, 2, { col: C.grey, div: [1, 5, 1] }); bloc(k, 'steel', 0, H, z, .16, .03, .16, .006, 1, { col: C.dark }); }
  bloc(k, 'paint', 0, H - .2, 0, .09, .14, L + .1, .008, 1, { col: C.grey, div: [1, 1, 8] }); bloc(k, 'paint', 0, P, 0, .045, H - .25 - P, L, .012, 2, { col: [.80, .78, .72], div: [1, 3, 10] });
  const n = 16; for (const x of [-.0245, .0245]) for (let i = 0; i < n; i++) bloc(k, 'paint', x, P + .03, (i + .5 - n / 2) * L / n, .004, .24, L / n - .006, .001, 1, { col: i % 2 ? JAUNE : NOIR }); for (let i = -2; i <= 2; i++) k.at(0, H - .27, i * .95, 0, () => tour(k, 'steel', conge([[.018, 0], [.018, .09], [0, .09]], .003, 1), 10, { col: C.light }));
  k.light(0, P - .012, 0, .03, .018, L - .1, SANG, { mat: 'led' });
};
PLEINS.portique = [[.12, H - P, L, 0, (H + P) / 2, 0], ...[-1, 1].map(s => [.16, H, .16, 0, H / 2, s * (L / 2 + .09)])];
for (const h of [2, 4, 6]) { const W = 3.2, D = 4.4; // béton coffré, arête jaune là où l'on pose les mains
  FORMES['bloc' + h] = k => { for (let y = 0; y < h; y += 2) beton(k, 0, y + .012 * (y > 0), 0, W - .02, 2 - .012 * (y > 0) - .05 * (y + 2 === h), D, { c: .05, g: y ? .9 : .7 }); bloc(k, 'steel', 0, h - .05, 0, W - .01, .05, D + .02, .012, 2, { col: [.62, .60, .55], div: [4, 1, 5] }); bloc(k, 'paint', -W / 2 + .06, h - .03, 0, .15, .034, D + .03, .008, 1, { col: JAUNE, div: [1, 1, 6] }); k.light(-W / 2 - .004, h - .09, 0, .012, .02, D - .3, SANG, { mat: 'led' }); };
  PLEINS['bloc' + h] = [[W, h, D, 0, h / 2, 0]]; }
