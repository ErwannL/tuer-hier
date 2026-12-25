// Cuit les gants : node dev/player/bake.mjs -> public/assets/player/gants.bin
import { writeFileSync } from 'node:fs'; import { packGloves } from '../../src/player/hands.js';
const t = performance.now(), b = packGloves(2.5); writeFileSync('public/assets/player/gants.bin', b); console.log((b.length / 1024 | 0) + ' Ko', (performance.now() - t | 0) + ' ms');
