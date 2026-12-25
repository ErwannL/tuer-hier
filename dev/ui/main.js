// Banc d'essai de l'interface : photo factice en fond, jeu bouchonné. node tools/shot.mjs dev/ui/main.js shots/ui title,hud 1920 1080
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { Emitter } from '../../src/core/emitter.js';
import { createUI } from '../../src/ui/index.js';
import { CHAPTERS } from '../../src/story/story.js';
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/style.css'; const cv = document.createElement('canvas'); cv.id = 'vue'; const box = document.createElement('div'); box.id = 'ui'; document.head.append(css); document.body.append(cv, box);
try { localStorage.clear(); localStorage.setItem('tuer-hier.alerte', '1'); localStorage.setItem('tuer-hier.pseudo', 'Méline'); } catch { /* */ }
const R = new THREE.WebGLRenderer({ canvas: cv, preserveDrawingBuffer: true }); R.setSize(innerWidth, innerHeight, false); R.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(80, innerWidth / innerHeight, .1, 500); camera.position.set(0, 1.7, 0); camera.rotation.order = 'YXZ';
const bg = async (f, yaw, ex) => { const t = await new HDRLoader().loadAsync('/assets/hdr/' + f + '.hdr'); t.mapping = THREE.EquirectangularReflectionMapping; scene.background = t; R.toneMappingExposure = ex; camera.rotation.set(.02, yaw, 0); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); R.render(scene, camera); };
const G = (label, tm, alive = true, x = 0, z = -30) => ({ label, time: tm, alive, color: '#9fd8e6', dist: 40, kind: 'ghost', pos: { x, y: 0, z } });
const ghosts = [G('Boucle 1', 58.2, true, -9, -26), G('Boucle 2', 47.9, true, 7, -16), G('Boucle 3', 41.4, false, 0, 0)];
const loops = (n, t) => Array.from({ length: n }, (_, i) => ({ time: t - i * 6.13, rank: 'BASC'[i % 4], stability: 1 }));
const log = [], cmd = n => (...a) => { log.push([n, ...a]); };
const players = [{ id: 'a', me: true, host: true, name: 'Méline', color: '#e9e4da', ready: true, online: true, score: 34, time: null, alive: true }, { id: 'b', name: '<b>Karim</b>', color: '#c9b458', ready: true, online: true, score: 41, time: 38.52, alive: true }, { id: 'c', name: 'Joséphine-la-Brave', color: '#7fae8f', ready: false, online: true, score: 18, alive: false }];
const ctx = { renderer: R, scene, camera, events: new Emitter(), clock: { t: 36.84 }, settings: { quality: 'high', sens: 1, fov: 95, volMaster: .8, volSfx: 1, volMusic: .6, shake: .8, flashes: true, motionBlur: true, subtitles: true, keys: {} },
  player: { health: 72, weapon: 'carabine', weapons: { carabine: { ammo: 21, magSize: 30 }, pistolet: { ammo: 3, magSize: 12 }, rail: { ammo: 4, magSize: 4 }, lame: {} }, flags: 3, vel: { x: 5, y: 0, z: 5 }, focus: .6, dashes: 1.4, maxDashes: 2, grenades: 2 },
  actors: { list: ghosts, target: { alive: true, pos: { x: 6, y: 1, z: -48 } } },
  net: { players, isHost: true, code: 'BRUM', id: 'a', me: players[0], available: async () => ({ transport: 'ws' }), ranking: () => [...players].sort((a, b) => b.score - a.score) },
  game: { state: { mode: 'career', phase: 'run', chapter: 1, loop: 2, loops: 4, spawn: 'ravin', era: 'crepuscule', timeToBeat: 47.9, ghosts, ghostKills: 1, stability: .94, players, round: 2, rounds: 5 }, save: { chapters: [{ loops: loops(4, 71.4) }, { loops: loops(2, 60.2) }], unlocked: [1, 2], endless: { nuit: 7 }, seen: ['lore-1', 'lore-3'], ending: null } } };
