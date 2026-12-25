// Un robot court chaque trajet avec le vrai joueur et la vraie physique : TRAJETS=/tmp/tr.json node dev/level/verify.mjs nuit && node dev/jeu/robot.mjs /tmp/tr.json nuit
import { build } from 'esbuild'; import { mkdtempSync, readFileSync } from 'node:fs'; import { join } from 'node:path'; import { tmpdir } from 'node:os';
const [file, era, only] = process.argv.slice(2), TR = JSON.parse(readFileSync(file));
const stub = { name: 'stub', setup(b) { b.onLoad({ filter: /player\/viewmodel\.js$/ }, () => ({ contents: 'export function createViewmodel(){return {update(){},reset(){},fire(){},muzzleWorld(v){return v.set(0,0,0)},ejectWorld(){}}}' })); } };
const out = join(mkdtempSync(join(tmpdir(), 'robot-')), 't.mjs'); await build({ stdin: { contents: `export * from './src/player/player.js';export * from './src/player/physics.js';export * from './src/core/clock.js';export * from './src/core/emitter.js';export * from './src/world/layout.js';export { buildKit, collidersOf } from './src/level/index.js';export { terrainHeight } from './src/world/heightmap.js';export { checkRun } from './src/net/match.js';export { Recorder } from './src/game/recorder.js';export * as THREE from 'three'`, resolveDir: process.cwd() }, bundle: true, format: 'esm', platform: 'node', outfile: out, plugins: [stub], logLevel: 'error' });
globalThis.window = globalThis.document = { addEventListener() {}, removeEventListener() {}, body: {} }; try { globalThis.navigator ??= {}; } catch { /* */ }
const X = await import(out), T = X.THREE, n = 320, g = new T.PlaneGeometry(480, 480, n, n); g.rotateX(-Math.PI / 2); const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, X.terrainHeight(q.getX(i), q.getZ(i))); const land = new T.Mesh(g); land.userData.surface = 'grass';
const ctx = { events: new X.Emitter(), clock: new X.Clock(), settings: {}, camera: new T.PerspectiveCamera() }; ctx.physics = X.createPhysics(ctx); ctx.physics.build([land, ...X.collidersOf(X.buildKit(era), null)], []);
const p = ctx.player = X.createPlayer(ctx), keys = new Set(), hits = new Set(); p.input.held = a => keys.has(a); p.input.pressed = a => hits.delete(a);
for (const [id, S] of Object.entries(X.SPAWNS)) for (const m of ['marche', 'parkour']) {
  if (only && only !== id) continue; const P = TR[`${era}/${id}/${m}`]; if (!P?.length) { console.log(id, m, 'pas de trajet'); continue; }
  p.spawn({ pos: S.pos, yaw: S.yaw }); p.enabled = true; ctx.clock.t = 0; ctx.clock.running = true; let k = 0, stuck = 0, far = 0, bestD = 1e9, t = 0, falls = 0, careful = 0; const rec = new X.Recorder({ spawn: id, era }); const last = [];
  while (t < 110 && k < P.length && p.alive) {
    let look = k; for (let j = k; j < Math.min(P.length, k + 7); j++) if (Math.hypot(P[j][0] - p.pos.x, P[j][2] - p.pos.z) < (j === k ? .8 : .7) && Math.abs(P[j][1] - p.pos.y) < .75) { look = j + 1; } if (look !== k) { k = look; stuck = 0; } if (k >= P.length) break;
    const w = P[k], prev = P[k - 1], dx = w[0] - p.pos.x, dz = w[2] - p.pos.z, d = Math.hypot(dx, dz); p.yaw = Math.atan2(-dx, -dz); keys.clear(); keys.add('forward'); if (stuck < 1 && !careful) keys.add('sprint'); if (careful > 0) careful -= 1 / 60; if (d < 1 && Math.abs(w[1] - p.pos.y) > 1.6) keys.delete('sprint');
    const ground = !!(p.flags & 1); if (w[3] && ground && prev && Math.hypot(prev[0] - p.pos.x, prev[2] - p.pos.z) < 1.3) { hits.add('jump'); far = 0; } else if (!ground && (w[3] || stuck > .5) && p.vel.y < 1 && (w[1] > p.pos.y - .3 || d > 4) && !far) { hits.add('jump'); far = 1; } if (ground) { far = 0; if (stuck > .8 && Math.floor(stuck * 60) % 40 === 0) hits.add('jump'); }
    for (let s = 0; s < 1; s++) { ctx.clock.tick(1 / 60); ctx.physics.update(ctx.clock.t); p.update(ctx.clock.dt); } t += 1 / 60; stuck += 1 / 60; rec.sample(t, p);
    if (stuck > 2.6) { // perdu : reprend au point le plus proche
      let b = Math.max(0, k - 5 - falls * 2); careful = 4; last.push([p.pos.toArray().map(v => +v.toFixed(1)).join(' '), '->', w.join(' ')].join(' ')); k = b; stuck = 0; if (++falls > 12) break; }
  }
  const ok = k >= P.length; console.log((ok ? 'ok    ' : 'ÉCHEC ') + id.padEnd(11), m.padEnd(8), t.toFixed(1) + ' s', falls ? falls + ' accroc(s) ' + last.slice(0, 2).join(' ; ') : '', ok ? '' : p.alive ? '' : 'mort', '| contrôle serveur :', X.checkRun(rec.finish(t).data, t, id) || 'accepté');
}
