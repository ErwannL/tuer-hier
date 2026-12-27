// Plaques de sol qui flottent : aux ruptures de pente de la ville, un grand quadrilatère tendu d'un bout à l'autre passe au-dessus du sol et fait un ressaut infranchissable en véhicule.
// node dev/level/pelouses.mjs [époque]     liste les surfaces entre 25 cm et 1,1 m au-dessus du sol bâti, larges de 3 m au moins
import { world } from './chemin.mjs'; import { sol, RUPTURES } from '../../src/sites/ville/relief.js';
const W = world(process.argv[2] ?? 'soir'); let n = 0;
for (const z of RUPTURES) { let a = null; for (let x = -285; x <= 289; x++) { const y = W.ground(x, z + .3, sol(z) + 1.2, 6), e = y === null ? 0 : y - sol(z + .3) - .14, haut = e > .25 && e < 1.1; if (haut && a === null) a = [x, e]; if (!haut && a) { if (x - a[0] >= 3) { n++; console.log('z', z, 'x', a[0], '→', x - 1, '+' + a[1].toFixed(2)); } a = null; } } }
console.log(n, 'surfaces');
