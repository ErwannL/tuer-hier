// Course chargée : 8 fantômes et 10 gardes près du joueur. Temps par module (sans rendu puis avec), profil par fonction, empreinte des poses.
// /home/claude/nav node tools/essai.mjs dev/charge/course.mjs 320 180
import { debloque } from '../jeu/lib.mjs';
const resume = (profile, n = 34) => { const self = new Map(), by = new Map(profile.nodes.map(x => [x.id, x])); let T = 0; profile.samples.forEach((s, i) => { const f = by.get(s).callFrame, d = profile.timeDeltas[i] / 1000, k = `${f.functionName || '(anonyme)'}:${f.lineNumber + 1}`; T += d; self.set(k, (self.get(k) ?? 0) + d); }); return [...self].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => k + ' ' + v.toFixed(0)).join(' ; '); };
export default async ({ open }) => {
  const p = await open('#essai', debloque);
  console.log(await p.evaluate(async () => {
    let g = 7; Math.random = () => { g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const { game, actors, player } = TH; await game.startEndless('nuit'); while (document.documentElement.dataset.ecran !== 'briefing') await new Promise(r => setTimeout(r, 50));
    const faux = (s, k, n = 3000) => { const a = new Int16Array(n * 6); for (let i = 0; i < n; i++) { const u = i / 15, ang = u * .35 + k; a.set([(s[0] + Math.cos(ang) * (4 + k)) * 60, s[1] * 60, (s[2] + Math.sin(ang) * (4 + k)) * 60, ((ang + Math.PI) % 6.283) / 6.283 * 30000, 0, 3], i * 6); } let t = ''; for (const c of new Uint8Array(a.buffer)) t += String.fromCharCode(c); return btoa(t); };
    const C = [0, 21, 43]; game.stage({ era: 'nuit', spawn: 'quai', ghosts: Array.from({ length: 8 }, (_, i) => ({ label: 'T' + i, key: 't' + i, rec: { v: 1, name: 'x', spawn: 'quai', era: 'nuit', time: 190 + i, data: faux([C[0] + i * 2 - 8, C[1], C[2] - i * 3], i) } })), guards: 1 });
    const G = actors.list.filter(a => a.kind === 'guard'); actors.spawnGuards(Array.from({ length: Math.max(0, 10 - G.length) }, (_, i) => ({ type: 'garde', route: [[i * 3 - 14, 20.3, 36], [i * 3 - 14, 20.3, 40]], yaw: 0 })));
    game.begin(); while (game.state.phase !== 'run') TH.step(1 / 30, false); player.pos.set(0, 21, 50); return actors.list.map(a => a.kind[0] + Math.round(a.pos.distanceTo(player.pos))).join(' '); }));
  const tourne = (N, rendu) => p.evaluate(([N, rendu]) => {
    const M = {}, un = [], wrap = (o, k, nom) => { const f = o[k], x = M[nom] = { s: 0, m: 0 }; o[k] = function (...a) { const t = performance.now(), r = f.apply(this, a), d = performance.now() - t; x.s += d; if (d > x.m) x.m = d; return r; }; un.push(() => { o[k] = f; }); };
    for (const [o, k] of [['env', 'update'], ['level', 'update'], ['physics', 'update'], ['player', 'update'], ['actors', 'update'], ['vfx', 'update'], ['audio', 'update'], ['game', 'pre'], ['game', 'post'], ['post', 'render']]) wrap(TH[o], k, o + '.' + k); wrap(TH.ui.hud, 'update', 'hud'); const im = [];
    for (let i = 0; i < N; i++) { TH.player.health = 100; TH.player.yaw += .01; const t = performance.now(); TH.step(1 / 60, rendu); im.push(performance.now() - t); } un.forEach(f => f()); const T = im.reduce((a, b) => a + b, 0) / N; im.sort((a, b) => a - b); let h = 0; for (const a of TH.actors.list) { h = Math.imul(h ^ (a.pos.x * 1000 | 0), 16777619); h = Math.imul(h ^ (a.pos.z * 1000 | 0), 16777619); }
    return `moyenne ${T.toFixed(2)} médiane ${im[N >> 1].toFixed(2)} 95 % ${im[N * .95 | 0].toFixed(2)} max ${im.at(-1).toFixed(1)} ; ` + Object.entries(M).map(([k, x]) => `${k} ${(x.s / N).toFixed(3)}`).join(' ; ') + ` ; positions ${h} ; t ${TH.clock.t.toFixed(2)} ${TH.game.state.phase}`; }, [N, rendu]);
  await tourne(200, false); const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  console.log('simulation :', await tourne(600, false)); await cdp.send('Profiler.start'); await tourne(600, false); console.log('profil simulation (ms / 600) :', resume((await cdp.send('Profiler.stop')).profile));
  if (process.env.RENDU !== '0') { await tourne(2, true); await cdp.send('Profiler.start'); console.log('avec rendu :', await tourne(20, true)); console.log('profil rendu (ms / 20) :', resume((await cdp.send('Profiler.stop')).profile)); }
  console.log(await p.evaluate(() => JSON.stringify(TH.renderer.info.memory) + ' tas ' + (performance.memory.usedJSHeapSize / 1e6 | 0)));
};
