import test from 'node:test'; import assert from 'node:assert/strict'; import { Vector3 } from 'three'; import { Animator } from './anim.js';
test('un garde loin et hors champ, animé tous les 0,12 s, garde un corps fini après avoir tiré et été touché', () => {
  for (const pas of [1 / 60, .066, .1, .12]) { const a = new Animator(), s = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0, ground: true, aim: true }; a.update(pas, s, () => 0); for (let i = 0; i < 6; i++) { a.fire(); a.update(pas, s, () => 0); } a.hit(new Vector3(0, 0, 1), 'body', 3, 1); for (let t = 0; t < 40; t += pas) a.update(pas, s, () => 0); assert.ok(a.p.every(v => Number.isFinite(v.x + v.y + v.z)), 'pas ' + pas); assert.ok(Math.abs(a.recoil) < .01, 'recul ' + a.recoil); }
});