for (const k of ['startCareer', 'startEndless', 'retry', 'next', 'quit', 'resume', 'resetSave']) ctx.game[k] = cmd(k);
ctx.game.multi = { create: async () => ({ ok: true }), join: async () => ({ ok: false, why: 'Aucun salon ne porte ce code.' }), ready: cmd('ready'), start: cmd('start'), leave: cmd('leave') };
ctx.game.applySettings = p => { Object.assign(ctx.settings, p); ctx.events.emit('settings', { settings: ctx.settings }); };
const ui = createUI(ctx), wait = ms => new Promise(r => setTimeout(r, ms)); Object.assign(window, { ui, ctx, log });
const reset = () => { ui.hide(); ui.hud.show(false); ctx.game.state.mode = 'career'; ctx.player.weapon = 'carabine'; ctx.player.health = 72; };
const hud = () => { ui.hud.show(true); ui.hud.update(1 / 60); };
const won = { won: true, reason: 'player', time: 41.27, timeToBeat: 47.9, delta: -6.63, rank: 'A', stability: .94, ghostKills: 1, accuracy: .43, headshot: true, nextSpawn: 'labyrinthe', last: false };
const S = {
  loading: () => ui.loading(.62, 'On remonte les murs du labyrinthe'), alerte: () => { localStorage.removeItem('tuer-hier.alerte'); ui.show('title'); localStorage.setItem('tuer-hier.alerte', '1'); },
  title: () => ui.show('title'), career: () => ui.show('career'), endless: () => ui.show('endless'), briefing: () => ui.show('briefing'), pause: () => ui.show('pause'), multi: () => ui.show('multi'), lobby: () => ui.show('lobby'), podium: () => ui.show('podium'), settings: () => ui.show('settings'), credits: () => ui.show('credits'),
  touches: async () => { ui.show('settings'); await wait(50); document.querySelectorAll('.reglages nav button')[4].click(); await wait(700); },
  lore: async () => { ui.show('career'); document.querySelector('.ouvert .lien').click(); },
  result: async () => { ui.show('result', won); await wait(1900); }, resultA: async () => { ui.show('result', won); await wait(450); }, perdu: async () => { ui.show('result', { ...won, won: false, reason: 'ghost', time: 47.9, delta: 0, rank: null, headshot: false }); await wait(1900); },
  premier: async () => { ui.show('result', { ...won, timeToBeat: null, delta: null, ghostKills: 0, rank: 'S', headshot: false }); await wait(1900); },
  dead: async () => { ui.show('dead', { reason: 'guard' }); await wait(500); }, ending: async () => { ui.show('ending', { id: 'stable', skip: true }); await wait(500); }, endingB: async () => { ui.show('ending', { id: 'poser' }); await wait(700); },
  cutscene: async () => { ui.cutscene('intro:c4'); await wait(600); }, cible: async () => { ui.cutscene('finale:unmask'); await wait(600); },
  hud: async () => { hud(); ctx.player.vel.x = 7; ui.hud.subtitle('Cible Zéro', 'Tu passes par le ravin. Moi aussi, je serais passé par le ravin.', 9e3); ui.hud.hitmarker('head'); ui.hud.damageFrom(-1.9); ui.hud.objective('Ravin', 'Tue Cible Zéro avant tes deux traces.'); ui.hud.killfeed({ killer: 'Toi', victim: 'Boucle 3' }); await wait(400); ui.hud.hitmarker('kill'); hud(); },
  hudmulti: async () => { ctx.game.state.mode = 'multi'; ctx.player.weapon = 'pistolet'; ctx.player.health = 24; ctx.actors.target.pos = { x: 60, y: 6, z: 20 }; ctx.clock.t = 42.6; hud(); ui.hud.killfeed('Karim a abattu le fantôme de Méline'); ui.hud.toast('Le premier est arrivé : 20 s pour finir'); await wait(300); hud(); },
  compte: async () => { ctx.events.emit('countdown', { n: 3 }); ctx.player.weapon = 'lame'; ctx.actors.target.pos = { x: 6, y: 1, z: -48 }; ctx.clock.t = 0; hud(); await wait(300); },
};
window.ready = Promise.all([bg('dusk', .5, .7), new Promise(r => { css.onload = r; })]).then(() => { ui.show('title'); return document.fonts.ready; });
window.shot = async n => { reset(); if (n === 'jour') { await bg('winter', 2, 1); n = 'hud'; } await S[n]?.(); await wait(/result|hud|compte|dead/.test(n) ? 50 : 900); await document.fonts.ready;
  const cut = []; for (const e of document.querySelectorAll('#ui *')) { if (!e.offsetParent || e.closest('svg,[aria-hidden]')) continue; const r = e.getBoundingClientRect(); if (r.width && e.textContent && (r.right > innerWidth + 2 || r.left < -2 || ((r.bottom > innerHeight + 2 || r.top < -2) && !e.closest('.defile,.corps-e')))) cut.push((e.className || e.tagName) + ':' + [r.left | 0, r.top | 0, r.right | 0, r.bottom | 0]); }
  return { hors: cut.slice(0, 6), foc: document.activeElement?.textContent?.slice(0, 20) }; };
