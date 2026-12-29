// Effets du jeu. Tout est préalloué ; les trajectoires vivent dans les shaders.
import * as THREE from 'three';
import { createParticles, TILE, q } from './particles.js';
import { createSolids, rubbleGeometry, casingGeometry, createDecals } from './solids.js';
import { createShards, ECHO, IMPLODE, VERRE_VIOLET } from './shards.js';
import { ENNEMI, VIOLET } from '../world/couleurs.js';
import { createTracers, createRails, createSlashes, createDomes } from './beams.js';
import { createOndes } from './ondes.js';
import { createAnomalies } from './anomalies.js';
import { siteDe } from '../world/layout.js';

const LEVELS = {
  low:    { smoke: 384,  glow: 1024, solids: 128,  decals: 96,  shards: 1200, ghost: 550,  target: 1000, lev: 50, lights: 2, k: .45, blend: false },
  medium: { smoke: 768,  glow: 2048, solids: 288, decals: 160, shards: 3000, ghost: 1300, target: 2200, lev: 90, lights: 3, k: .7,  blend: true },
  high:   { smoke: 1280, glow: 4096, solids: 512, decals: 256, shards: 6000, ghost: 2400, target: 4200, lev: 150, lights: 4, k: 1,   blend: true, detail: true },
  ultra:  { smoke: 2048, glow: 6144, solids: 768, decals: 384, shards: 9000, ghost: 3600, target: 6500, lev: 220, lights: 4, k: 1.35, blend: true, detail: true },
};
const ICE = [.35, .69, .79], BLOOD = [1, .24, .03], ROUGE = new THREE.Color(ENNEMI).toArray(), VIO = new THREE.Color(VIOLET).toArray();
/** Teintes d'une trace : c lumière, v lueur (à multiplier), o onde au sol, b brume, e genre d'écho, k genre d'éclats. */
const T_BLEU = { c: ICE, v: [.42, .85, 1], o: [.34, .74, .9], b: [.62, .8, .88], e: ECHO.BLEU, k: 0 }, T_VIOLET = { c: VIO, v: [.52, .15, 1], o: [.45, .13, 1], b: [.70, .55, .88], e: ECHO.VIOLET, k: VERRE_VIOLET }, teinte = a => a?.trouble ? T_VIOLET : T_BLEU;
const R = (a = 1, b = 0) => b + Math.random() * (a - b), S = a => (Math.random() * 2 - 1) * a;
const place = new Float32Array(8), sunO = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), tx = new THREE.Vector3(), ty = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), XAX = new THREE.Vector3(1, 0, 0), DOWN = new THREE.Vector3(0, -1, 0), C = new THREE.Color();

