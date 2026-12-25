// Effets du jeu. Tout est préalloué ; les trajectoires vivent dans les shaders.
import * as THREE from 'three';
import { createParticles, TILE, q } from './particles.js';
import { createSolids, rubbleGeometry, casingGeometry, createDecals } from './solids.js';
import { createShards, IMPLODE } from './shards.js';
import { createTracers, createRails, createSlashes, createDomes } from './beams.js';

const LEVELS = {
  low:    { smoke: 384,  glow: 1024, solids: 96,  decals: 96,  shards: 1200, ghost: 550,  target: 1000, lights: 2, k: .45, blend: false },
  medium: { smoke: 768,  glow: 2048, solids: 192, decals: 160, shards: 3000, ghost: 1300, target: 2200, lights: 3, k: .7,  blend: true },
  high:   { smoke: 1280, glow: 4096, solids: 320, decals: 256, shards: 6000, ghost: 2400, target: 4200, lights: 4, k: 1,   blend: true },
  ultra:  { smoke: 2048, glow: 6144, solids: 512, decals: 384, shards: 9000, ghost: 3600, target: 6500, lights: 4, k: 1.35, blend: true },
};
const ICE = [.35, .69, .79], BLOOD = [1, .24, .03];
const R = (a = 1, b = 0) => b + Math.random() * (a - b), S = a => (Math.random() * 2 - 1) * a;
const sunO = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), tx = new THREE.Vector3(), ty = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), XAX = new THREE.Vector3(1, 0, 0), DOWN = new THREE.Vector3(0, -1, 0), C = new THREE.Color();

