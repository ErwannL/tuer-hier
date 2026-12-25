// Essais de collision sous node : node dev/player/physics.test.mjs
import * as THREE from 'three'; import { createPhysics } from '../../src/player/physics.js';
const B = (x, y, z, sx, sy, sz, rx = 0, rz = 0, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
let bad = 0; const ok = (c, m, ...a) => { if (!c) bad++; console.log(c ? 'ok   ' : 'ÉCHEC', m, ...a); }; const f = x => +x.toFixed(3);
const FPS = [20, 30, 60, 144], G = 16;
/** Marche simple : vitesse horizontale imposée, gravité. */
function run(ph, b, fps, secs, vx, vz, { each, air } = {}) { const dt = 1 / fps; for (let t = 0, i = 0; t < secs - 1e-9; t += dt, i++) { ph.update(run.t = (run.t ?? 0) + dt); if (!b.grounded || air) b.vel.y -= G * dt; if (vx !== null) { b.vel.x = vx; b.vel.z = vz; if (b.grounded) b.vel.y = -(vx * b.normal.x + vz * b.normal.z) / b.normal.y; } ph.move(b, dt); each?.(b, i, dt); } }
const body = (ph, x, y, z) => { const b = ph.body(); b.pos.set(x, y, z); return b; };
for (const fps of FPS) {
  let ph = createPhysics().build([B(0, -.5, 0, 100, 1, 100), B(0, 5, -10, 40, 10, .3), B(10, 5, 0, .3, 10, 40)]);
  let b = body(ph, 0, .5, 0); run(ph, b, fps, 3, 0, -9.5); ok(Math.abs(b.pos.z + 9.47) < .02 && b.grounded && Math.abs(b.pos.y) < .01, `[${fps}] mur`, f(b.pos.z), f(b.pos.y));
  b = body(ph, 0, .1, 0); run(ph, b, fps, 4, 7, -7); ok(b.pos.z > -9.5 && b.pos.x < 9.5 && b.pos.x > 9.3 && b.pos.z < -9.3, `[${fps}] coin`, f(b.pos.x), f(b.pos.z));
  b = body(ph, 0, 1, 0); b.vel.set(0, 0, -200); { let min = 0; for (let i = 0; i < 20; i++) { b.vel.z = -200; ph.move(b, 1 / fps); min = Math.min(min, b.pos.z); } ok(min > -9.6, `[${fps}] 200 m/s contre 30 cm`, f(min)); }
  // chute à 60 m/s sur une dalle de 20 cm
  ph = createPhysics().build([B(0, -.1, 0, 20, .2, 20)]); b = body(ph, .3, 40, .3); b.vel.y = -60; run(ph, b, fps, 1.5, null); ok(Math.abs(b.pos.y) < .01 && b.grounded, `[${fps}] chute 60 m/s`, f(b.pos.y));
  // rampe 30°, vitesse horizontale conservée, puis immobile sans glisser, puis descente collée
  const a = Math.PI / 6; ph = createPhysics().build([B(0, -.5, 0, 100, 1, 100), B(0, 0, -20, 6, .5, 24, a)]);
  b = body(ph, 0, 0, 0); let max = 0; run(ph, b, fps, 2.6, 0, -9.5, { each: b => max = Math.max(max, b.pos.y) }); ok(max > 2.9 && max < 3.2, `[${fps}] rampe montée`, f(max));
  b = body(ph, 0, 6, -22); run(ph, b, fps, 1, null); b.vel.set(0, 0, 0); const z0 = b.pos.z, y0 = b.pos.y; run(ph, b, fps, 2, 0, 0); ok(Math.abs(b.pos.z - z0) < .01 && Math.abs(b.pos.y - y0) < .01, `[${fps}] tient en pente`, f(b.pos.z - z0));
  let air = 0; run(ph, b, fps, 1, 0, 9.5, { each: b => { if (!b.grounded) air++; } }); ok(air === 0, `[${fps}] descente collée`, air);
  // escalier de 0,4 m ; marche de 0,5 refusée
  const st = [B(0, -.5, 0, 60, 1, 60)]; for (let i = 0; i < 8; i++) st.push(B(0, .2 + i * .2, -4 - i * .8 - 5, 4, .4 + i * .4, 10)); // marches de 0,4, giron 0,8
  ph = createPhysics().build(st); b = body(ph, 0, 0, 0); let minV = 99; run(ph, b, fps, .45 + 8 * .8 / 6 + .3, 0, -6, { each: (b, i, dt) => { minV = Math.min(minV, i > 3 ? 1 : 9); } }); ok(Math.abs(b.pos.y - 3.2) < .02 && b.grounded, `[${fps}] escalier 0,4`, f(b.pos.y), f(b.pos.z));
  air = 0; run(ph, b, fps, 1.5, 0, 6, { each: b => { if (!b.grounded) air++; } }); ok(b.pos.y < .02 && air === 0, `[${fps}] escalier descendu`, f(b.pos.y), air);
  ph = createPhysics().build([B(0, -.5, 0, 60, 1, 60), B(0, .25, -5, 4, .5, 4)]); b = body(ph, 0, 0, 0); run(ph, b, fps, 2, 0, -6); ok(b.pos.y < .01 && b.pos.z > -2.7, `[${fps}] marche de 0,5 refusée`, f(b.pos.y), f(b.pos.z));
  // pente raide 60° : non gravie
  ph = createPhysics().build([B(0, -.5, 0, 60, 1, 60), B(0, 0, -8, 6, 4, 14, Math.PI / 3)]); b = body(ph, 0, 0, 2); max = 0; run(ph, b, fps, 2, 0, -9.5, { each: b => max = Math.max(max, b.pos.y) }); ok(max < .5, `[${fps}] pente 60° refusée`, f(max));
  // plafond
  ph = createPhysics().build([B(0, -.5, 0, 60, 1, 60), B(0, 2.6, 0, 10, .2, 10)]); b = body(ph, 0, 0, 0); b.vel.y = 12; b.noSnap = 1; max = 0; { for (let i = 0; i < fps; i++) { b.noSnap -= 1 / fps * 4; b.vel.y -= G / fps; ph.move(b, 1 / fps); max = Math.max(max, b.pos.y); } } ok(max < .71 && b.grounded && b.pos.y < .01, `[${fps}] plafond`, f(max), f(b.pos.y));
  // plateformes : horizontale, verticale, tournante ; portage sans décrochage
  for (const [nom, at] of [['va-et-vient', (t, p, q) => { p.set(Math.sin(t * 1.2) * 6, 3, 0); q.identity(); }], ['ascenseur', (t, p, q) => { p.set(0, 5 + Math.sin(t * 1.5) * 4, 0); q.identity(); }], ['tournante', (t, p, q) => { p.set(0, 3, 0); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t * .8); }]]) {
    const mv = { mesh: null, size: [4, .4, 4], surface: 'metal', at }; run.t = 0; ph = createPhysics().build([B(0, -10, 0, 60, 1, 60)], [mv]); const p = new THREE.Vector3(), q = new THREE.Quaternion(); at(0, p, q);
    b = body(ph, p.x + 1.2, p.y + .2, 0); b.grounded = true; b.mover = ph.movers[0]; air = 0; const rel = new THREE.Vector3(); run(ph, b, fps, 6, 0, 0, { each: (b, i) => { if (i > 5 && !b.grounded) air++; } }); at(run.t, p, q); rel.copy(b.pos).sub(p).applyQuaternion(q.invert());
    ok(air === 0 && Math.abs(rel.x - 1.2) < .08 && Math.abs(rel.z) < .08 && Math.abs(rel.y - .2) < .02, `[${fps}] mover ${nom}`, air, f(rel.x), f(rel.y), f(rel.z));
  }
  // mover qui pousse latéralement
  { const mv = { size: [1, 3, 4], surface: 'metal', at: (t, p, q) => { p.set(-6 + t * 4, 1.5, 0); q.identity(); } }; run.t = 0; ph = createPhysics().build([B(0, -.5, 0, 60, 1, 60)], [mv]); b = body(ph, 0, 0, 0); run(ph, b, fps, 3, 0, 0); ok(b.pos.x > 6.8 && b.pos.y < .02, `[${fps}] mover pousseur`, f(b.pos.x)); }
}
// Marche aléatoire à haute vitesse dans une salle encombrée : ne jamais en sortir.
{ const wl = [B(0, -.1, 0, 30, .2, 30), B(0, 8.1, 0, 30, .2, 30), B(15, 4, 0, .1, 8, 30), B(-15, 4, 0, .1, 8, 30), B(0, 4, 15, 30, 8, .1), B(0, 4, -15, 30, 8, .1)]; let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 60; i++) wl.push(B(R() * 26 - 13, R() * 7, R() * 26 - 13, .2 + R() * 4, .2 + R() * 3, .2 + R() * 4, R() * 3, R() * 3, R() * 3));
  const ph = createPhysics().build(wl); let lastP = [0,0,0], out = 0, stuck = 0, tot = 0; const t0 = performance.now(); for (let k = 0; k < 1500; k++) { const b = body(ph, 0, 0, 0); do b.pos.set(R() * 26 - 13, R() * 6, R() * 26 - 13); while (!ph.fits(b.pos.x, b.pos.y, b.pos.z)); const fps = FPS[k % 4]; for (let i = 0; i < 400; i++) { if (i % 20 === 0) b.vel.set(R() * 120 - 60, R() * 60 - 30, R() * 120 - 60); b.vel.y -= G / fps; ph.move(b, 1 / fps); tot++; if (Math.abs(b.pos.x) > 15 || Math.abs(b.pos.z) > 15 || b.pos.y < -.05 || b.pos.y > 8) { out++; console.log("sortie",k,i,fps,b.pos.toArray().map(f),lastP.map(f),b.stepDy,b.grounded); break; } lastP=b.pos.toArray(); } if (!ph.fits(b.pos.x, b.pos.y, b.pos.z)) stuck++; }
  ok(out === 0, 'chaos : sorties', out, 'encore enfoncés', stuck, 'µs/appel', f((performance.now() - t0) / tot * 1000)); }
{ const ph = createPhysics().build([B(0, 0, -5, 4, 4, .2), B(0, -1, 0, 50, 1, 50)], [{ size: [2, 2, 2], surface: 'metal', at: (t, p, q) => { p.set(10, 1, 0); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4); } }]); const h = ph.raycast(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), 50); ok(Math.abs(h.distance - 4.9) < 1e-4 && h.normal.z > .99, 'rayon statique', h.distance); const g = ph.raycast(new THREE.Vector3(0, 1, .2), new THREE.Vector3(1, 0, 0), 50); ok(Math.abs(g.distance - (10 - Math.SQRT2 + .2)) < 1e-3, 'rayon mover', g.distance, g.normal.toArray().map(f)); ok(ph.ground(0, 0, 5) === -.5, 'ground', ph.ground(0, 0, 5)); ok(!ph.los(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, -9)) && ph.los(new THREE.Vector3(5, 1, 0), new THREE.Vector3(5, 1, -9)), 'los'); }
console.log(bad ? `${bad} ÉCHEC(S)` : 'TOUT PASSE'); process.exitCode = bad ? 1 : 0;
