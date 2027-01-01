// TUER HIER : assemblage, boucle principale, choix de la qualité.
import './world/environment.js'; // greffe d'abord le brouillard en hauteur dans les matériaux
import * as THREE from 'three'; import { ecran } from './core/ecran.js';
import { Emitter } from './core/emitter.js'; import { Clock } from './core/clock.js';
import { createTextures } from './world/textures.js'; import { createEnvironment } from './world/environment.js';
import { createLevel } from './level/index.js'; import { createPhysics } from './player/physics.js'; import { createPlayer } from './player/player.js';
import { createActors } from './actors/index.js'; import { createVehicles } from './vehicles/index.js'; import { createVfx, createPost } from './vfx/index.js'; import { createAudio } from './audio/index.js';
import { createUI } from './ui/index.js'; import { createNet } from './net/index.js'; import { createGame } from './game/game.js'; import { loadSave, loadSettings, saveSettings } from './game/save.js';
import { LEVELS, cardPower, densite, pickQuality, verdict } from './vfx/fluide.js'; import { pack } from './game/recorder.js'; import { SPAWNS, siteDe, spawnsDe } from './world/layout.js';
import { CHAPTERS } from './story/story.js';
import { agrandir, avancer, brancherCarte, demarrer, installer, progres } from './core/ressources.js'; import { allure, souffle } from './core/souffle.js'; import { dailyOf, dayKey } from './game/daily.js';

const canvas = document.getElementById('vue'), ctx = { events: new Emitter(), clock: new Clock(), settings: loadSettings(), loader: new THREE.LoadingManager(), era: 'nuit' };
ctx.essai = location.hash === '#essai'; if (ctx.essai) window.TH = ctx; // accès de mise au point : qualité fixe, pas de régulation

async function boot() {
  ctx.scene = new THREE.Scene(); ctx.camera = new THREE.PerspectiveCamera(60, ecran.L / ecran.H, .06, 3000); ctx.camera.rotation.order = 'YXZ'; ctx.eraDepart = null; // le niveau attend l'époque choisie par la sauvegarde
  const ui = ctx.ui = createUI(ctx), F = ctx.essai ? null : derriere(ui); if (!F) ui.loading(.02, 'Ouverture des archives');
  allure.mode = () => { const p = ctx.game?.state?.phase; return F?.ouvert || ui.current === 'loading' ? 'vite' : ctx.essai || !p || p === 'menu' || p === 'won' || p === 'lost' || p === 'dead' ? 'doux' : 'pause'; };
  if (F) await new Promise(k => requestAnimationFrame(() => setTimeout(k, 0))); // le menu est à l'écran avant tout calcul
  const paquet = demarrer(siteDe(CHAPTERS[loadSave().unlocked[0]].era).id);
  try { ctx.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: ctx.essai }); }
  catch { F?.fermer(); ui.loading(0, 'Ton navigateur ne peut pas afficher la 3D (WebGL 2). Active l’accélération matérielle ou essaie Chrome ou Edge.'); return; }
  const r = ctx.renderer; r.shadowMap.enabled = true; r.debug.checkShaderErrors = ctx.essai; // la relecture des erreurs bloque la carte à chaque programme
  watchContext(); firstQuality(); brancherCarte(r);
  ctx.resize = () => { const w = Math.max(2, ecran.L), h = Math.max(2, ecran.H); r.setPixelRatio(densite(ctx.settings.resolution, ctx.settings.quality, w, h, devicePixelRatio || 1, r.capabilities.maxTextureSize, ecran.mobile)); r.setSize(w, h, false); ctx.camera.aspect = w / h; ctx.camera.updateProjectionMatrix(); ctx.post?.resize(w, h); };
  ctx.resize(); addEventListener('resize', ctx.resize);
  const step = async (p, t) => { if (F) F.dire(p, t); else ui.loading(p, t); await souffle(true); };
  ctx.textures = createTextures(ctx); ctx.net = createNet(ctx); const son = paquet.catch(() => {}).then(() => { ctx.audio ??= createAudio(ctx); }), wake = () => ctx.audio?.unlock(); addEventListener('pointerdown', wake); addEventListener('keydown', wake); // les sons passent après le décor
  await step(.08, 'On soulève les montagnes'); const gens = acteurs(ctx); ctx.env = await createEnvironment(ctx);
  await step(.3, 'On coule le béton'); ctx.level = await createLevel(ctx); ctx.physics = createPhysics(ctx); const era = CHAPTERS[loadSave().unlocked[0]].era; ctx.level.preparer(era);
  await step(.5, 'On réveille les gardes'); ctx.vfx = createVfx(ctx); ctx.actors = await gens;
  await step(.65, 'On charge la carabine'); ctx.player = createPlayer(ctx); ctx.player.enabled = false; ctx.post = createPost(ctx); ctx.vehicles = createVehicles(ctx); await son;
  const game = ctx.game = createGame(ctx); await Promise.all([ctx.player.viewmodel.ready, ctx.textures.ready()]);
  await step(.75, 'On règle les horloges'); await game.loadEra(era);
  await step(.88, 'On prépare les étincelles'); ctx.post.bind(); await ctx.actors.warmup(); ctx.post.bind(); await ctx.player.viewmodel.warmup(); await ctx.vfx.warmup?.(); await ctx.vehicles.warmup(); ctx.post.bind(); try { await r.compileAsync(ctx.scene, ctx.camera); } catch { /* au premier rendu */ }
  await step(.94, 'On répète la scène'); rehearse(); ctx.events.on('era', rehearse);
  game.orbit(); ctx.step(1 / 60); await step(1, 'Prêt'); fps(); installer();
  if (F) F.finir(game); else { globalThis.thAvant?.affiche.remove(); ui.show('title'); } document.documentElement.dataset.pret = '1'; measure(); ensuite();
  if (!ctx.essai) { let last = performance.now(); r.setAnimationLoop(t => { const dt = Math.min(.1, Math.max(0, (t - last) / 1000)); last = t; ctx.step(dt); }); }
}
const acteurs = ctx => { const p = createActors(ctx); p.catch(() => {}); return p; }; // les fichiers arrivent pendant qu'on construit le décor

