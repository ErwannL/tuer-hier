// Construit dist/ : index.html + main.js + assets. Aucun script dans le HTML (règle Kalyos).
import { build } from 'esbuild';
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const dev = process.argv.includes('--dev');
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
cpSync('public', 'dist', { recursive: true });
await build({ entryPoints: ['src/main.js'], bundle: true, format: 'esm', outfile: 'dist/main.js', minify: !dev, sourcemap: dev, target: 'es2022', legalComments: 'none', logLevel: 'info' });
for (const f of ['confidentialite.html', 'confidentialite.css']) cpSync('server/' + f, 'dist/' + f);
// Les 194 sons partent en un seul fichier (lu par src/audio/index.js).
const sfx = 'dist/assets/sfx/', idx = {}, parts = []; let at = 0;
for (const f of readdirSync(sfx).filter(f => f.endsWith('.mp3')).sort()) { const b = readFileSync(sfx + f); idx[f.slice(0, -4)] = [at, b.length]; at += b.length; parts.push(b); rmSync(sfx + f); }
const head = Buffer.from(JSON.stringify(idx)), len = Buffer.alloc(4); len.writeUInt32LE(head.length); writeFileSync(sfx + 'sons.bin', Buffer.concat([len, head, ...parts]));
