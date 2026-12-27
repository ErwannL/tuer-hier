// Planche des imprimés : mise en planche, dessin par Chromium, webp, src/level/imprimes.js.   node tools/tex/imprimes.mjs [--plan]   (--plan : rectangles seulement)
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs'; import { execFileSync, execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { join } from 'node:path';
import { LISTE } from './imprimes.liste.mjs';
export const S = 4096, M = 8; // marge entre images : les niveaux réduits ne bavent pas
let R = {};
function range(tri) { // rectangles libres maximaux, plus petit reste d'abord
  const libre = [[0, 0, S, S]], R = {};
  for (const [n, w0, h0] of tri) {
    const w = w0 + M, h = h0 + M; let b = null; for (const f of libre) if (f[2] >= w && f[3] >= h) { const s = Math.min(f[2] - w, f[3] - h), l = Math.max(f[2] - w, f[3] - h); if (!b || s < b[0] || (s === b[0] && l < b[1])) b = [s, l, f[0], f[1]]; } if (!b) return [n, R];
    const [, , x, y] = b; R[n] = [x + M / 2, y + M / 2, w0, h0];
    for (let i = libre.length; i--;) { const [a, c, d, e] = libre[i]; if (x >= a + d || x + w <= a || y >= c + e || y + h <= c) continue; libre.splice(i, 1); if (x > a) libre.push([a, c, x - a, e]); if (x + w < a + d) libre.push([x + w, c, a + d - x - w, e]); if (y > c) libre.push([a, c, d, y - c]); if (y + h < c + e) libre.push([a, y + h, d, c + e - y - h]); }
    for (let i = libre.length; i--;) if (libre.some((q, j) => j !== i && q[0] <= libre[i][0] && q[1] <= libre[i][1] && q[0] + q[2] >= libre[i][0] + libre[i][2] && q[1] + q[3] >= libre[i][1] + libre[i][3] && (j < i || q.join() !== libre[i].join()))) libre.splice(i, 1);
  } return [null, R];
}
{ let g = 1, reste = '', r = () => (g = (g * 16807) % 2147483647) / 2147483647; for (let t = 0; t < 4000; t++) { const cle = new Map(LISTE.map(l => [l, Math.max(l[1], l[2]) ** 1.2 * Math.sqrt(l[1] * l[2]) * (l[0] === 'photo' ? 9 : 1) * (1 + (t ? .55 : 0) * (r() - .5))])); [reste, R] = range([...LISTE].sort((a, b) => cle.get(b) - cle.get(a))); if (!reste) break; } if (reste) { console.log('ne tient pas :', reste); process.exit(1); } }
const aire = LISTE.reduce((s, l) => s + l[1] * l[2], 0) / S / S; console.log(LISTE.length, 'images,', (aire * 100).toFixed(1) + ' % de la planche');
const js = `// Généré par tools/tex/imprimes.mjs : planche des imprimés, assets/tex/imprimes_c.webp. nom: [x, y, l, h] en pixels, largeur réelle en mètres, forme (r rectangle, c rond, d dentelé, a encre seule).\n// Se pose avec k.imprime(nom, x, y, z, larg, prof, o), voir builder.js. Couleur : la feuille ; alpha : 1 papier mat, .8 satiné, .62 vitre ou vernis, 0 rien.\nexport const TAILLE_IMPRIMES = ${S};\nexport const IMPRIMES = {\n${LISTE.filter(l => R[l[0]]).map(([n, , , m, , f, t]) => `  ${n}: [${R[n].join(', ')}, ${m}, '${f}'], // ${t}`).join('\n')}\n};\n`;
writeFileSync('src/level/imprimes.js', js);
if (process.argv.includes('--plan')) process.exit();
let pw; const require = createRequire(import.meta.url); try { pw = require('playwright'); } catch { pw = require(join(execSync('npm root -g').toString().trim(), 'playwright')); }
const br = await pw.chromium.launch(), pg = await br.newPage(); pg.on('console', m => console.log('[page]', m.text())); pg.on('pageerror', e => { console.log('[ERREUR]', e.stack?.slice(0, 900)); process.exitCode = 1; });
const D = process.env.SORTIE ?? '/tmp/imprimes'; mkdirSync(D, { recursive: true });
const police = (n, f, w = 400, s = 'normal') => `@font-face{font-family:${n};src:url(data:font/woff;base64,${readFileSync('public/assets/fonts/' + f).toString('base64')});font-weight:${w};font-style:${s}}`;
await pg.setContent(`<style>${police('Affiche', 'hier-affiche.woff')}${police('Texte', 'hier-texte-400.woff')}${police('Texte', 'hier-texte-600.woff', 600)}${police('Texte', 'hier-texte-400i.woff', 400, 'italic')}</style><body>`);
await pg.addScriptTag({ content: readFileSync(new URL('./imprimes.page.js', import.meta.url), 'utf8') });
const photo = existsSync(D + '/photo.png') ? 'data:image/png;base64,' + readFileSync(D + '/photo.png').toString('base64') : null, seul = process.env.SEUL?.split(',');
const url = await pg.evaluate(a => window.planche(a), { S, R, L: LISTE.map(l => [l[0], l[4], l[5]]), photo, seul }); await br.close();
writeFileSync(D + '/planche.png', Buffer.from(url.split(',')[1], 'base64')); console.log(execFileSync('python3', [new URL('./imprimes.py', import.meta.url).pathname, D, 'public/assets/tex/imprimes_c.webp', JSON.stringify(R)]).toString());
