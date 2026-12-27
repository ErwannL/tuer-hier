// Les objets de mission sont pleins : on bute dessus, les balles les touchent encore, et ils partent avec la mission.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { createPhysics } from '../../src/player/physics.js'; import { solide, PLEINS, Relais } from '../../src/game/missions/objets.js';
const sol = () => { const m = new THREE.Mesh(new THREE.BoxGeometry(80, 1, 80)); m.position.y = -.5; m.updateMatrixWorld(); return m; };
const monde = () => { const ctx = { scene: new THREE.Scene(), level: { materials: {} }, actors: { list: [] }, clock: { t: 0 } }; ctx.physics = createPhysics(ctx); ctx.physics.build([sol()]); return ctx; };
for (const nom of Object.keys(PLEINS)) test(`${nom} : on ne passe pas au travers`, () => {
  const { physics } = monde(), o = physics.movers.length, ote = solide({ physics }, nom, new THREE.Vector3(3, 0, 4), .7), [, , , x, , z] = PLEINS[nom].at(-1), c = Math.cos(.7), s = Math.sin(.7), X = 3 + c * x + s * z, Z = 4 - s * x + c * z;
  const va = () => { const b = physics.body(); b.pos.set(X - 5, .01, Z); for (let i = 0; i < 100; i++) { b.vel.set(6, b.vel.y - .2, 0); physics.update(i / 60); physics.move(b, 1 / 60); if (Math.abs(b.pos.x - X) < .2 && Math.abs(b.pos.z - Z) < .2) return true; } return false; };
  assert.equal(va(), false, 'traversé'); ote(); assert.equal(physics.movers.length, o); assert.equal(va(), true, 'reste un volume après la mission');
});
for (const forme of ['relais', 'citerne']) test(`${forme} : la balle touche avant le volume plein`, () => {
  const ctx = monde(), r = new Relais(ctx, [2, 0, -3], () => {}, forme, forme === 'citerne' ? { r: 1.05, h: 2.4, yaw: 1.3 } : {}), o = new THREE.Vector3(), d = new THREE.Vector3(), out = { point: new THREE.Vector3(), normal: new THREE.Vector3() }; let n = 0;
  for (let i = 0; i < 48; i++) for (const h of [.6, 1, 1.5]) { const a = i / 48 * Math.PI * 2; o.set(2 + Math.sin(a) * 12, 1.6, -3 + Math.cos(a) * 12); d.set(2, h, -3).sub(o).normalize(); const w = ctx.physics.raycast(o, d, 100); assert.ok(r.raycast(o, d, w ? w.distance : 100, out), `angle ${i}, hauteur ${h}`); assert.ok(out.normal.dot(d) < 0); n++; }
  for (const y of [.02, .93, 1.25]) assert.ok(ctx.physics.los(o.set(12, 1.6, 2), d.set(2, y, -3)), `on voit la machine à ${y} m`); assert.equal(ctx.physics.los(o.set(2, 1, 5), d.set(2, 1, -11)), false, 'elle cache ce qui est derrière');
  assert.equal(n, 144); r.body.dispose(); assert.equal(ctx.physics.movers.length, 0);
});