export function createVfx(ctx) {
  const L = LEVELS[ctx.settings?.quality] || LEVELS.high; let K = L.k;
  const load = (f, srgb) => { const t = new THREE.TextureLoader(ctx.loader).load('assets/vfx/' + f + '.webp'); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t; };
  const tex = { sprites: load('sprites'), smokeA: load('smoke_a'), smokeB: load('smoke_b'), decalsC: load('decals_c', true), decalsN: load('decals_n') };
  const lp = Array.from({ length: 4 }, () => new THREE.Vector4()), lc = Array.from({ length: 4 }, () => new THREE.Vector3());
  /** Uniformes communs : le même objet { value } est partagé par tous les matériaux. */
  const U = { uTime: { value: 0 }, uWind: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3(.4, .7, .5).normalize() }, uSunCol: { value: new THREE.Vector3(1, 1, 1) }, uAmb: { value: new THREE.Vector3(.2, .22, .25) }, uEmis: { value: 1 }, uLP: { value: lp }, uLC: { value: lc },
    uDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uClip: { value: new THREE.Vector2(.1, 1000) }, uSoft: { value: 0 }, uFogColor: { value: new THREE.Vector3() }, uFogP: { value: new THREE.Vector3() } };

  const scene = new THREE.Scene(), front = new THREE.Scene(); scene.matrixAutoUpdate = front.matrixAutoUpdate = false;
  const P = createParticles(U, tex, L), shards = createShards(U, L.shards), tracers = createTracers(U, 64), rails = createRails(U, 3), slashes = createSlashes(U, 4), domes = createDomes(U, 4);
  scene.add(P.smoke.mesh, P.glow.mesh, shards.mesh, tracers.mesh, ...rails.list, ...slashes.list, ...domes.list); front.add(P.front.mesh);
  const holder = new THREE.Group(); holder.name = 'vfx'; holder.add(scene, front); // sans post-traitement : dessiné avec la scène
  // Dans la scène du jeu : ce qui doit recevoir lumière, ombre et occlusion.
  const solid = new THREE.Group(); solid.name = 'vfx-solides';
  const rubble = createSolids(U, rubbleGeometry(), new THREE.MeshStandardMaterial({ roughness: .93, flatShading: true }), L.solids);
  const brass = createSolids(U, casingGeometry(), new THREE.MeshStandardMaterial({ color: 0xc79a4a, roughness: .3, metalness: 1 }), 64, { lie: true });
  const decals = createDecals(U, tex, L.decals);
  solid.add(rubble.mesh, brass.mesh, decals.mesh);
  // Bassin de lumières : nombre fixe, donc aucun matériau recompilé pendant la partie.
  const lights = Array.from({ length: L.lights }, () => { const l = new THREE.PointLight(0xffffff, 0, 10, 2); l.userData = { t: 1, d: 1, i: 0, e: 2 }; solid.add(l); return l; });
  ctx.scene.add(solid);

  const rings = [P.smoke, P.glow, P.front, shards, tracers, rubble, brass, decals];
  const timers = []; let time = 0, shown = 0, rewindK = 0;
  const after = (d, fn) => timers.push({ t: time + d, fn });
  const smoke = P.smoke, glow = P.glow, soft = () => ctx.settings?.flashes === false;
  const post = () => ctx.post;

  function light(p, r, g, b, i, dist, dur, e = 2) {
    let best = lights[0], s = Infinity; for (const l of lights) { const u = l.userData, v = u.i * Math.max(0, 1 - u.t / u.d); if (v < s) { s = v; best = l; } }
    best.position.copy(p); best.color.setRGB(r, g, b); best.distance = dist; const u = best.userData; u.t = 0; u.d = dur; u.i = i * (soft() ? .45 : 1); u.e = e; best.intensity = u.i;
  }
  function floorUnder(x, y, z, depth = 14) { const g = ctx.physics?.ground?.(x, z, y + .3); const h = typeof g === 'number' ? g : g?.y ?? g?.point?.y; return Number.isFinite(h) && h > y - depth ? h : ctx.physics ? -1e5 : y - 1.2; }
  /** Le point est-il au soleil ? Un seul rayon par effet ; la fumée née à l'ombre reste à l'ombre. */
  function sunlit(p) { const s = U.uSunDir.value; sunO.copy(p).addScaledVector(s, .15); q.sun = ctx.physics?.raycast?.(sunO, s, 90) ? .06 : 1; }
  function basis(n) { tx.crossVectors(Math.abs(n.y) > .9 ? XAX : UP, n).normalize(); ty.crossVectors(n, tx); }
  /** Vitesse dans un cône autour de n : along le long de l'axe, side en travers. */
  function cone(n, along, side) { const a = Math.random() * 6.283, s = side * Math.sqrt(Math.random()), c = Math.cos(a) * s, d = Math.sin(a) * s; q.vx = n.x * along + tx.x * c + ty.x * d; q.vy = n.y * along + tx.y * c + ty.y * d; q.vz = n.z * along + tx.z * c + ty.z * d; }

  /** Bouffée volumineuse. o : { n, size, grow, life, speed, spread, rgb, alpha, dir, rise, turb } */
  function puffs(p, o) {
    const d = o.dir || UP; basis(d); const n = Math.max(1, Math.round((o.n || 1) * K));
    for (let i = 0; i < n; i++) { q.reset().at(p); cone(d, (o.speed || 0) * R(1, .3), o.spread || 0); const j = o.jitter || 0; q.x += S(j); q.y += S(j); q.z += S(j); q.life = o.life * R(1.25, .7); const s = o.size * R(1.3, .7); q.s0 = s * .45; q.s1 = s * (o.grow || 1.6); q.rv = S(.5); const c = o.rgb, l = R(1.1, .85); q.col(c[0] * l, c[1] * l, c[2] * l, o.alpha * R(1, .7)); q.tile = TILE.puff; q.add = 0; q.drag = o.drag ?? 3.2; q.grav = -(o.rise || 0); q.turb = o.turb ?? .06; smoke.emit(); }
  }
  /** Gerbe d'étincelles : rebondissent sur floor et refroidissent. */
  function sparks(p, dir, o = {}) {
    const n = Math.round((o.n || 20) * K), f = o.floor ?? floorUnder(p.x, p.y, p.z), sp = o.speed || 7, c = o.rgb || [1, .74, .36], e = o.gain || 9; basis(dir);
    for (let i = 0; i < n; i++) { q.reset().at(p); const k = R() ** 1.6; cone(dir, sp * (.25 + k), sp * (o.spread ?? .55) * (.3 + .7 * R())); q.life = (o.life || .8) * R(1.2, .25); q.s0 = q.s1 = (o.size || .012) * R(1.5, .6); q.col(c[0] * e, c[1] * e, c[2] * e, 1); q.tile = TILE.spark; q.stretch = o.stretch || .022; q.grav = o.grav ?? 9.8; q.floor = f; if (f < -9e4) q.drag = .6; glow.emit(); }
  }
  function glowAt(sys, p, r, g, b, s0, s1, life, tile = 0) { q.reset().at(p); if (tile === TILE.flare) q.rot = 0; q.life = life; q.s0 = s0; q.s1 = s1; q.col(r, g, b); q.tile = tile; sys.emit(); }
  function rocks(p, n, dirN, speed, side, size, r, g, b, life = 6) {
    const f = floorUnder(p.x, p.y, p.z), m = Math.round(n * K); basis(dirN);
    for (let i = 0; i < m; i++) { cone(dirN, speed * R(1, .25), side); const s = size * (.35 + R() ** 2.5 * 1.3), l = R(1.15, .75); rubble.emit(p.x + S(.03), p.y + S(.03), p.z + S(.03), q.vx, q.vy, q.vz, life * R(1.2, .7), s, S(16), f + s * .45, r * l, g * l, b * l); }
  }

  const GUN = { // couleur, taille, énergie, fumée, lumière
    carabine: { c: [1, .56, .22], s: .30, e: 9, sm: 1, li: 26, d: .055 }, pistolet: { c: [.62, .72, .9], s: .10, e: 2.2, sm: 1.2, li: 4, d: .045 },
    rail: { c: [.35, .74, 1], s: .5, e: 13, sm: 2, li: 60, d: .16 }, tourelle: { c: [1, .45, .16], s: .42, e: 10, sm: 1, li: 30, d: .06 }, drone: { c: [1, .4, .14], s: .22, e: 8, sm: .4, li: 16, d: .05 }, garde: { c: [1, .56, .22], s: .32, e: 9, sm: .7, li: 24, d: .055 },
  };
  function muzzle(pos, dir, weaponId) {
    const g = GUN[weaponId] || GUN.carabine, near = ctx.camera && pos.distanceToSquared(ctx.camera.position) < 3.2, sys = near ? P.front : glow, dim = soft() ? .4 : 1, s = g.s * (near ? .62 : 1), e = g.e * dim * (near ? .55 : 1);
    v1.copy(dir).normalize(); v2.copy(pos).addScaledVector(v1, s * .22);
    q.reset().at(v2); q.life = g.d; q.s0 = s * .8; q.s1 = s * 1.15; q.tile = TILE.flash + (Math.random() * 4 | 0); q.col(g.c[0] * e, g.c[1] * e, g.c[2] * e); sys.emit(); // étoile de face
    glowAt(sys, v2, g.c[0] * e * .16, g.c[1] * e * .16, g.c[2] * e * .16, s * 1.7, s * 2.4, g.d * 1.6);
    // langue de feu de profil : étirée le long du canon par sa vitesse
    if (!near) for (let i = 0; i < 2; i++) { q.reset().at(pos); q.x += v1.x * s * .25; q.y += v1.y * s * .25; q.z += v1.z * s * .25; q.vx = v1.x * 9; q.vy = v1.y * 9; q.vz = v1.z * 9; q.life = g.d * R(1.3, .9); q.s0 = s * .42; q.s1 = s * .24; q.stretch = s * .13; q.tile = TILE.side + i; q.col(g.c[0] * e * .9, g.c[1] * e * .9, g.c[2] * e * .9); sys.emit(); }
    light(v2, g.c[0], g.c[1], g.c[2], g.li, 11, g.d * 1.5, 1.4);
    puffs(v2, { n: g.sm, size: s * .55, grow: 2.4, life: .75, speed: 2.4, spread: .35, rgb: [.62, .63, .66], alpha: .17, dir: v1, rise: .35 });
    if (weaponId === 'pistolet') return;
    sparks(v2, v1, { n: near ? 4 : 7, speed: 9, spread: .3, life: .16, size: .004, grav: 4, floor: -1e5 });
    if (weaponId === 'rail') { sparks(v2, v1, { n: 26, speed: 6, spread: .9, life: .45, rgb: [.4, .75, 1], floor: -1e5, grav: 1 }); post()?.shock?.(v2, { radius: 2.4, strength: .5, ms: 260 }); }
  }
  const TR = { carabine: [340, 1, .62, .3, .012], pistolet: [260, .6, .7, .85, .007], garde: [240, 1, .5, .22, .014], tourelle: [260, 1, .36, .12, .02], drone: [220, 1, .4, .15, .012], ghost: [280, .4, .8, 1, .012], enemy: [240, 1, .42, .16, .014] };
  function tracer(a, b, kind = 'carabine') {
    if (kind === 'rail') { rails.fire(a, b, .3, .68, .92); // points d'ionisation le long du trajet proche
      v1.subVectors(b, a); const l = v1.length(); v1.normalize(); for (let i = 0, n = 46 * K; i < n; i++) { const d = R() ** 1.6 * Math.min(l, 45); q.reset(); q.x = a.x + v1.x * d + S(.06); q.y = a.y + v1.y * d + S(.06); q.z = a.z + v1.z * d + S(.06); q.vx = S(.5); q.vy = S(.5) + .15; q.vz = S(.5); q.drag = 2; q.turb = .06; q.life = R(1.3, .35); q.s0 = .014; q.s1 = .002; q.col(1.3, 2.7, 3.4); glow.emit(); }
      return; }
    const t = TR[kind] || TR.carabine; tracers.put(a, b, t[0], t[1], t[2], t[3], t[4]);
  }
  function shell(pos, vel, kind) { const s = kind === 'rail' ? .0085 : kind === 'pistolet' ? .0042 : .0046; if (ctx.settings?.quality === 'low' && Math.random() < .5) return;
    brass.emit(pos.x, pos.y, pos.z, vel.x, vel.y, vel.z, 9, s, S(26) + 8, floorUnder(pos.x, pos.y, pos.z) + s, 1, 1, 1);
    q.reset().at(pos); q.vx = vel.x * .3; q.vy = vel.y * .3 + .2; q.vz = vel.z * .3; q.life = .5; q.s0 = .02; q.s1 = .09; q.tile = TILE.puff; q.add = 0; q.drag = 3; q.col(.7, .7, .7, .12); smoke.emit(); }

  const DUST = { concrete: [.40, .385, .36], rock: [.33, .32, .30], wood: [.42, .31, .2], grass: [.2, .16, .11], dirt: [.24, .18, .13], snow: [.9, .93, .98] };
  function impact(point, normal, surface = 'concrete', o = {}) {
    const pw = o.power ?? 1, n = v1.copy(normal).normalize(), D = !o.mover, s = Math.sqrt(pw), p = v2.copy(point).addScaledVector(n, .02); sunlit(p);
    if (surface === 'metal') {
      const d = v3.copy(n); if (o.dir) d.copy(o.dir).reflect(n).lerp(n, .45).normalize(); const dd = _dir.copy(d);
      sparks(p, dd, { n: 46 * pw, speed: 9 * s, spread: .65, life: 1.5, size: .012, gain: 14, stretch: .026 }); sparks(p, n, { n: 18 * pw, speed: 3.4, spread: 1.1, life: .6, size: .008, gain: 9 });
      glowAt(glow, p, 9, 5, 2, .05 * s, .13 * s, .07); light(p, 1, .62, .28, 7 * pw, 5, .11);
      puffs(p, { n: 1, size: .14, life: .7, speed: .8, rgb: [.45, .45, .47], alpha: .22, dir: n, rise: .3 });
      if (D) { decals.put(point, n, 3 + (Math.random() * 2 | 0), .26 * s); _glowSpot(p, n, .035 * s); }
    } else if (surface === 'glass') {
      basis(n); for (let i = 0, m = 34 * pw * K; i < m; i++) { q.reset().at(p); cone(n, R(5, .6), 2.4); q.life = R(1.1, .5); q.s0 = q.s1 = .012 + R() ** 3 * .05; q.rv = S(16); q.tile = TILE.sliver; q.add = 0; q.grav = 9.8; q.floor = -1e5; q.col(1.1, 1.35, 1.45, .75); glow.emit(); }
      sparks(p, n, { n: 9, speed: 4, spread: .9, life: .25, rgb: [.8, .95, 1], gain: 3, size: .005 }); puffs(p, { n: 2, size: .16, life: .6, speed: 1.4, spread: .5, rgb: [.8, .86, .9], alpha: .28, dir: n });
      if (D) decals.put(point, n, 5 + (Math.random() * 2 | 0), .85 * s);
    } else if (surface === 'water') {
      q.reset().at(point); q.y += .42 * s; q.rot = S(.15); q.life = .55; q.s0 = .25 * s; q.s1 = .55 * s; q.tile = TILE.splash; q.add = 0; q.col(.9, .95, 1, .8); glow.emit();
      basis(UP); for (let i = 0, m = 26 * pw * K; i < m; i++) { q.reset().at(point); cone(UP, R(5.5, 1.5) * s, 1.3); q.life = R(1, .5); q.s0 = q.s1 = .008 + R() ** 2 * .022; q.tile = TILE.drop; q.add = 0; q.grav = 9.8; q.col(.75, .85, .9, .8); glow.emit(); }
      puffs(point, { n: 3, size: .3 * s, life: .8, speed: 1.6, spread: .5, rgb: [.8, .86, .92], alpha: .3, dir: UP });
    } else {
      const c = DUST[surface] || DUST.concrete, sn = surface === 'snow', wd = surface === 'wood', soil = surface === 'grass' || surface === 'dirt';
      puffs(p, { n: sn ? 6 : 5, size: .30 * s, grow: 2, life: 1.2, speed: 4.6 * s, spread: 1.1, rgb: c, alpha: sn ? .8 : .78, dir: n, rise: -.25 }); // jet
      puffs(p, { n: 3, size: .5 * s, grow: 2.3, life: 2.6, speed: .9, spread: .7, rgb: c, alpha: .36, dir: n, rise: .05, turb: .15 });       // voile qui traîne
      basis(n); for (let i = 0; i < 3; i++) { q.reset().at(p); cone(n, 3.5, 1); q.life = .4; q.s0 = .06 * s; q.s1 = .4 * s; q.tile = TILE.speck; q.add = 0; q.drag = 2.5; q.grav = 3; q.col(c[0] * .8, c[1] * .8, c[2] * .8, .9); glow.emit(); }
      rocks(p, (sn ? 6 : 13) * pw, n, 4.2 * s, 1.9, (wd ? .013 : .021) * s, c[0], c[1], c[2]);
      if (surface === 'concrete' || surface === 'rock') { sparks(p, n, { n: 5 * pw, speed: 5, spread: .8, life: .25, size: .005, gain: 6 }); if (pw > 1.5) light(p, 1, .7, .4, 4, 4, .08); }
      if (D) decals.put(point, n, surface === 'concrete' ? (pw > 1.8 ? 14 : Math.random() * 3 | 0) : surface === 'rock' ? 9 : wd ? 7 : sn ? 8 : soil ? 10 : 0, (soil ? .34 : sn ? .4 : wd ? .42 : .6) * s, 45, 1, wd ? 0 : undefined);
    }
  }
  const _dir = new THREE.Vector3();
  function _glowSpot(p, n, s) { q.reset().at(p); q.life = 1.1; q.s0 = q.s1 = s; q.col(5, 1.5, .3); glow.emit(); } // métal encore rouge

  function hitActor(point, dir, { part = 'body', kind = 'guard', lethal = false } = {}) {
    const back = _dir.copy(dir).negate().normalize(), head = part === 'head', ghost = kind === 'ghost', tg = kind === 'target', bot = kind === 'drone' || kind === 'turret';
    if (ghost) { sparks(point, back, { n: head ? 34 : 18, speed: 5, spread: .9, life: .5, rgb: [.5, .88, 1], gain: 6, size: .007, grav: 2, floor: -1e5 }); slivers(point, back, head ? 26 : 13, 4.5, ICE, 1.6); glowAt(glow, point, 1.6, 3.2, 3.8, .1, .3, .1); light(point, ...ICE, 6, 4, .12); if (head) post()?.impactFrame?.({ strength: .25, point, style: 'invert' }); return; }
    const c = tg ? BLOOD : [1, .72, .4];
    sparks(point, back, { n: bot ? 46 : head ? 36 : 22, speed: bot ? 8 : 6, spread: .8, life: bot ? 1 : .55, rgb: c, gain: 13, size: .011 });
    if (!bot) { sparks(point, dir, { n: 8, speed: 6, spread: .4, life: .3, rgb: c, gain: 5, size: .005 });
      puffs(point, { n: head ? 4 : 3, size: .17, grow: 2, life: .8, speed: 2.2, spread: .6, rgb: tg ? [.10, .03, .018] : [.05, .05, .055], alpha: .5, dir: v1.copy(dir).normalize(), rise: -.3 }); // brume sombre, côté sortie
      rocks(point, 4, back, 3, 1.4, .010, .07, .07, .075, 4); }
    else puffs(point, { n: 2, size: .22, life: 1.2, speed: .8, rgb: [.12, .12, .13], alpha: .55, dir: UP, rise: .8 });
    glowAt(glow, point, c[0] * 7, c[1] * 7, c[2] * 7, .05, head ? .34 : .22, .085); light(point, c[0], c[1], c[2], head ? 14 : 8, 5, .12);
    if (head) { glowAt(glow, point, c[0] * 5, c[1] * 5, c[2] * 5, .3, .75, .1, TILE.flare); if (!tg) post()?.impactFrame?.({ strength: .28, point, style: 'ink' }); post()?.shock?.(point, { radius: 1.1, strength: .35, ms: 200 }); }
    if (lethal && bot) explosion(point, 1.6);
  }
  function slivers(p, d, n, speed, c, life) { basis(d); for (let i = 0, m = n * K; i < m; i++) { q.reset().at(p); cone(d, R(speed, .4), speed * .55); q.life = life * R(1, .5); q.s0 = .012 + R() ** 3 * .05; q.s1 = q.s0 * .5; q.rv = S(9); q.tile = TILE.sliver; q.add = 1; q.drag = 4.5; q.grav = .5; q.turb = .05; q.col(c[0] * 2.4, c[1] * 2.4, c[2] * 2.4); glow.emit(); } }

  function explosion(point, radius = 5) {
    const r = radius, k = r / 5, f = floorUnder(point.x, point.y, point.z, 5), onG = f > -9e4 && point.y - f < r * .6, p = _dir.copy(point); const px = p.x, py = p.y, pz = p.z; sunlit(p);
    light(p, 1, .52, .2, 480 * k * k, r * 6, .75, 1.7); glowAt(glow, p, 20, 10, 4, r * .5, r * 1.3, .1); glowAt(glow, p, 1.6, .55, .12, r * .8, r * 1.9, .55);
    const fire = (dx, dy, dz, s, life, al, delay) => { q.reset(); q.x = px + dx; q.y = py + dy; q.z = pz + dz; q.vx = dx * 1.1; q.vy = dy + .7 * k; q.vz = dz * 1.1; q.drag = 2; q.life = life; q.s0 = s * .85; q.s1 = s * 1.45; q.rot = S(.45); q.rv = S(.25); q.tile = TILE.fire; q.add = 1.15; q.delay = delay; q.col(.15, .145, .14, al); smoke.emit(); };
    fire(0, r * .36, 0, r * .78, 2.8, 1, 0); fire(S(r * .1), r * .75, S(r * .1), r * .5, 2.6, 1, .05);
    for (let i = 0, n = Math.round(6 * K) + 1; i < n; i++) { const a = i / n * 6.283 + R(.8); fire(Math.cos(a) * r * .33, S(r * .15) + r * .12, Math.sin(a) * r * .33, r * R(.52, .34), R(2.6, 1.7), 1, R(.05)); }
    puffs(p, { n: 12, size: r * .46, grow: 2, life: 5.6, speed: 3.2 * k, spread: 2.2 * k, rgb: [.13, .125, .12], alpha: 1.1, rise: .75, turb: .4, jitter: r * .22, drag: 1.4 });
    if (onG) { v3.set(px, f + .1, pz); for (let i = 0, n = 20 * K; i < n; i++) { const a = i / n * 6.283 + R(.2); q.reset().at(v3); q.vx = Math.cos(a) * r * 3.1; q.vz = Math.sin(a) * r * 3.1; q.vy = R(.9, .2); q.drag = 3.3; q.life = R(2.4, 1.2); q.s0 = r * .1; q.s1 = r * .38; q.rv = S(.4); q.tile = TILE.puff; q.add = 0; q.col(.42, .40, .37, .5); smoke.emit(); } decals.put(v3.set(px, f, pz), UP, 11, r * 1.25, 60, .95); }
    rocks(p, 60, UP, 11 * Math.sqrt(k), 9 * Math.sqrt(k), .07 * Math.sqrt(k), .32, .31, .29, 7);
    sparks(p, UP, { n: 110, speed: 15 * Math.sqrt(k), spread: 1.1, life: 1.7, size: .014, gain: 13 });
    for (let i = 0, n = 40 * K; i < n; i++) { q.reset().at(p); q.vx = S(3.5); q.vy = R(5, 1); q.vz = S(3.5); q.x += S(r * .3); q.z += S(r * .3); q.drag = 1.1; q.grav = -.35; q.turb = .5; q.life = R(3.6, 1.4); q.s0 = R(.03, .012); q.s1 = .006; q.tile = TILE.ember; q.col(7, 2.1, .4); glow.emit(); }
    // traînées : quelques débris qui fument
    for (let i = 0, n = Math.round(5 * K); i < n; i++) { const a = R(6.283), hx = Math.cos(a) * R(9, 5) * Math.sqrt(k), hz = Math.sin(a) * R(9, 5) * Math.sqrt(k), hy = R(10, 5) * Math.sqrt(k); for (let j = 1; j < 9; j++) { const t = j * .07; q.reset(); q.x = px + hx * t; q.y = py + hy * t - 4.9 * t * t; q.z = pz + hz * t; q.delay = t; q.life = R(1.3, .8); q.s0 = .10 * k; q.s1 = .42 * k; q.tile = TILE.fire; q.add = .9; q.col(.16, .15, .15, .6 * (1 - j / 11)); q.drag = 2; q.vy = .4; smoke.emit(); } }
    domes.fire(p.set(px, py, pz), r * 1.7, .3, 1); post()?.shock?.(p, { radius: r * 2.1, strength: 1, ms: 480 }); post()?.heat?.(p, { radius: r * .8, strength: 1, ms: 2200 });
    const cd = ctx.camera ? ctx.camera.position.distanceTo(p) : 99; if (cd < r * 4) post()?.flash?.('#ffb070', .35 * (1 - cd / (r * 4)), 160);
  }

  // --- morts signature
  const centre = new THREE.Vector3(), push = new THREE.Vector3();
  function bodyCentre(actor) { if (actor?.pos) centre.copy(actor.pos); else if (actor?.object3D) actor.object3D.getWorldPosition(centre); centre.y += actor?.height ? actor.height * .54 : .95; push.copy(actor?.vel || v1.set(0, 0, 0)); if (actor?.lastHitDir) push.addScaledVector(actor.lastHitDir, 3); push.clampLength(0, 5).multiplyScalar(.6); return centre; }
  function ghostDeath(actor) {
    const c = bodyCentre(actor); shards.burst(actor, 0, L.ghost, c, push, .034);
    const o = actor?.object3D; if (o) o.visible = false;
    light(c, ...ICE, 34, 11, .5, 1.6); glowAt(glow, c, 2.6, 5.2, 6, .4, 1.5, .11); glowAt(glow, c, 1.4, 2.8, 3.3, 1.2, 3, .16, TILE.flare);
    slivers(c, UP, 60, 5, ICE, 1.5); basis(UP);
    for (let i = 0, n = 70 * K; i < n; i++) { q.reset().at(c); q.x += S(.3); q.y += S(.85); q.z += S(.3); q.vx = S(4) + push.x; q.vy = S(3); q.vz = S(4) + push.z; q.drag = 6; q.turb = .07; q.life = R(1.9, .8); q.s0 = R(.013, .005); q.s1 = .002; q.col(1.5, 3.1, 3.8); glow.emit(); }
    puffs(c, { n: 7, size: .42, grow: 2.1, life: 1.5, speed: .9, spread: 1.1, rgb: [.62, .8, .88], alpha: .3, rise: -.35, jitter: .3, turb: .15 });
    after(1.0, (x => () => { for (let i = 0; i < 26 * K; i++) { q.reset().at(x); q.y += S(.9); q.x += S(.25); q.z += S(.25); q.vy = R(2.6, .8); q.drag = 1; q.life = R(1, .4); q.s0 = .008; q.s1 = .002; q.stretch = .05; q.col(1.2, 2.5, 3); q.floor = -1e5; glow.emit(); } })(c.clone()));
    post()?.impactFrame?.({ strength: .5, point: c, style: 'invert', subject: o }); post()?.shock?.(c, { radius: 3.4, strength: .7, ms: 420 }); post()?.pulse?.('glitch', .55, 380);
    ctx.clock?.hitstop(70); ctx.clock?.slowmo(.35, 320);
  }
  function targetDeath(actor) {
    const c = bodyCentre(actor).clone(), o = actor?.object3D; sunlit(c);
    post()?.impactFrame?.({ strength: 1, point: c, style: 'ink', subject: o }); // à lancer avant de cacher le corps : sa silhouette sert au dessin
    shards.burst(actor, 1, L.target, c, push, .038); if (o) o.visible = false;
    ctx.clock?.hitstop(240); ctx.clock?.slowmo(.3, 1250, .5);
    post()?.fracture?.(c, { radius: 3.4, strength: 1, ms: 1500 }); post()?.pulse?.('hush', 1, 2600);
    light(c, ...BLOOD, 40, 14, IMPLODE * 1.15, .5);
    // aspiration : braises et poussière appelées vers le centre
    for (let i = 0, n = 130 * K; i < n; i++) { const a = R(6.283), h = Math.acos(S(1)), d = R(3.4, 1.1), sx = Math.sin(h) * Math.cos(a) * d, sy = Math.cos(h) * d * .7, sz = Math.sin(h) * Math.sin(a) * d, T = IMPLODE * R(1, .75); q.reset(); q.x = c.x + sx; q.y = c.y + sy; q.z = c.z + sz; q.vx = -sx / T; q.vy = -sy / T; q.vz = -sz / T; q.life = T; q.s0 = q.s1 = .011; q.stretch = .012; q.floor = -1e5; q.col(9, 2.4, .5); q.tile = TILE.spark; glow.emit(); }
    glowAt(glow, c, 7, 1.6, .3, .1, .75, IMPLODE);
    after(IMPLODE, () => {
      light(c, ...BLOOD, 260, 26, .9, 2.2); glowAt(glow, c, 26, 11, 5, .6, 1.7, .08); glowAt(glow, c, 5, .8, .1, 1.3, 3.2, .3); glowAt(glow, c, 9, 2.6, .6, 3, 6.5, .2, TILE.flare);
      sparks(c, UP, { n: 170, speed: 15, spread: 1.2, life: 1.9, size: .012, rgb: [1, .42, .13], gain: 15 }); sparks(c, DOWN, { n: 60, speed: 9, spread: 1.4, life: 1.1, size: .01, rgb: [1, .42, .13], gain: 12 });
      for (let i = 0, n = 90 * K; i < n; i++) { q.reset().at(c); q.vx = S(6); q.vy = S(4) + 1.4; q.vz = S(6); q.drag = 2.4; q.turb = .4; q.grav = -.12; q.life = R(4.2, 1.6); q.s0 = R(.026, .009); q.s1 = .004; q.tile = TILE.ember; q.col(7, 1.7, .3); glow.emit(); }
      puffs(c, { n: 9, size: .8, grow: 2.3, life: 3, speed: 2.2, spread: 2.6, rgb: [.06, .05, .05], alpha: .5, rise: .15, jitter: .3, turb: .3 });
      const f = floorUnder(c.x, c.y, c.z, 5); if (f > -9e4) { v3.set(c.x, f, c.z); decals.put(v3, UP, 11, 4.2, 60, .9); v3.y += .08; for (let i = 0, n = 26 * K; i < n; i++) { const a = i / n * 6.283; q.reset().at(v3); q.vx = Math.cos(a) * 13; q.vz = Math.sin(a) * 13; q.vy = .3; q.drag = 3.1; q.life = R(2, 1.1); q.s0 = .35; q.s1 = 1.5; q.tile = TILE.puff; q.add = 0; q.col(.42, .38, .35, .42); smoke.emit(); } }
      domes.fire(c, 9, .42, 1); post()?.shock?.(c, { radius: 13, strength: 1.5, ms: 900 }); post()?.shock?.(c, { radius: 6, strength: .8, ms: 520 }); post()?.flash?.('#ff4b1f', .16, 200);
    });
  }

  function slash(pos, rot, o = {}) {
    const f = _dir.set(0, 0, -1).applyQuaternion(rot); slashes.fire(pos, rot, o.radius || 1.9, o.hot ? 1 : 0); v2.copy(pos).addScaledVector(f, 1.4);
    light(v2, .7, .9, 1, 5, 5, .13); if (o.lethal) { post()?.impactFrame?.({ strength: .55, point: v2, style: o.hot ? 'red' : 'invert' }); ctx.clock?.hitstop(85); sparks(v2, f, { n: 40, speed: 9, spread: .8, life: .5, rgb: [.7, .92, 1], gain: 8 }); }
    v3.set(1, 0, 0).applyQuaternion(rot); for (let i = 0; i < 14 * K; i++) { const a = S(1.2); q.reset(); v1.copy(f).multiplyScalar(Math.cos(a) * 1.8).addScaledVector(v3, Math.sin(a) * 1.8); q.x = pos.x + v1.x; q.y = pos.y + v1.y; q.z = pos.z + v1.z; q.delay = (a / 2.4 + .5) * .09; q.vx = v3.x * 4 + S(1); q.vy = v3.y * 4 + S(1); q.vz = v3.z * 4 + S(1); q.life = R(.35, .12); q.s0 = q.s1 = .006; q.stretch = .02; q.drag = 3; q.tile = TILE.spark; q.col(4, 6.5, 7.5); glow.emit(); }
  }
  function dash(pos, dir) {
    const d = _dir.copy(dir).normalize(); basis(d); v2.copy(pos); if (ctx.camera && v2.distanceToSquared(ctx.camera.position) > 1) v2.y += .9;
    for (let i = 0, n = 34 * K; i < n; i++) { q.reset(); const a = R(6.283), r = R(1.7, .55), k = R(5, .3); q.x = v2.x + d.x * k + (tx.x * Math.cos(a) + ty.x * Math.sin(a)) * r; q.y = v2.y + d.y * k + (tx.y * Math.cos(a) + ty.y * Math.sin(a)) * r; q.z = v2.z + d.z * k + (tx.z * Math.cos(a) + ty.z * Math.sin(a)) * r; q.vx = -d.x * 7; q.vy = -d.y * 7; q.vz = -d.z * 7; q.life = R(.3, .12); q.s0 = q.s1 = .005; q.stretch = .10; q.drag = 1; q.tile = TILE.spark; q.col(1.5, 2.1, 2.4, .8); glow.emit(); }
    const f = floorUnder(pos.x, pos.y, pos.z, 2.4); if (f > -9e4) puffs(v3.set(pos.x, f + .12, pos.z), { n: 6, size: .4, grow: 2, life: 1, speed: 3, spread: .8, rgb: DUST.concrete, alpha: .34, dir: v1.copy(d).negate().setY(.15) });
    post()?.pulse?.('speed', .9, 260); post()?.shock?.(v2.addScaledVector(d, 1.2), { radius: 1.8, strength: .3, ms: 240 });
  }
  function land(pos, power = .5) { const c = DUST[ctx.env?.surfaceAt?.(pos.x, pos.z)] || DUST.concrete, n = Math.round((5 + 13 * power) * K); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(.3); q.reset().at(pos); q.y += .06; const s = R(3.2, 1.5) * (.5 + power); q.vx = Math.cos(a) * s; q.vz = Math.sin(a) * s; q.vy = R(.5); q.drag = 3.4; q.life = R(1.3, .6); q.s0 = .09; q.s1 = .26 + .35 * power; q.tile = TILE.puff; q.add = 0; q.col(...c, .2 + .3 * power); smoke.emit(); } if (power > .6) { rocks(pos, 8 * power, UP, 2.4, 2, .014, ...c, 4); post()?.shock?.(pos, { radius: 2.5 * power, strength: .3, ms: 260 }); } }
  function jump(pos) { puffs(pos, { n: 3, size: .22, grow: 2, life: .7, speed: .5, spread: 1.5, rgb: DUST.concrete, alpha: .22 }); if (pos.isDouble) return; const f = floorUnder(pos.x, pos.y, pos.z, .5); if (f < -9e4) { q.reset().at(pos); q.life = .28; q.s0 = .1; q.s1 = .75; q.tile = TILE.ring; q.col(.5, .85, 1, .7); glow.emit(); } }
  function footstep(pos, surface = 'concrete') { if (surface === 'water') return impact(pos, UP, 'water', { power: .3 }); const h = surface === 'snow'; if (surface === 'metal' || surface === 'glass') return; puffs(pos, { n: 1, size: h ? .17 : .1, grow: 1.9, life: .6, speed: .4, spread: .4, rgb: DUST[surface] || DUST.concrete, alpha: h ? .4 : .15 }); if (h) rocks(pos, 3, UP, 1.6, .7, .008, .9, .93, .98, 1.2); }
  function shockwave(point, { radius = 6, strength = 1 } = {}) { domes.fire(point, radius, .35, 1); post()?.shock?.(point, { radius: radius * 1.3, strength, ms: 420 + radius * 20 }); }
  function stasis(point, radius = 6, seconds = 3) {
    domes.fire(point, radius, seconds, 0); light(point, ...ICE, 60, radius * 3, .6); const f = floorUnder(point.x, point.y, point.z, radius); if (f > -9e4) decals.put(v3.set(point.x, f, point.z), UP, 12, radius * 1.9, seconds + 4, .85);
    glowAt(glow, point, 5, 10, 12, .3, 2.2, .13); post()?.shock?.(point, { radius: radius * 1.6, strength: .9, ms: 420 }); post()?.heat?.(point, { radius: radius * .9, strength: .25, ms: seconds * 1000 });
    for (let i = 0, n = 170 * K; i < n; i++) { const a = R(6.283), h = S(1), s = Math.sqrt(1 - h * h), d = radius * Math.cbrt(R()) * .93, k = 5.5; q.reset().at(point); q.vx = Math.cos(a) * s * d * k; q.vy = Math.abs(h) * d * k * .8; q.vz = Math.sin(a) * s * d * k; q.drag = k; q.turb = .025; q.rv = S(.6); q.life = seconds * R(1.15, .8); const big = R() < .22; q.s0 = big ? R(.13, .05) : R(.034, .010); q.s1 = q.s0 * .8; q.tile = big ? TILE.frost : R() < .4 ? TILE.sliver : TILE.glow; const e = big ? 2.2 : 3.2; q.col(.55 * e, 1.1 * e, 1.3 * e); glow.emit(); }
    puffs(point, { n: 9, size: radius * .2, grow: 2, life: seconds * .7, speed: radius * .7, spread: radius * .9, rgb: [.6, .76, .84], alpha: .2, rise: -.2, turb: .1 });
  }
  function spawnIn(pos) {
    v2.copy(pos).setY(pos.y + .95); light(v2, ...ICE, 50, 12, .9, 1.4); post()?.pulse?.('glitch', .8, 700); post()?.shock?.(v2, { radius: 4, strength: .6, ms: 600 });
    for (let i = 0, n = 190 * K; i < n; i++) { const a = R(6.283), d = R(3, 1), h = S(1.2), T = R(.75, .3); q.reset(); q.delay = R(.25); q.x = v2.x + Math.cos(a) * d; q.y = v2.y + h * 1.4; q.z = v2.z + Math.sin(a) * d; q.vx = -Math.cos(a) * d / T * .93; q.vz = -Math.sin(a) * d / T * .93; q.vy = -h * .55 / T; q.life = T; q.rv = S(8); if (i % 3) { q.s0 = q.s1 = .010; q.stretch = .035; q.tile = TILE.spark; q.floor = -1e5; q.col(5, 10, 12); } else { q.s0 = R(.09, .03); q.s1 = .02; q.tile = TILE.sliver; q.col(1.8, 3.8, 4.5); } glow.emit(); }
    glowAt(glow, v2, 1.2, 2.4, 2.8, .4, 1.8, .7); glowAt(glow, v2, 1.5, 3, 3.5, 1.5, 4, .35, TILE.flare); puffs(v3.copy(pos).setY(pos.y + .1), { n: 12, size: .55, grow: 2, life: 1.9, speed: .4, spread: 2.4, rgb: [.6, .76, .84], alpha: .32, turb: .1 });
    const f = floorUnder(pos.x, pos.y, pos.z, 2); if (f > -9e4) decals.put(v3.set(pos.x, f, pos.z), UP, 12, 2.6, 5, .7);
  }
  /** Rembobinage : les particules récentes reviennent sur leurs pas. 0 et 1 rendent la main. */
  function rewind(p) { rewindK = p > 0 && p < 1 ? p : 0; if (rewindK && ctx.camera && Math.random() < .8) { const cam = ctx.camera; v1.set(0, 0, -1).applyQuaternion(cam.quaternion); basis(v1); for (let i = 0; i < 3 * K; i++) { const a = R(6.283), r = R(3, .8); q.reset(); q.x = cam.position.x + v1.x * 2 + (tx.x * Math.cos(a) + ty.x * Math.sin(a)) * r; q.y = cam.position.y + v1.y * 2 + (tx.y * Math.cos(a) + ty.y * Math.sin(a)) * r; q.z = cam.position.z + v1.z * 2 + (tx.z * Math.cos(a) + ty.z * Math.sin(a)) * r; q.vx = v1.x * 14; q.vy = v1.y * 14; q.vz = v1.z * 14; q.life = .8; q.delay = -rewindK * 1.6; q.s0 = q.s1 = .007; q.stretch = .05; q.tile = TILE.spark; q.col(1.6, 3.2, 3.9); glow.emit(); } } }

  function environment() {
    const e = ctx.env, sun = e?.sun, S0 = U.uSunCol.value, A = U.uAmb.value, fog = ctx.scene.fog;
    if (e?.sunDir) U.uSunDir.value.copy(e.sunDir).normalize(); if (sun) { C.copy(sun.color); S0.set(C.r, C.g, C.b).multiplyScalar(sun.intensity / Math.PI); }
    if (fog) { const c = fog.color; U.uFogColor.value.set(c.r, c.g, c.b); A.set(c.r, c.g, c.b).multiplyScalar(.75); const m = Math.max(A.x, A.y, A.z); if (m < .025) A.addScalar(.02); if (fog.isFogExp2) U.uFogP.value.set(2, fog.density, 0); else U.uFogP.value.set(1, fog.near, fog.far); } else U.uFogP.value.set(0, 0, 0);
    if (e?.wind) U.uWind.value.copy(e.wind);
  }
  function sync(depth, cam, w, h) { U.uDepth.value = depth; U.uSoft.value = depth ? 1 : 0; if (cam) U.uClip.value.set(cam.near, cam.far); if (w) U.uRes.value.set(w, h); }

  const api = {
    scene, front, solid, uniforms: U, light, lights, lastMuzzle: lights[0],
    update(dt) {
      time += dt; U.uTime.value = time - rewindK * 1.6;
      if (!ctx.post && holder.parent !== ctx.scene) ctx.scene.add(holder); else if (ctx.post && holder.parent) holder.removeFromParent();
      environment();
      for (let i = timers.length - 1; i >= 0; i--) if (time >= timers[i].t) { const f = timers[i].fn; timers.splice(i, 1); f(); }
      rails.update(dt); slashes.update(dt); domes.update(dt);
      for (let i = 0; i < 4; i++) { const l = lights[i]; if (!l) { lc[i].set(0, 0, 0); continue; } const u = l.userData; u.t += dt; const x = u.t / u.d; l.intensity = x < 1 ? u.i * (1 - x) ** u.e : 0; lp[i].set(l.position.x, l.position.y, l.position.z, 1); lc[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity * .024); }
      for (const s of rings) { s.ring.flush(); s.mesh.visible = time <= s.ring.until + 1.7 || shown > 0; } if (shown > 0) shown--;
    },
    clear() { for (const s of rings) s.ring.clear(); rails.clear(); slashes.clear(); domes.clear(); timers.length = 0; rewindK = 0; for (const l of lights) { l.intensity = 0; l.userData.t = l.userData.d; } },
    muzzle, tracer, shell, impact, hitActor, explosion, ghostDeath, targetDeath, slash, dash, land, jump, footstep, shockwave, stasis, rewind, spawnIn,
    /** sparks(point, direction, { n, speed, spread, life, size, rgb, gain, grav, floor }) */
    sparks: (p, d = UP, o) => sparks(p, _dir.copy(d).normalize(), o),
    /** smoke(point, { n, size, grow, life, speed, spread, rgb, alpha, dir, rise, turb, jitter }) */
    smoke: (p, o = {}) => puffs(p, { n: 3, size: .6, life: 2.5, speed: .6, spread: .4, rgb: [.3, .3, .31], alpha: .5, rise: .3, ...o }),
    /** decal(point, normale, { tile, size, life, force, angle }) */
    decal: (p, n, o = {}) => decals.put(p, n, o.tile ?? 0, o.size ?? .5, o.life, o.force, o.angle),
    /** Rend visibles une fois tous les matériaux pour les compiler pendant le chargement : warmup() puis un post.render(). */
    warmup() { shown = 2; for (const o of [...rails.list, ...slashes.list, ...domes.list]) { o.position.set(0, -500, 0); if (o.matrixAutoUpdate === false) o.updateMatrix(); o.visible = true; } for (const s of rings) { s.ring.geometry.instanceCount = Math.max(1, s.ring.geometry.instanceCount); s.mesh.visible = true; } },
    _sync: sync,
  };
  ctx.events?.on('stasis', e => e?.point && stasis(e.point, e.radius || 6, e.seconds || 3));
  ctx.events?.on('settings', () => { K = (LEVELS[ctx.settings.quality] || L).k; }); // densité seulement : les tampons et les lumières gardent leur taille
  return api;
}
