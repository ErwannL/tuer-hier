// Comme tools/shot.mjs, mais pour machine chargée (image prise dans la page, délais longs) : node dev/ville/photo.mjs dev/ville/main.js sortie [nom1,nom2,...] [largeur] [hauteur]
// La page de dev expose window.ready (Promise) et window.shot(nom) (async) qui rend UNE image dans le canvas ; preserveDrawingBuffer:true.
import { createRequire } from 'node:module'; import { build } from 'esbuild'; import http from 'node:http'; import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'; import { join, extname } from 'node:path'; import { execSync } from 'node:child_process';
const [entry, out = 'shots', names = 'default', w = 960, h = 540] = process.argv.slice(2);
let pw; const require = createRequire(import.meta.url);
try { pw = require('playwright'); } catch { pw = require(join(execSync('npm root -g').toString().trim(), 'playwright')); }
const b = await build({ entryPoints: [entry], bundle: true, format: 'esm', write: false, target: 'es2022', sourcemap: 'inline' });
const js = b.outputFiles[0].text;
const html = `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#000;overflow:hidden}</style><body><script type=module src=/__e.js></script>`;
const T = { '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(html); } if (u === '/__e.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(js); } const p = join('public', u); if (existsSync(p)) { r.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream' }); r.end(readFileSync(p)); } else { r.writeHead(404); r.end(); } });
await new Promise(k => srv.listen(0, '127.0.0.1', k));
const br = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const pg = await br.newPage({ viewport: { width: +w, height: +h } }); pg.setDefaultTimeout(0);
pg.on('console', m => { if (!/GPU stall|Slow network/.test(m.text())) console.log('[page]', m.type(), m.text().slice(0, 1500)); }); pg.on('pageerror', e => console.log('[ERREUR]', e.message, e.stack?.slice(0, 600)));
mkdirSync(out, { recursive: true });
try {
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`);
  await pg.waitForFunction(() => window.ready, null, { timeout: +(process.env.ATTENTE ?? 120000) }); await pg.evaluate(() => window.ready);
  for (const n of names.split(',')) { const t = Date.now(); const r = await pg.evaluate(n => window.shot(n), n); writeFileSync(join(out, n + '.jpg'), Buffer.from((await pg.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', .9))).split(',')[1], 'base64')); console.log(n, Date.now() - t + 'ms', r === undefined ? '' : JSON.stringify(r)); }
} catch (e) { console.log('ECHEC', e.message.slice(0, 800)); process.exitCode = 1; }
await br.close(); srv.close();
