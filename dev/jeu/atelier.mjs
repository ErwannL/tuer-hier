// Séance ouverte : une seule page chargée, des ordres déposés un à un dans un dossier (ORDRES=/tmp/ordres), chacun un module « export default async ({ pg, dit }) => … ».
//   ORDRES=/tmp/o node tools/essai.mjs dev/jeu/atelier.mjs   puis   déposer /tmp/o/01.mjs … ; le compte rendu va dans /tmp/o/01.txt. S'arrête seule après REPOS secondes sans ordre (180) ou au dépôt de « fin ».
import { readdirSync, writeFileSync, existsSync } from 'node:fs'; import { debloque } from './lib.mjs';
const D = process.env.ORDRES ?? '/tmp/ordres', R = +(process.env.REPOS ?? 180);
export default async ({ open }) => {
  const pg = await open('#essai', debloque); let t = Date.now(); console.log('prêt'); writeFileSync(D + '/pret', '');
  while (Date.now() - t < R * 1000 && !existsSync(D + '/fin')) {
    const f = readdirSync(D).filter(x => x.endsWith('.mjs') && !existsSync(`${D}/${x.slice(0, -4)}.txt`)).sort()[0]; if (!f) { await new Promise(r => setTimeout(r, 300)); continue; }
    const L = [], dit = (...a) => L.push(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')); try { await (await import(`${D}/${f}?${Date.now()}`)).default({ pg, dit }); } catch (e) { dit('ECHEC', e.message.slice(0, 900)); } writeFileSync(`${D}/${f.slice(0, -4)}.txt`, L.join('\n') + '\n'); console.log(f, L.join('\n')); t = Date.now();
  }
};
