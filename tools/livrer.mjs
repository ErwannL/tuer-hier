// Prépare livraison/tuer-hier/ : le dossier à donner à Kalyos (page + serveur en un seul fichier, sans npm install).
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const D = 'livraison/tuer-hier';
rmSync(D, { recursive: true, force: true }); mkdirSync(D + '/server', { recursive: true });
cpSync('dist', D + '/dist', { recursive: true });
await build({ entryPoints: ['server/server.mjs'], outfile: D + '/server/server.mjs', bundle: true, platform: 'node', format: 'esm', target: 'node22', logLevel: 'warning', external: ['bufferutil', 'utf-8-validate'], banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" } });
for (const f of ['server/.env.example', 'server/confidentialite.html', 'server/confidentialite.css', 'docs/FICHE-KALYOS.txt']) cpSync(f, D + '/' + (f.startsWith('docs/') ? f.slice(5) : f.includes('.env') ? '.env.example' : f));
writeFileSync(D + '/package.json', JSON.stringify({ name: 'tuer-hier', version: JSON.parse(readFileSync('package.json', 'utf8')).version, private: true, type: 'module', engines: { node: '>=22' }, scripts: { start: 'node server/server.mjs' } }, null, 2) + '\n');