/**
 * Le menu s'affiche tout de suite, devant une vue fixe du site ; le jeu se monte derrière. Une partie demandée trop tôt part dès que tout est prêt.
 * ctx.game est alors un remplaçant : il lit la sauvegarde, retient la demande, puis renvoie tout au vrai jeu.
 */
function derriere(ui) {
  const L = ui.loading, H = ui.hide, F = { ouvert: true }, sauve = loadSave(), vide = { mode: null, phase: 'menu', chapter: 0, loop: 0, loops: 4, ghosts: [], players: [] }; let vrai = null, p = 0, txt = '', voulu = null, ok; const pret = new Promise(r => { ok = r; }), aFaire = [];
  const note = document.createElement('div'); note.setAttribute('role', 'status'); Object.assign(note.style, { position: 'fixed', right: '28px', bottom: '24px', font: '400 14px/1.3 "Hier Texte", system-ui, sans-serif', color: '#e9e4da', opacity: '.72', pointerEvents: 'none', transition: 'opacity .6s' }); document.body.append(note);
  const demande = cle => (...a) => { if (vrai) return vrai[cle](...a); voulu = [cle, a]; note.hidden = true; ctx.eraVue = cle === 'startCareer' ? CHAPTERS[a[0]]?.era : cle === 'startEndless' ? a[0] : cle === 'startDaily' ? dailyOf(typeof a[0] === 'string' ? a[0] : dayKey()).era : cle === 'startEpreuve' ? 'zenith' : CHAPTERS[0].era; L.call(ui, p, txt || 'Ouverture des archives'); };
  const apres = (qui, cle) => async (...a) => { await pret; return qui()[cle](...a); };
  const multi = new Proxy({}, { get: (_, k) => vrai ? vrai.multi[k] : apres(() => vrai.multi, k) }), DEMANDES = new Set(['startCareer', 'startEndless', 'startDaily', 'firstRun', 'startEpreuve']);
  ctx.game = new Proxy({}, { get(_, k) {
    if (vrai) return vrai[k]; if (k === 'save') return sauve; if (k === 'state') return vide; if (k === 'multi') return multi; if (DEMANDES.has(k)) return demande(k);
    if (k === 'applySettings') return patch => { Object.assign(ctx.settings, patch); if (patch.quality) { ctx.settings.autoQuality = true; ctx.settings.qualityFrom = 'choix'; } saveSettings(ctx.settings); ctx.events.emit('settings', { settings: ctx.settings }); ctx.resize?.(); };
    if (k === 'resetSave') return () => aFaire.push(g => g.resetSave()); return undefined;
  }, set(_, k, v) { if (vrai) vrai[k] = v; return true; } });
  ui.loading = () => {}; ui.hide = () => {}; F.dire = (q, t) => { p = q; txt = t; if (voulu) L.call(ui, q, t); else peindre(); };
  const peindre = () => { if (F.ouvert && !voulu) { const q = Math.max(p, .5 * progres.recu / (progres.total || 1)); note.textContent = `Le site se reconstruit : ${Math.round(q * 100)} %`; } }, tic = setInterval(peindre, 200);
  F.fermer = () => { F.ouvert = false; clearInterval(tic); note.style.opacity = 0; setTimeout(() => note.remove(), 700); ui.loading = L; ui.hide = H; const im = globalThis.thAvant?.affiche; if (im) { im.style.opacity = 0; setTimeout(() => im.remove(), 1000); } };
  F.finir = game => { F.fermer(); vrai = game; for (const f of aFaire) f(game); ok(); if (voulu) game[voulu[0]](...voulu[1]); };
  ctx.secours = () => { if (F.ouvert) F.fermer(); }; ui.show('title'); return F;
}

