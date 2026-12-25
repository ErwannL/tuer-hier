// Chef de partie : phases, boucle temporelle, fantômes, carrière, boucle infinie. Le multijoueur est dans multi.js.
import * as THREE from 'three';
import { SPAWNS, CORE, TARGET_ROUTES } from '../world/layout.js';
import { CHAPTERS, FINALE, pickEnding } from '../story/story.js';
import { Recorder } from './recorder.js';
import { loadSave, storeSave, emptySave, saveSettings } from './save.js';
import { createMulti } from './multi.js';

/** Meilleur trajet à pied calculé depuis chaque point (s) : base des rangs. */
const PAR = { quai: 23.6, labyrinthe: 26, crete: 24.7, debris: 24, hangar: 24.8, foret: 24.8, ravin: 25.9, barrage: 28 };
const LIMIT = 300, ICE = '#9fd8e6', MAX_GHOSTS = 8;
const wait = ms => new Promise(r => setTimeout(r, ms));

export function createGame(ctx) {
  const { events: ev, clock, player, actors, ui, vfx, post } = ctx, hud = ui.hud, tmp = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  let run = 0, rec = null, cam = null, timers = [], radio = [], loaded = null, endless = null, choice = null, resumedAt = 0, shotsAt = 0, hitsAt = 0, headshot = false, pausedPhase = null, starting = false;
  const S = { mode: null, phase: 'menu', chapter: 0, loop: 0, loops: 4, spawn: 'quai', era: 'nuit', timeToBeat: null, ghosts: [], ghostKills: 0, stability: 1, players: [], round: 0, rounds: 0 };
  const game = { state: S, save: loadSave() };
  const later = (ms, f) => timers.push({ t: clock.real + ms / 1000, f });
  function phase(p) { const prev = S.phase; if (prev === p) return; S.phase = p; ev.emit('phase', { phase: p, prev }); }
  game.setPhase = phase; game.later = later;

  // ---------- préparation ----------
  /** de, a : part de la barre de chargement (au lancement, elle est déjà bien avancée). */
  game.loadEra = async (id, de = 0, a = 1) => {
    const barre = (p, t) => ui.loading(de + (a - de) * p, t); if (loaded === id) return; ctx.era = id; barre(.1, 'On change de date'); await wait(40);
    await ctx.env.setEra(id); barre(.45, 'On rebâtit l’Institut'); await wait(20);
    await ctx.level.setEra(id); ctx.env.refreshRoofs?.(); barre(.8, 'On vérifie que le sol tient'); await wait(20);
    ctx.physics.build([...ctx.env.colliders, ...ctx.level.colliders], ctx.level.movers); ev.emit('era', { id }); ctx.audio.setEra(id); loaded = id; barre(1); await wait(60); ui.hide();
  };
  /** Remet la scène à zéro : cible, gardes, fantômes. */
  game.stage = ({ era, spawn, ghosts = [], guards = .3, finale = false }) => {
    timers = []; radio = []; choice = null; clock.clearEffects(); clock.t = 0; clock.running = false; vfx.clear(); post.clear?.(); hud.objective(null); hud.subtitle(null, ''); Object.assign(post.state, { rewind: 0, danger: 0, glitch: 0 });
    actors.reset(); actors.ghostsKill = !finale && S.mode !== 'multi'; actors.spawnTarget(era); actors.setFinale(finale);
    let posts = ctx.level.guardPosts(era, guards, spawn); if (finale) posts = posts.filter(p => Math.hypot(p.route[0][0], p.route[0][2]) > CORE.terraceR + 8);
    actors.spawnGuards(posts, guards);
    S.ghosts = ghosts.map(g => { const actor = actors.addGhost(g.rec, { color: g.color ?? ICE, label: g.label, owner: g.owner }); actor.netId = g.id; return { label: g.label, color: g.color ?? ICE, time: g.rec.time, alive: true, dist: 0, id: g.id, actor }; });
    S.ghostKills = 0; S.stability = 1; beat(); S.spawn = spawn; S.era = era; headshot = false; shotsAt = player.weaponSystem?.fired_total ?? 0; hitsAt = player.weaponSystem?.hit_total ?? 0;
    const s = SPAWNS[spawn]; player.spawn({ pos: s.pos, yaw: s.yaw }); player.enabled = false; player.lookEnabled = false; player.focusEnabled = S.mode !== 'multi';
    for (const l of ctx.level.lore) if (S.mode !== 'career' || game.save.seen.includes(l.id) || Math.ceil(parseInt(l.id.slice(5), 10) / 2) !== S.chapter + 1) { l.off = true; ev.emit('loreHide', { id: l.id }); } else l.off = false;
  };
  function beat() { let m = null; for (const g of S.ghosts) if (g.alive && (m === null || g.time < m)) m = g.time; S.timeToBeat = S.finale ? null : m; }

  // ---------- caméras hors course ----------
  const path = { p0: new THREE.Vector3(), p1: new THREE.Vector3(), p2: new THREE.Vector3(), l0: new THREE.Vector3(), l1: new THREE.Vector3() };
  function flyTo(dur) { // de la cible jusqu'au point d'insertion, à rebours
    const T = actors.target.pos, e = player.eye; path.p0.set(T.x * 1.35, T.y + 3.2, T.z * 1.35); if (Math.hypot(T.x, T.z) < 5) path.p0.z += 6;
    path.p2.copy(e); path.p1.addVectors(path.p0, e).multiplyScalar(.5); path.p1.y = Math.max(path.p0.y, e.y) + 34; path.l0.set(T.x, T.y + 1.5, T.z);
    path.l1.set(0, 0, -1).applyEuler(new THREE.Euler(0, player.yaw, 0)).multiplyScalar(20).add(e); cam = { kind: 'fly', t: 0, dur };
  }
  game.orbit = (r = 62, y = 41, h = 27) => { cam = { kind: 'orbit', t: cam?.kind === 'orbit' ? cam.t : 2.2, r, y, h }; };
  function cameraUpdate(dt) {
    player.viewmodel.visible = !cam; if (!cam) return; cam.t += dt; const C = ctx.camera; post.state.speed = 0;
    if (cam.kind === 'orbit') { const k = cam.t * .035; C.position.set(Math.sin(k) * cam.r, cam.y + Math.sin(k * 2.3) * 3, Math.cos(k) * cam.r); a.set(0, cam.h, 0); a.x += Math.cos(k) * 9; a.z -= Math.sin(k) * 9; C.lookAt(a); }
    else if (cam.kind === 'kill') { const k = cam.t * .22 + cam.a; C.position.set(cam.p.x + Math.sin(k) * 4.6, cam.p.y + 2.1 + cam.t * .12, cam.p.z + Math.cos(k) * 4.6); a.copy(cam.p); a.y += .7; const d = b.copy(C.position).sub(a), L = d.length(), h = ctx.physics.raycast(a, d.divideScalar(L), L); if (h) C.position.copy(a).addScaledVector(d, Math.max(1.2, h.distance - .3)); C.lookAt(a); }
    else { const k = Math.min(1, cam.t / cam.dur), e = k * k * k * (k * (k * 6 - 15) + 10); a.lerpVectors(path.p0, path.p1, e); b.lerpVectors(path.p1, path.p2, e); C.position.lerpVectors(a, b, e); a.lerpVectors(path.l0, path.l1, e * e); C.lookAt(a); post.state.rewind = Math.sin(Math.PI * k) * .85; if (k >= 1) { cam = null; post.state.rewind = 0; vfx.spawnIn(player.pos); } }
    C.updateMatrixWorld();
  }

  // ---------- départ d'une course (solo) ----------
  function go(seconds = 1.9) {
    const id = ++run; ui.hide(); player.lock(); hud.show(false); flyTo(seconds); phase('intro');
    later(seconds * 1000 + 60, () => { if (id !== run) return; phase('countdown'); hud.show(true); player.lookEnabled = true; cam = null;
      if (S.mode === 'career') { const L = CHAPTERS[S.chapter].loops[S.loop]; hud.objective(L.title, S.finale ? 'Il t’attend sur la terrasse.' : S.ghosts.length ? 'Tue Cible Zéro avant tes traces.' : 'Tue Cible Zéro.'); }
      else hud.objective(`Tour ${S.loop + 1}`, 'Plus vite que toutes tes traces.');
      for (let n = 3; n >= 0; n--) later((3 - n) * 650, () => { if (id !== run) return; if (n) ev.emit('countdown', { n }); else start(); });
    });
  }
  function start() {
    ev.emit('countdown', { n: 0 }); phase('run'); clock.t = 0; clock.running = true; player.enabled = true; rec = new Recorder({ name: 'Moi', spawn: S.spawn, era: S.era });
    radio = S.mode === 'career' ? CHAPTERS[S.chapter].loops[S.loop].radio.map(r => ({ ...r })) : [];
  }
  const ghostsBefore = (c, l) => game.save.chapters[c].loops.slice(0, l).map((x, i) => x?.rec && { rec: x.rec, label: `Boucle ${i + 1}` }).filter(Boolean);
  async function prepareCareer(c, l) {
    S.mode = 'career'; S.chapter = c; S.loop = l; S.loops = 4; const C = CHAPTERS[c], L = C.loops[l]; S.finale = !!L.finale; await game.loadEra(C.era);
    game.stage({ era: C.era, spawn: L.spawn, ghosts: ghostsBefore(c, l), guards: Math.min(.85, .08 + c * .12 + l * .07), finale: S.finale });
  }
  async function begin(fn) { if (starting) return; starting = true; try { ctx.audio.unlock(); hud.show(false); await fn(); } finally { starting = false; } }

  Object.assign(game, {
    startCareer: (c, l) => begin(async () => {
      const id = ++run; phase('menu'); await prepareCareer(c, l); game.orbit();
      if (l === 0 && !game.save.cine.includes('intro' + c)) { await ui.cutscene('intro:c' + (c + 1)); if (id !== run) return; game.save.cine.push('intro' + c); storeSave(game.save); }
      if (id === run) ui.show('briefing');
    }),
    begin() { go(); },
    startEndless: era => begin(async () => { S.mode = 'endless'; S.finale = false; endless = { era, ghosts: [], last: null }; S.loop = 0; S.loops = 0; await game.loadEra(era); prepareEndless(); game.orbit(); ui.show('briefing'); }),
    retry() {
      if (S.mode === 'multi') return; run++;
      if (S.mode === 'endless') { endless.ghosts = []; endless.last = null; S.loop = 0; prepareEndless(); return go(1.3); }
      prepareCareer(S.chapter, S.loop).then(() => go(1.3));
    },
    async next() {
      if (S.mode === 'endless') { S.loop++; prepareEndless(); return go(1.6); }
      if (S.mode !== 'career') return; let { chapter: c, loop: l } = S; const id = ++run;
      if (l < 3) { await prepareCareer(c, l + 1); game.orbit(); if (id === run) ui.show('briefing'); return; }
      game.orbit(); phase('menu'); if (CHAPTERS[c].outro.length) await ui.cutscene('outro:c' + (c + 1)); if (id !== run) return;
      if (c < 4) return game.startCareer(c + 1, 0); game.quit();
    },
    quit() { run++; if (S.mode === 'multi') multi.leave(); timers = []; actors.reset(); clock.clearEffects(); clock.running = false; player.enabled = false; player.unlock(); S.mode = null; S.ghosts = []; hud.show(false); post.clear?.(); Object.assign(post.state, { health: 1, danger: 0, scope: 0, focus: 0, rewind: 0 }); game.orbit(); phase('menu'); ui.show('title'); },
    pause() {
      if (!['run', 'countdown', 'intro'].includes(S.phase) || ui.current) return;
      if (S.mode === 'multi') { player.enabled = false; player.unlock(); ui.show('pause'); return; }
      pausedPhase = S.phase; phase('paused'); player.unlock(); ui.show('pause');
    },
    resume() { resumedAt = performance.now(); ui.hide(); player.lock(); if (S.mode === 'multi') { player.enabled = S.phase === 'run'; return; } if (S.phase === 'paused') phase(pausedPhase); },
    applySettings(p) { Object.assign(ctx.settings, p); if (p.quality) ctx.settings.autoQuality = true; saveSettings(ctx.settings); ev.emit('settings', { settings: ctx.settings }); ctx.audio.applySettings(); player.input?.applySettings?.(); ctx.resize?.(); },
    resetSave() { game.save = emptySave(); storeSave(game.save); },
  });

  // ---------- boucle infinie ----------
  function prepareEndless() {
    const ids = Object.keys(SPAWNS).filter(k => k !== endless.last), spawn = ids[Math.random() * ids.length | 0]; endless.last = spawn; S.finale = false;
    game.stage({ era: endless.era, spawn, ghosts: endless.ghosts, guards: Math.min(1, .15 + S.loop * .09) });
  }

  // ---------- issues ----------
  const accuracy = () => { const f = (player.weaponSystem?.fired_total ?? 0) - shotsAt; return f > 0 ? Math.min(1, ((player.weaponSystem.hit_total ?? 0) - hitsAt) / f) : null; };
  const rankOf = t => { const k = t / PAR[S.spawn], r = k < 1.35 ? 'S' : k < 1.8 ? 'A' : k < 2.6 ? 'B' : 'C'; return r === 'S' && S.ghostKills ? 'A' : r; };
  function endRun() { clock.running = false; player.enabled = false; radio = []; post.state.danger = 0; }
  function showResult(d, delay) { const id = run; later(delay, () => { if (id !== run) return; hud.show(false); player.unlock(); player.lookEnabled = false; if (actors.target) cam = { kind: 'kill', t: 0, a: Math.random() * 6, p: actors.target.pos.clone() }; ui.show('result', d); }); }
  function win(e) {
    const time = clock.t, r = rec.finish(time), ttb = S.timeToBeat, killed = S.ghostKills, rank = rankOf(time), last = S.mode === 'career' && S.loop === 3; endRun(); phase('won');
    const d = { won: true, reason: e.weapon ?? 'player', time, timeToBeat: ttb, delta: ttb == null ? null : time - ttb, rank, stability: S.stability, ghostKills: killed, accuracy: accuracy(), headshot, last };
    if (S.mode === 'career') {
      const c = S.chapter, l = S.loop, A = game.save.chapters[c].loops, o = A[l]; if (!o || time < o.time || killed < o.ghostKills) A[l] = { time, rank, stability: S.stability, ghostKills: killed, rec: r };
      const [uc, ul] = game.save.unlocked; if (c === uc && l === ul && !(c === 4 && l === 3)) game.save.unlocked = l < 3 ? [c, l + 1] : [c + 1, 0]; storeSave(game.save); if (l < 3) d.nextSpawn = CHAPTERS[c].loops[l + 1].spawn;
      if (S.finale) return ending(true);
    } else {
      endless.ghosts.push({ rec: r, label: `Tour ${S.loop + 1}` }); if (endless.ghosts.length > MAX_GHOSTS) endless.ghosts.shift();
      const n = S.loop + 1; if (n > (game.save.endless[S.era] ?? 0)) { game.save.endless[S.era] = n; storeSave(game.save); }
    }
    showResult(d, 2600);
  }
  function lose(reason) { const ttb = S.timeToBeat; endRun(); phase('lost'); showResult({ won: false, reason, time: clock.t, timeToBeat: ttb, delta: 0, stability: S.stability, ghostKills: S.ghostKills, accuracy: accuracy() }, 2300); }
  function ending(shot) {
    const total = game.save.chapters.flatMap(c => c.loops).reduce((n, x) => n + (x?.ghostKills ?? 0), 0) + (shot ? 0 : S.ghostKills), id = pickEnding({ shot, ghostKills: total }), k = run; if (S.phase === 'run') { endRun(); phase('won'); }
    game.save.ending = id; storeSave(game.save); later(shot ? 3000 : 900, () => { if (k !== run) return; hud.show(false); player.unlock(); game.orbit(); ui.show('ending', { id }); });
  }

  // ---------- événements ----------
  ev.on('hit', e => { if (e.part === 'head') headshot = true; hud.hitmarker(e.lethal ? 'kill' : e.actor?.kind === 'ghost' ? 'ghost' : e.part === 'head' ? 'head' : 'body'); });
  ev.on('playerHurt', ({ from }) => { if (!from) return; const x = from.x - player.pos.x, z = from.z - player.pos.z, s = Math.sin(player.yaw), c = Math.cos(player.yaw); hud.damageFrom(Math.atan2(x * c - z * s, -(x * s + z * c))); });
  ev.on('targetKilled', e => { if (S.phase !== 'run' || S.mode === 'multi') return; headshot = e.part === 'head'; if (e.by === 'player') win(e); });
  ev.on('ghostKilledTarget', () => { if (S.phase === 'run' && S.mode !== 'multi') lose('ghost'); });
  ev.on('ghostKilled', ({ ghost, by }) => {
    const g = S.ghosts.find(x => x.actor === ghost); if (!g || !g.alive) return; g.alive = false; beat();
    if (by === 'player') { S.ghostKills++; S.stability = Math.max(0, 1 - .8 * S.ghostKills / S.ghosts.length); hud.killfeed({ killer: 'Toi', victim: g.label }); post.pulse?.('glitch', .8, 500); if (S.mode === 'multi') multi.ghostKilled(g.id); }
  });
  ev.on('playerDead', ({ cause }) => { if (S.phase !== 'run') return; if (S.mode === 'multi') return multi.died(); const id = run, time = clock.t; clock.running = false; radio = []; phase('dead'); later(1100, () => { if (id !== run) return; hud.show(false); player.unlock(); ui.show('dead', { reason: cause, time }); }); });
  ev.on('pointerlost', () => game.pause());
  ev.on('finaleApproach', () => { for (const m of actors.list) if (m.kind === 'guard' || m.kind === 'drone' || m.kind === 'turret') m.freeze?.(9999); talk('approach'); });
  ev.on('finaleMirror', () => { const total = game.save.chapters.flatMap(c => c.loops).reduce((n, x) => n + (x?.ghostKills ?? 0), 0) + S.ghostKills; talk(total ? 'unmask' : 'stable'); later(1500, () => { choice = { hold: 0 }; hud.objective('À toi de choisir', 'Tire, ou maintiens X (B à la manette) pour poser ton arme.'); }); });
  function talk(k) { radio = []; let t = 0; for (const l of FINALE[k]) { const ms = 1600 + l.text.length * 62; later(t, () => say(l.who, l.text, ms)); t += ms + 150; } }
  function say(who, text, ms) { hud.subtitle(who, text, ms); ev.emit('radio', { ms: ms ?? 1600 + text.length * 62, who }); }
  const keys = new Set(); addEventListener('keydown', e => { keys.add(e.code); if (e.code === 'Backspace' && !e.repeat && !ui.current && ['run', 'countdown'].includes(S.phase) && S.mode !== 'multi') { e.preventDefault(); game.retry(); } if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat && !ui.current && performance.now() - resumedAt > 100) game.pause(); /* la touche qui vient de fermer la pause ne la rouvre pas */ }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); if (S.mode !== 'multi') game.pause(); });
  const padB = () => { try { for (const p of navigator.getGamepads?.() ?? []) if (p?.buttons[1]?.pressed) return true; } catch { /* refusé */ } return false; };

  const multi = game.multi = createMulti(ctx, game, { ghostRow: id => S.ghosts.find(g => g.id === id), say, setCam: c => { cam = c; }, endRun, newRecorder: r => { rec = r; }, getRecorder: () => rec, bump: () => ++run });

  // ---------- image par image ----------
  game.frozen = () => S.phase === 'paused';
  /** Avant le joueur : minuteurs, chrono. */
  game.pre = () => { if (S.mode === 'multi') multi.pre(); if (S.phase === 'paused') return; for (let i = 0; i < timers.length; i++) if (timers[i].t <= clock.real) { const f = timers.splice(i--, 1)[0].f; f(); } };
  /** Après les personnages : enregistrement, radio, issue, caméra. */
  game.post = () => {
    if (S.phase === 'run') {
      const t = clock.t; if (player.alive && clock.running) rec?.sample(t, player);
      while (radio.length && radio[0].at <= t) { const r = radio.shift(); say(r.who, r.text); }
      for (const g of S.ghosts) if (g.alive) g.dist = g.actor.pos.distanceTo(player.pos);
      const left = S.timeToBeat == null || S.mode === 'multi' ? 99 : S.timeToBeat - t; post.state.danger = Math.max(0, Math.min(1, 1 - left / 8));
      if (S.mode !== 'multi' && !S.finale && t > LIMIT && clock.running) lose('temps');
      for (const l of ctx.level.lore) if (!l.off && tmp.fromArray(l.pos).distanceTo(player.pos) < 1.9) { l.off = true; if (!game.save.seen.includes(l.id)) game.save.seen.push(l.id); storeSave(game.save); ev.emit('pickup', { id: l.id }); }
      if (choice) { choice.hold = keys.has('KeyX') || padB() ? choice.hold + clock.realDt : 0; if (choice.hold > 1) { choice = null; ending(false); } }
    }
    if (S.mode === 'multi') multi.post(); cameraUpdate(clock.realDt);
  };
  return game;
}
