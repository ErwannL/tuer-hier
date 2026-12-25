// TUER HIER : assemblage et boucle principale.
import './world/environment.js'; // greffe d'abord le brouillard en hauteur dans les matériaux
import * as THREE from 'three';
import { Emitter } from './core/emitter.js'; import { Clock } from './core/clock.js';
import { createTextures } from './world/textures.js'; import { createEnvironment } from './world/environment.js';
import { createLevel } from './level/index.js'; import { createPhysics } from './player/physics.js'; import { createPlayer } from './player/player.js';
import { createActors } from './actors/index.js'; import { createVfx, createPost } from './vfx/index.js'; import { createAudio } from './audio/index.js';
import { createUI } from './ui/index.js'; import { touch } from './ui/screens.js'; import { createNet } from './net/index.js'; import { createGame } from './game/game.js'; import { loadSettings } from './game/save.js';
import { CHAPTERS } from './story/story.js';

const canvas = document.getElementById('vue'), ctx = { events: new Emitter(), clock: new Clock(), settings: loadSettings(), loader: new THREE.LoadingManager(), era: 'nuit' };
if (location.hash === '#essai') window.TH = ctx; // accès de mise au point

async function boot() {
  ctx.scene = new THREE.Scene(); ctx.camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, .06, 3000); ctx.camera.rotation.order = 'YXZ';
  const ui = ctx.ui = createUI(ctx);
  if (touch()) await new Promise(then => ui.show('porte', { then }));
  ui.loading(.02, 'Ouverture des archives');
  try { ctx.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: location.hash === '#essai' }); }
  catch { ui.show('panne', { titre: 'Ton navigateur ne peut pas afficher la 3D.', texte: 'Il manque WebGL 2. Active l’accélération matérielle dans ses réglages, mets-le à jour, ou essaie Chrome, Edge ou Firefox.' }); return; }
  // Dessin fait par le processeur (pilote en panne, accélération coupée) : 1 image par seconde environ. Le menu le dit.
  const gl = ctx.renderer.getContext(), carte = gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER; ctx.sansCarte = /swiftshader|basic render|llvmpipe|software/i.test(gl.getParameter(carte));
  const r = ctx.renderer; canvas.addEventListener('webglcontextlost', () => {
    r.setAnimationLoop(null); ctx.game?.pause(); ctx.player?.unlock(); ui.hud.show(false); ui.show('panne', { titre: 'L’image s’est coupée.', texte: 'Ta carte graphique a lâché le jeu : mise en veille, mise à jour ou manque de mémoire. Recharge la page. Seule la boucle en cours est perdue. Si ça recommence, baisse la qualité dans les réglages.' });
  }); r.shadowMap.enabled = true;
  ctx.resize = () => { const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight); r.setPixelRatio(Math.min(devicePixelRatio || 1, { low: 1, medium: 1.25, high: 1.5, ultra: 2 }[ctx.settings.quality])); r.setSize(w, h, false); ctx.camera.aspect = w / h; ctx.camera.updateProjectionMatrix(); ctx.post?.resize(w, h); };
  ctx.resize(); addEventListener('resize', ctx.resize);
  // La barre avance à chaque fichier reçu, entre deux étapes.
  let de = 0, a = 0, n = 0, n0 = 0; const step = (p, t) => { de = p; a = [.3, .5, .65, .75, .88, 1].find(x => x > p) ?? 1; n0 = n; ui.loading(p, t); return new Promise(k => setTimeout(k, 20)); };
  ctx.loader.onProgress = (_, k, total) => { n = k; if (ui.current === 'loading') ui.loading(de + (a - de) * .95 * (n - n0) / Math.max(1, total - n0)); };
  ctx.textures = createTextures(ctx); ctx.audio = createAudio(ctx); const wake = () => ctx.audio.unlock(); addEventListener('pointerdown', wake); addEventListener('keydown', wake);
  addEventListener('touchend', e => { if (ui.current || !ctx.game) return; e.preventDefault(); ctx.game.pause(); }, { passive: false }); // pas de commandes tactiles : toucher l'écran en jeu ouvre la pause, seule sortie sans clavier
  await step(.08, 'On soulève les montagnes'); ctx.env = await createEnvironment(ctx);
  await step(.3, 'On coule le béton'); ctx.level = await createLevel(ctx); ctx.physics = createPhysics(ctx);
  await step(.5, 'On réveille les gardes'); ctx.vfx = createVfx(ctx); ctx.actors = await createActors(ctx);
  await step(.65, 'On charge la carabine'); ctx.player = createPlayer(ctx); ctx.player.enabled = false; ctx.post = createPost(ctx); ctx.net = createNet(ctx);
  const game = ctx.game = createGame(ctx); await Promise.all([ctx.player.viewmodel.ready, ctx.textures.ready()]);
  await step(.75, 'On règle les horloges'); await game.loadEra(CHAPTERS[game.save.unlocked[0]].era, .75, .88);
  await step(.88, 'On prépare les étincelles');
  // Compile dans une cible de rendu, comme en jeu : face à l'écran, three prépare d'autres programmes (sRGB) et recompile tout en pleine course.
  const cible = new THREE.WebGLRenderTarget(4, 4), bille = ctx.player.viewmodel.grenadeMesh(); r.setRenderTarget(cible); ctx.scene.add(bille);
  await ctx.actors.warmup(); await ctx.player.viewmodel.warmup(); await ctx.vfx.warmup?.(); for (const s of [ctx.scene, ctx.vfx.scene, ctx.vfx.front]) await r.compileAsync(s, ctx.camera);
  bille.removeFromParent(); r.setRenderTarget(null); cible.dispose();
  game.orbit(); ctx.step(1 / 60); await step(1, 'Prêt'); ctx.loader.onProgress = undefined; ui.show('title');
  if (location.hash !== '#essai') { let last = performance.now(); r.setAnimationLoop(t => { const dt = Math.min(.1, Math.max(0, (t - last) / 1000)); last = t; ctx.step(dt); }); }
}

/** Une image. render=false : simulation seule (essais). */
ctx.step = (dt, render = true) => {
  const { clock, game } = ctx, frozen = game.frozen(); if (frozen) { clock.realDt = dt; clock.dt = 0; } else clock.tick(dt);
  if (document.hidden && game.state.mode !== 'multi') return; const d = clock.dt; game.pre();
  ctx.env.update(d); ctx.level.update(d);
  if (!frozen) { ctx.physics.update(clock.t); ctx.player.update(d); game.post(); ctx.camera.updateMatrixWorld(); ctx.actors.update(d); ctx.vfx.update(d); }
  ctx.audio.update(dt); ctx.ui.hud.update(dt); if (render) ctx.post.render(dt);
};
boot().catch(e => {
  console.error(e); const f = e?.target?.src ?? /"([^"]+)"/.exec(e?.message)?.[1]; // image, ou fichier nommé par three.js
  ctx.ui?.show('panne', { titre: 'Le jeu n’a pas pu démarrer.', texte: 'Un fichier n’est sans doute pas arrivé jusqu’à toi. Vérifie ta connexion, puis recharge la page : ta progression est gardée.', detail: f ? 'Fichier manquant : ' + f.split('/').pop() : String(e?.message ?? e) });
});
