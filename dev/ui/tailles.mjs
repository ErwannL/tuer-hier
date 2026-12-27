// Une page, quatre tailles, plusieurs écrans : node dev/ui/tailles.mjs sortie nom1,nom2 [1920x1080,...] ; planche par écran
import { createRequire } from 'node:module'; import { build } from 'esbuild'; import http from 'node:http'; import { mkdirSync, readFileSync, existsSync } from 'node:fs'; import { join, extname } from 'node:path'; import { execSync } from 'node:child_process';
const [out, names, sizes = '1920x1080,2560x1440,1280x720,1100x700'] = process.argv.slice(2), pw = createRequire(import.meta.url)(join(execSync('npm root -g').toString().trim(), 'playwright'));
const js = (await build({ entryPoints: ['dev/ui/main.js'], bundle: true, format: 'esm', write: false, target: 'es2022' })).outputFiles[0].text, T = { '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/') { r.writeHead(200, { 'content-type': 'text/html;charset=utf-8' }); return r.end('<!doctype html><html lang=fr><body><script type=module src=/__e.js></script>'); } if (u === '/__e.js') { r.writeHead(200, { 'content-type': 'text/javascript;charset=utf-8' }); return r.end(js); } const p = join('public', u); if (!existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream' }); r.end(readFileSync(p)); }); await new Promise(k => srv.listen(0, '127.0.0.1', k));
const br = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await br.newPage(); mkdirSync(out, { recursive: true });
pg.on('console', m => { if (m.type() !== 'info' && !/GPU stall|404/.test(m.text())) console.log('[page]', m.text().slice(0, 500)); }); pg.on('pageerror', e => console.log('[ERREUR]', e.message, e.stack?.slice(0, 500)));
for (const z of sizes.split(',')) {
  const [w, h] = z.split('x').map(Number); await pg.setViewportSize({ width: w, height: h }); await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction(() => window.ready); await pg.evaluate(() => window.ready);
  for (const n of names.split(',')) { try { const r = await pg.evaluate(n => window.shot(n), n); await pg.screenshot({ path: join(out, `${n}-${w}.jpg`), type: 'jpeg', quality: 88 }); if (r?.hors?.length) console.log(w, n, 'HORS', r.hors.join(' | ')); } catch (e) { console.log('ECHEC', n, w, e.message.slice(0, 300)); } }
}
await br.close(); srv.close();
execSync(`python3 dev/ui/planche.py ${out} ${names} ${sizes}`, { stdio: 'inherit' });
