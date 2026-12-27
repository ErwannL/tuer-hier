// Simple dossier statique, construction de production, trois qualités : le titre doit rester propre et une course doit démarrer sans erreur.
// node tools/build.mjs && /home/claude/nav node tools/essai.mjs dev/charge/statique.mjs 480 270
import { spawn } from 'node:child_process';
export default async ({ open }) => {
  const p0 = await open('#essai'), br = p0.context().browser(); await p0.close(); const port = 18000 + process.pid % 2000, s = spawn('node', ['tools/serve.mjs', process.env.DOSSIER ?? 'dist', port]); await new Promise(r => setTimeout(r, 800));
  try { for (const q of (process.env.Q ?? 'low,medium,high').split(',')) {
    const p = await (await br.newContext({ viewport: { width: 480, height: 270 } })).newPage(); p.setDefaultTimeout(240000); let n = 0, o = 0; const dit = m => console.log(`[${q}]`, m.slice(0, 400));
    p.on('pageerror', e => dit('ERREUR ' + e.stack)); p.on('console', m => { if (/error|warn/.test(m.type()) && !/GPU stall|parallel_shader/.test(m.text())) dit(m.text()); }); p.on('requestfailed', r => dit('échec ' + r.url())); p.on('response', async r => { n++; if (r.status() > 399) dit(r.status() + ' ' + r.url()); o += +(r.headers()['content-length'] ?? 0); });
    await p.addInitScript(q => { localStorage.setItem('tuer-hier.alerte', '1'); localStorage.setItem('tuer-hier.reglages', JSON.stringify({ quality: q, qualityFrom: 'choix' })); }, q);
    const t = Date.now(); await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => document.documentElement.dataset.ecran === 'title'); const a = Date.now() - t; await p.screenshot({ path: `shots/jeu/stat-${q}-1.jpg`, type: 'jpeg', quality: 80, timeout: 180000 });
    await p.waitForFunction(() => document.documentElement.dataset.pret); const b = Date.now() - t, nb = n; await new Promise(r => setTimeout(r, 45000)); await p.screenshot({ path: `shots/jeu/stat-${q}-2.jpg`, type: 'jpeg', quality: 80, timeout: 180000 });
    dit(`titre ${a} ms, prêt ${b} ms, ${nb} requêtes, puis ${n} et ${(o / 1e6).toFixed(1)} Mo`); await p.close();
  } } finally { s.kill(); }
};