/** Une fois le menu là : images en pleine taille, puis époques probables. Tout s'arrête pendant une course. */
const calme = async () => { while (allure.mode() === 'pause') await new Promise(r => setTimeout(r, 250)); await souffle(true); };
async function ensuite() {
  const grand = async () => { const q = ctx.settings.quality; if (q !== 'low' && !(ecran.mobile && q === 'medium')) { await ctx.env.couches.agrandir(1024, calme).catch(e => console.warn('sol en pleine taille indisponible', e.message)); await agrandir(q, calme); } };
  if (ctx.essai) return ctx.pleineTaille = grand; ctx.events.on('settings', () => { grand(); }); ctx.events.on('era', () => { grand(); }); /* un site nouveau amène ses images */ await grand(); const g = ctx.game;
  await calme(); ctx.vehicles.modeles.toutLire().catch(() => {}); ctx.level.preparer(dailyOf(dayKey()).era).catch(() => {});
  const suivante = () => { const { mode, chapter: c, loop: l } = g.state; if (mode === 'career' && l >= 2 && c < CHAPTERS.length - 1) { const e = CHAPTERS[c + 1].era; avancer(siteDe(e).id).catch(() => {}); ctx.actors.tenues(siteDe(e).id); ctx.level.preparer(e).catch(() => {}); } }; ctx.events.on('phase', suivante);
}

/** Met en scène un personnage de chaque sorte, dessine tout une fois sous l'écran de chargement, puis range. */
function rehearse() {
  const { actors, camera, post, scene } = ctx, sp = spawnsDe(ctx.era)[0] ?? 'quai', at = SPAWNS[sp].pos, data = pack(Int16Array.from([...at.map(v => v * 60), 0, 0, 1, ...at.map(v => v * 60), 0, 0, 1])), last = CHAPTERS.some(c => c.era === ctx.era && c.loops.some(l => l.finale));
  ctx.physics.update(0); actors.reset(); actors.spawnTarget(ctx.era); if (last) actors.setFinale(true);
  actors.spawnGuards(['garde', 'drone', 'tourelle'].map(type => ({ type, route: [at], yaw: 0 }))); actors.addGhost({ v: 1, name: '', spawn: sp, era: ctx.era, time: 9, data }); actors.addRemote('répétition', {});
  camera.updateMatrixWorld(); actors.update(1 / 60); ctx.player.viewmodel.reset?.(); const n = post.rehearse(actors.target.object3D); actors.setFinale(false); actors.reset(); scene.updateMatrixWorld(); return n;
}

