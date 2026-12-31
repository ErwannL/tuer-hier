// Chef de partie : phases, boucle temporelle, fantômes, carrière, boucle infinie. Le multijoueur est dans multi.js.
import * as THREE from 'three';
import { SPAWNS, CORE, TARGET_ROUTES, PAR, SITES, siteDe, spawnsDe } from '../world/layout.js';
import { ACTES, CHAPTERS, ENDINGS, finaleDe, acteDe, derniere, loreById, pickEnding } from '../story/story.js';
import { Recorder } from './recorder.js'; import { createParadoxe } from './paradoxe.js';
import { loadSave, storeSave, emptySave, saveSettings, mergeLoop, abat } from './save.js';
import { friseOuverte } from './frise.js'; import { FANTOME } from '../world/couleurs.js'; import { createEpreuves } from './epreuves/index.js'; import { createMulti } from './multi.js'; import { doux, surVol, traceVol } from './vol.js';
import { bindStyle } from './style.js'; import { Splits, bilanTroncons, ideal, mieux, ringTimes, troncons } from './splits.js'; import { dailyOf, dayKey, storeDaily, todayBest } from './daily.js';
import { createGameSecrets } from './secrets.js';
import { createScenes } from './scenes/index.js'; import { createCinema } from '../cinema/index.js';
import { createMissions, missionOf, departs, decale } from './missions/index.js';
import { RANKS, levelOf, nextGoal, rankFor, settle, sillageOf, skinOf, tenueOf } from './medals.js'; import { avance, change, complete, lu, remplis } from './contrats.js'; import { SCEAUX, gagnes } from './maitrise.js'; import { createSillage } from './sillage.js';

const LIMIT = 300, ICE = FANTOME, MAX_GHOSTS = 8, FILM = .28, FILM_MS = 1650; // le joueur voit d'abord son coup porter, puis la caméra part
const wait = ms => new Promise(r => setTimeout(r, ms));

