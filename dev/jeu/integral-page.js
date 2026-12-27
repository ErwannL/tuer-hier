// Dans la page : joueur automatique (vraies entrées, vraie physique) et surveillant d'invariants. Injecté par integral.mjs.
(() => {
  const { game, player, actors, clock, events: ev, physics, ui } = TH, S = game.state, B = window.BOT = { fautes: [], journal: [], images: 0, accrocs: 0, aides: 0 };
  const vus = new Map(), etat = () => `${S.mode} ch${S.chapter + 1} b${S.loop + 1} ${S.phase}/${ui.current} t=${clock.t.toFixed(2)}`;
  const faute = (id, x = '') => { const n = (vus.get(id) ?? 0) + 1; vus.set(id, n); if (n <= 2) B.fautes.push(`${id} ${x} [${B.cas ?? ''} ${etat()}]`); }; B.faute = faute;
  addEventListener('error', e => faute('erreur JS', e.message)); addEventListener('unhandledrejection', e => faute('promesse rejetée', e.reason?.message ?? e.reason));

  // ---------- surveillant ----------
  const SUITE = { menu: ['intro', 'countdown'], intro: ['countdown', 'paused', 'menu'], countdown: ['run', 'paused', 'menu', 'intro'], run: ['won', 'lost', 'dead', 'paused', 'countdown', 'menu'], paused: ['run', 'countdown', 'intro', 'menu'], won: ['countdown', 'intro', 'menu'], lost: ['countdown', 'menu', 'intro'], dead: ['countdown', 'menu', 'intro'] };
  let tAvant = 0, phaseAvant = S.phase, sauveAvant = null, frais = 0, tirs = 0, menuDepuis = 0; const fini = v => Number.isFinite(v.x + v.y + v.z);
  function sauvegarde() {
    let o; try { o = JSON.parse(localStorage.getItem('tuer-hier.sauvegarde') ?? 'null'); } catch { return faute('sauvegarde illisible'); } if (!o) return; const a = sauveAvant; sauveAvant = o; if (!a || B.efface) { B.efface = false; return; }
    const r = u => u[0] * 4 + u[1], R = 'SABC'; if (r(o.unlocked) < r(a.unlocked)) faute('progression reculée', a.unlocked + ' -> ' + o.unlocked); if (a.ending && !o.ending) faute('fin oubliée');
    a.chapters.forEach((c, i) => c.loops.forEach((x, l) => { const y = o.chapters[i]?.loops[l]; if (!x) return; if (!y) return faute('boucle oubliée', i + ',' + l); if (y.time > x.time + 1e-6) faute('meilleur temps perdu', `${i},${l} ${x.time} -> ${y.time}`); if (R.indexOf(y.rank) > R.indexOf(x.rank)) faute('meilleur rang perdu', x.rank + ' -> ' + y.rank); if (y.ghostKills > x.ghostKills) faute('boucle propre perdue', `${i},${l}`); }));
    for (const k in a.endless) if (!(o.endless[k] >= a.endless[k])) faute('record infini perdu', k); if (o.agent.xp < a.agent.xp) faute('expérience perdue'); for (const m of a.agent.medals) if (!o.agent.medals.includes(m)) faute('médaille perdue', m); for (const k of a.seen) if (!o.seen.includes(k)) faute('enregistrement perdu', k); if (o.daily.day === a.daily.day && a.daily.time != null && !(o.daily.time <= a.daily.time)) faute('record du jour perdu');
  }
  B.sauvegarde = sauvegarde; sauvegarde();
  ev.on('phase', ({ phase: p, prev }) => {
    if (!SUITE[prev]?.includes(p)) faute('enchaînement de phases', prev + ' -> ' + p); B.journal.push(p); if (p === 'countdown' && prev !== 'paused' || p === 'intro' && prev !== 'paused') { frais = 1; tirs = 0; }
    if (p === 'run' && prev !== 'paused') { if (player.health !== 100) faute('départ blessé', player.health); if (!player.alive) faute('départ mort'); if (clock.t !== 0) faute('chrono pas à zéro'); if (clock.scale < .99 && player.focusActive === 0) faute('ralenti resté au départ', clock.scale); const s = Math.hypot(player.vel.x, player.vel.z); if (s > .5 && !player.body.mover) faute('départ lancé', s); for (const g of actors.list) if (g.kind === 'guard' && g.state === 'combat') faute('garde déjà en combat au départ'); }
    queueMicrotask(sauvegarde);
  });
  ev.on('shot', e => { if (e.by === 'player') tirs++; if (e.by === 'player' && S.phase !== 'run') faute('tir du joueur hors course'); });
  for (const n of ['countdown', 'radio', 'killcam', 'stasis', 'reload', 'playerHurt', 'enemyShot', 'finaleApproach', 'split']) ev.on(n, e => { if (S.phase === 'menu' && !(n === 'killcam' && !e.on)) faute('évènement orphelin au menu', n); if (S.phase === 'paused') faute('évènement pendant la pause', n); });
  ev.on('radio', e => { if (['won', 'lost', 'dead'].includes(S.phase)) faute('voix après la fin de course', e.who); });
  ev.on('playerDead', () => { if (S.phase !== 'run' && S.phase !== 'dead' && ui.current !== 'loading') faute('joueur tué hors course'); });
  ev.on('ghostKilledTarget', ({ ghost }) => { const g = S.ghosts.find(x => x.actor === ghost); if (!g) return ghost?.echo ? null : faute('trace inconnue a tué'); if (g.doomed) faute('une trace condamnée a tué la cible', g.label); if (!g.alive) faute('une trace morte a tué la cible', g.label); });
  let attendT = null; ev.on('targetKilled', () => { attendT = clock.t; if (S.phase !== 'run' && S.phase !== 'lost' && S.phase !== 'won') faute('cible tuée hors course'); });
  function verifier() {
    B.images++; const p = S.phase, solo = S.mode && S.mode !== 'multi', course = solo && ['intro', 'countdown', 'run', 'won', 'lost', 'dead', 'paused'].includes(p);
    if (!fini(player.pos) || !fini(player.vel) || !Number.isFinite(player.yaw + player.pitch + player.health)) faute('NaN joueur'); for (const v of TH.camera.matrixWorld.elements) if (!Number.isFinite(v)) { faute('NaN caméra'); break; } if (!Number.isFinite(TH.camera.fov)) faute('NaN champ');
    for (const a of actors.list) if (!fini(a.pos) || !Number.isFinite(a.yaw + a.hp)) { faute('NaN personnage', a.kind); break; } for (const k in TH.post.state) if (!Number.isFinite(TH.post.state[k])) faute('NaN image', k);
    if (!Number.isFinite(clock.t) || clock.t < 0) faute('chrono'); if (p === 'run' && phaseAvant === 'run' && !frais && clock.t < tAvant) faute('chrono à reculons'); if (p !== 'run' && p === phaseAvant && clock.t !== tAvant && clock.t !== 0) faute('chrono qui tourne hors course', p); if (p !== 'run' && p !== 'paused' && clock.running) faute('chrono lancé hors course', p); if (p === 'run' && !clock.running) faute('chrono arrêté en course');
    if (ui.current !== 'loading' && Math.max(Math.abs(player.pos.x), Math.abs(player.pos.z)) > (TH.essaiTaille?.() ?? 245)) faute('hors carte', player.pos.toArray().map(v => v | 0)); if (B.images % 6 === 0 && player.alive && course && physics.ground(player.pos.x, player.pos.z, player.pos.y + 1.2) == null && player.pos.y > -13) faute('sous le sol', player.pos.toArray().map(v => v.toFixed(1)));
    const T = actors.list.filter(a => a.kind === 'target'); if (course && (T.length !== 1 || T[0] !== actors.target)) faute('cible pas unique', T.length); if (course && ['intro', 'countdown', 'run', 'paused'].includes(p) && !actors.target?.alive) faute('cible déjà morte');
    if (course) {
      const n = S.mode === 'career' ? game.save.chapters[S.chapter].loops.slice(0, S.loop).filter(x => x?.rec).length : S.mode === 'endless' ? Math.min(8, S.loop) : S.daily.best != null && S.ghosts.length ? 1 : 0; if (S.ghosts.length !== n && !(p === 'won' && S.mode === 'daily')) faute('nombre de traces', `${S.ghosts.length} au lieu de ${n}`);
      let m = null; for (const g of S.ghosts) { if (g.alive !== g.actor.alive) faute('trace vivante ou morte ?', g.label); if (g.alive && !g.doomed && (m === null || g.time < m)) m = g.time; if (g.doomed && g.alive && p === 'run' && clock.t - g.actor.lag > g.time) faute('condamnée encore debout à son heure', g.label); } if (S.timeToBeat !== (S.finale ? null : m)) faute('temps à battre', S.timeToBeat + ' / ' + m);
      if (S.ghostKills > S.ghosts.length || S.stability < 0 || S.stability > 1) faute('compte des traces');
    } else if (p === 'menu' && !S.mode && S.ghosts.length) faute('traces au menu');
    if (solo && player.enabled !== (p === 'run' || p === 'paused' && player.enabled || p === 'dead')) faute('commandes', p + ' ' + player.enabled);
    const e = ui.current; if (['run', 'countdown', 'intro'].includes(p) && e && S.mode !== 'multi') faute('écran sur la course', e); if (p === 'paused' && !['pause', 'settings'].includes(e)) faute('pause sans écran', e); if (e && p !== 'paused' && p !== 'menu' && document.pointerLockElement) { B.verrou ??= { t: performance.now(), n: 0 }; if (B.verrou.n > 4 && performance.now() - B.verrou.t > 1000) faute('souris prise derrière un écran', e); } else B.verrou = null;
    const h = ui.hud.el; if (p === 'menu' && !h.hidden) faute('affichage de course au menu'); if (p === 'run' && h.hidden) faute('affichage de course absent');
    menuDepuis = p === 'menu' && !S.mode ? menuDepuis + 1 : 0; if (menuDepuis > 30) { if (TH.post.state.health < .99) faute('image de blessé au menu', TH.post.state.health); if (clock.scale < .99) faute('ralenti au menu'); if (document.documentElement.classList.contains('au-ralenti')) faute('bandes de film au menu'); }
    if (['won', 'lost'].includes(p) && !player.alive) faute('joueur tué après la fin'); if (p === 'run' && document.documentElement.classList.contains('au-ralenti')) faute('bandes de film en course');
    frais = 0; tAvant = clock.t; phaseAvant = p;
  }
  const pas = TH.step; TH.step = (dt, r) => { pas(dt, r); verifier(); };

  // ---------- entrées ----------
  const tenues = new Set(), cible = () => document.activeElement ?? document.body, touche = (t, c) => cible().dispatchEvent(new KeyboardEvent(t, { code: c, bubbles: true, cancelable: true })), souris = (t, o = {}) => cible().dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, ...o }));
  const tenir = (c, on) => { if (on === tenues.has(c)) return; on ? tenues.add(c) : tenues.delete(c); if (c.startsWith('Mouse')) souris(on ? 'mousedown' : 'mouseup', { button: +c[5] }); else touche(on ? 'keydown' : 'keyup', c); }, taper = c => { touche('keydown', c); touche('keyup', c); }, lacher = () => { for (const c of [...tenues]) tenir(c, false); }; Object.assign(B, { taper, tenir, lacher });
  /** Tourne la tête à la souris vers un point. Rend l'écart restant en radians. */
  function viser(p) { const d = p.clone().sub(player.eye), r = player.recoil, y = Math.atan2(-d.x, -d.z) - player.yaw - r.y, dy = Math.atan2(Math.sin(y), Math.cos(y)), dp = Math.asin(d.y / d.length()) - player.pitch - r.p, k = .0022 * (TH.settings.sens ?? 1) * player.weaponSystem.lookScale, q = v => Math.max(-400, Math.min(400, v)); souris('mousemove', { movementX: Math.round(q(-dy / k)), movementY: Math.round(q(-dp / k)) }); return Math.hypot(dy, dp); }
  /** Les vitres d'un engin ne cachent pas son conducteur. */
  const voir = (a, b) => { const s = physics.sans; physics.sans = true; const r = physics.los(a, b); physics.sans = s; return r; };
  const va = (x, y, z) => { player.pos.set(x, y, z); player.vel.set(0, 0, 0); };
  /** Se pose à d mètres d'un personnage, là où on le voit. */
  function pres(a, d = 6) { for (let r = d; r > 1.5; r -= 1.5) for (let i = 0; i < 12; i++) { const g = Math.atan2(a.pos.x, a.pos.z) + i * .52, x = a.pos.x + Math.sin(g) * r, z = a.pos.z + Math.cos(g) * r, y = physics.ground(x, z, a.pos.y + 1.5); const h = typeof y === 'number' ? y : y?.point?.y; if (h == null || Math.abs(h - a.pos.y) > 3 || !physics.fits(x, h + .05, z, .38, 1.8)) continue; const o = player.eye.clone().set(x, h + 1.68, z); if (!voir(o, a.chestPos ?? a.pos)) continue; va(x, h + .03, z); return true; } return false; }
  B.pres = pres; B.viser = viser;
  /** Tire ou frappe jusqu'à la mort de a. Vraies touches. */
  async function abattre(a, dt, arme, s = 6) { taper({ carabine: 'Digit1', pistolet: 'Digit2', rail: 'Digit3', lame: 'Digit4' }[arme]); for (let t = 0, i = 0; t < s && a.alive && S.phase === 'run'; t += dt, i++) { const e = viser(arme === 'lame' ? a.chestPos : a.kind === 'target' ? a.headPos : a.chestPos); if (B.immortel) player.health = 100; if (arme === 'lame') { tenir('KeyW', true); if (e < .3 && i % 8 === 0) taper('KeyE'); } else if (e < .05) { if (arme === 'carabine') tenir('Mouse0', true); else if (i % 3 === 0) { tenir('Mouse0', false); tenir('Mouse0', true); } } TH.step(dt, false); if (i % 100 === 99) await souffle(); if (t > 1.2 && i % 60 === 0 && !voir(player.eye, a.chestPos)) pres(a, 5); } lacher(); return !a.alive; }
  const souffle = () => new Promise(r => setTimeout(() => { if (B.verrou) B.verrou.n++; r(); }, 0)); B.abattre = abattre;
  /**
   * Joue une course jusqu'à son issue. o : { dt, tmin (pas de tir avant), tuer: [[indice, seconde]], arme, immortel, passif, mourir: 'chute'|'tir', arret }
   */
  B.courir = async (P, o = {}) => {
    const dt = o.dt ?? 1 / 60; B.immortel = o.immortel !== false; let k = 0, bloque = 0, meilleur = 1e9, i = 0, tuer = [...(o.tuer ?? [])], sauts = 0;
    while (S.phase === 'run' && (o.arret == null || clock.t < o.arret)) {
      if (B.immortel) player.health = 100; const t = clock.t, T = actors.target; if (++i % 150 === 0) await souffle();
      if (tuer.length && t >= tuer[0][1]) { const [n] = tuer.shift(), g = S.ghosts[n]; if (g?.alive) { lacher(); const p = player.pos.clone(); if (pres(g.actor, 4)) { await abattre(g.actor, dt, o.armeTrace ?? 'carabine', 4); if (g.alive && S.phase === 'run') B.journal.push('trace manquée'); va(p.x, p.y + .05, p.z); } } continue; }
      if (o.passif) { TH.step(dt, false); continue; } if (o.mourir && t > (o.mourirA ?? 4)) { if (o.mourir === 'chute') va(104, -13, 2); else { B.immortel = false; const g = actors.list.find(a => a.kind === 'guard' && a.alive); if (g && i % 120 === 0) pres(g, 5); if (t > 60) player.damage(500, null); } TH.step(dt, false); if (o.mourir === 'chute' && player.alive) player.kill('chute'); continue; }
      const tard = !o.sansAide && S.timeToBeat != null && !S.finale && t > S.timeToBeat - Math.min(P.length ? 4 : 6, S.timeToBeat * (P.length ? .15 : .8)) || t > (B.limite ?? 70), pret = t >= (P.length ? o.tmin ?? 0 : Math.min(Math.max(o.tmin ?? 0, 9), S.timeToBeat == null ? 99 : S.timeToBeat * .92)) /* sans trajet connu, on n'arrive pas en une seconde */, d = T.pos.distanceTo(player.pos);
      if ((pret && !tard && d < 45 && voir(player.eye, T.headPos)) || tard) { lacher(); if (tard) { B.aides++; pres(T, o.arme === 'lame' ? 3 : 7); } await abattre(T, dt, o.arme ?? 'carabine', 8); continue; }
      if (k < P.length) {
        while (k < P.length && Math.hypot(P[k][0] - player.pos.x, P[k][2] - player.pos.z) < 1.1) { k++; bloque = 0; meilleur = 1e9; } if (k >= P.length) continue; const w = P[Math.min(P.length - 1, k)], dd = Math.hypot(w[0] - player.pos.x, w[2] - player.pos.z); if (dd < meilleur - .05) { meilleur = dd; bloque = 0; } else bloque += dt;
        viser(player.eye.clone().set(w[0], player.eye.y, w[2])); tenir('KeyW', true); tenir('ShiftLeft', bloque < .8); if (bloque > .8 && Math.floor(bloque / dt) % 25 === 0) taper('Space'); if (o.vif && i % 97 === 0) taper(['Space', 'KeyQ', 'KeyG', 'KeyR', 'Digit3', 'Digit1'][sauts++ % 6]);
        if (bloque > 2.5) { B.accrocs++; bloque = 0; meilleur = 1e9; va(w[0], w[1] + .1, w[2]); k++; }
      } else { lacher(); if (pret && !voir(player.eye, T.headPos)) pres(T, 9); }
      TH.step(dt, false);
    }
    lacher(); if (P.length && S.phase === 'won' && clock.t < 6) B.fautes.push('gagné trop vite ' + clock.t.toFixed(2) + ' de ' + player.pos.toArray().map(v => v | 0) + ' à ' + actors.target.pos.toArray().map(v => v | 0) + ' battre ' + S.timeToBeat); return { phase: S.phase, t: +clock.t.toFixed(2), battre: S.timeToBeat && +S.timeToBeat.toFixed(2), tirs };
  };
  /** Laisse filer s secondes. */
  B.filer = async (s, dt = 1 / 30, f) => { for (let i = 0, n = Math.round(s / dt); i < n; i++) { TH.step(dt, false); if (f?.()) return true; if (i % 90 === 89) await souffle(); } return false; };
  B.jusque = async (p, s = 8, dt = 1 / 30) => { const ok = await B.filer(s, dt, () => S.phase === p); if (!ok) faute('jamais arrivé à la phase', p); return ok; };
  B.rapport = () => ({ fautes: B.fautes.splice(0), images: B.images, accrocs: B.accrocs, aides: B.aides, compte: Object.fromEntries(vus) });
  return true;
})();
