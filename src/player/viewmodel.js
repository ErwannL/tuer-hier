// Arme et bras en vue subjective. Scène à part, orientée comme le monde (reflets et soleil justes), rendue par-dessus avec une profondeur neuve.
// Tout le mouvement est procédural : poses mélangées, ressorts, courbes de rechargement. Unités : mètres, repère caméra (-z devant).
import * as THREE from 'three';
import { createMats } from './gunkit.js';
import { createModels, grenade } from './models.js';
import { createHands } from './hands.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), D = Math.PI / 180;
/** Ressort amorti, stable quel que soit le pas. */
class Spring { constructor(k, c) { this.k = k; this.c = c; this.x = 0; this.v = 0; } step(dt, to = 0) { const n = Math.ceil(dt / .008) || 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += ((to - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; } zero() { this.x = this.v = 0; } }

// hip / sprint : position de la poignée et rotation (degrés : tangage, lacet, roulis). ads : distance œil-viseur.
const POSE = {
  carabine: { hip: [.125, -.158, -.262, 1.2, 1.6, -1.5], sprint: [.075, -.145, -.27, -7, 33, 9], ads: .20, kick: [.050, 2.0, .9], cam: 1 },
  pistolet: { hip: [.085, -.125, -.345, 1.5, 2.2, -1.5], sprint: [.10, -.165, -.31, 30, 14, 6], ads: .36, kick: [.034, 7.5, 1.4], cam: 1 },
  rail: { hip: [.125, -.165, -.265, 1.5, 2.2, -2], sprint: [.09, -.175, -.27, -7, 30, 10], ads: .085, kick: [.125, 5.5, 2.5], cam: 1 },
  lame: { hip: [.175, -.135, -.43, -34, 14, 30], sprint: [.27, -.25, -.33, -72, 8, 30], ads: .3, kick: [0, 0, 0], cam: 0 },
};
// Lame : [temps, x, y, z, tangage, lacet, roulis]. 0 = de droite à gauche, 1 = retour.
const SWINGS = [
  [[0, .175, -.135, -.43, -34, 14, 30], [.09, .30, .05, -.34, -10, -28, -38], [.17, .10, -.03, -.50, -74, 12, 40], [.25, -.17, -.17, -.44, -86, 66, 84], [.36, -.23, -.25, -.36, -82, 88, 96], [.55, .175, -.135, -.43, -34, 14, 30]],
  [[0, .175, -.135, -.43, -34, 14, 30], [.09, -.18, .02, -.36, -52, 72, 88], [.17, .02, -.04, -.50, -78, 10, 60], [.25, .27, -.10, -.44, -80, -44, 10], [.36, .33, -.16, -.36, -72, -62, -6], [.55, .175, -.135, -.43, -34, 14, 30]],
];

export function createViewmodel(ctx, player, weapons) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 16 / 9, .012, 12), root = new THREE.Group(), rig = new THREE.Group(); scene.add(root); root.add(rig);
  const sun = new THREE.DirectionalLight(0xffffff, 0), sky = new THREE.HemisphereLight(0xbfd2de, 0x4a453d, 0), flash = new THREE.PointLight(0xffb066, 0, 3, 2); scene.add(sun, sun.target, sky); root.add(flash);
  sun.castShadow = (ctx.settings?.quality ?? 'high') !== 'low'; Object.assign(sun.shadow.camera, { left: -.62, right: .62, top: .62, bottom: -.62, near: .1, far: 5 }); sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0008; sun.shadow.normalBias = .0006; sun.shadow.radius = 2;
  const mats = createMats(ctx), guns = createModels(mats); for (const k in guns) { guns[k].root.visible = false; rig.add(guns[k].root); }
  const gren = grenade(mats), ball = grenade(mats); gren.visible = false; let hands = null, cur = guns.carabine, curId = '', leftPose = null;
  const armR = new THREE.Group(), armL = new THREE.Group(), left = new THREE.Group(), right = new THREE.Group(); root.add(armR, armL, left); rig.add(right); left.add(gren);

