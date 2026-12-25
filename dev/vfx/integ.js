// Vérification dans le vrai décor : environnement + niveau + effets.
import * as THREE from 'three';
import { Clock } from '../../src/core/clock.js'; import { Emitter } from '../../src/core/emitter.js';
import { createTextures } from '../../src/world/textures.js'; import { createEnvironment } from '../../src/world/environment.js'; import { createLevel } from '../../src/level/index.js';
import { createPlayer } from '../../src/player/player.js'; import { createPhysics } from '../../src/player/physics.js'; import { createVfx, createPost } from '../../src/vfx/index.js';
const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true }); renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true; document.body.append(renderer.domElement);
const ctx = { renderer, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(75, innerWidth / innerHeight, .08, 3000), loader: new THREE.LoadingManager(), events: new Emitter(), clock: new Clock(), era: 'nuit', settings: { quality: 'high', flashes: true, motionBlur: false, autoQuality: false } };
const look = (x, y, z, a, b, c) => { ctx.camera.position.set(x, y, z); ctx.camera.lookAt(a, b, c); ctx.camera.updateMatrixWorld(); };
let cur; const era = async id => { if (cur === id) return; cur = ctx.era = id; await ctx.env.setEra(id); await ctx.level.setEra(id); ctx.events.emit('era', { id }); for (let i = 0; i < 5; i++) { ctx.env.update(1 / 60); ctx.level.update(1 / 60); } };
window.ready = (async () => { ctx.textures = createTextures(ctx); ctx.env = await createEnvironment(ctx); ctx.level = await createLevel(ctx); ctx.physics = createPhysics(ctx); ctx.vfx = createVfx(ctx); ctx.post = createPost(ctx); await era('nuit'); ctx.physics.build([...ctx.env.colliders, ...ctx.level.colliders], ctx.level.movers); await new Promise(r => setTimeout(r, 1500)); })();
const step = n => { for (let i = 0; i < n; i++) { ctx.clock.tick(1 / 60); ctx.env.update(ctx.clock.dt); ctx.vfx.update(ctx.clock.dt); } };
window.shot = async n => {
  const [e, what, q] = n.split('_'); if (q) { ctx.settings.quality = q; ctx.post.setQuality(q); } await era(e); ctx.vfx.clear(); ctx.post.clear(); if (ctx.player) ctx.player.viewmodel.visible = what === 'tir'; look(4, 21.7, 44, 0, 27, 0);
  if (what === 'boum') { ctx.vfx.explosion(new THREE.Vector3(2, 20.5, 30), 5); step(3); ctx.post.render(1 / 60); step(38); }
  if (what === 'cible') { look(3, 27.6, 24, 0, 27, 18); ctx.vfx.targetDeath({ pos: new THREE.Vector3(0, 26, 18) }); for (let i = 0; i < 62; i++) { step(1); if (i % 12 === 0) ctx.post.render(.2); } }
  if (what === 'tir') { try { if (!ctx.player) { ctx.player = createPlayer(ctx); await ctx.player.viewmodel?.ready; } const p = ctx.player; p.spawn({ pos: [6, 26.1, 21], yaw: .3 }); p.enabled = true; for (let i = 0; i < 40; i++) { step(1); p.update(1 / 60); } const m = new THREE.Vector3(); p.viewmodel.muzzleWorld(m); const d = new THREE.Vector3(0, 0, -1).applyQuaternion(ctx.camera.quaternion), h = ctx.physics.raycast(ctx.camera.position, d, 160); ctx.vfx.muzzle(m, d, 'carabine'); if (h) { ctx.vfx.tracer(m, h.point.clone(), 'carabine'); ctx.vfx.impact(h.point, h.normal, h.surface, { dir: d, power: 1 }); } p.update(1 / 60); step(1); } catch (e) { console.log('tir', e.stack); } }
  if (what === 'mur') { look(-3, 28, 17, 0, 28, 0); const o = ctx.camera.position, d = new THREE.Vector3(0, 28, 0).sub(o).normalize(), h = ctx.physics.raycast(o, d, 90); if (h) { ctx.vfx.impact(h.point, h.normal, h.surface, { power: 2, dir: d }); step(9); } }
  step(1); ctx.post.render(1 / 60); return { calls: renderer.info.render.calls, tri: renderer.info.render.triangles, ...ctx.post.info };
};