export function createGame(ctx) {
  const { events: ev, clock, player, actors, ui, vfx, post } = ctx, hud = ui.hud, tmp = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), qa = new THREE.Quaternion();
  let run = 0, rec = null, cam = null, timers = [], radio = [], loaded = null, endless = null, choice = null, shotsAt = 0, hitsAt = 0, headshot = false, pausedPhase = null, starting = false, suivante = false;
  const S = { mode: null, phase: 'menu', chapter: 0, loop: 0, loops: 4, spawn: 'quai', era: 'nuit', timeToBeat: null, ghosts: [], ghostKills: 0, stability: 1, players: [], round: 0, rounds: 0 };
  const game = { state: S, save: loadSave() };
  const mission = game.mission = createMissions(ctx); const style = game.style = bindStyle(ctx, () => S.phase === 'run'), splits = new Splits(); let film = null, own = null, bouts = null, presse = null; const sillage = createSillage(ctx); complete(game.save.agent.contrats, levelOf(game.save.agent.xp).n);
  const later = (ms, f) => timers.push({ t: clock.real + ms / 1000, f });
  function phase(p) { const prev = S.phase; if (prev === p) return; S.phase = p; ev.emit('phase', { phase: p, prev }); }
  const film2 = game.cinema = createCinema(ctx, game), scenes = game.scenes = createScenes(ctx, game); // cinématiques et indices (src/game/scenes)
  game.setPhase = phase; game.later = later;

  const secrets = game.secrets = createGameSecrets(ctx, game), px = game.paradoxe = createParadoxe(ctx, game); px.change = () => beat();

  // ---------- préparation ----------
  game.loadEra = async id => {
    if (loaded === id) return; ctx.era = ctx.eraVue = id; ui.loading(.1, 'On change de date'); await wait(40);
    const tenue = ctx.actors.tenues?.(siteDe(id).id); await ctx.env.setEra(id); ui.loading(.45, siteDe(id) === SITES.institut ? 'On rebâtit l’Institut' : 'On rebâtit les lieux'); await wait(20);
    await ctx.level.setEra(id); ctx.env.refreshRoofs?.(); ui.loading(.8, 'On vérifie que le sol tient'); await wait(20);
    ctx.physics.build([...ctx.env.colliders, ...ctx.level.colliders], ctx.level.movers); ev.emit('era', { id }); ctx.audio.setEra(id); loaded = id; await Promise.all([tenue, ctx.vehicles?.modeles.ready, ctx.textures?.ready?.()].map(p => p?.catch?.(() => {}))); await ui.mini?.prepare(); ui.loading(1); await wait(60); ui.hide();
  };
  /** Plus rien de la course d'avant : minuteurs, effets, textes, chrono. */
  function vide() { timers = []; radio = []; choice = null; presse = null; cutFilm(); film2.ferme(); style.reset(); annonces.clear(); S.gap = null; own = null; bouts = null; S.seuils = null; S.troncons = 0; clock.clearEffects(); clock.t = 0; clock.running = false; vfx.clear(); post.clear?.(); hud.objective(null); hud.subtitle(null, ''); Object.assign(post.state, { rewind: 0, danger: 0, glitch: 0 }); }
  /** Remet la scène à zéro : cible, gardes, fantômes. */
  game.stage = ({ era, spawn, ghosts = [], guards = .3, finale = false }) => {
    const M = S.mode === 'career' ? missionOf(S.chapter, S.loop) : null; const D = S.mode === 'career' ? departs(M, ghosts, S.chapter) : []; mission.avance = D.length ? Math.min(...D) : 0; mission.departs = Object.fromEntries(ghosts.map((g, i) => [g.key, D[i] ?? 0])); if (D.some(x => x > 0)) ghosts = ghosts.map((g, i) => ({ ...g, rec: decale(g.rec, D[i]) })); mission.fin();
    vide();
    ctx.vehicles?.reset(); actors.reset(); actors.ghostsKill = !finale && S.mode !== 'multi'; actors.spawnTarget(era); actors.setFinale(finale); if (finale && era === 'tempete') { film2.prepare(); actors.target.cache = film2.remplace(); }
    let posts = ctx.level.guardPosts(era, guards, spawn); if (finale) { const f = siteDe(era) === SITES.institut ? [0, 0, 0] : TARGET_ROUTES[era][0].p; posts = posts.filter(p => Math.hypot(p.route[0][0] - f[0], p.route[0][2] - f[2]) > CORE.terraceR + 8); }
    posts = mission.postes(M, posts); const gardes = actors.spawnGuards(posts, guards).map((actor, i) => ({ actor, poste: posts[i] }));
    S.ghosts = ghosts.map(g => { const actor = actors.addGhost(g.rec, { color: g.color ?? ICE, label: g.label, owner: g.owner }); actor.netId = g.id; return { label: g.label, color: g.color ?? ICE, time: g.rec.time, alive: true, dist: 0, id: g.id, key: g.key, kills: g.rec.kills ?? [], acts: g.rec.acts ?? [], rings: S.mode === 'multi' ? null : ringTimes(g.rec), actor }; });
    S.ghostKills = 0; S.stability = 1; px.debut(gardes, () => rec); beat(); S.spawn = spawn; S.era = era; headshot = false; 
    const s = SPAWNS[spawn]; splits.start(s.pos[0], s.pos[2]); player.spawn({ pos: s.pos, yaw: s.yaw }); shotsAt = player.weaponSystem?.fired_total ?? 0; hitsAt = player.weaponSystem?.hit_total ?? 0; player.enabled = false; player.lookEnabled = false; player.focusEnabled = S.mode !== 'multi'; mission.debut(M ?? libre(), gardes);
    for (const l of ctx.level.lore) if (S.mode !== 'career' || game.save.seen.includes(l.id) || loreById(l.id)?.chapter !== S.chapter + 1) { l.off = true; ev.emit('loreHide', { id: l.id }); } else { l.off = false; ev.emit('loreShow', { id: l.id }); }
    secrets.poser(); if (!finale && S.mode !== 'multi') S.seuils = RANKS.map(([r, m]) => [r, m * par()]); // temps à ne pas dépasser pour chaque rang
  };
  /** Hors carrière, les étapes à l'écran aussi : la consigne du jour reste sous les yeux. */
  function libre() { if (S.mode === 'multi') return null; const J = S.mode === 'daily' && S.daily; return { type: 'libre', but: '', fiche: J ? { L: [J.consigne.text, 'Tue la cible'], suite: false, i: () => 0 } : null }; }
  /** Temps à battre : la plus rapide des traces qui ira jusqu'au bout. Une trace condamnée par une autre ne compte pas. */
  let doomed = new Map();
  function beat() { doomed = px.calcule(); let m = null; for (const g of S.ghosts) { g.doomed = doomed.has(g); if (g.alive && !g.doomed && (m === null || g.time < m)) m = g.time; } S.timeToBeat = S.finale ? null : m; }

  /** La trace à battre. */
  function front() { for (const g of S.ghosts) if (g.alive && !g.doomed && g.time === S.timeToBeat) return g; return null; }

  // ---------- caméras hors course ----------
  const path = { p0: new THREE.Vector3(), p1: new THREE.Vector3(), p2: new THREE.Vector3(), l0: new THREE.Vector3(), l1: new THREE.Vector3() };
  function flyTo(dur) { // de la cible jusqu'au point d'insertion, à rebours
    const T = actors.target.pos, e = player.eye; path.l0.set(T.x, T.y + 1.5, T.z);
    traceVol(path, T, e, (p, q) => { const L = a.subVectors(q, p).length(); return L < 1e-3 || !ctx.physics.raycast(p, a.divideScalar(L), L + .3); });
    path.l1.set(0, 0, -1).applyEuler(new THREE.Euler(0, player.yaw, 0)).multiplyScalar(20).add(e); cam = { kind: 'fly', t: 0, dur };
  }
  game.orbit = (r = 62, y = 41, h = 27) => { cam = { kind: 'orbit', t: cam?.kind === 'orbit' ? cam.t : 2.2, r, y, h }; };
  function cameraUpdate(dt) {
    if (film2.update(dt)) return; if (scenes.update(dt)) return;
    player.viewmodel.visible = !cam; if (!cam) return; cam.t += dt; const C = ctx.camera; if (cam.kind === 'film') return filmStep(C); post.state.speed = 0;
    if (cam.kind === 'orbit') { const k = cam.t * .035; C.position.set(Math.sin(k) * cam.r, cam.y + Math.sin(k * 2.3) * 3, Math.cos(k) * cam.r); a.set(0, cam.h, 0); a.x += Math.cos(k) * 9; a.z -= Math.sin(k) * 9; C.lookAt(a); }
    else if (cam.kind === 'kill') { const k = cam.t * .22 + cam.a; C.position.set(cam.p.x + Math.sin(k) * 4.6, cam.p.y + 2.1 + cam.t * .12, cam.p.z + Math.cos(k) * 4.6); lens(C, 50); a.copy(cam.p); a.y += .7; const d = b.copy(C.position).sub(a), L = d.length(), h = ctx.physics.raycast(a, d.divideScalar(L), L); if (h) C.position.copy(a).addScaledVector(d, Math.max(1.2, h.distance - .3)); C.lookAt(a); if (cam.de && cam.t < .9) { const e = doux(cam.t / .9); C.position.lerpVectors(cam.de, b.copy(C.position), e); C.quaternion.slerpQuaternions(cam.q0, qa.copy(C.quaternion), e); lens(C, cam.fov + (50 - cam.fov) * e); } }
    else { const k = Math.min(1, cam.t / cam.dur), e = doux(k); surVol(path, e, C.position); a.lerpVectors(path.l0, path.l1, e * e); C.lookAt(a); post.state.rewind = Math.sin(Math.PI * k) * .85; if (k >= 1) { cam = null; post.state.rewind = 0; vfx.spawnIn(player.pos); } }
    C.updateMatrixWorld();
  }

  /** Mise à mort au ralenti : l'œil suit la balle jusqu'à la cible puis tourne autour. done : appelé à la fin, ou dès qu'une touche passe la scène. */
  function startFilm(e, done) {
    const p = actors.target.pos.clone(), eye = player.eye.clone(), away = eye.clone().sub(p).setY(0), far = away.length(), still = (ctx.settings.shake ?? 1) < .05 || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (far < .1) away.set(0, 0, 1); p.y += 1.1; film = { done, still, ang: Math.atan2(away.x, away.z), side: Math.random() < .5 ? 1 : -1, trip: still ? 0 : far < 7 || e.weapon === 'lame' ? .3 : Math.min(.5, .22 + far * .004), balle: far >= 7 && e.weapon !== 'lame', hit: false, weapon: e.weapon }; cam = { kind: 'film', t: 0, p, eye, q0: null, fov: 0 };
    clock.slowmo(.2, FILM_MS, .3); ev.emit('killcam', { on: true }); later(FILM_MS + film.trip * 600, endFilm);
  }
  function endFilm() { const f = film; if (!f) return; film = null; ev.emit('killcam', { on: false }); if (cam?.kind === 'film') cam = { kind: 'kill', t: 0, a: f.ang + f.side * .9, p: cam.p.clone().setY(cam.p.y - 1.1), de: ctx.camera.position.clone(), q0: ctx.camera.quaternion.clone(), fov: ctx.camera.fov }; f.done(); }
  function cutFilm() { if (film) { film = null; ev.emit('killcam', { on: false }); } }
  function lens(C, fov) { if (Math.abs(C.fov - fov) > .01) { C.fov = fov; C.updateProjectionMatrix(); } post.state.scope = 0; }
  function filmStep(C) {
    const f = film ?? { ang: 0, side: 1, trip: 0, still: true }, t = cam.t - FILM; player.viewmodel.visible = t < 0; if (t < 0) return; if (!cam.q0) { cam.q0 = C.quaternion.clone(); cam.eye.copy(C.position); cam.fov = C.fov; } /* on part de ce que le joueur voit vraiment : à pied, au volant ou derrière l'engin */ post.state.speed = 0; post.state.focus = 0; const k = f.trip ? Math.min(1, t / f.trip) : 1, e = 1 - (1 - k) ** 3, w = Math.max(0, t - f.trip), r = 4.3 - Math.min(1.1, w * .7);
    const an = f.ang + (f.still ? 0 : f.side * w * .75); b.set(Math.sin(an) * r, .35 + w * .5, Math.cos(an) * r); const L = b.length(), h = ctx.physics.raycast(cam.p, a.copy(b).divideScalar(L), L + .3); if (h) b.multiplyScalar(Math.max(.9, h.distance - .3) / L); b.add(cam.p);
    if (k >= 1 && !f.hit) { f.hit = true; if (f.balle) { post.impactFrame({ strength: .34, point: cam.p, style: 'red' }); post.shock?.(cam.p, { radius: 3, strength: .6, ms: 500 }); } }
    C.position.lerpVectors(cam.eye, b, e); C.lookAt(cam.p); if (k < 1) C.quaternion.slerpQuaternions(cam.q0, qa.copy(C.quaternion), Math.min(1, e * 1.5)); lens(C, cam.fov + (46 - cam.fov) * e); if (k < 1 && f.balle) post.state.speed = .9; C.updateMatrixWorld();
  }

  // ---------- départ d'une course (solo) ----------
  /** Survol, puis compte à rebours de `n` temps. game.presse() saute le survol, puis le compte : qui sait où il va n'attend jamais. */
  function go(seconds = 1.7, n0 = 3) {
    const id = ++run; let pas = 0; ui.hide(); player.lock(); hud.show(false); flyTo(seconds); phase('intro');
    const compte = () => { if (id !== run || pas) return; pas = 1; phase('countdown'); hud.show(true); player.lookEnabled = true; cam = null; target(); for (let n = n0; n >= 0; n--) later((n0 - n) * 580, () => { if (id !== run || pas > 1) return; if (n) ev.emit('countdown', { n }); else partir(); }); }, partir = () => { pas = 2; presse = null; start(); };
    later(seconds * 1000 + 60, compte); presse = () => { if (id !== run) return; if (!pas) { post.state.rewind = 0; vfx.spawnIn(player.pos); compte(); } else if (pas === 1 && S.phase === 'countdown') { player.input?.flush?.(); /* la touche du départ ne fait pas sauter */ partir(); } };
  }
  game.presse = () => { if (!ui.current && (S.phase === 'intro' || S.phase === 'countdown')) presse?.(); };
  function target() {
    if (S.mode === 'career') { const L = CHAPTERS[S.chapter].loops[S.loop]; hud.objective(L.title, S.finale ? L.objectif ?? 'Il t’attend sur la terrasse.' : mission.avance ? `Tes traces partent ${S.ghosts.length > 1 && new Set(Object.values(mission.departs)).size > 1 ? 'au moins ' : ''}${Math.floor(mission.avance)} s après toi.${prevu()}` : S.ghosts.length ? 'Tue la cible avant tes traces.' + prevu() : ''); }
    else if (S.mode === 'daily') hud.objective(S.daily.consigne.title, S.daily.consigne.text);
    else hud.objective(`Tour ${S.loop + 1}`, 'Plus vite que toutes tes traces.');
  }
  /** Ce que tes courses d'avant vont refaire entre elles, dit dès le départ. */
  function prevu() { let t = ''; for (const [x, f] of doomed) if (f.by) t += ` ${f.by.label} va tuer ${x.label}.`; return t; }
  /** Relance immédiate : ni survol ni compte à rebours, on court 0,45 s après la touche. */
  function again() {
    const id = ++run; ui.hide(); player.lock(); cam = null; hud.show(true); player.lookEnabled = true; phase('countdown'); vfx.spawnIn(player.pos); post.pulse?.('glitch', .8, 420); post.state.rewind = .8; later(180, () => { if (id === run) post.state.rewind = 0; });
    if (S.mode === 'daily') target(); later(450, () => { if (id === run) start(); });
  }
  function start() {
    ev.emit('countdown', { n: 0 }); phase('run'); clock.t = 0; clock.running = true; player.enabled = true; rec = new Recorder({ name: 'Moi', spawn: S.spawn, era: S.era, ...(S.mode === 'career' && S.ghosts.length ? { departs: mission.departs } : null) });
    radio = S.mode === 'career' ? CHAPTERS[S.chapter].loops[S.loop].radio.map(r => ({ ...r })) : [];
  }
  /** Présence des gardes : monte tout au long de l'acte I, redescend en ville, remonte jusqu'à la veille. */
  const gardesDe = (c, l) => acteDe(c) ? Math.min(.85, .42 + (c - 5) * .1 + l * .05) : Math.min(.85, .08 + c * .12 + l * .07);
  function habiller() { sillage.choisir(sillageOf(game.save.agent)); ev.emit('skin', { id: skinOf(game.save.agent), tenue: tenueOf(game.save.agent) }); }
  const ghostsBefore = (c, l) => game.save.chapters[c].loops.slice(0, l).map((x, i) => x?.rec && { rec: x.rec, label: `Boucle ${i + 1}`, key: 'b' + i }).filter(Boolean);
  async function prepareCareer(c, l) {
    S.mode = 'career'; S.chapter = c; S.loop = l; S.loops = 4; const C = CHAPTERS[c], L = C.loops[l]; S.finale = !!L.finale; await game.loadEra(C.era);
    game.stage({ era: C.era, spawn: L.spawn, ghosts: ghostsBefore(c, l), guards: gardesDe(c, l), finale: S.finale });
    const o = game.save.chapters[c].loops[l]; bouts = o?.troncons ?? null; if (o?.rec && !S.finale) own = o.cercles ?? ringTimes(o.rec); // sans trace à battre, on se compare à son record
  }
  async function begin(fn) { if (starting) return; starting = true; try { ctx.audio.unlock(); hud.show(false); await fn(); } finally { starting = false; } }

  Object.assign(game, {
    startCareer: (c, l, court) => begin(async () => {
      const id = ++run; phase('menu'); await prepareCareer(c, l); game.orbit();
      if (l === 0 && !game.save.cine.includes('intro' + c)) { await ui.cutscene('intro:c' + (c + 1) + (court ? ':court' : '')); if (id !== run) return; game.save.cine.push('intro' + c); if (court) game.save.cine.push('suite0'); storeSave(game.save); }
      if (id === run) court ? go(1.5) : ui.show('briefing');
    }),
    /** Revoir une fin depuis la frise : on va d'abord sur les lieux. */
    revoir: id => begin(async () => { const E = ENDINGS[id]; if (!E || !game.save.fins.includes(id)) return; const k = ++run; phase('menu'); await game.loadEra(CHAPTERS[ACTES[E.acte === 2 ? 1 : 0].a].era); if (k !== run) return; game.orbit(); if (E.acte) { ui.loading(.9, 'On remonte le film'); await film2.prepare(); if (k !== run) return; ui.hide(); film2.epilogue(id).then(ok => { if (k === run) ui.show('ending', { id, skip: ok }); }); } else ui.show('ending', { id }); }),
    begin() { go(); },
    /** Toute première partie : deux phrases, un survol, et on court. La fin de la scène d'ouverture vient après la première cible. */
    firstRun() { return game.startCareer(0, 0, true); },
    /** key : un autre jour de l'historique, sinon aujourd'hui. */
    startDaily: key => begin(async () => { ++run; phase('menu'); await prepareDaily(typeof key === 'string' ? key : undefined); game.orbit(); ui.show('briefing'); }),
    setSkin(id) { game.save.agent.skin = id; game.save.agent.skin = skinOf(game.save.agent); storeSave(game.save); habiller(); },
    setTenue(id) { game.save.agent.tenue = id; game.save.agent.tenue = tenueOf(game.save.agent); storeSave(game.save); habiller(); },
    setSillage(id) { game.save.agent.sillage = id; game.save.agent.sillage = sillageOf(game.save.agent); storeSave(game.save); habiller(); },
    /** Remplace un contrat par un autre, sans rien coûter. */
    changeContrat(i) { change(game.save.agent.contrats, i, levelOf(game.save.agent.xp).n); storeSave(game.save); },
    contrats: () => game.save.agent.contrats.actifs.map(lu),
    coachDone(id) { const L = game.save.agent.coach; if (!L.includes(id)) { L.push(id); storeSave(game.save); } },
    /** Enrôlement : une épreuve d'aptitude (src/game/epreuves). */
    startEpreuve: id => begin(() => epreuves.lance(id)),
    startEndless: era => begin(async () => { S.mode = 'endless'; S.finale = false; endless = { era, ghosts: [], last: null }; S.loop = 0; S.loops = 0; await game.loadEra(era); prepareEndless(); game.orbit(); ui.show('briefing'); }),
    retry() {
      if (S.mode === 'multi' || !S.mode || S.phase === 'menu') return; if (S.mode === 'epreuve') return epreuves.relance(); laisse(); const id = ++run;
      if (S.mode === 'endless') { endless.ghosts = []; endless.last = null; S.loop = 0; prepareEndless(); return again(); }
      (S.mode === 'daily' ? prepareDaily(S.daily.key) : prepareCareer(S.chapter, S.loop)).then(() => { if (id === run) again(); });
    },
    /** Boucle suivante sans repasser par l'ordre de mission : l'écran de résultat l'a déjà montré. */
    enchaine() { return game.next(true); },
    async next(direct) {
      if (S.mode === 'endless') { S.loop++; prepareEndless(); return go(.9, 2); }
      if (S.mode === 'daily') return game.quit(); if (S.mode !== 'career' || suivante) return; /* deux boutons à la fois : une boucle d'avance, pas deux */ let { chapter: c, loop: l } = S; const id = ++run;
      if (l < 3) { suivante = true; try { await prepareCareer(c, l + 1); } finally { suivante = false; } if (id !== run) return; game.orbit(); if (c === 0 && game.save.cine.includes('suite0')) { game.save.cine = game.save.cine.filter(x => x !== 'suite0'); storeSave(game.save); await ui.cutscene('suite:c1'); } if (id === run) direct === true ? go(1.1, 2) : ui.show('briefing'); return; }
      await ui.couvre(420); if (id !== run) return void ui.decouvre(300); game.orbit(); phase('menu'); if (!CHAPTERS[c].outro.length) ui.decouvre(600); if (CHAPTERS[c].outro.length) await ui.cutscene('outro:c' + (c + 1)); if (id !== run) return;
      if (c < CHAPTERS.length - 1) return game.startCareer(c + 1, 0); game.quit();
    },
    quit() { const carriere = S.mode === 'career'; laisse(); if (carriere) storeSave(game.save); /* traces abattues dans une course abandonnée */ /* un contrat annoncé rempli reste acquis */ run++; if (S.mode === 'multi') multi.leave(); const eleve = S.mode === 'epreuve'; if (eleve) epreuves.quitte(); timers = []; radio = []; choice = null; cutFilm(); film2.ferme(); hud.subtitle(null, ''); hud.objective(null); player.spawn({ pos: SPAWNS[S.spawn].pos, yaw: SPAWNS[S.spawn].yaw }); /* ni blessure, ni rechargement, ni grenade en vol derrière le menu */ style.reset(); mission.fin(); px.fin(); ctx.vehicles.reset(); actors.reset(); clock.clearEffects(); clock.running = false; player.enabled = false; player.unlock(); S.mode = null; S.ghosts = []; hud.show(false); post.clear?.(); Object.assign(post.state, { health: 1, danger: 0, scope: 0, focus: 0, rewind: 0 }); game.orbit(); phase('menu'); eleve ? ui.show('enrolement') : carriere && ui.menu ? ui.menu(S.chapter) : ui.show('title'); },
    pause() {
      if (!(['run', 'countdown', 'intro'].includes(S.phase) || film2.active && S.phase === 'won') || ui.current) return;
      if (S.mode === 'multi') { player.enabled = false; player.unlock(); ui.show('pause'); return; }
      pausedPhase = S.phase; phase('paused'); player.unlock(); ui.show('pause');
    },
    resume() { ui.hide(); player.lock(); if (S.mode === 'multi') { player.enabled = multi.free(); return; } if (S.phase === 'paused') phase(pausedPhase); },
    applySettings(p) { Object.assign(ctx.settings, p); if (p.quality) ctx.settings.autoQuality = true; saveSettings(ctx.settings); ev.emit('settings', { settings: ctx.settings }); ctx.audio.applySettings(); player.input?.applySettings?.(); ctx.resize?.(); },
    resetSave() { game.save = emptySave(); complete(game.save.agent.contrats, 1); storeSave(game.save); habiller(); },
  });

  // ---------- boucle infinie ----------
  function prepareEndless() {
    const ids = spawnsDe(endless.era).filter(k => k !== endless.last), spawn = ids[Math.random() * ids.length | 0]; endless.last = spawn; S.finale = false;
    game.stage({ era: endless.era, spawn, ghosts: endless.ghosts, guards: Math.min(1, .15 + S.loop * .09) });
  }

  /** key : le jour d'un essai déjà commencé. Passé minuit, « Recommencer » relance le même défi. */
  async function prepareDaily(key = dayKey()) {
    const d = dailyOf(key), D = game.save.daily, best = todayBest(D, d.key); S.mode = 'daily'; S.finale = false; S.loop = 0; S.loops = 0; await game.loadEra(d.era); S.daily = { ...d, best, faits: D.done };
    game.stage({ era: d.era, spawn: d.spawn, ghosts: best != null && D.rec && D.day === d.key ? [{ rec: D.rec, label: 'Ton record', key: 'j' }] : [], guards: .35 });
  }

  // ---------- issues ----------
  const accuracy = () => { const f = (player.weaponSystem?.fired_total ?? 0) - shotsAt; return f > 0 ? Math.min(1, ((player.weaponSystem.hit_total ?? 0) - hitsAt) / f) : null; };
  const par = () => (S.mode === 'career' ? missionOf(S.chapter, S.loop)?.par : null) ?? PAR[S.spawn] ?? 30;
  const rankOf = t => rankFor(t / par(), S.ghostKills);
  /** Résumé de course, compté une seule fois : médailles, niveau, prochaine étape. Les annonces partent l'une après l'autre. */
  function account(d, e) {
    const s = style.S, run = { won: d.won, mode: S.mode, time: d.time, rank: d.rank, delta: d.delta, part: e?.part, weapon: e?.weapon, dist: e?.dist ?? 0, finAir: !!e && !(player.flags & 1) && player.state === 'air', hurt: style.hurt, others: style.others, ghosts: S.ghosts.length, ghostKills: S.ghostKills, tags: s.tags, kills: s.kills, combo: s.bestN, style: style.end(), tour: S.loop + 1, paradoxe: S.paradoxe.max, consigne: null, type: S.mode === 'career' ? missionOf(S.chapter, S.loop)?.type : null, vus: mission.etat?.vus ?? null, accuracy: d.accuracy, record: !!d.record, troncons: d.troncons?.filter(x => x.record).length ?? 0, noms: [...s.noms] };
    if (S.mode === 'career' && d.won && !S.finale) { const L = game.save.chapters[S.chapter].loops[S.loop], avant = L.sceaux ?? 0, pris = gagnes(run, run.type); L.sceaux = avant | pris; d.sceaux = L.sceaux; d.neufs = L.sceaux & ~avant; run.sceaux = SCEAUX.filter((_, i) => d.neufs >> i & 1).length; }
    if (S.mode === 'daily' && d.won) { run.consigne = d.consigne = S.daily.consigne.ok(run); if (d.consigne) { const r = storeDaily(game.save.daily, S.daily.key, d.time, d.rec); d.record = r.record; run.record = d.record; d.first = r.first; } }
    const r = settle(game.save, run); perdu ||= !storeSave(game.save); delete d.rec; Object.assign(d, { paradoxes: S.paradoxe.total, chaine: S.paradoxe.max, style: run.style, combo: run.combo, medals: r.medals, contrats: r.contrats, noms: run.noms, seuils: S.seuils, unlocks: r.unlocks, xp: [r.before, r.after], level: [levelOf(r.before), levelOf(r.after)], goal: nextGoal(game.save, run, par(), { ideal: d.ideal }) });
    let at = d.won ? 700 : 300; const say = f => { setTimeout(f, at); at += 650; }; if (d.record) say(() => ev.emit('record', {})); for (const m of r.medals) say(() => ev.emit('medal', { id: m.id, label: m.label, sigle: m.sigle })); for (const k of r.unlocks) say(() => ev.emit('unlock', { id: k.id, name: k.name, tenue: k.tenue, genre: k.genre })); return d;
  }
  /** Résumé d'une course en cours, pour les contrats : ni réussie, ni ratée. */
  const enCours = () => { const s = style.S; return { won: false, mode: S.mode, tags: s.tags, combo: s.bestN, style: s.total + s.chain, accuracy: null, troncons: S.troncons }; }, annonces = new Set();
  /** Un contrat rempli s'annonce tout de suite, une fois par course. */
  function guette() { if (S.phase !== 'run' || S.mode === 'multi' || S.mode === 'epreuve') return; for (const id of remplis(game.save.agent.contrats, enCours())) if (!annonces.has(id)) { annonces.add(id); ev.emit('contrat', { id, text: lu(game.save.agent.contrats.actifs.find(a => a.id === id)).text }); } }
  ev.on('combo', guette);
  /** Course abandonnée d'une touche : ce qui avance les contrats reste acquis, sinon relancer coûterait quelque chose. */
  function laisse() { const p = S.phase === 'paused' ? pausedPhase : S.phase; if (S.mode === 'multi' || S.mode === 'epreuve' || !S.mode || p !== 'run' || !style.S.n && !style.S.total && !S.troncons) return; const A = game.save.agent, avant = levelOf(A.xp), r = avance(A.contrats, enCours(), avant.n); A.xp += r.reduce((n, c) => n + (c.fait ? c.gain : 0), 0); storeSave(game.save); }
  function endRun() { px.fin(); post.state.rewind = 0; timers = []; choice = null; player.safe = true; clock.running = false; player.enabled = false; radio = []; post.state.danger = 0; }
  function showResult(d, delay) { const id = run; later(delay, () => { if (id !== run) return; hud.show(false); player.unlock(); player.lookEnabled = false; if (!actors.target || cam?.kind === 'kill') return ui.show('result', d); /* course perdue loin de la cible : on y va les yeux fermés */ ui.couvre(260).then(() => { if (id === run) { if (actors.target) cam = { kind: 'kill', t: 0, a: Math.random() * 6, p: actors.target.pos.clone() }; ui.show('result', d); } ui.decouvre(450); }); }); }
  function win(e) {
    const time = clock.t, r = rec.finish(time), ttb = S.timeToBeat, killed = S.ghostKills, rank = rankOf(time), last = S.mode === 'career' && S.loop === 3; endRun(); phase('won');
    const d = { won: true, reason: e.weapon ?? 'player', time, timeToBeat: ttb, delta: ttb == null ? null : time - ttb, rank, stability: S.stability, ghostKills: killed, accuracy: accuracy(), headshot, last, rec: r };
    if (S.mode === 'career') {
      const c = S.chapter, l = S.loop, A = game.save.chapters[c].loops, o = A[l]; d.best = o?.time ?? null; d.record = !!o && time < o.time; const R = ringTimes(r), tr = troncons(R, time); if (!S.finale) d.troncons = bilanTroncons(tr, o?.troncons); A[l] = mergeLoop(o, { time, rank, stability: S.stability, ghostKills: killed, rec: r, cercles: R, troncons: mieux(null, tr) }); d.ideal = ideal(A[l].troncons);
      const [uc, ul] = game.save.unlocked; if (c === uc && l === ul && !derniere(c, l)) game.save.unlocked = l < 3 ? [c, l + 1] : [c + 1, 0]; storeSave(game.save); if (l < 3) d.nextSpawn = CHAPTERS[c].loops[l + 1].spawn;
      if (S.finale) { startFilm(e, () => {}); ending(true); return account(d, e); }
    } else if (S.mode === 'daily') d.best = S.daily.best; else {
      endless.ghosts.push({ rec: r, label: `Tour ${S.loop + 1}`, key: 't' + S.loop }); if (endless.ghosts.length > MAX_GHOSTS) endless.ghosts.shift();
      const n = S.loop + 1, was = game.save.endless[S.era] ?? 0; if (n > was) { d.record = was > 0 && n > 1; game.save.endless[S.era] = n; storeSave(game.save); }
    }
    account(d, e); startFilm(e, () => showResult(d, 0));
  }
  function lose(reason) { const ttb = S.timeToBeat; endRun(); phase('lost'); showResult(account({ won: false, reason, time: clock.t, timeToBeat: ttb, delta: 0, best: S.mode === 'career' ? game.save.chapters[S.chapter].loops[S.loop]?.time ?? null : null, near: S.gap, stability: S.stability, ghostKills: S.ghostKills, accuracy: accuracy() }), 1000); }
  /** Traces abattues dans l'acte en cours : c'est lui seul qui décide de la troisième fin. */
  const tuees = () => game.save.chapters.reduce((n, C, i) => acteDe(i) === acteDe(S.chapter) ? n + C.loops.reduce((k, x) => k + (x?.ghostKills ?? 0), 0) : n, 0);
  function ending(shot) {
    const acte = acteDe(S.chapter), total = tuees() + (shot ? 0 : S.ghostKills), id = pickEnding({ shot, ghostKills: total, acte }), k = run; const done = S.phase === 'run'; if (done) { endRun(); phase('won'); }
    game.save[acte ? 'ending2' : 'ending'] = id; if (!game.save.fins.includes(id)) game.save.fins.push(id); if (S.chapter === game.save.unlocked[0] && !derniere(S.chapter, 3)) game.save.unlocked = [S.chapter + 1, 0]; storeSave(game.save); if (done) account({ won: true, time: clock.t, rank: null, delta: null, accuracy: accuracy() }); /* sans tir, la fin compte aussi : médaille et expérience */ if (acte && film2.active) return void film2.epilogue(id).then(ok => { if (k !== run) return; player.unlock(); ui.show('ending', { id, skip: ok }); }); later(shot ? 3000 : 900, () => { if (k !== run) return; hud.show(false); player.unlock(); ui.couvre(700).then(() => { if (k === run) { game.orbit(); ui.show('ending', { id }); } ui.decouvre(700); }); });
  }

  // ---------- événements ----------
  ev.on('hit', e => { if (e.part === 'head') headshot = true; hud.hitmarker(e.lethal ? 'kill' : e.actor?.kind === 'ghost' ? 'ghost' : e.part === 'head' ? 'head' : 'body'); });
  ev.on('playerHurt', ({ from }) => { if (!from) return; const x = from.x - player.pos.x, z = from.z - player.pos.z, s = Math.sin(player.yaw), c = Math.cos(player.yaw); hud.damageFrom(Math.atan2(x * c - z * s, -(x * s + z * c))); });
  ev.on('targetKilled', e => { if (S.phase !== 'run' || S.mode === 'multi') return; headshot = e.part === 'head'; if (e.by === 'player') win(e); });
  ev.on('ghostKilledTarget', () => { if (S.phase === 'run' && S.mode !== 'multi') lose('ghost'); });
  ev.on('ghostKilled', ({ ghost, by }) => {
    const g = S.ghosts.find(x => x.actor === ghost); if (!g || !g.alive) return; if (by === 'player') px.choc(ghost.pos.clone().setY(ghost.pos.y + 1)); if (S.phase === 'run') px.efface(g, by); g.alive = false; beat();
    if (by === 'player') { S.ghostKills++; if (S.mode === 'career' && S.phase === 'run' && abat(game.save, S.chapter, S.loop, S.ghostKills) && friseOuverte(game.save)) hud.toast('Autre voie ouverte sur la frise des fins', 5000); if (g.key) rec?.kill(g.key, clock.t, px.cause()); S.stability = Math.max(0, 1 - .8 * S.ghostKills / S.ghosts.length); hud.killfeed({ killer: 'Toi', victim: g.label }); post.pulse?.('glitch', .8, 500); if (S.mode === 'multi') multi.ghostKilled(g.id); }
  });
  ev.on('playerDead', ({ cause }) => { if (S.phase !== 'run') return; if (S.mode === 'multi') return multi.died(); if (S.mode === 'epreuve') return epreuves.mort(); const id = run, time = clock.t; timers = []; choice = null; clock.running = false; radio = []; post.state.danger = 0; phase('dead'); const d = account({ won: false, reason: cause, time }); later(650, () => { if (id !== run) return; hud.show(false); player.unlock(); ui.show('dead', d); }); });
  ev.on('pointerlost', () => game.pause());
  let perdu = false, averti = false; /* navigateur qui refuse d'enregistrer, ou mémoire pleine : on le dit une fois, au départ suivant */ ev.on('phase', e => { if (e.phase === 'run' && perdu && !averti) { averti = true; hud.toast('Ton navigateur refuse d’enregistrer : ta progression s’effacera en quittant', 7000); } });
  ev.on('finaleApproach', () => { for (const m of actors.list) if (m.kind === 'guard' || m.kind === 'drone' || m.kind === 'turret') m.freeze?.(9999); talk('approach'); });
  ev.on('finaleMirror', () => { const total = tuees() + S.ghostKills; talk(total ? 'unmask' : 'stable'); later(1500, () => { choice = { hold: 0 }; hud.objective('À toi de choisir', player.input?.tactile ? 'Tire, ou garde le doigt sur « Poser » pour poser ton arme.' : 'Tire, ou maintiens X (B à la manette) pour poser ton arme.'); }); });
  function talk(k) { radio = []; let t = 0; for (const l of finaleDe(S.chapter)[k]) { const ms = 1600 + l.text.length * 62; later(t, () => { say(l.who, l.text, ms); }); t += ms + 150; } }
  function say(who, text, ms) { hud.subtitle(who, text, ms); ev.emit('radio', { ms: ms ?? 1600 + text.length * 62, who }); }
  const keys = new Set(); addEventListener('keydown', e => { keys.add(e.code); if (S.mode !== 'multi' && !e.repeat) { const over = ['won', 'lost', 'dead'].includes(S.phase), free = !ui.current || ['result', 'dead'].includes(ui.current); if (free && !starting && (e.code === 'Backspace' && (over || ['run', 'countdown', 'intro'].includes(S.phase)) || over && !ui.current && !S.finale && /Enter$/.test(e.code))) { e.preventDefault(); e.stopPropagation(); if (S.mode === 'endless' && S.phase === 'won' && e.code !== 'Backspace') game.next(); else game.retry(); } else if (e.code === 'Space' && !ui.current && presse) game.presse(); else if (film && cam?.t > .45 && /^(Space|Escape|KeyE)$/.test(e.code)) { e.preventDefault(); endFilm(); } } if (e.code === 'KeyP' && !e.repeat && !ui.current) game.pause(); }); addEventListener('mousedown', () => { if (film && cam?.t > .45) endFilm(); if (S.phase === 'intro') game.presse(); }); addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && S.phase === 'intro') game.presse(); }, true); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); if (S.mode !== 'multi') game.pause(); });
  const padB = () => { try { for (const p of navigator.getGamepads?.() ?? []) if (p?.buttons[1]?.pressed) return true; } catch { /* refusé */ } return false; };

  const multi = game.multi = createMulti(ctx, game, { ghostRow: id => S.ghosts.find(g => g.id === id), say, setCam: c => { cam = c; }, endRun, newRecorder: r => { rec = r; }, getRecorder: () => rec, bump: () => ++run });
  const epreuves = game.epreuves = createEpreuves(ctx, game, { vide, endRun, setCam: c => { cam = c; }, newRecorder: r => { rec = r; }, bump: () => ++run, run: () => run });

  Promise.resolve(player.viewmodel?.ready).then(habiller, () => {});

  // ---------- image par image ----------
  /** Le joueur a le choix : tirer, ou poser son arme. */ Object.defineProperty(game, 'choix', { get: () => !!choice }); game.ending = ending; game.frozen = () => S.phase === 'paused'; ev.on('phase', () => film2.pause(S.phase === 'paused'));
  /** Avant le joueur : minuteurs, chrono. */
  game.pre = () => { if (S.mode === 'multi') multi.pre(); if (S.phase === 'paused') return; for (let i = 0; i < timers.length; i++) if (timers[i].t <= clock.real) { const f = timers.splice(i--, 1)[0].f; f(); } };
  /** Après les personnages : enregistrement, radio, issue, caméra. */
  let ringAvant = 0, tAvant = 0;
  /** Tronçon qui vient de se finir : plus vite que jamais, on le dit. */
  function coupe(t) { if (splits.i === ringAvant) return; const i = splits.i - 1, d = t - tAvant, b = i === ringAvant ? bouts?.c[i] : null; ringAvant = splits.i; tAvant = t; if (b != null && d < b - .02) { S.troncons++; ev.emit('troncon', { gap: d - b, t: d }); guette(); } }
  ev.on('phase', e => { if (e.phase === 'run' && e.prev !== 'paused') { ringAvant = splits.i; tAvant = 0; } });
  game.post = () => {
    if (S.phase === 'run') {
      const t = clock.t; if (player.alive && clock.running) { rec?.sample(t, player); ctx.vehicles.note(t, rec); }
      while (radio.length && radio[0].at <= t) { const r = radio.shift(); say(r.who, r.text); }
      px.update(t);
      if (S.mode !== 'multi' && clock.running && !S.finale) { const g = front(), r = splits.step(t, player.pos.x, player.pos.z, g ? g.rings : S.ghosts.length ? null : own); if (r) { S.gap = { ...r, label: g?.label ?? 'ton record' }; ev.emit('split', S.gap); } coupe(t); }
      if (clock.running && S.mode !== 'multi') { const r = mission.update(clock.dt); if (r) lose(r); }
      for (const g of S.ghosts) if (g.alive) g.dist = g.actor.pos.distanceTo(player.pos);
      const left = S.timeToBeat == null || S.mode === 'multi' ? 99 : S.timeToBeat - t; post.state.danger = Math.max(0, Math.min(1, 1 - left / 8));
      if (S.mode !== 'multi' && S.mode !== 'epreuve' && !S.finale && t > LIMIT && clock.running) lose('temps');
      for (const l of ctx.level.lore) if (!l.off && tmp.fromArray(l.pos).distanceTo(player.pos) < 1.9) { l.off = true; if (!game.save.seen.includes(l.id)) game.save.seen.push(l.id); storeSave(game.save); ev.emit('pickup', { id: l.id }); }
      if (S.finale && S.era === 'tempete' && clock.running && player.alive && film2.approche(player, !(tuees() + S.ghostKills))) { clock.running = false; radio = []; hud.show(false); hud.subtitle(null, ''); for (const m of actors.list) m.freeze?.(9999); }
      film2.arrivee.update(clock.dt); secrets.update(); if (choice) { choice.hold = player.body.grounded && (keys.has('KeyX') || padB() || player.input?.touche?.('poser')) ? choice.hold + clock.realDt : 0; if (choice.hold > 1) { choice = null; ending(false); } }
    }
    if (S.phase === 'countdown' && !cam) mission.attente();
    sillage.update(); style.update(clock.dt); if (S.mode === 'multi') multi.post(); else if (S.mode === 'epreuve') epreuves.update(clock.dt); cameraUpdate(clock.realDt);
  };
  return game;
}