export function createVfx(ctx) {
  const L = LEVELS[ctx.settings?.quality] || LEVELS.high; let K = L.k;
  const load = (f, srgb) => { const t = new THREE.TextureLoader(ctx.loader).load('assets/vfx/' + f + '.webp'); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t; };
  const tex = { sprites: load('sprites'), smokeA: load('smoke_a'), smokeB: load('smoke_b'), decalsC: load('decals_c', true), decalsN: load('decals_n') };
  const lp = Array.from({ length: 4 }, () => new THREE.Vector4()), lc = Array.from({ length: 4 }, () => new THREE.Vector3());
  /** Uniformes communs : le même objet { value } est partagé par tous les matériaux. */
  const U = { uTime: { value: 0 }, uLev: { value: .3 }, uWind: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3(.4, .7, .5).normalize() }, uSunCol: { value: new THREE.Vector3(1, 1, 1) }, uAmb: { value: new THREE.Vector3(.2, .22, .25) }, uEmis: { value: 1 }, uLP: { value: lp }, uLC: { value: lc },
    uDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uClip: { value: new THREE.Vector2(.1, 1000) }, uSoft: { value: 0 }, uFogColor: { value: new THREE.Vector3() }, uFogP: { value: new THREE.Vector3() } };

  const scene = new THREE.Scene(), front = new THREE.Scene(); scene.matrixAutoUpdate = front.matrixAutoUpdate = false;
  const P = createParticles(U, tex, L), shards = createShards(U, L.shards), tracers = createTracers(U, 160), rails = createRails(U, 3), slashes = createSlashes(U, 4), domes = createDomes(U, 4), ondes = createOndes(U, 5);
  scene.add(P.smoke.mesh, P.glow.mesh, shards.mesh, tracers.mesh, ...rails.list, ...slashes.list, ...domes.list, ...ondes.list); front.add(P.front.mesh);
  const holder = new THREE.Group(); holder.name = 'vfx'; holder.add(scene, front); // sans post-traitement : dessiné avec la scène
  // Dans la scène du jeu : ce qui doit recevoir lumière, ombre et occlusion.
  const solid = new THREE.Group(); solid.name = 'vfx-solides';
  const rubble = createSolids(U, rubbleGeometry(L.detail), new THREE.MeshStandardMaterial({ roughness: .93, flatShading: true }), L.solids);
  const lev = createSolids(U, rubbleGeometry(), new THREE.MeshStandardMaterial({ roughness: .93, flatShading: true }), L.lev); // même programme que les débris
  const brass = createSolids(U, casingGeometry(), new THREE.MeshStandardMaterial({ color: 0xc79a4a, roughness: .3, metalness: 1 }), 64, { lie: true });
  const decals = createDecals(U, tex, L.decals);
  solid.add(rubble.mesh, lev.mesh, brass.mesh, decals.mesh);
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
    best.position.copy(p); best.color.setRGB(r, g, b); best.distance = dist; const u = best.userData; u.t = 0; u.d = dur; u.i = i * (soft() ? .45 : 1); u.e = e; u.f = 0; best.intensity = u.i; return best;
  }
  function floorUnder(x, y, z, depth = 14) { const g = ctx.physics?.ground?.(x, z, y + .3); const h = typeof g === 'number' ? g : g?.y ?? g?.point?.y; return Number.isFinite(h) && h > y - depth ? h : ctx.physics ? -1e5 : y - 1.2; }
  /** Le point est-il au soleil ? Un seul rayon par effet ; la fumée née à l'ombre reste à l'ombre. */
  function sunlit(p) { const s = U.uSunDir.value; sunO.copy(p).addScaledVector(s, .15); q.sun = ctx.physics?.raycast?.(sunO, s, 90) ? .06 : 1; }
  function basis(n) { tx.crossVectors(Math.abs(n.y) > .9 ? XAX : UP, n).normalize(); ty.crossVectors(n, tx); }
  /** Vitesse dans un cône autour de n : along le long de l'axe, side en travers. */
  function cone(n, along, side) { const a = Math.random() * 6.283, s = side * Math.sqrt(Math.random()), c = Math.cos(a) * s, d = Math.sin(a) * s; q.vx = n.x * along + tx.x * c + ty.x * d; q.vy = n.y * along + tx.y * c + ty.y * d; q.vz = n.z * along + tx.z * c + ty.z * d; }

  /** Bouffée volumineuse. o : { n, size, grow, life, speed, spread, rgb, alpha, dir, rise, turb, etire } ; etire : allongée par sa vitesse, comme un jet. */
  function puffs(p, o) {
    const d = o.dir || UP; basis(d); const n = Math.max(1, Math.round((o.n || 1) * K));
    for (let i = 0; i < n; i++) { q.reset().at(p); cone(d, (o.speed || 0) * R(1, .3), o.spread || 0); const j = o.jitter || 0; q.x += S(j); q.y += S(j); q.z += S(j); q.life = o.life * R(1.25, .7); const s = o.size * R(1.3, .7); q.s0 = s * .45; q.s1 = s * (o.grow || 1.6); q.rv = S(.5); const c = o.rgb, l = R(1.1, .85); q.col(c[0] * l, c[1] * l, c[2] * l, o.alpha * R(1, .7)); q.tile = TILE.puff; q.add = 0; q.drag = o.drag ?? 3.2; q.grav = -(o.rise || 0); q.turb = o.turb ?? .06; q.stretch = o.etire || 0; smoke.emit(); }
  }
  /** Gerbe d'étincelles : rebondissent sur floor et refroidissent. */
  function sparks(p, dir, o = {}) {
    const n = Math.round((o.n || 20) * K), f = o.floor ?? floorUnder(p.x, p.y, p.z), sp = o.speed || 7, c = o.rgb || [1, .74, .36], e = o.gain || 9; basis(dir);
    for (let i = 0; i < n; i++) { q.reset().at(p); const k = R() ** 1.6; cone(dir, sp * (.25 + k), sp * (o.spread ?? .55) * (.3 + .7 * R())); q.life = (o.life || .8) * R(1.2, .25); q.s0 = q.s1 = (o.size || .012) * R(1.5, .6); q.col(c[0] * e, c[1] * e, c[2] * e, 1); q.tile = TILE.spark; q.stretch = o.stretch || .022; q.grav = o.grav ?? 9.8; q.floor = f; if (f < -9e4) q.drag = .6; glow.emit(); }
  }
  /** Grains projetés : traits courts de matière (terre, poudre, eau), éclairés, sans lueur ; ils retombent et se posent. */
  function grains(p, dir, n, speed, spread, size, c, alpha = .95, life = .8) { const f = floorUnder(p.x, p.y, p.z); basis(dir); for (let i = 0, m = n * K; i < m; i++) { const k = .3 + R() ** 1.5, l = R(1.1, .6); q.reset().at(p); cone(dir, speed * k, speed * spread * (.4 + .6 * R())); q.life = life * R(1.2, .5); q.s0 = q.s1 = size * R(.9, .3); q.col(c[0] * l, c[1] * l, c[2] * l, alpha); q.tile = TILE.drop; q.add = 0; q.stretch = .012; q.grav = 9.8; q.floor = f; glow.emit(); } }
  function glowAt(sys, p, r, g, b, s0, s1, life, tile = 0) { q.reset().at(p); if (tile === TILE.flare) q.rot = 0; q.life = life; q.s0 = s0; q.s1 = s1; q.col(r, g, b); q.tile = tile; sys.emit(); }
  function rocks(p, n, dirN, speed, side, size, r, g, b, life = 6, echarde) {
    const f = floorUnder(p.x, p.y, p.z), m = Math.round(n * K); basis(dirN);
    for (let i = 0; i < m; i++) { cone(dirN, speed * R(1, .25), side); const s = size * (.35 + R() ** 2.5 * 1.3), l = R(1.15, .75); rubble.emit(p.x + S(.03), p.y + S(.03), p.z + S(.03), q.vx, q.vy, q.vz, life * R(1.2, .7), s, S(16), f + s * (echarde ? .2 : .45), r * l, g * l, b * l, echarde); }
  }

  const GUN = { // couleur, taille, énergie, fumée, lumière
    carabine: { c: [1, .56, .22], s: .34, e: 10, sm: 1, li: 40, d: .040 }, pistolet: { c: [.62, .72, .9], s: .10, e: 2.6, sm: 1.4, li: 6, d: .035 },
    rail: { c: [.35, .74, 1], s: .62, e: 11, sm: 2, li: 150, d: .11 }, tourelle: { c: ROUGE, s: .42, e: 11, sm: 1, li: 30, d: .06, teint: 1 }, drone: { c: ROUGE, s: .22, e: 9, sm: .4, li: 16, d: .05, teint: 1 }, garde: { c: ROUGE, s: .32, e: 10, sm: .7, li: 15, d: .055, teint: 1 },
    ghost: { c: T_BLEU.v, s: .32, e: 8, sm: .5, li: 22, d: .05, teint: 1 }, violet: { c: T_VIOLET.v, s: .32, e: 9, sm: .5, li: 26, d: .05, teint: 1 },
  };
  /** Celui qui tire et celui qu'on touche, annoncés par le jeu juste avant l'effet : la flamme et les éclats prennent la couleur de son camp. */
  const tireur = { a: null, t: -1 }, touche = { a: null, t: -1 }, frais = x => x.t === time ? x.a : null, CAMP = { guard: 'garde', drone: 'drone', turret: 'tourelle' }, camp = a => a?.kind === 'ghost' ? a.trouble ? 'violet' : 'ghost' : CAMP[a?.kind];
  let lastTile = 0;
  /** o : { vel, mine } ; vel fait suivre la flamme à l'arme du joueur en mouvement. */
  function muzzle(pos, dir, weaponId, o) {
    const g = GUN[!o && camp(frais(tireur)) || weaponId] || GUN.carabine, near = o?.mine || ctx.camera && pos.distanceToSquared(ctx.camera.position) < 3.2, sys = near ? P.front : glow, dim = soft() ? .4 : 1, ads = o?.ads ?? 0, big = R(1.3, .72), s = g.s * (near ? .62 : 1) * big * (1 - .45 * ads), e = g.e * dim * (near ? .6 : 1) / Math.sqrt(big) * (1 - .4 * ads), vel = o?.vel;
    v1.copy(dir).normalize(); v2.copy(pos).addScaledVector(v1, s * .22); lastTile = (lastTile + 1 + (Math.random() * 3 | 0)) % 4; // jamais deux fois la même étoile de suite
    const suit = () => { if (vel) { q.vx += vel.x; q.vy += vel.y; q.vz += vel.z; } };
    q.reset().at(v2); suit(); q.life = g.d; q.s0 = s * .95; q.s1 = s * 1.2; q.tile = TILE.flash + lastTile; q.col(g.c[0] * e, g.c[1] * e, g.c[2] * e); sys.emit(); // étoile de face
    q.reset().at(v2); suit(); q.life = g.d * .7; q.s0 = s * .34; q.s1 = s * .2; q.tile = TILE.glow; if (g.teint) q.col(e * (.35 + g.c[0] * .7), e * (.35 + g.c[1] * .7), e * (.35 + g.c[2] * .7)); else q.col(e * 1.1, e * .85, e * .55); sys.emit(); // cœur blanc
    q.reset().at(v2); suit(); q.life = g.d * 1.7; q.s0 = s * 1.9; q.s1 = s * 2.7; q.tile = TILE.glow; q.col(g.c[0] * e * .15, g.c[1] * e * .15, g.c[2] * e * .15); sys.emit();
    if (!near) for (let i = 0; i < 2; i++) { q.reset().at(pos); q.x += v1.x * s * .25; q.y += v1.y * s * .25; q.z += v1.z * s * .25; q.vx = v1.x * 1.5; q.vy = v1.y * 1.5; q.vz = v1.z * 1.5; q.life = g.d * R(1.3, .9); q.s0 = s * R(1, .7); q.s1 = s * .5; q.stretch = s * R(.62, .4); q.tile = TILE.side + i; q.col(g.c[0] * e * .9, g.c[1] * e * .9, g.c[2] * e * .9); sys.emit(); } // langue de feu de profil : étirée le long du canon par sa vitesse
    else if (weaponId !== 'pistolet') { basis(v1); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 1.57 + S(.55), c = Math.cos(a), d = Math.sin(a), k = R(9, 4); q.reset().at(pos); q.vx = (tx.x * c + ty.x * d) * k + v1.x * 3; q.vy = (tx.y * c + ty.y * d) * k + v1.y * 3; q.vz = (tx.z * c + ty.z * d) * k + v1.z * 3; q.life = Math.min(.024, g.d * .6); q.s0 = s * .2; q.s1 = s * .08; q.stretch = s * .09; q.tile = TILE.side + (i & 1); q.col(g.c[0] * e * .7, g.c[1] * e * .7, g.c[2] * e * .7); sys.emit(); } } // évents du frein de bouche, une image
    light(v2, g.c[0], g.c[1], g.c[2], g.li * (.8 + .3 * big), weaponId === 'rail' ? 26 : 13, g.d * 1.4, 1.1);
    if (g.sm >= .5) { // le gaz : un jet qui part avec la balle, deux souffles de côté, puis un voile qui monte. Mince devant le joueur : la cible reste visible.
      const a = near ? .5 : 1; puffs(v2, { n: 2.6, size: s * .62, grow: 2.2, life: .42, speed: 9.5, spread: 1, rgb: [.60, .59, .58], alpha: .42 * a, dir: v1, drag: 7, etire: .16 }); puffs(v2, { n: g.sm * 1.4, size: s * .7, grow: 2.4, life: 1.3, speed: 2.4, spread: .7, rgb: [.62, .63, .66], alpha: .26 * a, dir: v1, rise: .4, turb: .1 });
      if (!near) { basis(v1); for (let i = -1; i < 2; i += 2) { q.reset().at(v2); q.vx = tx.x * i * 4.5 + v1.x; q.vy = tx.y * i * 4.5 + v1.y + .4; q.vz = tx.z * i * 4.5 + v1.z; q.drag = 8; q.life = R(.6, .35); q.s0 = s * .22; q.s1 = s * .95; q.stretch = .2; q.tile = TILE.puff; q.add = 0; q.col(.6, .59, .58, .34); smoke.emit(); } }
    }
    if (weaponId === 'pistolet') return;
    sparks(v2, v1, { n: near ? 6 : 7, speed: 11, spread: .35, life: .14, size: .004, grav: 4, floor: -1e5, rgb: g.teint && g.c });
    if (weaponId === 'rail') {
      sparks(v2, v1, { n: 46, speed: 9, spread: 1, life: .5, rgb: [.4, .75, 1], floor: -1e5, grav: 1 }); post()?.shock?.(v2, { radius: 5, strength: 1, ms: 380 }); post()?.heat?.(v2, { radius: .6, strength: .8, ms: 900 }); post()?.pulse?.('speed', .7, 200);
      if (near) post()?.flash?.('#9fd8e6', .12, 70); basis(v1); for (let i = 0, n = Math.round(10 * K); i < n; i++) { const a = i / n * 6.283; q.reset().at(v2); q.vx = (tx.x * Math.cos(a) + ty.x * Math.sin(a)) * 4; q.vy = (tx.y * Math.cos(a) + ty.y * Math.sin(a)) * 4; q.vz = (tx.z * Math.cos(a) + ty.z * Math.sin(a)) * 4; q.drag = 5; q.life = R(1.1, .6); q.s0 = .06; q.s1 = .34; q.rv = S(.5); q.tile = TILE.puff; q.add = 0; q.col(.6, .68, .72, .16); smoke.emit(); } // couronne de vapeur
      const f = floorUnder(pos.x, pos.y, pos.z, 2.6); if (f > -9e4) { v3.set(pos.x, f + .08, pos.z); for (let i = 0, n = Math.round(14 * K); i < n; i++) { const a = i / n * 6.283 + R(.2); q.reset().at(v3); q.vx = Math.cos(a) * 7; q.vz = Math.sin(a) * 7; q.vy = R(.5); q.drag = 3.4; q.life = R(1.6, .9); q.s0 = .12; q.s1 = .6; q.rv = S(.4); q.tile = TILE.puff; q.add = 0; q.col(.42, .4, .37, .3); smoke.emit(); } } // le souffle soulève la poussière
    }
  }
  /** Filet de fumée du canon chaud. k : chaleur 0..1. */
  function wisp(pos, vel, k = 1) { q.reset().at(pos); q.vx = vel.x * .85 + S(.05); q.vy = vel.y * .85 + .22; q.vz = vel.z * .85 + S(.05); q.drag = 2.2; q.grav = -.5; q.turb = .05; q.life = R(1, .6); q.s0 = .016; q.s1 = .075 + .07 * k; q.rv = S(.8); q.tile = TILE.puff; q.add = 0; q.col(.72, .73, .76, .12 + .26 * k); smoke.emit(); }
  const TR = { carabine: [430, 1.25, .8, .42, .0085], pistolet: [380, .6, .7, .85, .006], garde: [240, ...ROUGE, .014], tourelle: [260, ...ROUGE, .02], drone: [220, ...ROUGE, .012], ghost: [280, .4, .8, 1, .012], violet: [280, ...T_VIOLET.v, .013], enemy: [240, ...ROUGE, .014] };
  function tracer(a, b, kind = 'carabine') {
    if (kind === 'rail') { rails.fire(a, b, .3, .68, .92); // points d'ionisation le long du trajet proche
      v1.subVectors(b, a); const l = v1.length(); v1.normalize(); for (let i = 0, n = 46 * K; i < n; i++) { const d = R() ** 1.6 * Math.min(l, 45); q.reset(); q.x = a.x + v1.x * d + S(.06); q.y = a.y + v1.y * d + S(.06); q.z = a.z + v1.z * d + S(.06); q.vx = S(.5); q.vy = S(.5) + .15; q.vz = S(.5); q.drag = 2; q.turb = .06; q.life = R(1.3, .35); q.s0 = .014; q.s1 = .002; q.col(1.3, 2.7, 3.4); glow.emit(); }
      return; }
    if (kind === 'ghost') { const x = frais(tireur); if (x?.kind === 'remote' && x.color != null) { C.set(x.color); tracers.put(a, b, 280, C.r, C.g, C.b, .012); return; } if (x?.trouble) kind = 'violet'; } // un joueur en direct n'est pas une trace : sa couleur à lui
    const t = TR[kind] || TR.carabine; tracers.put(a, b, t[0], t[1], t[2], t[3], t[4]);
  }
  function shell(pos, vel, kind) { const s = kind === 'rail' ? .0085 : kind === 'pistolet' ? .0044 : .0049; if (ctx.settings?.quality === 'low' && Math.random() < .5) return;
    brass.emit(pos.x, pos.y, pos.z, vel.x, vel.y, vel.z, 24, s, S(26) + 8, floorUnder(pos.x, pos.y, pos.z) + s, 1, 1, 1);
    q.reset().at(pos); q.vx = vel.x * .3; q.vy = vel.y * .3 + .2; q.vz = vel.z * .3; q.life = .5; q.s0 = .02; q.s1 = .09; q.tile = TILE.puff; q.add = 0; q.drag = 3; q.col(.7, .7, .7, .12); smoke.emit(); }

  const DUST = { concrete: [.60, .575, .535], rock: [.47, .45, .42], wood: [.38, .285, .19], sable: [.66, .50, .33], tissu: [.40, .37, .33], grass: [.26, .21, .14], dirt: [.33, .25, .18], snow: [.9, .93, .98] };
  /** Au désert, la terre est du sable. */
  const matiere = s => (s === 'dirt' || s === 'grass') && siteDe(ctx.era)?.id === 'desert' ? 'sable' : s;
  function impact(point, normal, surf = 'concrete', o = {}) {
    const surface = matiere(surf);
    const pw = o.power ?? 1, n = v1.copy(normal).normalize(), D = !o.mover, s = Math.sqrt(pw) * loin(point), // plus gros quand c'est loin : l'impact doit se lire à trente mètres
       p = v2.copy(point).addScaledVector(n, .02); sunlit(p);
    if (surface === 'metal') {
      const d = v3.copy(n); if (o.dir) d.copy(o.dir).reflect(n).lerp(n, .45).normalize(); const dd = _dir.copy(d);
      sparks(p, dd, { n: 46 * pw, speed: 9 * s, spread: .65, life: 1.5, size: .012, gain: 14, stretch: .026 }); sparks(p, n, { n: 20 * pw, speed: 3.2, spread: 1.2, life: 1.7, size: .010, gain: 13, stretch: .03 }); // les plus lourdes tombent au pied et y rebondissent
      glowAt(glow, p, 11, 6.5, 2.8, .07 * s, .17 * s, .05); light(p, 1, .62, .28, 7 * pw, 5, .11);
      puffs(p, { n: 2, size: .12 * s, grow: 2.6, life: .5, speed: 5, spread: 1.2, rgb: [.36, .36, .38], alpha: .5, dir: dd, drag: 6, etire: .2 }); puffs(p, { n: 2, size: .14 * s, grow: 3, life: 1.8, speed: .5, spread: .2, rgb: [.42, .42, .44], alpha: .3, dir: n, rise: .55, turb: .12 }); rocks(p, 3 * pw, dd, 5, 2.4, .009 * s, .3, .3, .31, 5);
      if (D) { decals.put(point, n, 3 + (Math.random() * 2 | 0), .42 * s); _glowSpot(p, n, .05 * s); }
    } else if (surface === 'glass') {
      basis(n); for (let i = 0, m = 34 * pw * K; i < m; i++) { q.reset().at(p); cone(n, R(5, .6), 2.4); q.life = R(1.1, .5); q.s0 = q.s1 = (.016 + R() ** 3 * .05) * s; q.rv = S(16); q.tile = TILE.sliver; q.add = 0; q.grav = 9.8; q.floor = -1e5; q.col(1.1, 1.35, 1.45, .75); glow.emit(); }
      sparks(p, n, { n: 9, speed: 4, spread: .9, life: .25, rgb: [.8, .95, 1], gain: 3, size: .005 }); puffs(p, { n: 3, size: .16 * s, grow: 2.2, life: .7, speed: 4, spread: 1, rgb: [.8, .86, .9], alpha: .3, dir: n, drag: 5, etire: .16 });
      if (D) { grains(p, n, 16, 5, .7, .009 * s, [1.2, 1.4, 1.5], .8, .9); decals.put(point, n, 5 + (Math.random() * 2 | 0), .85 * s); }
    } else if (surface === 'water') {
      // la colonne d'abord : des filets étirés qui montent droit, ralentissent et retombent ; puis la couronne, la bruine, et l'écume qui s'étale
      const h = Math.sqrt(s * pw); for (let i = 0, m = Math.round(13 * K); i < m; i++) { const w = 1 - i / m, l = R(1.05, .8); q.reset().at(point); q.x += S(.05) * s; q.z += S(.05) * s; q.vx = S(.55) * h; q.vz = S(.55) * h; q.vy = (2.2 + 4.6 * w) * h * R(1.1, .85); q.grav = 9.8; q.drag = .5; q.life = .5 + .55 * w; q.delay = i * .006; q.s0 = .05 * s; q.s1 = R(.26, .15) * s; q.stretch = .16; q.tile = TILE.puff; q.add = 0; q.turb = .02; q.col(.82 * l, .90 * l, .96 * l, .95); smoke.emit(); }
      for (let i = 0, m = Math.round(16 * K); i < m; i++) { const a = i / m * 6.283 + R(.5), v = R(1.9, 1) * h; q.reset().at(point); q.y += .02; q.vx = Math.cos(a) * v; q.vz = Math.sin(a) * v; q.vy = R(2.8, 1.5) * h; q.grav = 9.8; q.life = R(.62, .42); q.s0 = .025 * s; q.s1 = R(.13, .07) * s; q.stretch = .22; q.tile = TILE.puff; q.add = 0; q.col(.84, .92, .97, .8); smoke.emit(); }
      grains(point, UP, 60 * pw, 6.2 * h, .34, .013 * s, [1.1, 1.25, 1.35], .9, 1.2); basis(UP); for (let i = 0, m = 30 * pw * K; i < m; i++) { q.reset().at(point); cone(UP, R(5.8, 1.5) * h, 1.5); q.life = R(1.1, .6); q.s0 = q.s1 = (.006 + R() ** 3 * .012) * s; q.stretch = .010; q.tile = TILE.drop; q.add = 0; q.grav = 9.8; q.floor = point.y - .02; q.col(.85, .95, 1, .9); glow.emit(); }
      puffs(point, { n: 4, size: .32 * s, grow: 2.2, life: 1.9, speed: 1.5, spread: .6, rgb: [.8, .86, .92], alpha: .32, dir: UP, rise: -.1, turb: .12 });
      for (let i = 0, m = Math.round(18 * K); i < m; i++) { const a = i / m * 6.283 + R(.3), v = R(1.5, .9) * h; q.reset().at(point); q.y += .03; q.vx = Math.cos(a) * v; q.vz = Math.sin(a) * v; q.drag = 1.7; q.delay = .04 + R(.05); q.life = R(2.3, 1.2); q.s0 = .07 * s; q.s1 = R(.34, .2) * s; q.tile = TILE.puff; q.add = 0; q.col(.86, .93, .97, .34); smoke.emit(); }
    } else {
      const c = DUST[surface] || DUST.concrete, sn = surface === 'snow', wd = surface === 'wood', soil = surface === 'grass' || surface === 'dirt';
      const jet = v3.copy(n); if (o.dir) jet.copy(o.dir).reflect(n).lerp(n, .55).normalize(); const jd = _dir.copy(jet); // la gerbe part du côté où ricoche la balle
      const doux = sn || soil || surface === 'sable' || surface === 'tissu', v = doux ? .78 : wd ? .72 : 1; basis(jd); // trois temps : des jets étroits qui filent, le nuage qui s'ouvre, puis le voile qui retombe
      for (let i = 0, m = Math.max(2, Math.round(6 * K * Math.sqrt(pw))); i < m; i++) { const l = R(1.05, .55), w = R(1, .35), e = i / m; q.reset().at(p); cone(jd, R(13, 7) * w * s * v, 3.4 * v); q.drag = R(8, 5.5); q.grav = doux ? 5 : 1.4; q.life = R(1, .5) * (.7 + .5 * w); q.s0 = .07 * s; q.s1 = R(.52, .3) * s * v; q.stretch = .14; q.tile = TILE.puff; q.add = 0; q.turb = .05; q.delay = e * .02; q.col(c[0] * l, c[1] * l, c[2] * l, R(1.5, 1)); smoke.emit(); }
      grains(p, jd, sn ? 26 : 20, 6.5 * s, .5, .011 * s, sn ? [.95, 1, 1.08] : [c[0] * .55, c[1] * .55, c[2] * .55], sn ? .8 : .95);
      puffs(p, { n: wd ? 2 : 4, size: .42 * s * v, grow: 2.1, life: 1.5, speed: 1.9 * s, spread: .9, rgb: [c[0] * .92, c[1] * .92, c[2] * .92], alpha: 1, dir: n, rise: -.12, turb: .1 });
      puffs(p, { n: 2, size: .46 * s, grow: 2.5, life: 3.2, speed: .6, spread: .5, rgb: c, alpha: .4, dir: n, rise: -.1, turb: .16 });
      if (!sn) { basis(n); for (let i = 0; i < 3 * K; i++) { q.reset().at(p); q.x += S(.05); q.z += S(.05); q.vx = n.x * .35 + S(.15); q.vz = n.z * .35 + S(.15); q.vy = -R(.7, .2); q.grav = .9; q.delay = R(.25, .06); q.life = R(1.5, .8); q.s0 = .03 * s; q.s1 = .15 * s; q.stretch = .5; q.tile = TILE.puff; q.add = 0; q.col(c[0] * .85, c[1] * .85, c[2] * .85, .42); smoke.emit(); } } // la poudre coule du trou
      basis(jd); for (let i = 0; i < 4; i++) { q.reset().at(p); cone(jd, 5.2, .9); q.life = .34; q.s0 = .06 * s; q.s1 = .42 * s; q.tile = TILE.speck; q.add = 0; q.drag = 2.5; q.grav = 3; q.col(c[0] * .42, c[1] * .42, c[2] * .42, .9); glow.emit(); }
      if (wd) { rocks(p, 13 * pw, jd, 3.9 * s, 1.9, .021 * s, .60, .40, .21, 9, true); rocks(p, 7 * pw, n, 2.2 * s, 1.3, .017 * s, .30, .18, .09, 9, true); grains(p, jd, 22, 4.2 * s, .7, .012 * s, [.62, .44, .25], .95, 1.1); }
      else if (soil) { rocks(p, 14 * pw, jd, 4.6 * s, 1.7, .034 * s, c[0] * .42, c[1] * .40, c[2] * .38, 9); grains(p, n, 34, 4.4 * s, .55, .020 * s, [c[0] * .40, c[1] * .38, c[2] * .36], 1, 1.2); if (surface === 'grass') rocks(p, 9, n, 3 * s, 1.6, .013 * s, .10, .15, .035, 7, true); } // mottes sombres, et brins d'herbe arrachés
      else if (surface === 'sable') grains(p, jd, 60, 4.6 * s, .6, .014 * s, [c[0] * .8, c[1] * .8, c[2] * .8], 1, 1.3); // le sable ne fait pas de cailloux : une gerbe de grains qui retombe
      else if (surface === 'tissu') { rocks(p, 6, jd, 2.2 * s, 1.4, .010 * s, c[0] * .6, c[1] * .6, c[2] * .6, 4, true); }
      else { rocks(p, (sn ? 7 : 11) * pw, jd, 5.4 * s, 2.2, (sn ? .024 : .032) * s, c[0] * .78, c[1] * .78, c[2] * .78, 9); if (!sn) rocks(p, 9 * pw, n, 2.6 * s, 1.6, .022 * s, c[0] * .42, c[1] * .41, c[2] * .40, 9); } // éclats clairs qui filent, morceaux d'ombre qui tombent au pied
      if (surface === 'concrete' || surface === 'rock') { sparks(p, jd, { n: 12 * pw, speed: 9, spread: .7, life: .3, size: .008 * s, gain: 11 }); glowAt(glow, p, 9, 5.4, 2.4, .08 * s, .24 * s, .05); if (pw > 1.5) { light(p, .7, .85, 1, 40, 9, .14); rocks(p, 18, jd, 8, 4, .05, c[0], c[1], c[2], 7); puffs(p, { n: 5, size: .8, grow: 2.3, life: 4.2, speed: 2.4, spread: 1.6, rgb: c, alpha: .5, dir: n, rise: .02, turb: .2 }); post()?.shock?.(p, { radius: 2.6, strength: .5, ms: 280 }); } }
      if (D && (surface === 'concrete' || surface === 'rock')) decals.put(point, n, 15, .5 * s, 30, .42); // auréole sombre : l'éclat clair ressort dessus
      if (D) decals.put(point, n, surface === 'concrete' ? (pw > 1.8 ? 14 : Math.random() * 3 | 0) : surface === 'rock' ? 9 : wd ? 7 : sn ? 8 : soil || surface === 'sable' || surface === 'tissu' ? 10 : 0, (soil || surface === 'sable' ? .4 : sn ? .5 : wd ? .5 : .85) * s, 45, 1, wd ? 0 : undefined);
    }
  }
  const _dir = new THREE.Vector3(), _g = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), loin = p => ctx.camera ? 1 + Math.min(1.1, Math.max(0, ctx.camera.position.distanceTo(p) - 6) * .035) : 1;
  function _glowSpot(p, n, s) { q.reset().at(p); q.life = 1.1; q.s0 = q.s1 = s; q.col(5, 1.5, .3); glow.emit(); } // métal encore rouge

  function hitActor(point, dir, { part = 'body', kind = 'guard', lethal = false } = {}) {
    const back = _dir.copy(dir).negate().normalize(), head = part === 'head', ghost = kind === 'ghost', tg = kind === 'target', bot = kind === 'drone' || kind === 'turret';
    if (ghost) { const X = teinte(frais(touche)), L = X.v; sparks(point, back, { n: head ? 34 : 18, speed: 5, spread: .9, life: .5, rgb: L, gain: 6, size: .007, grav: 2, floor: -1e5 }); slivers(point, back, head ? 26 : 13, 4.5, X.c, 1.6); glowAt(glow, point, L[0] * 3.8, L[1] * 3.8, L[2] * 3.8, .1, .3, .1); light(point, ...X.c, 6, 4, .12); if (head) post()?.impactFrame?.({ strength: .25, point, style: 'invert' }); return; }
    const c = tg ? BLOOD : [1, .72, .4], fort = head || lethal, z = loin(point); basis(back);
    sparks(point, back, { n: bot ? 46 : fort ? 40 : 24, speed: bot ? 8 : fort ? 8.5 : 6.5, spread: .75, life: bot ? 1 : .5, rgb: c, gain: 14, size: .013 * z });
    if (!bot) { sparks(point, dir, { n: fort ? 20 : 9, speed: fort ? 11 : 7, spread: .35, life: .28, rgb: c, gain: 6, size: .006 });
      puffs(point, { n: 3, size: .2 * z, grow: 2.2, life: .5, speed: 3.4, spread: .8, rgb: tg ? [.42, .12, .06] : [.46, .43, .39], alpha: .75, dir: back, drag: 5, etire: .22 }); // l'étoffe crache sa poussière vers le tireur
      puffs(point, { n: fort ? 7 : 4, size: (fort ? .32 : .2) * z, grow: 2.2, life: fort ? 1.2 : .8, speed: fort ? 4 : 2.6, spread: .6, rgb: tg ? [.10, .03, .018] : [.05, .05, .055], alpha: .55, dir: v1.copy(dir).normalize(), rise: -.6, etire: .2 }); // brume sombre, côté sortie
      rocks(point, fort ? 9 : 4, fort ? v1 : back, fort ? 6 : 3, 1.6, .017, .07, .07, .075, 4); if (lethal && !tg) post()?.shock?.(point, { radius: head ? 1.5 : 1, strength: head ? .5 : .3, ms: 200 }); }
    else puffs(point, { n: 2, size: .22, life: 1.2, speed: .8, rgb: [.12, .12, .13], alpha: .55, dir: UP, rise: .8 });
    glowAt(glow, point, c[0] * 7, c[1] * 7, c[2] * 7, .05, (head ? .46 : lethal ? .38 : .24) * z, .07); light(point, c[0], c[1], c[2], head ? 14 : 8, 5, .12);
    if (head) { glowAt(glow, point, c[0] * 5, c[1] * 5, c[2] * 5, .3, .75, .1, TILE.flare); if (!tg && lethal) post()?.impactFrame?.({ strength: .28, point, style: 'ink' }); }
    if (lethal && bot) explosion(point, 2.1);
  }
  function slivers(p, d, n, speed, c, life) { basis(d); for (let i = 0, m = n * K; i < m; i++) { q.reset().at(p); cone(d, R(speed, .4), speed * .55); q.life = life * R(1, .5); q.s0 = .012 + R() ** 3 * .05; q.s1 = q.s0 * .5; q.rv = S(9); q.tile = TILE.sliver; q.add = 1; q.drag = 4.5; q.grav = .5; q.turb = .05; q.col(c[0] * 2.4, c[1] * 2.4, c[2] * 2.4); glow.emit(); } }

  let dernierCri = -9;
  /** Boule de feu à plusieurs couches, souffle au sol, débris qui retombent en fumant, colonne qui reste, foyers et brûlure. Tout part d'un coup, avec des retards : aucun travail ensuite. */
  function explosion(point, radius = 5) {
    const r = radius, k = r / 5, m = Math.min(1.15, .4 + k * .6) * K, rk = Math.sqrt(k), f = floorUnder(point.x, point.y, point.z, 5), onG = f > -9e4 && point.y - f < r * .6, p = _dir.copy(point); const px = p.x, py = p.y, pz = p.z; sunlit(p);
    // la place libre autour : huit rayons ; le feu se couche le long des murs au lieu d'être tranché par eux
    const biais = R(6.283); if (ctx.physics?.raycast) for (let i = 0; i < 8; i++) { v1.set(Math.cos(i * .7854), .12, Math.sin(i * .7854)).normalize(); const h = ctx.physics.raycast(p, v1, r * 1.1); place[i] = h ? Math.max(.12, Math.min(1, (h.distance ?? h.dist ?? h.t ?? r) / (r * 1.1))) : 1; } else place.fill(1);
    const libre = a => place[Math.round(a / .7854) & 7], elan = a => (.82 + .38 * Math.cos(a - biais)) * libre(a); let ox = 0, oz = 0; for (let i = 0; i < 8; i++) { ox -= Math.cos(i * .7854) * (1 - place[i]); oz -= Math.sin(i * .7854) * (1 - place[i]); } ox *= r * .09; oz *= r * .09;
    v3.set(px + ox, py + r * .16, pz + oz); light(v3, 1, .50, .17, 420 * k * k, r * 6.5, .95, 1.6); { const feuLong = light(v3, 1, .36, .09, 150 * k * k, r * 4.5, 4.2, 1.2); feuLong.userData.f = .45; } const doux0 = soft() ? .3 : 1; glowAt(glow, p, 22 * doux0, 12 * doux0, 5 * doux0, r * .4, r * .95, .07); glowAt(glow, p, 1.5, .42, .07, r * .9, r * 2.1, .5); glowAt(glow, p, 7 * doux0, 3 * doux0, .9 * doux0, r * .7, r * 1.6, .10, TILE.flare);
    // la fumée qui prend le relais : née derrière le feu, elle est déjà là quand il s'éteint, et le feu l'éclaire du dedans
    for (let i = 0, n = Math.round(13 * m); i < n; i++) { const a = i * 2.4 + biais, l = Math.sqrt(i / n) * .46 * elan(a), h = R(.78, .16) * (1.25 - l); q.reset(); q.x = px + ox + Math.cos(a) * l * r; q.y = py + r * h; q.z = pz + oz + Math.sin(a) * l * r; q.vx = Math.cos(a) * 1.1 * rk; q.vz = Math.sin(a) * 1.1 * rk; q.vy = R(1.9, .8) * rk * (.25 + h); q.drag = .55; q.turb = .3; q.delay = .16 + i / n * .5; q.life = R(6.4, 3.6) * (.6 + .4 * Math.min(1, k)); q.s0 = r * R(.40, .28); q.s1 = r * R(.86, .58); q.rv = S(.35); q.tile = TILE.puff; q.add = 0; const c = R(.115, .05); q.col(c * 1.05, c * .97, c * .89, 1.35); smoke.emit(); }
    const feu = (dx, dy, dz, s, life, tile, delay, up = .7) => { q.reset(); q.x = px + dx; q.y = py + dy; q.z = pz + dz; q.vx = dx * 1.2; q.vy = dy * .9 + up * k; q.vz = dz * 1.2; q.drag = 1.9; q.life = life; q.s0 = s * .8; q.s1 = s * 1.45; q.rot = S(.5); q.rv = S(.3); q.tile = tile; q.add = 1.1; q.delay = delay; q.col(.13, .12, .115, 1); smoke.emit(); };
    feu(ox + S(r * .1), r * .32, oz + S(r * .1), r * .76, 2.7, TILE.fire, 0, 1.2); feu(ox + S(r * .2), r * .5, oz + S(r * .2), r * .56, 2.5, TILE.jet, .03, 5); feu(ox + S(r * .24), r * .58, oz + S(r * .24), r * .52, 2.3, TILE.fire, .10, 2.2);
    for (let i = 0, n = Math.round(7 * m) + 1; i < n; i++) { const a = i / n * 6.283 + R(.9), c = Math.cos(a), d = Math.sin(a), e = elan(a), l = R(.50, .22) * e; feu(ox + c * r * l, S(r * .12) + r * .14, oz + d * r * l, r * R(.52, .28) * (.6 + .4 * e), R(2.6, 1.3), i & 1 ? TILE.jet : TILE.fire, R(.09), .5 + R(.9)); }
    // langues de feu projetées : elles partent vite, chacune à sa portée, et leur fumée retombe en arc
    for (let i = 0, n = Math.round(7 * m); i < n; i++) { const a = i / n * 6.283 + R(1), h = R(.95, .2), w0 = Math.sqrt(1 - h * h), c = Math.cos(a) * w0, d = Math.sin(a) * w0, v = R(24, 9) * rk * Math.min(1, .25 + .85 * k) * (h > .75 ? 1 : elan(a)); for (let j = 0; j < 3; j++) { q.reset().at(p); q.x += ox + c * r * .2; q.y += h * r * .2; q.z += oz + d * r * .2; const w = v * (1 - j * .2); q.vx = c * w; q.vy = h * w; q.vz = d * w; q.drag = 3.4; q.grav = j ? 1.6 : 2.6; q.life = R(2.3, 1.3); q.s0 = r * .08; q.stretch = .012; q.s1 = r * (.33 - j * .05); q.rv = S(.6); q.tile = TILE.jet; q.add = 1.2 - j * .1; q.col(.11, .10, .10, .95); smoke.emit(); } }
    // colonne noire : large, elle monte, penche avec le vent et reste ; sa base continue de naître au sol
    for (let i = 0, n = Math.round(19 * m), T = 5.2 * Math.min(1, .25 + .75 * k); i < n; i++) { const h = i / n, l = .10 + .26 * (1 - h) ** 2; q.reset(); q.x = px + ox + S(r * l); q.y = py + r * (.46 - .42 * h); q.z = pz + oz + S(r * l); q.vy = R(3.2, 1.8) * rk * (1.2 - .8 * h); q.vx = S(.4); q.vz = S(.4); q.drag = .43; q.turb = .4; q.delay = .62 + h * T; q.life = R(10.5, 6.5) * (.45 + .55 * Math.min(1, k)); q.s0 = r * R(.40, .28) * (1 - .55 * h); q.s1 = r * R(1.1, .7); q.rv = S(.35); q.tile = TILE.puff; q.add = 0; const c = R(.15, .055); q.col(c * 1.04, c * .97, c * .9, 1.4 - .5 * h); smoke.emit(); }
    if (onG) {
      // jupe de poussière : elle rase le sol, s'enroule et retombe
      v3.set(px, f + .1, pz); for (let i = 0, n = 26 * m; i < n; i++) { const a = i / n * 6.283 + R(.25), l = R(1.15, .7); q.reset().at(v3); q.vx = Math.cos(a) * r * 3.9 * l; q.vz = Math.sin(a) * r * 3.9 * l; q.vy = R(1.6, .4) * rk; q.drag = 3.2; q.grav = .25; q.turb = .08; q.life = R(3.6, 1.8); q.s0 = r * .07; q.s1 = r * R(.40, .24); q.rv = S(.5); q.stretch = .05; q.tile = TILE.puff; q.add = 0; const g = R(.48, .32); q.col(g, g * .94, g * .86, .7); smoke.emit(); }
      // brume de poussière : elle reste au ras du sol après le feu
      for (let i = 0, n = 9 * m; i < n; i++) { const a = R(6.283), l = r * R(1.05, .3); q.reset(); q.x = px + Math.cos(a) * l; q.z = pz + Math.sin(a) * l; q.y = f + r * .12; q.vx = Math.cos(a) * .9; q.vz = Math.sin(a) * .9; q.vy = .12; q.drag = .5; q.turb = .15; q.delay = R(.9, .3); q.life = R(7.5, 4.5); q.s0 = r * .26; q.s1 = r * R(.62, .42); q.rv = S(.2); q.tile = TILE.puff; q.add = 0; q.col(.34, .315, .28, .55); smoke.emit(); }
      decals.put(v3.set(px, f, pz), UP, 11, r * 1.5, 70, 1); decals.put(v3.set(px + S(.2), f + .003, pz + S(.2)), UP, 11, r * .8, 70, 1);
      // foyers : quelques flammes basses qui meurent, et des braises posées
      for (let i = 0, n = Math.round(4 * m); i < n; i++) { const a = i / n * 6.283 + R(1.2), l = r * R(.62, .2), x = px + Math.cos(a) * l, z = pz + Math.sin(a) * l, T = R(4.2, 2.4); for (let t = .7; t < T; t += .3) { const g = 1 - t / T * .6; q.reset(); q.x = x + S(.12); q.z = z + S(.12); q.y = f + .16; q.delay = t + R(.1); q.vy = .9; q.drag = 1; q.life = R(.95, .6); q.s0 = .10 * g * rk; q.s1 = .46 * g * rk; q.rv = S(.8); q.tile = R() < .5 ? TILE.fire : TILE.jet; q.add = 1.2; q.col(.10, .095, .09, .8); smoke.emit(); } }
      for (let i = 0, n = 34 * m; i < n; i++) { const a = R(6.283), l = r * Math.sqrt(R()) * .8; q.reset(); q.x = px + Math.cos(a) * l; q.y = f + .02; q.z = pz + Math.sin(a) * l; q.delay = R(.5, .2); q.life = R(6, 2); q.s0 = R(.03, .012); q.s1 = .008; q.tile = TILE.ember; q.col(4.5, 1.05, .14); glow.emit(); }
    }
    // débris : gravats clairs, tôles sombres, et de gros morceaux qui traînent leur fumée jusqu'au sol
    rocks(p, 46 * Math.min(1, m), UP, 12 * rk, 9 * rk, .05 * rk, .32, .31, .29, 8); rocks(p, 22 * Math.min(1, m), UP, 9 * rk, 12 * rk, .10 * rk, .045, .042, .04, 9);
    for (let i = 0, n = Math.round(6 * m); i < n; i++) {
      const a = i / n * 6.283 + R(.9), hs = R(9, 4.5) * rk, hx = Math.cos(a) * hs, hz = Math.sin(a) * hs, hy = R(12, 7) * rk, F = f > -9e4 ? f : py - 9, tf = Math.min(2.4, (hy + Math.sqrt(hy * hy + 19.62 * Math.max(.1, py - F))) / 9.81), s = R(.15, .08) * rk;
      rubble.emit(px, py, pz, hx, hy, hz, 10, s, S(12), F + s * .45, .06, .055, .05); q.reset(); q.at(p); q.vx = hx; q.vy = hy; q.vz = hz; q.grav = 9.81; q.floor = F + s; q.life = tf; q.s0 = s * 1.1; q.s1 = s * .5; q.tile = TILE.ember; q.col(7, 1.9, .3); glow.emit(); // la pièce brûle en vol
      for (let j = 1, J = Math.round(12 * Math.min(1, m)) + 2; j < J; j++) { const t = j / J * tf; q.reset(); q.x = px + hx * t; q.y = py + hy * t - 4.905 * t * t; q.z = pz + hz * t; q.delay = t; q.life = R(1.9, 1); q.s0 = .20 * rk; q.s1 = .78 * rk * (1 - j / J * .4); q.rv = S(.6); q.tile = j < J * .4 ? TILE.jet : TILE.puff; q.add = j < J * .4 ? .9 : 0; q.col(.15, .14, .135, 1.1 * (1 - j / J * .6)); q.drag = 2; q.vy = .4; smoke.emit(); }
      if (F > -9e4) { q.reset(); q.x = px + hx * tf; q.z = pz + hz * tf; q.y = F + .1; q.delay = tf; q.life = 1.1; q.s0 = .08; q.s1 = .5 * rk; q.vy = .5; q.drag = 3; q.tile = TILE.puff; q.add = 0; q.col(.42, .4, .37, .5); smoke.emit(); }
    }
    sparks(p, UP, { n: 120 * Math.min(1, m), speed: 16 * rk, spread: 1.15, life: 1.8, size: .014, gain: 14 });
    for (let i = 0, n = 60 * m; i < n; i++) { q.reset().at(p); q.vx = S(4.5); q.vy = R(7, 1); q.vz = S(4.5); q.x += S(r * .3); q.z += S(r * .3); q.drag = 1; q.grav = -.3; q.turb = .6; q.life = R(5.2, 1.8); q.delay = R(.5); q.s0 = R(.032, .012); q.s1 = .006; q.tile = TILE.ember; q.col(7, 1.7, .25); glow.emit(); }
    p.set(px, py, pz); /* pas de bulle dessinée : le souffle se lit dans la déformation de l'image et la poussière */ ondes.fire(p, { r: r * 2.6, w: .5 + r * .12, life: .4, k: .16, mode: 2 }); post()?.shock?.(p, { radius: r * 2.3, strength: 1.1, ms: 520 }); post()?.heat?.(p, { radius: r * .8, strength: 1, ms: 2600 });
    const cd = ctx.camera ? ctx.camera.position.distanceTo(p) : 99; if (cd < r * 4) post()?.flash?.('#ffb070', .3 * (1 - cd / (r * 4)), 150);
    if (cd < 9 + r * 4 && time - dernierCri > .9) { dernierCri = time; post()?.impactFrame?.({ strength: r > 3 ? .5 : .3, point: p, style: 'ink' }); } // une seule planche dessinée par salve, jamais de rafale
  }

  // --- morts signature
  const centre = new THREE.Vector3(), push = new THREE.Vector3();
  function bodyCentre(actor) { if (actor?.pos) centre.copy(actor.pos); else if (actor?.object3D) actor.object3D.getWorldPosition(centre); centre.y += actor?.height ? actor.height * .54 : .95; push.copy(actor?.vel || v1.set(0, 0, 0)); if (actor?.lastHitDir) push.addScaledVector(actor.lastHitDir, 3); push.clampLength(0, 5).multiplyScalar(.6); return centre; }
  function ghostDeath(actor) {
    const c = bodyCentre(actor), X = teinte(actor), [r, v, b] = X.v; echos(actor, c, 3, X.e); shards.burst(actor, X.k, L.ghost, c, push, .034);
    const o = actor?.object3D; if (o) o.visible = false;
    light(c, ...X.c, 34, 11, .5, 1.6); glowAt(glow, c, r * 6, v * 6, b * 6, .4, 1.5, .11); glowAt(glow, c, r * 3.3, v * 3.3, b * 3.3, 1.2, 3, .16, TILE.flare);
    slivers(c, UP, 60, 5, X.c, 1.5); basis(UP);
    for (let i = 0, n = 70 * K; i < n; i++) { q.reset().at(c); q.x += S(.3); q.y += S(.85); q.z += S(.3); q.vx = S(4) + push.x; q.vy = S(3); q.vz = S(4) + push.z; q.drag = 6; q.turb = .07; q.life = R(1.9, .8); q.s0 = R(.013, .005); q.s1 = .002; q.col(r * 3.8, v * 3.8, b * 3.8); glow.emit(); }
    puffs(c, { n: 7, size: .42, grow: 2.1, life: 1.5, speed: .9, spread: 1.1, rgb: X.b, alpha: .3, rise: -.35, jitter: .3, turb: .15 });
    ondes.fire(c, { r: 11, w: .16, life: .75, k: 1.5, col: X.o, mode: 0, dial: 2.1 }); ondes.fire(c, { r: 7, w: .14, life: .75, k: 1.3, col: X.o, mode: 0, dial: 1.5, inv: true, wait: .78 });
    after(1.42, (x => () => { glowAt(glow, x, r * 5.6, v * 5.6, b * 5.6, .5, 1.5, .10); glowAt(glow, x, r * 3.6, v * 3.6, b * 3.6, 1.2, 3.4, .16, TILE.flare); slivers(x, UP, 40, 7, X.c, .9); post()?.shock?.(x, { radius: 2.6, strength: .6, ms: 340 }); })(c.clone())); // recomposé, il claque une dernière fois
    after(1.0, (x => () => { for (let i = 0; i < 26 * K; i++) { q.reset().at(x); q.y += S(.9); q.x += S(.25); q.z += S(.25); q.vy = R(2.6, .8); q.drag = 1; q.life = R(1, .4); q.s0 = .008; q.s1 = .002; q.stretch = .05; q.col(r * 3, v * 3, b * 3); q.floor = -1e5; glow.emit(); } })(c.clone()));
    post()?.impactFrame?.({ strength: .62, point: c, style: 'invert', subject: o }); post()?.shock?.(c, { radius: 3.4, strength: .7, ms: 420 }); post()?.pulse?.('glitch', .55, 380);
    ctx.clock?.hitstop(70); ctx.clock?.slowmo(.35, 320);
  }
  function targetDeath(actor) {
    const c = bodyCentre(actor).clone(), o = actor?.object3D; sunlit(c);
    post()?.impactFrame?.({ strength: 1, point: c, style: 'ink', subject: o }); // à lancer avant de cacher le corps : sa silhouette sert au dessin
    echos(actor, c, 4, ECHO.CHAUD); shards.burst(actor, 1, L.target, c, push, .038); if (o) o.visible = false;
    ctx.clock?.hitstop(240); ctx.clock?.slowmo(.3, 1250, .5);
    post()?.fracture?.(c, { radius: 3.4, strength: 1, ms: 1500 }); post()?.pulse?.('hush', 1, 2600);
    light(c, ...BLOOD, 40, 14, IMPLODE * 1.15, .5);
    // aspiration : braises et poussière appelées vers le centre
    for (let i = 0, n = 130 * K; i < n; i++) { const a = R(6.283), h = Math.acos(S(1)), d = R(3.4, 1.1), sx = Math.sin(h) * Math.cos(a) * d, sy = Math.cos(h) * d * .7, sz = Math.sin(h) * Math.sin(a) * d, T = IMPLODE * R(1, .75); q.reset(); q.x = c.x + sx; q.y = c.y + sy; q.z = c.z + sz; q.vx = -sx / T; q.vy = -sy / T; q.vz = -sz / T; q.life = T; q.s0 = q.s1 = .011; q.stretch = .012; q.floor = -1e5; q.col(9, 2.4, .5); q.tile = TILE.spark; glow.emit(); }
    glowAt(glow, c, 7, 1.6, .3, .1, .75, IMPLODE);
    after(IMPLODE, () => {
      light(c, ...BLOOD, 170, 26, .9, 2.2); { const e = soft() ? .3 : 1; glowAt(glow, c, 24 * e, 9 * e, 3.5 * e, .5, 1.4, .07); }; glowAt(glow, c, 3, .45, .05, 1.2, 2.8, .26); glowAt(glow, c, 9, 2.6, .6, 3, 6.5, .2, TILE.flare);
      sparks(c, UP, { n: 170, speed: 15, spread: 1.2, life: 1.9, size: .012, rgb: [1, .42, .13], gain: 15 }); sparks(c, DOWN, { n: 60, speed: 9, spread: 1.4, life: 1.1, size: .01, rgb: [1, .42, .13], gain: 12 });
      for (let i = 0, n = 90 * K; i < n; i++) { q.reset().at(c); q.vx = S(6); q.vy = S(4) + 1.4; q.vz = S(6); q.drag = 2.4; q.turb = .4; q.grav = -.12; q.life = R(4.2, 1.6); q.s0 = R(.026, .009); q.s1 = .004; q.tile = TILE.ember; q.col(7, 1.7, .3); glow.emit(); }
      puffs(c, { n: 9, size: .8, grow: 2.3, life: 3, speed: 2.2, spread: 2.6, rgb: [.06, .05, .05], alpha: .5, rise: .15, jitter: .3, turb: .3 });
      const f = floorUnder(c.x, c.y, c.z, 5); if (f > -9e4) { v3.set(c.x, f, c.z); decals.put(v3, UP, 11, 4.2, 60, .9); v3.y += .08; for (let i = 0, n = 26 * K; i < n; i++) { const a = i / n * 6.283; q.reset().at(v3); q.vx = Math.cos(a) * 13; q.vz = Math.sin(a) * 13; q.vy = .3; q.drag = 3.1; q.life = R(2, 1.1); q.s0 = .35; q.s1 = 1.5; q.tile = TILE.puff; q.add = 0; q.col(.42, .38, .35, .42); smoke.emit(); } }
      ondes.fire(c, { r: 34, w: .30, life: 1.5, k: 1.7, col: [1, .20, .025], mode: 1, dial: 3.4, pow: 1.1 });
      for (let i = 0, n = 120 * K; i < n; i++) { const a = R(6.283), h = S(1), w = Math.sqrt(1 - h * h), d = R(30, 6); q.reset().at(c); q.vx = Math.cos(a) * w * d; q.vy = h * d * .7 + 2; q.vz = Math.sin(a) * w * d; q.drag = 7.5; q.life = R(3.2, 1.8); q.s0 = R(.022, .008); q.s1 = .004; q.tile = TILE.glow; q.col(8, 1.8, .22); glow.emit(); } // étincelles figées en l'air : le temps retient son souffle
      after(1.25, () => { ondes.fire(c, { r: 9, w: .09, life: 1, k: .8, col: [.9, .26, .06], mode: 0, dial: 2.6, inv: true }); for (let i = 0, n = 70 * K; i < n; i++) { v1.set(c.x + S(3), c.y + S(1.6), c.z + S(3)); const T = R(1.7, 1), D = R(.5); q.reset().at(v1); q.delay = D; q.life = T; q.vx = -v1.x / T; q.vy = (33 - v1.y) / T; q.vz = -v1.z / T; q.floor = -1e5; q.s0 = q.s1 = .014; q.stretch = .045; q.tile = TILE.spark; q.col(8, 2, .3); glow.emit(); } }); // et le Noyau reprend ce qui lui appartient
      domes.fire(c, 9, .42, 1); post()?.shock?.(c, { radius: 13, strength: 1.5, ms: 900 }); post()?.shock?.(c, { radius: 6, strength: .8, ms: 520 }); post()?.flash?.('#ff4b1f', .16, 200);
    });
  }

  function slash(pos, rot, o = {}) {
    const f = _dir.set(0, 0, -1).applyQuaternion(rot); slashes.fire(pos, rot, o.radius || 1.9, o.hot ? 1 : 0); v2.copy(pos).addScaledVector(f, 1.4);
    light(v2, .7, .9, 1, 5, 5, .13); if (o.lethal) { post()?.impactFrame?.({ strength: .5, point: v2, style: o.hot ? 'red' : 'invert' }); sparks(v2, f, { n: 40, speed: 9, spread: .8, life: .5, rgb: [.7, .92, 1], gain: 8 }); }
    v3.set(1, 0, 0).applyQuaternion(rot); for (let i = 0; i < 14 * K; i++) { const a = S(1.2); q.reset(); v1.copy(f).multiplyScalar(Math.cos(a) * 1.8).addScaledVector(v3, Math.sin(a) * 1.8); q.x = pos.x + v1.x; q.y = pos.y + v1.y; q.z = pos.z + v1.z; q.delay = (a / 2.4 + .5) * .09; q.vx = v3.x * 4 + S(1); q.vy = v3.y * 4 + S(1); q.vz = v3.z * 4 + S(1); q.life = R(.35, .12); q.s0 = q.s1 = .006; q.stretch = .02; q.drag = 3; q.tile = TILE.spark; q.col(4, 6.5, 7.5); glow.emit(); }
  }
  function dash(pos, dir) {
    const d = _dir.copy(dir).normalize(); basis(d); v2.copy(pos); if (ctx.camera && v2.distanceToSquared(ctx.camera.position) > 1) v2.y += .9;
    for (let i = 0, n = 34 * K; i < n; i++) { q.reset(); const a = R(6.283), r = R(1.7, .55), k = R(5, .3); q.x = v2.x + d.x * k + (tx.x * Math.cos(a) + ty.x * Math.sin(a)) * r; q.y = v2.y + d.y * k + (tx.y * Math.cos(a) + ty.y * Math.sin(a)) * r; q.z = v2.z + d.z * k + (tx.z * Math.cos(a) + ty.z * Math.sin(a)) * r; q.vx = -d.x * 7; q.vy = -d.y * 7; q.vz = -d.z * 7; q.life = R(.3, .12); q.s0 = q.s1 = .005; q.stretch = .10; q.drag = 1; q.tile = TILE.spark; q.col(1.5, 2.1, 2.4, .8); glow.emit(); }
    const f = floorUnder(pos.x, pos.y, pos.z, 2.4); if (f > -9e4) puffs(v3.set(pos.x, f + .12, pos.z), { n: 6, size: .4, grow: 2, life: 1, speed: 3, spread: .8, rgb: DUST.concrete, alpha: .34, dir: v1.copy(d).negate().setY(.15) });
    post()?.pulse?.('speed', .9, 260); post()?.shock?.(v2.addScaledVector(d, 1.2), { radius: 1.8, strength: .3, ms: 240 });
  }
  function land(pos, power = .5) { const c = DUST[matiere(ctx.env?.surfaceAt?.(pos.x, pos.z))] || DUST.concrete, n = Math.round((5 + 13 * power) * K); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(.3); q.reset().at(pos); q.y += .06; const s = R(3.2, 1.5) * (.5 + power); q.vx = Math.cos(a) * s; q.vz = Math.sin(a) * s; q.vy = R(.5); q.drag = 3.4; q.life = R(1.3, .6); const g = R(1.05, .7); q.s0 = .07; q.s1 = (.2 + .34 * power) * R(1.3, .6); q.stretch = .1; q.tile = TILE.puff; q.add = 0; q.col(c[0] * g, c[1] * g, c[2] * g, .26 + .42 * power); smoke.emit(); } if (power > .6) { rocks(pos, 8 * power, UP, 2.4, 2, .014, ...c, 4); post()?.shock?.(pos, { radius: 2.5 * power, strength: .3, ms: 260 }); } }
  function jump(pos) { puffs(pos, { n: 3, size: .22, grow: 2, life: .7, speed: .5, spread: 1.5, rgb: DUST.concrete, alpha: .22 }); if (pos.isDouble) return; const f = floorUnder(pos.x, pos.y, pos.z, .5); if (f < -9e4) { q.reset().at(pos); q.life = .28; q.s0 = .1; q.s1 = .75; q.tile = TILE.ring; q.col(.5, .85, 1, .7); glow.emit(); } }
  const pas = new THREE.Vector3(), GRAIN = { snow: [.9, .93, .98], grass: [.10, .11, .05], dirt: [.20, .15, .10], rock: [.5, .48, .45], concrete: [.5, .48, .45] }; let sortie = false;
  const mouille = () => ctx.era === 'nuit' && U.uWind.value.lengthSq() > 9; // orage : le sol est trempé
  /** Un pas : la poussière part en arrière avec la vitesse, la neige se soulève, l'eau gicle. */
  function footstep(pos, surface = 'concrete', o) {
    if (surface === 'water') return impact(pos, UP, 'water', { power: .4 }); const P = ctx.player, mien = pos === P?.pos, V = o?.vel ?? (mien ? P.vel : null), sp = V ? Math.hypot(V.x, V.z) : o?.speed ?? 4, k = Math.min(1.5, Math.max(0, sp - 3) / 6.5), neige = surface === 'snow', dur = surface === 'metal' || surface === 'glass';
    pas.copy(pos); pas.y += .05; if (V && sp > 1) { v1.set(-V.x / sp, .42, -V.z / sp).normalize(); pas.x -= V.x / sp * .25; pas.z -= V.z / sp * .25; } else v1.copy(UP);
    if (mouille() && !neige && surface !== 'grass') { basis(UP); for (let i = 0, n = (4 + 9 * k) * K; i < n; i++) { q.reset().at(pas); cone(UP, R(2.4, .8) * (.6 + k * .6), 1.5 + k); q.vx += v1.x * sp * .1; q.vz += v1.z * sp * .1; q.grav = 9.8; q.life = R(.5, .25); q.s0 = q.s1 = .005 + R() ** 2 * .012; q.tile = TILE.drop; q.add = 0; q.col(.75, .85, .95, .75); glow.emit(); } if (k > .5) { q.reset().at(pas); q.y += .10; q.rot = 0; q.life = .32; q.s0 = .08; q.s1 = .20 + .08 * k; q.tile = TILE.splash; q.add = 0; q.col(.8, .88, .95, .5); glow.emit(); } return; }
    if (dur) return; const g = GRAIN[surface] || GRAIN.concrete;
    puffs(pas, { n: neige ? 1 + 2 * k : 1 + 1.6 * k, size: (neige ? .20 : .13) * (1 + k * .8), grow: 2.1, life: neige ? .9 : .7 + k * .5, speed: .5 + sp * .13, spread: .5, rgb: DUST[matiere(surface)] || DUST.concrete, alpha: neige ? .7 : .16 + .24 * k, dir: v1, rise: -.05 });
    if (neige) { basis(v1); for (let i = 0, n = (5 + 14 * k) * K; i < n; i++) { q.reset().at(pas); cone(v1, (1 + sp * .22) * R(1.1, .4), 1); q.vy += R(1.2); q.grav = 5; q.drag = 1.5; q.turb = .06; q.life = R(1, .4); q.s0 = q.s1 = .005 + R() ** 2 * .013; q.tile = TILE.drop; q.add = 0; q.col(1.1, 1.15, 1.25, .9); glow.emit(); } }
    else if (k > .35) rocks(pas, 3 * k, v1, 1.6 + sp * .2, 1, .010, g[0], g[1], g[2], 1.4);
  }
  // --- traces continues du joueur : glissade, course murale, vitesse, câble du grappin, rembobinage
  const der = new THREE.Vector3(), cable = { on: false, from: null, to: new THREE.Vector3(), t: 0 }; let aGl = 0, aPous = 0, aVit = 0, aCab = 0, aRew = 0, aRaie = 0;
  function traces(dt) {
    const P = ctx.player, cam = ctx.camera, rdt = Math.min(.05, ctx.clock?.realDt || dt); if (!cam) return;
    const film = ctx.post?.state.rewind ?? 0; if (film > .12 && ctx.game?.state.phase === 'intro' && cam.position.distanceToSquared(der) > 1e-4) { // survol à rebours : les instants remontent le long du regard
      v1.subVectors(cam.position, der); const v = Math.min(260, v1.length() / Math.max(rdt, .004)); v1.normalize(); basis(v1); aRew += rdt * 190 * K * film; if (v < 250) while (aRew > 1) { aRew--; const a = R(6.283), l = R(13, 2.2), d = R(34, 8); q.reset(); q.x = cam.position.x + v1.x * d + (tx.x * Math.cos(a) + ty.x * Math.sin(a)) * l; q.y = cam.position.y + v1.y * d + (tx.y * Math.cos(a) + ty.y * Math.sin(a)) * l; q.z = cam.position.z + v1.z * d + (tx.z * Math.cos(a) + ty.z * Math.sin(a)) * l; q.vx = -v1.x * 10; q.vy = -v1.y * 10; q.vz = -v1.z * 10; q.life = R(1, .4); if (R() < .7) { q.s0 = q.s1 = .012; q.stretch = R(.16, .05); q.floor = -1e5; q.tile = TILE.spark; q.col(1.6, 3.4, 4.1); } else { q.s0 = R(.22, .05); q.s1 = q.s0; q.rv = S(5); q.tile = TILE.sliver; q.col(.5, 1.05, 1.25); } glow.emit(); } else aRew = 0;
    } der.copy(cam.position);
    if (!P?.enabled || !P.alive || !(dt > 0)) { sortie = false; return; }
    const V = P.vel, sp = Math.hypot(V.x, V.z), mur = P.state === 'wall', surf = P.surface;
    if (P.sliding && sp > 2 || mur) {
      const neige = surf === 'snow', dur = surf === 'metal' || surf === 'concrete' || surf === 'rock', eau = mouille(), k = Math.min(1.4, sp / 10); v1.set(-V.x / (sp || 1), mur ? .15 : .28, -V.z / (sp || 1)).normalize();
      pas.set(P.pos.x + V.x * .035, P.pos.y + .06, P.pos.z + V.z * .035); if (mur) { const y = P.yaw, w = P.wallSide * .34; pas.x += Math.cos(y) * w; pas.z -= Math.sin(y) * w; pas.y += .1; } else { pas.x += -V.x / sp * -.35; pas.z += V.z / sp * .35; }
      aGl += dt * (mur ? 60 : 130) * k * K; basis(v1); const fl = mur ? -1e5 : P.pos.y + .01;
      while (aGl > 1) { aGl--; q.reset().at(pas); q.x += S(.13); q.z += S(.13); cone(v1, R(5.5, 1.2) * k, 1.5); q.floor = fl;
        if (neige) { q.floor = -1e5; q.vy += R(3.2, .8); q.grav = 7; q.drag = .8; q.life = R(1, .45); q.s0 = q.s1 = .006 + R() ** 2 * .018; q.tile = TILE.drop; q.add = 0; q.col(1.1, 1.15, 1.25, .9); }
        else if (eau || surf === 'water') { q.floor = -1e5; q.vy += R(2.6, .6); q.grav = 9.8; q.life = R(.6, .3); q.s0 = q.s1 = .005 + R() ** 2 * .014; q.tile = TILE.drop; q.add = 0; q.col(.75, .85, .95, .75); }
        else if (dur) { if (surf !== 'metal' && R() < .45) continue; q.vy += R(1.8); q.grav = 9.8; q.life = R(.55, .15); q.s0 = q.s1 = R(.012, .006); q.stretch = .034; q.tile = TILE.spark; q.col(24, 15, 6); }
        else { q.vy += R(2, .4); q.grav = 9.8; q.life = R(.6, .3); q.s0 = q.s1 = R(.014, .006); q.tile = TILE.drop; q.add = 0; const g = GRAIN[surf] || GRAIN.dirt; q.col(g[0], g[1], g[2], 1); }
        glow.emit(); }
      aPous += dt * (neige ? 60 : 42) * k * K; while (aPous > 1) { aPous--; const c = DUST[matiere(surf)] || DUST.concrete, w = R(dt); q.reset().at(pas); q.x -= V.x * w; q.z -= V.z * w; q.stretch = .07; q.x += S(.15); q.z += S(.15); cone(v1, R(3, .8) * k, .9); q.drag = 2.6; q.turb = .08; q.life = R(1.9, .8); q.s0 = R(.2, .1); q.s1 = R(.85, .4) * (neige ? 1.6 : 1); q.rv = S(.6); q.tile = TILE.puff; q.add = 0; q.grav = neige ? .6 : -.1; q.col(c[0], c[1], c[2], eau && !neige ? .25 : neige ? 1.1 : .95); smoke.emit(); }
      aRaie += sp * dt; if (dur && !mur && aRaie > .42) { aRaie = 0; decals.put(v3.set(P.pos.x + S(.07), P.pos.y + .004, P.pos.z + S(.07)), UP, 13, R(1.5, .8), 22, R(.8, .45), Math.atan2(-V.z, V.x) + S(.05)); } // les semelles rayent le sol
      if (!sortie && dur && !mur && !eau) { light(pas, 1, .6, .26, 3.5, 3.5, .25); } sortie = true;
    } else sortie = false;
    // lignes de vitesse : l'air se raye au-delà de la course normale
    const v3d = V.length(), ex = Math.min(1, Math.max(0, v3d - 10.4) / 9); if (ex > 0 && !P.aiming) { aVit += dt * (14 + 70 * ex) * K; v1.copy(V).divideScalar(v3d); basis(v1); while (aVit > 1) { aVit--; const a = R(6.283), l = R(2.6, 1), d = R(9, 3); q.reset(); q.x = P.eye.x + v1.x * d + (tx.x * Math.cos(a) + ty.x * Math.sin(a)) * l; q.y = P.eye.y + v1.y * d + (tx.y * Math.cos(a) + ty.y * Math.sin(a)) * l; q.z = P.eye.z + v1.z * d + (tx.z * Math.cos(a) + ty.z * Math.sin(a)) * l; q.vx = -v1.x * 5; q.vy = -v1.y * 5; q.vz = -v1.z * 5; q.life = R(.4, .2); q.s0 = q.s1 = .0045; q.stretch = R(.16, .07); q.floor = -1e5; q.tile = TILE.spark; q.col(1.1, 1.45, 1.6, .35 + .6 * ex); glow.emit(); } } else aVit = 0;
    if (cable.on) { cable.t += dt; if (cable.t > 4) cable.on = false; v2.subVectors(cable.to, P.eye); const L = v2.length(); if (L > 1.5) { v2.divideScalar(L); aCab += dt * 70 * K; while (aCab > 1) { aCab--; const d = 1 + R(L - 1); q.reset(); q.x = P.eye.x + v2.x * d; q.y = P.eye.y + v2.y * d - .3 * (1 - d / L); q.z = P.eye.z + v2.z * d; q.vx = v2.x * 16 + S(.4); q.vy = v2.y * 16 + S(.4); q.vz = v2.z * 16 + S(.4); q.drag = 4; q.life = R(.3, .12); q.s0 = q.s1 = .005; q.stretch = .035; q.floor = -1e5; q.tile = TILE.spark; q.col(5, 6.4, 7); glow.emit(); } } }
  }
  /** Grappin : le câble lui-même est dessiné par src/player/grapple.js ; ici, ce qu'il arrache et ce qu'il fait vibrer. */
  function grappin(e) {
    const A = e?.to, P = ctx.player; if (!e) return;
    if (e.phase === 'fire' && A && P) { v1.subVectors(A, P.eye).normalize(); v2.copy(P.eye).addScaledVector(v1, .9); v2.y -= .22; sparks(v2, v1, { n: 10, speed: 9, spread: .5, life: .16, size: .005, rgb: [.8, .95, 1], floor: -1e5 }); tracers.put(v2, A, 150, .7, .9, 1, .010); post()?.shock?.(v2, { radius: 1, strength: .25, ms: 180 }); }
    else if (e.phase === 'attach' && A && P) { cable.on = true; cable.t = 0; cable.to.copy(A); v1.subVectors(P.eye, A).normalize(); v2.copy(A).addScaledVector(v1, .06); const z = loin(A); sparks(v2, v1, { n: 44, speed: 7.5, spread: 1, life: .7, size: .010 * z, gain: 13 }); glowAt(glow, v2, 5, 3.4, 1.4, .1 * z, .02, .9); glowAt(glow, v2, 8, 6, 3.4, .08 * z, .34 * z, .06); light(v2, 1, .75, .45, 9, 6, .16); ondes.fire(v2, { r: 1.9, w: .06, life: .35, k: 1.1, col: [.9, .85, .75], mode: 0 }); post()?.shock?.(v2, { radius: 1.3, strength: .4, ms: 240 });
      _g.copy(A).sub(P.eye); const l = _g.length(), h = ctx.physics?.raycast?.(P.eye, _g.divideScalar(l || 1), l + .6); if (h?.normal && Math.abs(h.distance - l) < .7) { _p.copy(h.point); _n.copy(h.normal); impact(_p, _n, h.surface === 'water' ? 'concrete' : h.surface || 'concrete', { dir: _g, power: 1.5, mover: h.mover }); } } // le crochet mord : la matière touchée éclate comme sous une balle
    else if (e.phase === 'pull' && P) { post()?.pulse?.('speed', .75, 320); const f = floorUnder(P.pos.x, P.pos.y, P.pos.z, 1.2); if (f > -9e4) land(v2.copy(P.pos).setY(f), .45); }
    else if (e.phase === 'release' || e.phase === 'miss') { if (cable.on && P) { v1.copy(P.vel).normalize(); v2.copy(P.eye).addScaledVector(v1, 1.4); sparks(v2, v1, { n: 8, speed: 5, spread: 1, life: .2, size: .004, rgb: [.8, .95, 1], floor: -1e5 }); } cable.on = false; }
  }
  function shockwave(point, { radius = 6, strength = 1 } = {}) { domes.fire(point, radius, .35, 1); post()?.shock?.(point, { radius: radius * 1.3, strength, ms: 420 + radius * 20 }); }
  function stasis(point, radius = 6, seconds = 3) {
    domes.fire(point, radius, seconds, 0); light(point, ...ICE, 60, radius * 3, .6); const f = floorUnder(point.x, point.y, point.z, radius); if (f > -9e4) decals.put(v3.set(point.x, f, point.z), UP, 12, radius * 1.9, seconds + 4, .85);
    glowAt(glow, point, 5, 10, 12, .3, 2.2, .13); post()?.shock?.(point, { radius: radius * 1.6, strength: .9, ms: 420 }); post()?.heat?.(point, { radius: radius * .9, strength: .25, ms: seconds * 1000 });
    for (let i = 0, n = 170 * K; i < n; i++) { const a = R(6.283), h = S(1), s = Math.sqrt(1 - h * h), d = radius * Math.cbrt(R()) * .93, k = 5.5; q.reset().at(point); q.vx = Math.cos(a) * s * d * k; q.vy = Math.abs(h) * d * k * .8; q.vz = Math.sin(a) * s * d * k; q.drag = k; q.turb = .025; q.rv = S(.6); q.life = seconds * R(1.15, .8); const big = R() < .22; q.s0 = big ? R(.13, .05) : R(.034, .010); q.s1 = q.s0 * .8; q.tile = big ? TILE.frost : R() < .4 ? TILE.sliver : TILE.glow; const e = big ? 2.2 : 3.2; q.col(.55 * e, 1.1 * e, 1.3 * e); glow.emit(); }
    puffs(point, { n: 9, size: radius * .2, grow: 2, life: seconds * .7, speed: radius * .7, spread: radius * .9, rgb: [.6, .76, .84], alpha: .2, rise: -.2, turb: .1 });
    after(seconds * .93, (x => () => { // la bulle casse : la coque tombe en éclats, la brume froide s'étale au sol
      light(x, ...ICE, 26, radius * 2.4, .45, 1.6); post()?.shock?.(x, { radius: radius * 1.3, strength: .4, ms: 300 });
      for (let i = 0, n = 210 * K; i < n; i++) { const a = R(6.283), h = R(), w = Math.sqrt(1 - h * h), v = R(1.4, -.5), X = Math.cos(a) * w, Z = Math.sin(a) * w; q.reset(); q.x = x.x + X * radius; q.y = x.y + h * radius; q.z = x.z + Z * radius; q.vx = X * v; q.vz = Z * v; q.vy = R(.9, -.4); q.grav = 9.81; q.delay = R(.14); q.life = R(3, 1.6); q.floor = f > -9e4 ? f + .012 : -1e5; q.s0 = q.s1 = .03 + R() ** 2.5 * .17; q.rv = S(8); if (i % 3) { q.tile = TILE.sliver; q.add = 0; q.col(1, 1.35, 1.5, .85); } else { q.s0 *= .5; q.tile = TILE.sliver; q.col(1.3, 2.6, 3.1); } glow.emit(); }
      if (f > -9e4) for (let i = 0, n = 24 * K; i < n; i++) { const a = i / n * 6.283 + R(.3), l = radius * R(1, .45); q.reset(); q.x = x.x + Math.cos(a) * l; q.z = x.z + Math.sin(a) * l; q.y = f + .14; q.vx = Math.cos(a) * 1.3; q.vz = Math.sin(a) * 1.3; q.drag = 1.1; q.turb = .1; q.life = R(2.8, 1.6); q.s0 = radius * .13; q.s1 = radius * R(.42, .28); q.rv = S(.3); q.tile = TILE.puff; q.add = 0; q.col(.8, 1, 1.1, .42); smoke.emit(); }
    })(point.clone()));
  }
  function spawnIn(pos) {
    v2.copy(pos).setY(pos.y + .95); light(v2, ...ICE, 50, 12, .9, 1.4); post()?.pulse?.('glitch', .8, 700); post()?.shock?.(v2, { radius: 4, strength: .6, ms: 600 });
    for (let i = 0, n = 190 * K; i < n; i++) { const a = R(6.283), d = R(3, 1), h = S(1.2), T = R(.75, .3); q.reset(); q.delay = R(.25); q.x = v2.x + Math.cos(a) * d; q.y = v2.y + h * 1.4; q.z = v2.z + Math.sin(a) * d; q.vx = -Math.cos(a) * d / T * .93; q.vz = -Math.sin(a) * d / T * .93; q.vy = -h * .55 / T; q.life = T; q.rv = S(8); if (i % 3) { q.s0 = q.s1 = .010; q.stretch = .035; q.tile = TILE.spark; q.floor = -1e5; q.col(5, 10, 12); } else { q.s0 = R(.09, .03); q.s1 = .02; q.tile = TILE.sliver; q.col(1.8, 3.8, 4.5); } glow.emit(); }
    glowAt(glow, v2, 1.2, 2.4, 2.8, .4, 1.8, .7); glowAt(glow, v2, 1.5, 3, 3.5, 1.5, 4, .35, TILE.flare); puffs(v3.copy(pos).setY(pos.y + .1), { n: 12, size: .55, grow: 2, life: 1.9, speed: .4, spread: 2.4, rgb: [.6, .76, .84], alpha: .32, turb: .1 });
    const f = floorUnder(pos.x, pos.y, pos.z, 2); if (f > -9e4) decals.put(v3.set(pos.x, f, pos.z), UP, 12, 2.6, 5, .7);
    v3.set(pos.x, f > -9e4 ? f + .05 : pos.y, pos.z); ondes.fire(v3, { r: 5, w: .16, life: .34, k: 1, col: [.34, .74, .9], mode: 0, inv: true }); ondes.fire(v3, { r: 30, w: .26, life: 1.5, k: 1.5, col: [.34, .74, .9], mode: 0, dial: 2.7, wait: .3 }); // le temps se referme, puis repart autour de toi
    for (let i = 0, n = 46 * K; i < n; i++) { const a = R(6.283), d = R(2.7, 1.15); q.reset(); q.x = pos.x + Math.cos(a) * d; q.z = pos.z + Math.sin(a) * d; q.y = pos.y + .02; q.vy = R(5.2, 2.6); q.vx = Math.cos(a) * R(.8); q.vz = Math.sin(a) * R(.8); q.grav = 9.81; q.delay = .3 + R(.12); q.floor = f > -9e4 ? f + .012 : -1e5; q.life = R(2.6, 1.3); q.s0 = q.s1 = .014 + R() ** 3 * .07; q.rv = S(9); q.tile = TILE.sliver; q.add = 0; q.col(1, 1.35, 1.5, .85); glow.emit(); } // la glace temporelle casse et retombe
  }
  /** Arrivée d'une trace, vue de loin : colonne de lumière, cadran et silhouettes qui se rejoignent. */
  function arrive(actor) {
    const X = teinte(actor), c = v2.copy(actor.pos); c.y += .03; if (ctx.camera && c.distanceToSquared(ctx.camera.position) > 8100) return; ondes.fire(c, { r: 6, w: .16, life: .8, k: 1.2, col: X.o, mode: 0, dial: 1.5 }); if (ctx.camera && c.distanceToSquared(ctx.camera.position) < 6) return;
    v1.copy(c); v1.y += 16; rails.fire(c, v1, ...X.o); c.y += 1; light(c, ...X.c, 18, 9, .5, 1.6); glowAt(glow, c, X.v[0] * 2.9, X.v[1] * 2.9, X.v[2] * 2.9, .4, 1.6, .3); slivers(c, UP, 26, 4, X.c, 1.2); if (shards.releve(actor.object3D)) for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, P0 = actor.pos; shards.echo(P0.x, P0.y, P0.z, P0.x + s * .9, P0.y, P0.z, 0, -s * 2.4, 0, 0, i * .08, X.e); }
  }
  /** Chronophotographie : la silhouette du corps se dédouble en éventail. Pour une trace, dans son sillage ; pour la cible, de part et d'autre du regard. */
  function echos(actor, c, n, genre) {
    const chaud = genre === ECHO.CHAUD; if (!actor?.pos || !shards.releve(actor.object3D)) return; const o = actor.pos, V = actor.vel;
    if (chaud || !V || V.x * V.x + V.z * V.z < 1) { v3.set(1, 0, 0); if (ctx.camera) v3.applyQuaternion(ctx.camera.quaternion).setY(0).normalize(); } else v3.set(-V.x, 0, -V.z).normalize();
    const dos = !chaud && V && V.x * V.x + V.z * V.z >= 1; for (let i = 0; i < n; i++) { const s = dos ? 1 : i & 1 ? -1 : 1, j = dos ? i + 1 : (i >> 1) + 1, d = j * (dos ? .55 : .35), w = chaud ? 3.4 * j : dos ? .8 : 1.6 * j; shards.echo(o.x, o.y, o.z, o.x + v3.x * d * s, o.y, o.z + v3.z * d * s, 0, v3.x * w * s, 0, v3.z * w * s, j * (chaud ? .02 : .05), genre, chaud ? .055 : .05); }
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

  const anomalies = createAnomalies(ctx, { U, q, glow, smoke, shards, tracers, ondes, lev, light, glowAt, sparks, puffs, after, floorUnder, post, max: L.lev, get K() { return K; }, soft });
  const api = {
    scene, front, solid, uniforms: U, light, lights, lastMuzzle: lights[0],
    update(dt) {
      time += dt; U.uTime.value = time - rewindK * 1.6;
      if (!ctx.post && holder.parent !== ctx.scene) ctx.scene.add(holder); else if (ctx.post && holder.parent) holder.removeFromParent();
      environment();
      for (let i = timers.length - 1; i >= 0; i--) if (time >= timers[i].t) { const f = timers[i].fn; timers.splice(i, 1); f(); }
      rails.update(dt); slashes.update(dt); domes.update(dt); ondes.update(dt); traces(dt); anomalies.update(dt); lev.ring.flush(); lev.mesh.visible = lev.ring.geometry.instanceCount > 0;
      for (let i = 0; i < 4; i++) { const l = lights[i]; if (!l) { lc[i].set(0, 0, 0); continue; } const u = l.userData; u.t += dt; const x = u.t / u.d; l.intensity = x < 1 ? u.i * (1 - x) ** u.e * (u.f ? 1 - u.f * (.5 + .5 * Math.sin(time * 31 + Math.sin(time * 17) * 2)) : 1) : 0; lp[i].set(l.position.x, l.position.y, l.position.z, 1); lc[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity * .024); }
      for (const s of rings) { s.ring.flush(); s.mesh.visible = time <= s.ring.until + 1.7 || shown > 0; } if (shown > 0) shown--;
    },
    clear() { for (const s of rings) s.ring.clear(); rails.clear(); slashes.clear(); domes.clear(); ondes.clear(); anomalies.clear(); cable.on = false; dernierCri = -9; timers.length = 0; rewindK = 0; for (const l of lights) { l.intensity = 0; l.userData.t = l.userData.d; } },
    muzzle, wisp, tracer, shell, impact, hitActor, explosion, ghostDeath, targetDeath, slash, dash, land, jump, footstep, shockwave, stasis, rewind, spawnIn, arrive, anomalies, ondes,
    /** grains(point, direction unitaire, nombre, vitesse, écart, taille, couleur, opacité, durée) */
    grains: (p, d, n, v, e, t, c, a, l) => grains(p, _dir.copy(d), n, v, e, t, c, a, l),
    /** sparks(point, direction, { n, speed, spread, life, size, rgb, gain, grav, floor }) */
    sparks: (p, d = UP, o) => sparks(p, _dir.copy(d).normalize(), o),
    /** smoke(point, { n, size, grow, life, speed, spread, rgb, alpha, dir, rise, turb, jitter }) */
    smoke: (p, o = {}) => puffs(p, { n: 3, size: .6, life: 2.5, speed: .6, spread: .4, rgb: [.3, .3, .31], alpha: .5, rise: .3, ...o }),
    /** decal(point, normale, { tile, size, life, force, angle }) */
    decal: (p, n, o = {}) => decals.put(p, n, o.tile ?? 0, o.size ?? .5, o.life, o.force, o.angle),
    /** Rend visibles une fois tous les matériaux pour les compiler pendant le chargement : warmup() puis un post.render(). */
    warmup() { shown = 2; for (const o of [...rails.list, ...slashes.list, ...domes.list, ...ondes.list]) { o.position.set(0, -500, 0); if (o.matrixAutoUpdate === false) o.updateMatrix(); o.visible = true; } for (const s of rings) { s.ring.geometry.instanceCount = Math.max(1, s.ring.geometry.instanceCount); s.mesh.visible = true; } },
    _sync: sync, _shards: shards,
  };
  ctx.events?.on('enemyShot', e => { tireur.a = e?.actor; tireur.t = time; }); ctx.events?.on('hit', e => { touche.a = e?.actor; touche.t = time; });
  ctx.events?.on('stasis', e => e?.point && stasis(e.point, e.radius || 6, e.seconds || 3));
  ctx.events?.on('settings', () => { K = (LEVELS[ctx.settings.quality] || L).k; }); // densité seulement : les tampons et les lumières gardent leur taille
  ctx.events?.on('grapple', grappin);
  ctx.events?.on('footstep', e => { if (e?.by !== 'player' && e?.pos && e.speed > 3) footstep(e.pos, e.surface, { vel: e.by?.vel, speed: e.speed }); });
  ctx.events?.on('countdown', e => { if (e?.n === 0) for (const g of ctx.game?.state.ghosts ?? []) if (g.actor?.alive) arrive(g.actor); });
  return api;
}