  // Réticule de la lunette
  const scopeMat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uA: { value: 0 }, uAsp: { value: 1.7 }, uMask: { value: 0 }, uC: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 p; uniform float uAsp; void main(){ p = position.xy * vec2(uAsp, 1.); gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 p; uniform float uA, uMask; uniform vec4 uC; float ln(float d, float w){ float f = fwidth(d); return smoothstep(w + f, w, abs(d)); }
void main(){ float r = length(p), k = 0.; vec2 a = abs(p); float in_ = step(r, .86);
 k = max(k, ln(p.y, .0011) * step(.035, a.x) * step(a.x, .34)); k = max(k, ln(p.x, .0011) * step(.035, a.y) * step(a.y, .34)); k = max(k, ln(p.y, .0048) * step(.34, a.x)); k = max(k, ln(p.x, .0048) * step(.34, a.y) * step(p.y, .0)); k = max(k, ln(p.x, .0011) * step(.34, p.y));
 float g = floor(a.x / .06 + .5); k = max(k, ln(a.x - g * .06, .001) * step(.5, g) * step(g, 5.5) * step(a.y, mod(g, 2.) < .5 ? .017 : .009)); g = floor(-p.y / .06 + .5); k = max(k, ln(-p.y - g * .06, .001) * step(.5, g) * step(g, 5.5) * step(a.x, mod(g, 2.) < .5 ? .026 : .014));
 k = max(k, smoothstep(.0045, .003, r)); k = max(k, ln(r - .80, .0012) * .5); float an = atan(p.y, p.x) / 6.28318 + .5; float seg = floor(uC.x + .5); float bar = ln(r - .77, .006) * step(.545, 1. - an) * 0.;
 for (int i = 0; i < 4; i++) { vec2 q = p - vec2(-.045 + float(i) * .03, -.60); float b = step(abs(q.x), .011) * step(abs(q.y), .004); k = max(k, b * (float(i) < seg ? .9 : .22)); }
 vec3 col = mix(vec3(.01), vec3(1., .72, .36), smoothstep(.0055, .0045, r) + step(p.y, -.55) * step(-.65, p.y) * step(a.x, .08)); float shade = smoothstep(.62, .86, r) * .55; float m = uMask * smoothstep(.858, .872, r); float al = max(max(k * in_, shade * in_), m); gl_FragColor = vec4(col * k * in_, al * uA); }` });
  const scope = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), scopeMat); scope.frustumCulled = false; scope.renderOrder = 20; scope.visible = false; scene.add(scope);

  // Ressorts
  const S = { sx: new Spring(150, 17), sy: new Spring(150, 17), kz: new Spring(420, 30), kp: new Spring(330, 24), kr: new Spring(260, 20), ky: new Spring(300, 24), dip: new Spring(170, 18), lx: new Spring(110, 16), ly: new Spring(120, 17), lz: new Spring(110, 17) };
  let sprint = 0, crouch = 0, wall = 0, air = 0, mant = 0, dead = 0, boltT = 9, trig = 0, flashT = 9, occl = 1, occlTo = 1, sunK = 1, sunTo = 1, probe = 0, clockT = 0, lastV = V(0, 0, 0), shown = true, slashHand = false, rail_heat = 0;
  const pos = V(0, 0, 0), eul = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), t1 = V(0, 0, 0), t2 = V(0, 0, 0), t3 = V(0, 0, 0), up = V(0, 1, 0), m4 = new THREE.Matrix4(), A = new Float32Array(6), rayO = V(0, 0, 0), hitO = { point: V(0, 0, 0), normal: V(0, 0, 0), distance: 0 };
  const vm = {
    scene, camera, root, mats, visible: true, ready: null,
    /** Repli sans post-traitement : dessine l'arme par-dessus l'image courante, dans la cible courante. */
    render(renderer = ctx.renderer) { if (!vm.visible) return; const a = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, camera); renderer.autoClear = a; },
    update, fire, reset() { for (const k in S) S[k].zero(); sprint = crouch = wall = air = mant = 0; boltT = flashT = 9; lastV.set(0, 0, 0); },
    /** Point de la bouche dans le monde, corrigé de l'écart de champ entre les deux caméras. */
    muzzleWorld(out) { out.set(0, cur.muzzle[1] * .001, -cur.muzzle[2] * .001); return toWorld(out); },
    ejectWorld(p, v) { p.set(cur.eject[0] * .001, cur.eject[1] * .001, -cur.eject[2] * .001); toWorld(p); v.set(1.9 + Math.random() * .9, 1.5 + Math.random() * .8, .25 + Math.random() * .5).applyQuaternion(player.quat); return p; },
    /** Compile d'avance les programmes de toutes les armes (à appeler sous l'écran de chargement, une fois scene.environment en place). */
    async warmup(renderer = ctx.renderer) { await vm.ready; light(1); const all = []; scene.traverse(o => { if (!o.visible) { all.push(o); o.visible = true; } }); try { await renderer.compileAsync(scene, camera); } finally { for (const o of all) o.visible = false; } },
    grenadeMesh() { ball.traverse(o => { o.layers.set(0); }); ball.position.set(0, 0, 0); ball.rotation.set(0, 0, 0); return ball.parent ? ball.clone() : ball; },
    setQuality(ql) { sun.castShadow = ql !== 'low'; const s = ql === 'ultra' ? 2048 : 1024; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; } },
  };
  ctx.events?.on('settings', () => vm.setQuality(ctx.settings?.quality)); vm.setQuality(ctx.settings?.quality);
  vm.ready = Promise.all([mats.ready, createHands(ctx, mats).then(h => { hands = h; for (const k of ['grip', 'fist']) { h[k].visible = false; right.add(h[k]); } for (const k of ['under', 'cup', 'fistL']) { h[k].visible = false; left.add(h[k]); } armR.add(h.armR); armL.add(h.armL); curId = ''; })]);
  function toWorld(p) { rig.updateMatrix(); p.applyMatrix4(rig.matrix); const c = ctx.camera, k = Math.tan((c?.fov ?? 60) * D / 2) / Math.tan(camera.fov * D / 2); p.x *= k; p.y *= k; return p.applyQuaternion(c ? c.quaternion : player.quat).add(c ? c.position : player.eye); }

  function fire(id) { const k = POSE[id].kick, a = 1 - weapons.ads * .45, r = Math.random() - .5; S.kz.v += k[0] * 34 * a; S.kp.v += k[1] * 25 * a; S.kr.v += k[2] * (r > 0 ? 1 : -1) * 22 * a; S.ky.v += r * k[2] * 16 * a; boltT = 0; flashT = 0; trig = 1; if (id === 'rail') rail_heat = 1; }

  /** Pose clé interpolée -> A (x y z, degrés). */
  function track(K, t) { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), e = i === 1 || i === 2 ? u : u * u * (3 - 2 * u); for (let j = 0; j < 6; j++) A[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * e; }
  const mix = (o, k) => { for (let j = 0; j < 6; j++) A[j] += (o[j] - A[j]) * k; };

  function update(dt, rdt) {
    const id = weapons.state === 'melee' ? 'lame' : weapons.id, P = POSE[id], st = weapons.state, k = clamp(weapons.t / weapons.dur, 0, 1), ads = sm(0, 1, weapons.ads); clockT += dt;
    if (id !== curId) { curId = id; for (const g in guns) guns[g].root.visible = g === id; cur = guns[id]; if (hands) { hands.grip.visible = id !== 'lame'; hands.fist.visible = id === 'lame'; } }
    // --- états continus
    const sp = player.state === 'sprint' && st !== 'reload' && st !== 'throw' && weapons.sinceShot > .35 && weapons.ads < .1; sprint = damp(sprint, sp ? 1 : 0, sp ? 8 : 16, dt); crouch = damp(crouch, player.crouched ? 1 : 0, 10, dt); wall = damp(wall, player.wallSide, 9, dt); air = damp(air, player.body.grounded ? 0 : 1, 9, dt); mant = damp(mant, player.mantleK > 0 ? 1 : 0, player.mantleK > 0 ? 22 : 10, dt); trig = damp(trig, 0, 16, dt); dead = player.alive ? 0 : damp(dead, 1, 5, dt); const free = 1 - ads;
    // --- pose de base
    if (st === 'melee') track(SWINGS[weapons.swing], weapons.t); else for (let j = 0; j < 6; j++) A[j] = P.hip[j];
    mix(P.sprint, sprint * (st === 'melee' ? 0 : 1)); A[5] += player.slideK * -11 * free; A[1] += player.slideK * .012 * free; A[0] -= player.slideK * .02 * free; A[5] += wall * -9 * free; A[0] += (wall > 0 ? -.03 : .01) * Math.abs(wall) * free; A[1] -= crouch * .008 * free; A[3] += air * clamp(-player.vel.y * .5, -4, 7) * free; A[1] -= mant * .22; A[3] -= mant * 34; A[5] += mant * 18;
    if (ads > 0) { // axe de visée exactement sur l'axe de la caméra
      const o = [0, -cur.sight[0] * .001, -P.ads + cur.sight[1] * .001, 0, 0, 0]; mix(o, ads); A[1] -= Math.sin(ads * Math.PI) * .012; A[5] -= Math.sin(ads * Math.PI) * 4; }
    if (st === 'equip') { const e = 1 - sm(0, 1, k), b = Math.sin(k * Math.PI) * .5; A[1] -= e * .24; A[2] += e * .05; A[3] -= e * 52; A[5] += e * 26 + b * 4; A[4] += e * 14; } else if (st === 'holster') { const e = sm(0, 1, k); A[1] -= e * .26; A[3] -= e * 42; A[5] += e * 14; }
    A[1] -= dead * .45; A[3] -= dead * 40; A[5] += dead * 50;
    // --- rechargement et lancer
    const em = weapons.reloadEmptyRun; let magOff = 0, magOut = false, bolt = 0, L = 'hold', lx = 0, ly = 0, lz = 0, away = 0;
    if (st === 'reload') {
      const inT = em ? .56 : .70, outT = em ? .20 : .26, tilt = sm(0, .16, k) * (1 - sm(em ? .86 : .82, 1, k)), late = em ? sm(.62, .74, k) * (1 - sm(.86, .96, k)) : 0;
      const pis = id === 'pistolet', lt = id === 'carabine' ? .18 : 1; A[0] += tilt * (pis ? -.01 : -.035); A[1] += tilt * (pis ? .05 : .035); A[2] += tilt * (pis ? .03 : .02); A[3] += tilt * (pis ? 16 : 13) - late * 8 * lt; A[4] += tilt * (pis ? 10 : 9) - late * 6 * lt; A[5] += tilt * (pis ? -24 : -30) + late * 40 * lt;
      const jolt = (t, a) => { const u = (k - t) * weapons.dur; return u > 0 ? Math.exp(-u * 17) * Math.sin(u * 46) * a : 0; }; A[1] += jolt(inT, .016) - Math.abs(jolt(outT, .006)); A[3] += jolt(inT, 3.4) + jolt(em ? .8 : 9, 2.6); A[5] += jolt(outT, 3);
      const pull = sm(outT - .03, outT + .10, k), put = sm(inT - .17, inT, k); magOff = pull * .30 * (1 - put); if (magOff < .004 && k > inT - .02) magOff = 0; magOut = k > outT + .10 && k < inT - .17;
      if (k < outT - .02) { away = sm(0, outT - .05, k); L = away < .55 ? 'toMag' : 'mag'; } else if (k < inT + .03) L = 'mag'; else if (em && k < .86) L = 'bolt'; else { L = 'back'; away = 1 - sm(em ? .86 : inT + .03, em ? .97 : .92, k); }
      if (em) bolt = k < .74 ? 1 : 1 - sm(.80, .825, k);
    } else if (boltT < 9) { boltT += dt; const c = id === 'rail' ? 0 : boltT < .022 ? boltT / .022 : 1 - sm(.022, id === 'pistolet' ? .10 : .075, boltT); bolt = c; if (weapons.current?.ammo === 0 && id !== 'rail') bolt = Math.max(bolt, .92); }
    if (st === 'throw') { const w = sm(0, .3, k) * (1 - sm(.75, 1, k)); A[0] += w * .05; A[1] -= w * .05; A[5] += w * 22; A[4] -= w * 10; }

    // --- ressorts : inertie du regard, accélération, chocs
    const lv = player.lookVel, inr = (1 - ads * .82); S.sx.step(rdt, clamp(lv.x * .010, -.09, .09)); S.sy.step(rdt, clamp(lv.y * .010, -.07, .07));
    const c = Math.cos(player.yaw), s = Math.sin(player.yaw), v = player.vel; if (dt > 0) { t1.subVectors(v, lastV); lastV.copy(v); if (t1.lengthSq() < 400) { S.lx.v -= (t1.x * c - t1.z * s) * .042; S.lz.v -= (t1.x * s + t1.z * c) * .034; S.ly.v -= clamp(t1.y, -14, 14) * .05; } }
    S.lx.step(rdt); S.ly.step(rdt); S.lz.step(rdt); S.kz.step(dt); S.kp.step(dt); S.kr.step(dt); S.ky.step(dt); const lx_ = clamp(S.lx.x, -.05, .05), ly_ = clamp(S.ly.x, -.07, .06), lz_ = clamp(S.lz.x, -.05, .05);
    const B = player.bob, ba = B.a * (1 - ads * .88) * (1 + sprint * .9), bx = Math.sin(B.t) * .0115 * ba, by = -Math.abs(Math.cos(B.t)) * .012 * ba + .006 * ba, br = Math.sin(clockT * 1.35) * (1 - Math.min(1, B.a)) * (1 - ads * .85);
    pos.set(A[0] + bx - S.sx.x * .55 * inr + lx_ * inr, A[1] + by + br * .0022 + S.sy.x * -.4 * inr + ly_ * inr, A[2] + S.kz.x + lz_ * inr);
    eul.set((A[3] + S.kp.x + Math.cos(B.t * 2) * .55 * ba + br * .35) * D - S.sy.x * .85 * inr + ly_ * .7 * inr, (A[4] + S.ky.x + Math.sin(B.t) * .9 * ba) * D - S.sx.x * 1.05 * inr, (A[5] + S.kr.x + Math.sin(B.t) * 1.3 * ba) * D + S.sx.x * .9 * inr - lx_ * 1.6 * inr);
    if (ads > .001 && cur.sight[0]) { q.setFromEuler(eul); t1.set(0, cur.sight[0] * .001, -cur.sight[1] * .001).applyQuaternion(q); t2.set(0, cur.sight[0] * .001, -cur.sight[1] * .001); pos.x += (t2.x - t1.x) * ads; pos.y += (t2.y - t1.y) * ads; } // le recul pivote autour du viseur : le réticule reste centré
    rig.position.copy(pos); rig.quaternion.setFromEuler(eul); rig.updateMatrix();

    // --- pièces mobiles
    const g = cur.parts; if (g.culasse) g.culasse.position.z = bolt * (cur.boltTravel ?? 0); if (g.levier) g.levier.position.z = 0; if (g.detente) g.detente.rotation.x = -trig * .22; if (hands) hands.grip.userData.index.rotation.y = -trig * .10;
    if (id === 'rail' && st === 'reload' && em) g.culasse.position.z = (sm(.66, .76, k) - sm(.80, .83, k)) * cur.boltTravel; const mag = g.chargeur; if (mag) { mag.position.copy(cur.magHome); mag.position.y -= magOff; mag.position.z += magOff * .25; mag.rotation.x = (id === 'carabine' ? .06 : 0) + magOff * 1.2; mag.visible = !magOut; }

    // --- main gauche : cible en repère arme, puis bras
    if (hands) {
      const two = !!cur.hold, thr = st === 'throw'; let show = two || thr, pose = cur.hold?.pose ?? 'fistL';
      if (two) { t1.fromArray(cur.hold.at).multiplyScalar(.001); t1.z *= -1; q2.identity(); }
      if (thr) { pose = 'fistL'; const a = k < .30 ? sm(0, .30, k) : 1, f = sm(.34, .50, k), r = sm(.62, 1, k); rig.updateMatrix(); t1.set(-.30 + a * .07 + f * .11, -.42 + a * .37 - f * .06 - r * .4, -.24 + a * .05 - f * .33 + r * .2); eul.set((-20 + a * 62 - f * 96) * D, (12 - f * 20) * D, (18 - a * 34) * D); q2.setFromEuler(eul); left.position.copy(t1); left.quaternion.copy(q2); gren.visible = !weapons.threw; gren.position.set(0, -.024, .004); }
      else if (two) {
        gren.visible = false; const magP = () => { t2.fromArray(cur.magHold).multiplyScalar(.001); t2.z *= -1; t2.applyAxisAngle(XA, mag.rotation.x).add(mag.position); t2.y += .045; t2.z -= .024; return t2; };
        if (L === 'toMag') { t3.copy(magP()); t3.x -= .05; t3.y -= .07; t1.lerp(t3, away); t1.y -= Math.sin(away * Math.PI) * .03; q2.setFromAxisAngle(ZA, away * .5); } else if (L === 'mag') { pose = 'fistL'; t1.copy(magP()); const n = k < .25 ? 1 - sm(.55, 1, away) : 0; t1.x -= n * .05; t1.y -= n * .05; q2.setFromAxisAngle(ZA, -.12 - magOff * .8); } else if (L === 'bolt') { pose = 'fistL'; const e = sm(.60, .68, k), z = g.culasse.position.z, hitB = sm(.74, .795, k) * (1 - sm(.81, .86, k)); if (id === 'carabine') t1.set(-.105 + hitB * .045, .050, -.112); else if (id === 'pistolet') t1.set(-.028, .055, .055 - bolt * .0 + (1 - e) * .02); else t1.set(-.052, .096, -.085 + z); magP(); t1.lerp(t2, 1 - e); q2.setFromAxisAngle(ZA, (id === 'carabine' ? -.5 : -1.25) * e); } else if (L === 'back') { if (away > .5) pose = 'fistL'; magP(); if (em && id !== 'pistolet') t2.set(-.05, .05, id === 'rail' ? .05 : -.11); t2.x -= .04; t1.lerp(t2, away); q2.setFromAxisAngle(ZA, -away * .5); }
        t1.applyMatrix4(rig.matrix); left.position.copy(t1); left.quaternion.copy(rig.quaternion).multiply(q2); if (sprint > .01 && id === 'pistolet') { left.position.x -= sprint * .10; left.position.y -= sprint * .16; }
        if (mant > .01) left.position.add(t3.set(-.10, .16, -.16).multiplyScalar(mant));
      }
      for (const n of ['under', 'cup', 'fistL']) hands[n].visible = show && n === pose; const lh = hands[pose]; armL.visible = show;
      left.updateMatrix(); arm(armL, lh.userData.wrist, left.matrix, -.30, -.40, .10, lh.userData.back, left.quaternion); const rh = id === 'lame' ? hands.fist : hands.grip; arm(armR, rh.userData.wrist, rig.matrix, .30, -.38, .16, rh.userData.back, rig.quaternion); if (show && hands.armL.userData.screen) bracelet(hands.armL.userData.screen);
    }

    // --- lunette, caméra, lumière
    const sc = weapons.scope; scope.visible = sc > .02; scopeMat.uniforms.uA.value = sm(.25, .9, sc); scopeMat.uniforms.uMask.value = ctx.post ? 0 : 1; if (scope.visible) { scopeMat.uniforms.uAsp.value = camera.aspect; scopeMat.uniforms.uC.value.x = weapons.current?.ammo ?? 0; } rig.visible = left.visible = armL.visible = armR.visible = sc < .45; if (sc < .45 && hands) armL.visible = !!cur.hold || st === 'throw';
    const cam = ctx.camera; if (cam) { root.quaternion.copy(cam.quaternion); camera.quaternion.copy(cam.quaternion); if (cam.aspect && Math.abs(camera.aspect - cam.aspect) > .001) { camera.aspect = cam.aspect; } const f = 50 - ads * (id === 'rail' ? 14 : 8); if (camera.fov !== f || camera.aspect !== cam.aspect) { camera.fov = f; camera.aspect = cam.aspect; camera.updateProjectionMatrix(); } }
    light(rdt); flashT += dt; const fl = id === 'pistolet' ? .4 : id === 'rail' ? 3 : 1.5; flash.intensity = flashT < .06 && id !== 'lame' ? fl * (1 - flashT / .06) * (ctx.settings?.flashes === false ? .4 : 1) : 0; if (flash.intensity) { flash.position.set(0, cur.muzzle[1] * .001 + .03, -cur.muzzle[2] * .001 - .03).applyMatrix4(rig.matrix); flash.color.setHex(id === 'rail' ? 0xcfe4ff : id === 'pistolet' ? 0xffd9b0 : 0xffa860); }
    rail_heat = damp(rail_heat, 0, 2.2, dt); mats.cuivre.emissive.setRGB(1, .28, .06); mats.cuivre.emissiveIntensity = id === 'rail' ? rail_heat * rail_heat * 1.1 : 0;
  }
  const XA = V(1, 0, 0), ZA = V(0, 0, 1);
  /** Oriente l'avant-bras du poignet vers le coude (repère caméra), dos de la main vers le haut du bras. */
  function arm(g, wrist, mat, ex, ey, ez, back, hq) { t1.copy(wrist).applyMatrix4(mat); g.position.copy(t1); t2.set(ex, ey, ez).sub(t1).normalize(); t3.copy(back).applyQuaternion(hq); up.copy(t3).addScaledVector(t2, -t3.dot(t2)).normalize(); t3.crossVectors(up, t2); m4.makeBasis(t3, up, t2); g.quaternion.setFromRotationMatrix(m4); }

  function light(rdt) {
    const E = ctx.scene, w = ctx.env?.sun, ph = ctx.physics; if (E?.environment) { scene.environment = E.environment; scene.environmentRotation.copy(E.environmentRotation); }
    if (ph && ctx.camera && (probe -= rdt) <= 0) { // ciel visible et soleil masqué, dix fois par seconde
      probe = .1; let open = 0; for (let i = 0; i < 4; i++) { t1.set(i === 1 ? .7 : i === 2 ? -.5 : 0, 1, i === 3 ? .7 : i === 2 ? -.5 : 0).normalize(); if (!ph.raycast(player.eye, t1, 40, hitO)) open += .25; } occlTo = .42 + .58 * open; const sd = ctx.env?.sunDir; sunTo = sd && ph.raycast(player.eye, t1.copy(sd).normalize(), 300, hitO) ? 0 : 1; }
    occl = damp(occl, occlTo, 6, rdt); sunK = damp(sunK, sunTo, 12, rdt); scene.environmentIntensity = (E?.environmentIntensity ?? 1) * occl * 1.7; // l'arme est l'objet le plus regardé : ciel un peu renforcé
    if (w) { sun.color.copy(w.color); sun.intensity = w.intensity * sunK; t1.copy(ctx.env.sunDir ?? w.position).normalize(); sun.target.position.set(0, 0, -.35).applyQuaternion(root.quaternion); sun.position.copy(sun.target.position).addScaledVector(t1, 2.4); sun.target.updateMatrixWorld(); sky.intensity = 0; } else if (!E?.environment) { sun.intensity = 2; sky.intensity = 1.6; sun.position.set(-1, 2, .6); }
  }
  let brT = 0, brTxt = '';
  function bracelet(sr) { if (clockT < brT) return; brT = clockT + .09; const t = Math.max(0, ctx.clock?.t ?? 0), txt = `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`, fo = Math.round(player.focus * 20); if (txt + fo === brTxt) return; brTxt = txt + fo; const g = sr.canvas.getContext('2d'); g.fillStyle = '#04090b'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#9fd8e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 74px "Arial Narrow", Arial, sans-serif'; g.fillText(txt, 128, 56); g.fillStyle = '#23424a'; g.fillRect(20, 104, 216, 8); g.fillStyle = '#9fd8e6'; g.fillRect(20, 104, 216 * fo / 20, 8); sr.tex.needsUpdate = true; }
  return vm;
}
