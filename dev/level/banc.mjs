// Banc d'essai sans rendu : le niveau, le vrai terrain, les vrais rochers et troncs, les mobiles, la vraie physique, le vrai joueur.
// const b = await banc('nuit'); b.keys.add('forward'); b.hits.add('jump'); b.pas(); b.p.pos
import { roches, rochesDesert, bois, sapins, formeBloc } from './nature-ph.mjs';
import { build } from 'esbuild'; import { mkdtempSync } from 'node:fs'; import { join } from 'node:path'; import { tmpdir } from 'node:os';
const stub = { name: 'stub', setup(b) { b.onLoad({ filter: /player\/viewmodel\.js$/ }, () => ({ contents: 'export function createViewmodel(){return {update(){},reset(){},fire(){},muzzleWorld(v){return v.set(0,0,0)},ejectWorld(){}}}' })); } };
const SRC = `export * from './src/player/player.js';export * from './src/player/physics.js';export * from './src/core/clock.js';export * from './src/core/emitter.js';export * from './src/world/layout.js';export { buildKit, collidersOf } from './src/level/index.js';export { terrainHeight } from './src/world/heightmap.js';export { buildTerrain } from './src/world/terrain.js';export { buildRocks } from './src/world/rocks.js';export { buildForest } from './src/world/trees.js';export { ATELIERS, charger } from './src/sites/index.js';export { U } from './src/world/shared.js';export { checkRun } from './src/net/match.js';export { Recorder } from './src/game/recorder.js';export * as THREE from 'three'`;
export async function banc(era, o = {}) {
  const out = join(mkdtempSync(join(tmpdir(), 'banc-')), 't.mjs'); await build({ stdin: { contents: SRC, resolveDir: process.cwd() }, bundle: true, format: 'esm', platform: 'node', outfile: out, plugins: [stub], logLevel: 'error' });
  globalThis.window = globalThis.document = { addEventListener() {}, removeEventListener() {}, body: {} }; try { globalThis.navigator ??= {}; } catch { /* lecture seule */ }
  const X = await import(out), T = X.THREE, ctx = { events: new X.Emitter(), clock: new X.Clock(), settings: { quality: 'low' }, camera: new T.PerspectiveCamera() }, mat = new T.MeshBasicMaterial();
  const site = X.siteDe(era), inst = site.id === 'institut'; ctx.era = era; const terrain = inst ? X.buildTerrain(ctx, mat, new ArrayBuffer(512 * 512 * 2), X.U) : X.buildTerrain(ctx, mat, null, { uHeight: {}, uMask: {} }, X.ATELIERS[site.id].site), vide = { collider: null }, rocks = !inst ? vide : X.buildRocks(ctx, mat, terrain, roches, bois), forest = !inst ? vide : X.buildForest(ctx, terrain, new T.Texture(), { pbr: () => ({}) }, sapins, { far: false });
  const S = site.size / 2 - 2, wall = new T.BufferGeometry(); wall.setAttribute('position', new T.Float32BufferAttribute([-S, -20, -S, S, -20, -S, S, -20, S, -S, -20, S, -S, 160, -S, S, 160, -S, S, 160, S, -S, 160, S], 3)); wall.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]); const bord = new T.Mesh(wall); bord.name = 'col-bord'; bord.userData.surface = 'rock';
  await X.charger(site.id); const kit = X.buildKit(era), decor = o.decor === false ? [terrain.collider] : [terrain.collider, rocks.collider, forest.collider, bord].filter(Boolean);
  ctx.physics = X.createPhysics(ctx); ctx.physics.build([...decor, ...X.collidersOf(kit, null)], o.mobiles === false ? [] : kit.movers);
  const p = ctx.player = X.createPlayer(ctx), keys = new Set(), hits = new Set(); p.input.held = a => keys.has(a); p.input.pressed = a => hits.delete(a);
  return { X, T, ctx, kit, p, keys, hits, ph: ctx.physics,
    pose(pos, yaw = 0, t = 0) { keys.clear(); hits.clear(); p.spawn({ pos, yaw }); p.enabled = true; ctx.clock.t = t; ctx.clock.running = true; ctx.physics.update(t); },
    pas(dt = 1 / 60) { ctx.clock.tick(dt); ctx.physics.update(ctx.clock.t); p.update(ctx.clock.dt); } };
}
