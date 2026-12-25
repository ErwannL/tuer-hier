// Rend des scénarios en WAV et les mesure : node dev/audio/render.mjs dossier nom1,nom2   (noms : voir main.js et scenarios.js)
import { createRequire } from 'node:module'; import { build } from 'esbuild'; import http from 'node:http'; import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'; import { join } from 'node:path'; import { execSync, spawnSync } from 'node:child_process';
const [out, names] = process.argv.slice(2); mkdirSync(out, { recursive: true }); let pw; const require = createRequire(import.meta.url); try { pw = require('playwright'); } catch { pw = require(join(execSync('npm root -g').toString().trim(), 'playwright')); }
const js = (await build({ entryPoints: ['dev/audio/main.js'], bundle: true, format: 'esm', write: false, target: 'es2022' })).outputFiles[0].text;
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); if (q.method === 'POST') { const c = []; q.on('data', d => c.push(d)); q.on('end', () => { writeFileSync(join(out, u.slice(1)), Buffer.concat(c)); r.end(); }); return; }
  if (u === '/') return r.end('<!doctype html><meta charset=utf-8><script type=module src=/e.js></script>'); if (u === '/e.js') { r.setHeader('content-type', 'text/javascript'); return r.end(js); }
  const p = join('public', u); if (existsSync(p)) r.end(readFileSync(p)); else { r.writeHead(404); r.end(); } });
await new Promise(k => srv.listen(0, '127.0.0.1', k)); const br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), pg = await br.newPage();
pg.on('console', m => { if (!/Failed to load/.test(m.text())) console.log('[page]', m.text().slice(0, 600)); }); pg.on('pageerror', e => console.log('[ERREUR]', e.message));
await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction(() => window.shot);
for (const n of names.split(',')) { try { const f = n.replaceAll(':', '_') + '.wav', r = await pg.evaluate(async ([n, f]) => { const r = await window.shot(n); await fetch('/' + f, { method: 'POST', body: r.wav }); delete r.wav; return r; }, [n, f]); process.stdout.write(spawnSync('python3', ['dev/audio/measure.py', join(out, f)], { encoding: 'utf8' }).stdout.trimEnd() + ' ' + JSON.stringify(r) + '\n'); } catch (e) { console.log(n, 'ECHEC', e.message.slice(0, 500)); } }
await br.close(); srv.close();
