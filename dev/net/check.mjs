// Essai dans un vrai navigateur (Chromium) : deux onglets, vrai serveur, vraie CSP, sous-dossier. node dev/net/check.mjs
import { build } from 'esbuild'; import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { startServer } from '../../server/server.mjs';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require(join(execSync('npm root -g').toString().trim(), 'playwright')); }
const dist = mkdtempSync(join(tmpdir(), 'th-net-')); await build({ entryPoints: ['dev/net/main.js'], bundle: true, format: 'esm', outfile: join(dist, 'main.js') }); writeFileSync(join(dist, 'index.html'), '<!doctype html><meta charset="utf-8"><title>réseau</title><body><script type="module" src="main.js"></script>');
const s = await startServer({ dist, timing: { result: 1500, count: 1000 } }), br = await pw.chromium.launch(); let bad = 0;
for (const q of ['', '?force=sse', '?reseau=local']) {
  const cx = await br.newContext(), pages = [await cx.newPage(), await cx.newPage()]; const errs = [], ext = [];
  for (const p of pages) { p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('request', r => { if (!r.url().startsWith(`http://127.0.0.1:${s.port}/tuer-hier/`)) ext.push(r.url()); }); await p.goto(`http://127.0.0.1:${s.port}/tuer-hier/${q}`); }
  const r = await pages[0].evaluate(() => net.create({ name: 'Zoé' })), j = await pages[1].evaluate(c => net.join({ code: c, name: 'Max' }), r.code); await pages[0].evaluate(() => net.startMatch({ rounds: 2 }));
  try { for (const p of pages) await p.waitForFunction(() => net.phase === 'podium', null, { timeout: 40000 }); } catch { errs.push('podium jamais atteint'); }
  const v = await Promise.all(pages.map(p => p.evaluate(() => ({ tr: net.transport, lat: net.latency, g: net.ghosts.map(g => !!g.rec), sc: net.players.map(p => p.name + ':' + p.score) })))); await pages[0].close({ runBeforeUnload: true }); await pages[1].waitForFunction(() => net.players.length === 1 && net.isHost, null, { timeout: 8000 }).catch(() => errs.push('relève ratée'));
  console.log(q || '(auto)', JSON.stringify([r, j, ...v]), 'erreurs :', errs, 'hors dossier :', ext); bad += errs.length + ext.length; await cx.close();
}
await br.close(); await s.close(); rmSync(dist, { recursive: true }); process.exit(bad ? 1 : 0);
