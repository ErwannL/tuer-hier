// Fluidité : programmes créés pendant une course complète (cible : zéro), temps par module, allocations.
// /home/claude/nav node tools/essai.mjs dev/jeu/fluide.mjs 480 270
import { debloque } from './lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', debloque);
  console.log('programmes à l’écran titre', await p.evaluate(() => { const r = TH.renderer.info; window.vus = new Set(r.programs.map(q => q.id)); window.neufs = quand => { const n = r.programs.filter(q => !vus.has(q.id)); for (const q of n) vus.add(q.id); return n.length ? quand + ' : ' + n.length + ' neuf(s) ' + n.map(q => { const a = q.cacheKey.split(','), nom = p => p.cacheKey.split(',').at(-1).replace(/\s+/g, ' ').slice(0, 24); let d = null; for (const p of r.programs) { if (vus.has(p.id) && n.includes(p) || nom(p) !== nom(q)) continue; const b = p.cacheKey.split(','); if (b.length !== a.length) continue; const e = a.map((x, i) => x === b[i] ? '' : i - a.length + ':' + b[i] + '>' + x).filter(Boolean); if (!d || e.length < d.length) d = e; } return (q.name || q.type) + ' ' + nom(q) + ' [' + (d ? d.slice(0, 6).join(' ') : 'nouveau') + ']'; }).join(' | ') : ''; }; return r.programs.length; }));
  for (const [c, l] of [[0, 1], [2, 1]]) {
    console.log(`--- chapitre ${c + 1}, boucle ${l + 1}`);
    console.log(await p.evaluate(async ([c, l]) => {
      const { game, actors, player, post } = TH, V = player.pos.constructor, out = [], n = w => { const s = neufs(w); if (s) out.push(s); }, im = k => { for (let i = 0; i < k; i++) TH.step(1 / 60); };
      game.startCareer(c, l); while (document.documentElement.dataset.ecran !== 'briefing') await new Promise(r => setTimeout(r, 50)); im(1); n('briefing'); vus.course = TH.renderer.info.programs.length; game.begin();
      im(2); n('survol'); while (game.state.phase !== 'run') TH.step(1 / 30, false); im(1); n('départ');
      const at = new V(), dir = new V(0, 0, -1); const pres = () => { TH.camera.getWorldDirection(dir); at.copy(TH.camera.position).addScaledVector(dir, 4); return at; };
      for (const w of player.weapons ?? []) { const id = w.id ?? w; TH.events.emit('weapon', { id }); player.setWeapon?.(id); im(1); n('arme ' + id); }
      for (const w of ['carabine', 'pistolet', 'rail', 'tourelle', 'drone']) { TH.vfx.muzzle(pres(), dir, w); TH.vfx.tracer(at.clone(), at.clone().addScaledVector(dir, 20), w); } im(2); n('tirs');
      for (const s of ['concrete', 'metal', 'glass', 'wood', 'rock', 'grass', 'snow', 'water']) TH.vfx.impact(pres(), new V(0, 1, 0), s, { power: 1 }); im(2); n('impacts');
      TH.vfx.explosion(pres(), 4); TH.vfx.shockwave(at, { radius: 5, strength: 1 }); TH.vfx.dash(player.pos, dir); TH.vfx.land(player.pos, 1); TH.vfx.jump(player.pos); TH.vfx.spawnIn(player.pos); TH.vfx.slash?.(at, TH.camera.quaternion); im(2); n('explosion, lame, dash');
      TH.events.emit('stasis', { point: pres().clone() }); post.flash(0xffffff, .5, 100); post.pulse('glitch', 1, 300); im(1); n('stase');
      for (const k of ['guard', 'drone', 'turret', 'ghost']) { const a = actors.list.find(x => x.kind === k && x.alive); if (!a) continue; player.pos.copy(a.pos).add(new V(0, .3, 5)); player.vel.set(0, 0, 0); for (let i = 0; i < 3; i++) TH.step(1 / 60, false); const d = a.pos.clone().sub(player.eye); player.yaw = Math.atan2(-d.x, -d.z); player.pitch = -.1; im(2); n('près de ' + k); a.hit(5, { by: 'player', part: 'body', dir: d.normalize(), point: a.pos.clone() }); im(1); n('touché ' + k); a.freeze(1); im(1); n('figé ' + k); a.hit(900, { by: 'player', part: 'head', dir: d, point: a.pos.clone() }); im(4); n('mort ' + k); player.health = 100; }
      player.damage?.(20, at); im(1); n('blessé'); TH.env.lightning(); im(2); n('éclair'); post.impactFrame({ strength: 1, point: pres(), style: 'ink', subject: actors.target.object3D }); im(6); n('image d’impact');
      const T = actors.target; player.health = 100; player.pos.copy(T.pos).add(new V(0, .3, 5)); im(2); n('près de la cible'); T.hit(5, { by: 'player', part: 'body', dir, point: T.pos.clone() }); im(1); n('bouclier'); T.hit(900, { by: 'player', part: 'head', weapon: 'rail', dir, point: T.pos.clone() }); im(10); n('mort de la cible'); for (let i = 0; i < 8; i++) { for (let k = 0; k < 14; k++) TH.step(1 / 30, false); im(1); } n('résultat');
      return ['programmes créés pendant la course : ' + (TH.renderer.info.programs.length - vus.course), ...out].join('\n   ');
    }, [c, l]));
  }
  if (process.env.SANS_PROFIL) return;
  // --- temps et allocations avec 8 fantômes et les gardes, sans rendu puis avec
  console.log('--- profil', await p.evaluate(async () => {
    const { game, actors } = TH; await game.startEndless('nuit').catch(() => {}); while (document.documentElement.dataset.ecran !== 'briefing') await new Promise(r => setTimeout(r, 50));
    const fauxParcours = (s, n) => { const a = new Int16Array(n * 6); for (let i = 0; i < n; i++) a.set([s[0] * 60 * (1 - i / n) + 400 * Math.sin(i / 20), s[1] * 60, s[2] * 60 * (1 - i / n), i * 300 % 30000, 0, 3], i * 6); let t = ''; for (const c of new Uint8Array(a.buffer)) t += String.fromCharCode(c); return btoa(t); };
    window.faux = Array.from({ length: 8 }, (_, i) => ({ label: 'Tour ' + (i + 1), key: 't' + i, rec: { v: 1, name: 'x', spawn: 'quai', era: 'nuit', time: 200 + i, data: fauxParcours([20 + i * 3, 21, 40 - i * 2], 3100) } }));
    game.stage({ era: 'nuit', spawn: 'quai', ghosts: faux, guards: 1 }); game.begin(); while (game.state.phase !== 'run') TH.step(1 / 30, false);
    for (let i = 0; i < 120; i++) { TH.player.health = 100; TH.step(1 / 60, false); } return [actors.list.map(a => a.kind).join(' '), game.state.phase].join(' / '); }).catch(e => 'raté ' + e.message));
  const cdp = await p.context().newCDPSession(p); await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 512, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  const N = 900, simule = rendu => p.evaluate(([N, rendu]) => {
    const M = {}, wrap = (o, k, nom) => { const f = o[k]; M[nom] = { s: 0, m: 0, n4: 0 }; const x = M[nom]; o[k] = function (...a) { const t = performance.now(), r = f.apply(this, a), d = performance.now() - t; x.s += d; if (d > x.m) x.m = d; if (d > 4) x.n4++; return r; }; return () => { if (Object.hasOwn(o, k)) o[k] = f; }; };
    const un = [['env', 'update'], ['level', 'update'], ['physics', 'update'], ['player', 'update'], ['actors', 'update'], ['vfx', 'update'], ['audio', 'update'], ['game', 'pre'], ['game', 'post'], ['post', 'render']].map(([o, k]) => wrap(TH[o], k, o + '.' + k)); un.push(wrap(TH.ui.hud, 'update', 'hud')); const im = []; for (let i = 0; i < N; i++) { TH.player.health = 100; TH.player.yaw += .01; const t = performance.now(); TH.step(1 / 60, rendu); im.push(performance.now() - t); } un.forEach(f => f()); im.sort((a, b) => a - b);
    return `image médiane ${im[N >> 1].toFixed(2)} ms, 99 % ${im[N * .99 | 0].toFixed(2)}, max ${im.at(-1).toFixed(2)}, au-delà de 4 ms : ${im.filter(x => x > 4).length}/${N} ; ` + Object.entries(M).map(([k, x]) => `${k} ${(x.s / N).toFixed(3)} (max ${x.m.toFixed(1)}, >4 ms ${x.n4})`).join(' ; ') + ' phase ' + TH.game.state.phase; }, [N, rendu]);
  console.log('simulation seule :', await simule(false));
  const h = (await cdp.send('HeapProfiler.stopSampling')).profile, par = new Map(); let total = 0; (function va(n) { const k = `${n.callFrame.functionName || '(anonyme)'}:${n.callFrame.lineNumber + 1}`, s = n.selfSize; if (s) { par.set(k, (par.get(k) ?? 0) + s); total += s; } n.children.forEach(va); })(h.head);
  console.log(`allocations : ${(total / N / 1024).toFixed(1)} Kio par image ;`, [...par].sort((a, b) => b[1] - a[1]).slice(0, 22).map(([k, s]) => `${k} ${(s / N).toFixed(0)} o`).join(' ; '));
};
