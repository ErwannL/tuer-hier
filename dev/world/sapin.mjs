// Rend l'atlas des rameaux (sapin.js) en 4096, tuile par tuile : node dev/world/sapin.mjs, puis python3 dev/world/sapin.py
import { createRequire } from 'node:module'; import { build } from 'esbuild'; import http from 'node:http'; import { writeFileSync, mkdirSync } from 'node:fs'; import { join } from 'node:path'; import { execSync } from 'node:child_process';
let pw; const require = createRequire(import.meta.url), D = process.argv[2] || '/tmp/sapin'; try { pw = require('playwright'); } catch { pw = require(join(execSync('npm root -g').toString().trim(), 'playwright')); }
const js = (await build({ entryPoints: ['dev/world/sapin.js'], bundle: true, format: 'esm', write: false })).outputFiles[0].text; mkdirSync(D, { recursive: true });
const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': q.url === '/e.js' ? 'text/javascript' : 'text/html' }); r.end(q.url === '/e.js' ? js : '<!doctype html><body><script type=module src=/e.js></script>'); }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
const br = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await br.newPage(); pg.on('pageerror', e => console.log('[ERREUR]', e.message)); pg.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 400)));
await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction(() => window.tuile, null, { timeout: 110000 }); console.log(await pg.evaluate(() => window.bilan()));
for (let k = 0; k < 2; k++) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) writeFileSync(`${D}/${k}-${i}-${j}.bin`, Buffer.from(await pg.evaluate(([k, i, j]) => window.tuile(k, i, j), [k, i, j]), 'base64'));
await br.close(); srv.close();