// ---------- qualité ----------
let mine = false;
/** Change la qualité hors course. from : 'carte' | 'mesure' | '' (garde l'origine). */
function setQuality(q, from) {
  const s = ctx.settings; if (from) s.qualityFrom = from; if (s.quality !== q) { s.quality = q; if (ctx.post) { mine = true; ctx.events.emit('settings', { settings: s }); mine = false; ctx.resize(); ctx.post.rehearse(); } } saveSettings(s);
}
/** Premier lancement : qualité d'après la carte graphique et la taille de la fenêtre. */
function firstQuality() {
  const gl = ctx.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); ctx.card = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
  ctx.sansCarte = !ctx.essai && cardPower(ctx.card) === 0; if (ctx.sansCarte && ctx.ui.current === 'title') ctx.ui.show('title'); // le processeur dessine (pilote en panne, accélération coupée) : le menu le dit
  if (ctx.essai || ctx.settings.qualityFrom) return; const d = Math.min(devicePixelRatio || 1, 1.5); setQuality(ecran.mobile ? 'low' /* téléphone : image basse, textures légères, sinon la mémoire manque */ : pickQuality(ctx.card, ecran.L * ecran.H * d * d, navigator.hardwareConcurrency), 'carte');
}
/** Écran titre du premier lancement : on mesure pour de vrai et on corrige, deux fois au plus. */
async function measure() {
  const S = ctx.settings, P = ctx.post; if (ctx.essai || S.qualityFrom !== 'carte' || !S.autoQuality) return; const title = () => ctx.ui.current === 'title' && !ctx.game.state.mode && !document.hidden, wait = ms => new Promise(r => setTimeout(r, ms));
  P.measuring = true;
  try {
    for (let k = 0; k < 2; k++) {
      await wait(1200); if (!title()) return; const a = frames = []; await wait(1500); frames = null; if (!title() || S.qualityFrom !== 'carte') return; if (a.length < 8) { setQuality('low'); break; } // moins de 6 images par seconde
      a.sort((x, y) => x - y); const v = verdict(a[a.length >> 1], P.perf.gpu, S.quality), i = LEVELS.indexOf(S.quality), j = Math.max(0, Math.min(ecran.mobile ? 1 : 3, i + v)); if (j === i) break; setQuality(LEVELS[j]); if (v > 0) break;
    }
    S.qualityFrom = 'mesure'; saveSettings(S);
  } finally { frames = null; P.measuring = false; P.hold(1); }
}
let frames = null;
/** Une course trop lourde malgré tous les paliers : un cran de qualité en moins, mais seulement une fois revenu à un écran. */
function betweenRuns() {
  const S = ctx.settings, u = ctx.ui.current; if (!S.autoQuality || ctx.essai || !ctx.post.perf.lower || !['result', 'dead', 'briefing', 'title', 'podium', 'lobby'].includes(u)) return;
  setQuality(LEVELS[Math.max(0, LEVELS.indexOf(S.quality) - 1)]);
}
ctx.events.on('settings', () => { if (!mine && ctx.post && ctx.settings.quality !== lastQ) { ctx.settings.qualityFrom = 'choix'; saveSettings(ctx.settings); ctx.post.hold(2); } lastQ = ctx.settings.quality; box?.show(); });
let lastQ = ctx.settings.quality;

