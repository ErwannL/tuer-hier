// Petit serveur statique de développement : node tools/serve.mjs <dossier> <port>
import http from 'node:http'; import { createReadStream, statSync } from 'node:fs'; import { join, extname, normalize } from 'node:path';
const [dir = 'dist', port = 8000] = process.argv.slice(2);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json' };
http.createServer((q, r) => { let p = join(dir, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '')); try { if (statSync(p).isDirectory()) p = join(p, 'index.html'); statSync(p); r.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); createReadStream(p).pipe(r); } catch { r.writeHead(404); r.end(); } }).listen(+port, '127.0.0.1', () => console.log('http://localhost:' + port));