// ---------- compteur d'images (F3, réglage showFps) ----------
let box = null;
function fps() {
  const el = document.createElement('div'); el.setAttribute('aria-hidden', 'true'); Object.assign(el.style, { position: 'fixed', left: '10px', top: '8px', zIndex: '60', font: '600 13px/1.3 ui-monospace, Consolas, monospace', color: '#e9e4da', background: 'rgba(8,10,12,.62)', padding: '3px 7px', pointerEvents: 'none', whiteSpace: 'pre' }); document.body.append(el);
  let n = 0, t = 0, worst = 0, last = 0; const names = { low: 'Basse', medium: 'Moyenne', high: 'Haute', ultra: 'Ultra' };
  box = { show() { el.hidden = !ctx.settings.showFps; }, frame() { if (el.hidden) return; const now = performance.now(), dt = Math.min(2, (now - last) / 1000); last = now; n++; t += dt; if (dt > worst) worst = dt; if (t < .5) return; const p = ctx.post.perf, i = ctx.post.info; el.textContent = `${Math.round(n / t)} i/s  pire ${(worst * 1000).toFixed(0)} ms${p.gpu ? `  carte ${p.gpu.toFixed(1)} ms` : ''}\n${names[i.quality]}  ${i.width}×${i.height}${p.step ? `  allégé ${p.step}/${p.steps - 1}` : ''}`; n = t = worst = 0; } };
  box.show(); addEventListener('keydown', e => { if (e.code !== 'F3' || e.repeat) return; e.preventDefault(); ctx.settings.showFps = !ctx.settings.showFps; saveSettings(ctx.settings); box.show(); });
}

// ---------- perte de la carte graphique (pilote redémarré, veille) ----------
let lost = false;
function watchContext() {
  const K = 'tuer-hier.reprise', say = t => ctx.ui.loading(0, t); let timer = 0;
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); lost = true; ctx.game?.pause(); document.exitPointerLock?.(); say('La carte graphique s’est arrêtée. Le jeu reprend tout seul dans un instant.');
    timer = setTimeout(() => say('La carte graphique ne répond plus. Recharge la page (F5) : ta carrière est enregistrée.'), 8000);
  });
  canvas.addEventListener('webglcontextrestored', () => { // le décor cuit au chargement (reflets, forêt, ciel) est perdu avec la carte : on repart d'une page neuve
    clearTimeout(timer); let t = 0; try { t = +localStorage.getItem(K) || 0; localStorage.setItem(K, String(Date.now())); } catch { /* refusé */ }
    if (Date.now() - t < 180000) { const i = LEVELS.indexOf(ctx.settings.quality); ctx.settings.quality = LEVELS[Math.max(0, i - 1)]; ctx.settings.qualityFrom = 'mesure'; saveSettings(ctx.settings); if (Date.now() - t < 20000) return say('La carte graphique s’arrête sans cesse. Ferme les autres fenêtres, puis recharge la page (F5).'); } // deux arrêts rapprochés : trop lourd pour elle
    location.reload();
  });
}

/** Une image. render=false : simulation seule (essais). */
ctx.step = (dt, render = true) => {
  if (lost || document.hidden && ctx.game.state.mode !== 'multi') return; box?.frame(); if (frames && frames.length < 600) frames.push(dt * 1000); if (render) betweenRuns();
  const { clock, game } = ctx, frozen = game.frozen(); if (frozen) { clock.realDt = dt; clock.dt = 0; } else clock.tick(dt);
  const d = clock.dt; game.pre();
  ctx.env.update(d); ctx.level.update(d);
  if (!frozen) { ctx.physics.update(clock.t); ctx.vehicles.avant(d); ctx.player.update(d); game.post(); ctx.camera.updateMatrixWorld(); ctx.actors.update(d); ctx.vehicles.update(d); ctx.vfx.update(d); }
  ctx.audio.update(dt); ctx.ui.hud.update(dt); if (render) { ctx.post.render(dt); ctx.ui.mini?.apres(); }
};
boot().catch(e => { console.error(e); ctx.secours?.(); ctx.ui?.loading(0, 'Le jeu n’a pas pu démarrer : ' + (e?.message ?? e)); });
