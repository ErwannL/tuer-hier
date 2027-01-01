// Le joueur : mouvement, santé, caméra. Les armes sont dans weapons.js, leur rendu dans viewmodel.js.
import * as THREE from 'three';
import { F } from '../game/recorder.js';
import { siteDe } from '../world/layout.js';
import { createBody } from './physics.js';
import { createInput } from './input.js';
import { createWeapons } from './weapons.js';
import { createViewmodel } from './viewmodel.js';
import { createGrapple, GRAPPLE } from './grapple.js';

/** Capacités chiffrées : le niveau est bâti dessus. Mètres, secondes. */
export const MOVE = {
  walk: 6, sprint: 9.5, crouch: 3, aim: 3.8, gravity: 16, jump: 6.45, jump2: 5.94, coyote: .12, buffer: .14,
  groundAccel: 78, groundDecel: 62, overDecel: 10, airAccel: 27, airFast: 15.5, airDrag: .42, // au-delà de 15,5 m/s, l'air reprend doucement l'élan : sans borne, on irait plus vite que le contrôle du multijoueur
 
  slideMin: 6.2, slideBoost: 3, slideBoostMax: 12.8, slideDrag: 2.7, slideEnd: 3.4, slideTurn: 1.7, slideMax: 24,
  wallTime: 1.6, wallSpeed: 9.5, wallG: 3.2, wallReach: .34, wallJumpOut: 6.2, wallJumpUp: 6.6,
  mantle: 2.3, mantleAir: 1.25, dash: 6, dashTime: .16, dashExit: 10.5, dashCharges: 2, dashRecharge: 2.2,
  r: .38, h: 1.8, hCrouch: 1.1, eye: 1.68, eyeCrouch: .98,
  focusWorld: .35, focusSelf: .62, focusDrain: 3.6, focusFill: 11, regenDelay: 5, regen: 22,
};
const M = MOVE, clamp = (x, a, b) => x < a ? a : x > b ? b : x, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const DEG = Math.PI / 180;

export function createPlayer(ctx) {
  const b = createBody(), pos = b.pos, vel = b.vel, input = createInput(ctx), ev = ctx.events;
  const eye = new THREE.Vector3(), dir = new THREE.Vector3(), wish = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3(), tan = new THREE.Vector3(), wallN = new THREE.Vector3(), lastWall = new THREE.Vector3();
  const mA = new THREE.Vector3(), mB = new THREE.Vector3(), mC = new THREE.Vector3(), mantleDir = new THREE.Vector3(), dashDir = new THREE.Vector3(), rayO = new THREE.Vector3(), rayD = new THREE.Vector3(), quat = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const hitA = { point: new THREE.Vector3(), normal: new THREE.Vector3(), distance: 0 }, hitB = { point: new THREE.Vector3(), normal: new THREE.Vector3(), distance: 0 }, sweepOut = { t: 1, hit: false, normal: new THREE.Vector3() }, tmp = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
  let coyote = 0, buffer = 0, airJumps = 1, airTime = 0, sprinting = false, slideCool = 0, slideOn = false, crouched = false, wallT = 0, wallLock = 0, wallSide = 0, wallTouch = 0, dashT = 0, dashPre = 0, mantleT = 0, mantleDur = 0, mantleV = 0, mantleMover = null, groundY = 0, stepAcc = 0, hurtAgo = 99, foot = 1;
  let trauma = 0, time = 0, roll = 0, eyeH = M.eye, stepOff = 0, dip = 0, dipV = 0, fovK = 0, bobT = 0, bobA = 0, tiltX = 0, deadT = 0, focusK = 0, focusHeld = false, lean = 0, dashK = 0, drownT = 0, swing = 0, landRoll = 0;

  const player = {
    pos, vel, body: b, eye, input, yaw: 0, pitch: 0, height: M.h, health: 100, alive: true, flags: 0, state: 'air', enabled: false, lookEnabled: true,
    /** Jauge de focus 0..1, et force du ralenti en cours 0..1. */
    focus: 1, focusActive: 0, focusEnabled: true, dashCharges: M.dashCharges, dashRecharge: 0,
    aimDir: dir, quat, surface: 'concrete', speed: 0, fovBase: 60, wallSide: 0, mantleK: 0, slideK: 0, bob: { t: 0, a: 0 }, lookVel: { x: 0, y: 0 }, recoil: { p: 0, y: 0, tp: 0, ty: 0 },
    weapons: null, weapon: null, viewmodel: null, grenades: 2, /** Course jugée : plus rien ne peut blesser ni tuer. */ safe: false,
    /** Pour l'affichage : dispersion (demi-angle, rad), rechargement 0..1, charges de dash fractionnaires. */
    get spread() { return weapons.spread * DEG; }, get reloadProgress() { return weapons.reloading; }, get dashes() { return player.dashCharges + player.dashRecharge; }, maxDashes: M.dashCharges,
    get aiming() { return weapons.ads > .5; }, get dashing() { return dashT > 0; }, get sliding() { return slideOn; }, get crouched() { return crouched; }, get sprinting() { return sprinting; },
    /** Mené par une scène, commandes coupées : { av: allure vers l'avant, 0..1 ; gaz, main : au volant } (src/cinema/arrivee.js). */ guide: null,
    spawn({ pos: p, yaw = 0, pitch = 0 }) {
      player.guide = null;
      if (Array.isArray(p)) pos.fromArray(p); else pos.copy(p); vel.set(0, 0, 0); b.grounded = false; b.mover = null; b.noSnap = 0; b.h = M.h; b.stuck = 0;
      player.yaw = yaw; player.pitch = pitch; player.health = 100; player.alive = true; player.safe = false; player.focus = 1; player.dashCharges = M.dashCharges; player.dashRecharge = 0; player.grenades = 2;
      coyote = buffer = airTime = slideCool = wallT = wallLock = wallTouch = dashT = mantleT = trauma = roll = stepOff = dip = dipV = deadT = focusK = lean = dashK = drownT = fovK = 0; airJumps = 1; slideOn = crouched = sprinting = focusHeld = false; hurtAgo = 99; eyeH = M.eye; player.recoil.p = player.recoil.y = player.recoil.tp = player.recoil.ty = 0; lastWall.set(0, 0, 0); groundY = pos.y; grap.reset(); swing = 0;
      input.flush(); weapons.reset(); ctx.clock?.setBase(1); cameraUpdate(0, 0); player.viewmodel?.reset(); return player;
    },
    damage(n, from, cause) {
      if (!player.alive || player.safe || !(n > 0)) return; if (player.vehicle && from) n = ctx.vehicles.conduite.encaisse(n); player.health -= n; hurtAgo = 0; player.addShake(.25 + n / 70); input.rumble(.6, .4, 140);
      if (from) { const a = Math.atan2(from.x - pos.x, from.z - pos.z) - player.yaw; lean += Math.sin(a) * .06; } ev.emit('playerHurt', { n, from }); if (player.health <= 0) player.kill(cause ?? 'tir');
    },
    kill(cause = 'chute') { if (!player.alive || player.safe) return; player.health = 0; player.alive = false; deadT = 0; stopFocus(); endSlide(); grap.release('mort'); wallT = 0; dashT = 0; mantleT = 0; ev.emit('playerDead', { cause }); },
    addShake(n) { trauma = Math.min(1, trauma + n); }, /** Secousse restante, amortie de rdt (vue au volant). */ trauma(rdt) { return trauma = Math.max(0, trauma - rdt * 1.7); }, /** Engin conduit, ou null (src/vehicles). */ vehicle: null,
    /** Impulsion (explosions, plateformes de saut). */
    impulse(x, y, z) { vel.x += x; vel.y += y; vel.z += z; if (y > 0) { b.grounded = false; b.noSnap = .1; } },
    setLoadout(ids) { weapons.setLoadout(ids); }, addFocus(n) { player.focus = clamp(player.focus + n, 0, 1); },
    lock: () => input.lock(), unlock: () => input.unlock(),
    update,
  };
  const grap = player.grapple = createGrapple(ctx, player), weapons = createWeapons(ctx, player); player.viewmodel = createViewmodel(ctx, player, weapons); player.weaponSystem = weapons;

  /** Au-dessus du lac du site ? k : marge (1 = le bord). */
  function dansEau(k) { const L = siteDe(ctx.era).lac; return !!L && ((pos.x - L.x) / L.rx) ** 2 + ((pos.z - L.z) / L.rz) ** 2 < k; }
  function stopFocus() { focusHeld = false; }
  function basis() { const s = Math.sin(player.yaw), c = Math.cos(player.yaw); fwd.set(-s, 0, -c); right.set(c, 0, -s); }

  function update(dt) {
    const rdt = ctx.clock?.realDt || dt, on = player.enabled && player.alive; time += rdt; input.poll(rdt); look(rdt);
    // Focus : le monde ralentit, le joueur beaucoup moins.
    if (player.focusEnabled) {
      if (input.pressed('focus') && on && player.focus > .12) focusHeld = true; if (!input.held('focus') || !on || player.focus <= 0) focusHeld = false;
      focusK = damp(focusK, focusHeld ? 1 : 0, focusHeld ? 14 : 8, rdt); if (focusK < .004) focusK = 0; player.focus = clamp(player.focus + (focusHeld ? -rdt / M.focusDrain : dt / M.focusFill), 0, 1);
      if (focusK > 0 || player.focusActive > 0) ctx.clock?.setBase(1 + (M.focusWorld - 1) * focusK); player.focusActive = focusK;
    } else if (player.focusActive > 0 || focusK > 0) { focusK = player.focusActive = 0; focusHeld = false; ctx.clock?.setBase(1); }
    const pdt = dt * (1 + (M.focusSelf / M.focusWorld - 1) * focusK);
    if (player.alive && player.vehicle) { ctx.vehicles.conduite.conduire(pdt, on); hurtAgo += dt; if (hurtAgo > M.regenDelay && player.health < 100) player.health = Math.min(100, player.health + M.regen * dt); }
    else if (player.alive) {
      if (on && input.pressed('vehicle')) { const v = ctx.vehicles?.conduite.cherche(); if (v) { input.pressed('next'); ctx.vehicles.enter(v); } else if (ctx.vehicles?.list.some(x => x.signale && x.alive) && !input.usingPad) ctx.ui?.hud.toast('Pas d’engin à portée. Ceux dont les feux clignotent se conduisent.', 3000); }
      if (input.pressed('jump') && on) buffer = M.buffer; if (on && input.pressed('dash')) startDash(); if (on && input.pressed('grapple')) weapons.outil();
      const n = Math.max(1, Math.ceil(pdt / .0101)); for (let i = 0; i < n && player.alive; i++) step(pdt / n, on);
      hurtAgo += dt; if (hurtAgo > M.regenDelay && player.health < 100) player.health = Math.min(100, player.health + M.regen * dt);
      if (pos.y < siteDe(ctx.era).killY) player.kill('chute');
      if (dansEau(1.3) && pos.y < siteDe(ctx.era).waterY - 1.5) { drownT += pdt; if (drownT > .6) player.kill('noyade'); } else drownT = 0;
    } else { deadT += pdt; if (!b.grounded || vel.lengthSq() > .01) { vel.x *= Math.exp(-4 * pdt); vel.z *= Math.exp(-4 * pdt); if (!b.grounded) vel.y -= M.gravity * pdt; if (pos.y > siteDe(ctx.era).killY - 30) ctx.physics?.move(b, Math.min(pdt, .034)); } }
    weapons.update(pdt, on); if (player.vehicle) ctx.vehicles.conduite.camera(pdt, rdt); else { cameraUpdate(pdt, rdt); setFlags(); } grap.aim(); player.viewmodel?.update(pdt, rdt); grap.draw(rdt); if (input.pressed('carte')) ctx.ui?.mini?.demande(); /* avant endFrame, qui efface les appuis : lue après, dans l'interface, la touche ne répondait jamais */ input.endFrame();
    const st = ctx.post?.state; if (st && !player.vehicle) { st.health = clamp(player.health / 100, 0, 1); st.focus = focusK; st.speed = clamp((allure() - 10) / 13 + dashK * .7 + grap.tension * .18, 0, 1); st.scope = weapons.scope; }
  }

  /** Vitesse ressentie : la chute compte, moins que la course. */
  function allure() { return b.grounded ? player.speed : Math.hypot(player.speed, vel.y * .7); }
  function look(rdt) {
    const s = ctx.settings ?? {}, z = weapons.lookScale, r = player.recoil; let dx = 0, dy = 0;
    if (input.carte) { input.carte.x += input.lookX + input.padX * 2; input.carte.y += input.lookY + input.padY * 2; input.lookX = input.lookY = input.padX = input.padY = 0; } // grande carte ouverte : on la tourne, pas la tête
    if (player.lookEnabled && player.alive) { const k = .0022 * (s.sens ?? 1) * z; dx = -input.lookX * k; dy = -input.lookY * k * (s.invertY ? -1 : 1); if (input.padX || input.padY) { const a = aimAssist(rdt); dx -= input.padX * DEG * .55 * (s.sens ?? 1) * z * a; dy -= input.padY * DEG * .55 * (s.sens ?? 1) * z * a * (s.invertY ? -1 : 1); } }
    if (player.lookEnabled && player.alive && input.tactile && !input.usingPad && (dx || dy || input.held('fire'))) { const a = aimAssist(rdt); dx *= a; dy *= a; } // au doigt, la visée est aidée comme à la manette
    input.lookX = input.lookY = 0;
    if (dy < 0 && r.tp > 0) { const c = Math.min(r.tp, -dy); r.tp -= c; r.p -= c; dy += c; } if (dx * r.ty < 0) { const c = Math.sign(r.ty) * Math.min(Math.abs(r.ty), Math.abs(dx)); r.ty -= c; r.y -= c; dx += c; } // le joueur compense le recul : on ne le redescend pas une seconde fois
    player.yaw += dx; player.pitch = clamp(player.pitch + dy, -1.52, 1.52); if (rdt > 0) { player.lookVel.x = damp(player.lookVel.x, dx / rdt, 24, rdt); player.lookVel.y = damp(player.lookVel.y, dy / rdt, 24, rdt); }
  }
  /** Manette : freine le regard près d'une cible visible et l'accompagne un peu. Renvoie le facteur de vitesse. */
  function aimAssist(rdt) {
    const L = ctx.actors?.list; if (!L) return 1; let best = .09, by = 0, bp = 0;
    for (const a of L) { if (!a.alive || a.kind === 'remote' && !a.pos) continue; rayO.set(a.pos.x - eye.x, a.pos.y + 1.25 - eye.y, a.pos.z - eye.z); const d = rayO.length(); if (d < 1.5 || d > 70) continue; let y = Math.atan2(-rayO.x, -rayO.z) - player.yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); const p = Math.asin(rayO.y / d) - player.pitch, e = Math.hypot(y, p); if (e < best) { rayD.copy(eye).add(rayO); if (ctx.physics && !ctx.physics.los(eye, rayD)) continue; best = e; by = y; bp = p; } }
    if (best >= .09) return 1; const k = Math.min(1, rdt * 2.6) * (1 - best / .09); player.yaw += by * k; player.pitch += bp * k * .7; return .55;
  }

  function endSlide() { if (slideOn) { slideOn = false; ev.emit('slide', { on: false }); } }
  function endWall(lock = 1) { if (wallT > 0) { wallT = 0; lastWall.copy(wallN); wallLock = lock; ev.emit('wallrun', { on: false }); } }
  function startDash() {
    if (player.dashCharges < 1 || dashT > 0 || mantleT > 0) return; basis(); player.dashCharges--; dashPre = Math.min(GRAPPLE.cap, Math.hypot(vel.x, vel.z)); if (grap.on) grap.release('elan');
    dashDir.copy(fwd).multiplyScalar(input.moveY).addScaledVector(right, input.moveX); if (dashDir.lengthSq() < .04) dashDir.copy(fwd); dashDir.normalize();
    endSlide(); endWall(.25); dashT = M.dashTime; dashK = 1; input.rumble(.2, .6, 110); ev.emit('dash', { pos, dir: dashDir }); ctx.vfx?.dash?.(eye, dashDir);
  }
  function jumped(dbl, wall) { b.grounded = false; b.noSnap = .1; b.mover = null; buffer = 0; coyote = 0; airTime = .001; stepAcc = 0; dipV -= dbl ? 1.1 : .7; ev.emit('jump', { double: dbl, wall }); ctx.vfx?.jump?.(pos); }

  /** Toute différence entre la hauteur réelle et celle que la pente explique (marche, bordure, joint, bord de dalle) passe par l'amorti de caméra : jamais d'à-coup. */
  function deplace(ph, dt) {
    const g = b.grounded && b.noSnap <= 0, y = pos.y, m = b.mover, n = b.normal, px = n.x / n.y, pz = n.z / n.y; ph.move(b, dt);
    if (g && b.grounded && !m && !b.mover) { const u = -(vel.x * px + vel.z * pz), w = -(vel.x * n.x + vel.z * n.z) / n.y, e = pos.y - y - (u * w > 0 ? Math.sign(u) * Math.min(Math.abs(u), Math.abs(w)) * dt : 0); /* pente confirmée par deux appuis de suite ; l'arête d'une bordure n'en est pas une */ if (Math.abs(e) > .004) stepOff = clamp(stepOff - e, -.5, .5); } else if (Math.abs(b.stepDy) > .03) stepOff = clamp(stepOff - b.stepDy, -.5, .5);
  }
  function step(dt, on) {
    const ph = ctx.physics; if (!ph) return; basis(); const mx = on ? input.moveX : 0, my = on ? input.moveY : player.guide?.av ?? 0, wasG = b.grounded;
    wish.copy(fwd).multiplyScalar(my).addScaledVector(right, mx); const wl = Math.min(1, wish.length()); if (wl > .001) wish.divideScalar(wish.length());
    if (!(mantleT > mantleDur * .35)) buffer -= dt; /* saut demandé pendant qu'on se hisse : gardé jusqu'au bord */ coyote -= dt; slideCool -= dt; wallLock -= dt; wallTouch -= dt; b.noSnap -= dt; dashK = Math.max(0, dashK - dt * 4);
    if (player.dashCharges < M.dashCharges) { player.dashRecharge += dt / M.dashRecharge; if (player.dashRecharge >= 1) { player.dashRecharge = 0; player.dashCharges++; } }
    grap.tick(dt); if (mantleT > 0) { mantleStep(dt); return; }
    const crouchKey = on && input.held('crouch'); let hs = Math.hypot(vel.x, vel.z);
    sprinting = on && input.sprintHeld() && my > .3 && weapons.ads < .4 && !crouched; const lake = pos.y < siteDe(ctx.era).waterY - .25 && dansEau(1.35);

    // Accroupi, glissade
    const slideWant = crouchKey && wasG && hs > (slideOn ? M.slideEnd : M.slideMin) && !lake;
    if (slideWant && !slideOn && (sprinting || hs > M.walk + .3)) { slideOn = true; if (slideCool <= 0) { const s = Math.max(hs, Math.min(hs + M.slideBoost, M.slideBoostMax)); vel.x *= s / hs; vel.z *= s / hs; hs = s; slideCool = 1.1; } ev.emit('slide', { on: true }); }
    else if (!slideWant && slideOn && (wasG || !crouchKey)) endSlide();
    const low = slideOn || crouchKey; if (low && b.h !== M.hCrouch) { b.h = M.hCrouch; crouched = true; } else if (!low && crouched && ph.fits(pos.x, pos.y + .03, pos.z, b.r, M.h)) { b.h = M.h; crouched = false; }

    // Dash
    if (dashT > 0) {
      const k = Math.min(1, dashT / dt) * M.dash / M.dashTime; dashT -= dt; vel.set(dashDir.x * k, 0, dashDir.z * k); if (wasG) vel.y = -(vel.x * b.normal.x + vel.z * b.normal.z) / b.normal.y; const fullH = vel.length(); deplace(ph, dt); player.yaw += b.yawDelta; if (dashT <= 0 || b.wall) { const keep = b.wall ? Math.min(1, Math.hypot(vel.x, vel.z) / (fullH || 1)) : 1; if (dashT <= 0) { const s = Math.max(dashPre, M.dashExit) * keep, l = Math.hypot(vel.x, vel.z) || 1; vel.x *= s / l; vel.z *= s / l; vel.y = 0; } }
      if (b.grounded) land(wasG); else { airTime += dt; if (wasG) coyote = M.coyote; } if (buffer > 0 && dashT <= .06 && (b.grounded || coyote > 0)) { dashT = 0; const l = Math.hypot(vel.x, vel.z) || 1, s = Math.max(dashPre, M.dashExit + 1); vel.x *= s / l; vel.z *= s / l; vel.y = M.jump; jumped(false, false); } else tryMantle(my); tidy(dt); return;
    }

    if (grap.on) { grapStep(dt, my, wl); return; }
    if (wasG) {
      const top = (crouched ? M.crouch : sprinting ? M.sprint : M.walk + (M.aim * weapons.moveScale - M.walk) * weapons.ads) * wl * (lake ? .55 : 1);
      if (slideOn) {
        const n = b.normal, down = M.gravity * n.y * 1.15; vel.x += n.x * down * dt; vel.z += n.z * down * dt; hs = Math.hypot(vel.x, vel.z); let s = Math.min(M.slideMax, Math.max(0, hs - M.slideDrag * dt)); if (hs > M.slideBoostMax && n.y > .985) s -= 3 * dt;
        if (wl > .1) { const a = Math.atan2(vel.x, vel.z); let d = Math.atan2(wish.x, wish.z) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 2.4) { const na = a + clamp(d, -M.slideTurn * dt, M.slideTurn * dt); vel.x = Math.sin(na) * s; vel.z = Math.cos(na) * s; } else { s -= 14 * dt; vel.x *= s / hs; vel.z *= s / hs; } } else { vel.x *= s / hs; vel.z *= s / hs; }
      } else { // accélération franche ; l'élan au-delà de la vitesse de course se perd doucement
        const tx = wish.x * top, tz = wish.z * top, dx = tx - vel.x, dz = tz - vel.z, d = Math.hypot(dx, dz), over = hs > top + .2 && wl > .1 && vel.x * wish.x + vel.z * wish.z > hs * .7;
        if (d > 1e-5) { if (over) { const s = Math.max(top, hs - M.overDecel * dt), px = vel.x / hs, pz = vel.z / hs, q = Math.min(1, 9 * dt); let ux = px + (wish.x - px) * q, uz = pz + (wish.z - pz) * q; const l = Math.hypot(ux, uz); vel.x = ux / l * s; vel.z = uz / l * s; } else { const a = Math.min(d, (top > .1 ? M.groundAccel : M.groundDecel) * dt); vel.x += dx / d * a; vel.z += dz / d * a; } }
      }
      vel.y = -(vel.x * b.normal.x + vel.z * b.normal.z) / b.normal.y;
      if (buffer > 0) { if (my > .2 && !slideOn && hs < M.walk + 1 && tryMantle(my, M.mantle)) return; if (!crouched || slideOn || ph.fits(pos.x, pos.y + .03, pos.z, b.r, M.h)) { const mv = b.mover?.vel; vel.y = Math.max(0, slideOn ? vel.y * .3 : 0) + M.jump; if (mv) { vel.x += mv.x; vel.z += mv.z; vel.y += Math.max(0, mv.y); } groundY = pos.y; endSlide(); jumped(false, false); } }
    }
    let g = 0;
    if (!b.grounded) {
      g = M.gravity; airTime += dt;
      if (wallT > 0 || canWall(my)) g = wallRun(dt, my);
      if (wallT <= 0) {
        if (wl > .01) { // contrôle aérien : on tourne l'élan, on ne le freine pas
          hs = Math.hypot(vel.x, vel.z); const cap = Math.max(hs, sprinting ? M.sprint : M.walk), dx = wish.x * cap * wl - vel.x, dz = wish.z * cap * wl - vel.z, d = Math.hypot(dx, dz), a = Math.min(d, M.airAccel * dt); if (d > 1e-5) { vel.x += dx / d * a; vel.z += dz / d * a; const s = Math.hypot(vel.x, vel.z); if (s > .1 && s < hs && vel.x * wish.x + vel.z * wish.z > s * .5) { vel.x *= hs / s; vel.z *= hs / s; } } // tourner ne coûte rien tant qu'on ne pousse pas en arrière
        }
        hs = Math.hypot(vel.x, vel.z); if (hs > M.airFast) { const s = 1 - (hs - M.airFast) / hs * Math.min(1, M.airDrag * dt); vel.x *= s; vel.z *= s; }
        if (buffer > 0) {
          if (coyote > 0) { vel.y = M.jump; jumped(false, false); }
          else if (wallTouch > 0 && wallN.dot(lastWall) < .9) { const o = vel.dot(wallN); vel.addScaledVector(wallN, Math.max(0, M.wallJumpOut - o)); vel.y = M.wallJumpUp; lastWall.copy(wallN); wallLock = 1; airJumps = 1; jumped(false, true); }
          else if (airJumps > 0 && !solProche()) { airJumps--; vel.y = Math.max(vel.y, M.jump2); if (wl > .3) { hs = Math.hypot(vel.x, vel.z); const s = Math.max(hs, M.walk), q = .55; vel.x += (wish.x * s - vel.x) * q; vel.z += (wish.z * s - vel.z) * q; } jumped(true, false); }
        }
      }
    }
    if (g) vel.y = Math.max(-60, vel.y - g * dt * .5); // intégration exacte : même hauteur de saut à 20 ou 144 images/s
    const vy = vel.y, mvx = b.moverVel.x, mvz = b.moverVel.z, onMover = wasG && b.mover, vx = vel.x, vz = vel.z; deplace(ph, dt); if (b.ceiling && vy > 1 && !b.grounded) coinTete(ph, vx, vy, vz); player.yaw += b.yawDelta;
    if (g && !b.grounded && Math.abs(vel.y - vy) < 1e-6) vel.y -= g * dt * .5;
    if (b.grounded) { if (!wasG && b.mover) { vel.x -= b.mover.vel.x; vel.z -= b.mover.vel.z; } land(wasG); }
    else { if (wasG && b.noSnap <= 0) { coyote = M.coyote; groundY = pos.y; airTime = 0; if (onMover) { vel.x += mvx; vel.z += mvz; } } if (b.wall) { wallTouch = .16; if (wallT <= 0) wallN.copy(b.wallN).setY(0).normalize(); } if (wallT <= 0) tryMantle(my); }
    tidy(dt);
  }
  /** Accroché : la vitesse vient du câble, les collisions décident. Saut : on lâche avec une impulsion ; arrivée : on se hisse, ou on décolle un peu. */
  function grapStep(dt, my, wl) {
    const ph = ctx.physics; endSlide(); endWall(.25); coyote = 0; if (!grap.step(dt, wish, wl, M.gravity)) { tidy(dt); return; }
    if (buffer > 0) { grapJump(); }
    const vx = vel.x, vy = vel.y, vz = vel.z; deplace(ph, dt); if (b.ceiling && vy > 1 && !b.grounded) coinTete(ph, vx, vy, vz); player.yaw += b.yawDelta; airTime = b.grounded ? 0 : airTime + dt; if (b.grounded) land(true); if (!grap.on) { tidy(dt); return; }
    if (grap.bord && surBord()) return; if (b.wall && my > .1 && tryMantle(my)) return; const why = grap.check(dt); if (why) {
      grap.release(why); airJumps = 1; groundY = pos.y; if (why === 'arrivee' || why === 'bloque') { if (tryMantle(1, M.mantle)) return; if (grap.anchor.y > pos.y + .9 && !b.ceiling) { vel.y = clamp(vel.y, GRAPPLE.hop, GRAPPLE.hopMax); b.grounded = false; b.noSnap = .1; } } // un appui au bord : on passe par-dessus au lieu de s'écraser dessous
    }
    tidy(dt);
  }
  /** Le crochet tient un bord : dès qu'il est à portée de bras on y monte, où que l'on regarde et sans rien appuyer. */
  function surBord() {
    const A = grap.anchor, N = grap.normal, dy = A.y - pos.y, plat = N.y > .72; let x = A.x - pos.x, z = A.z - pos.z; if (Math.hypot(x, z) > 2.1 || dy > 2.7 || dy < -1.2) return false; const v = vel.length(); mC.copy(fwd); let ok = false;
    for (const e of [.55, .3, .12]) { const X = plat ? x : x - N.x * e, Z = plat ? z : z - N.z * e, l = Math.hypot(X, Z); if (l < .05) continue; fwd.set(X / l, 0, Z / l); if (ok = monte(plat ? Math.max(.4, l) : l, 2.8)) { mantleV = clamp(v * .4, 3, 9.5); mantleDir.set(plat ? fwd.x : -N.x, 0, plat ? fwd.z : -N.z); break; } }
    fwd.copy(mC); return ok;
  }
  function grapJump() { const h = Math.hypot(vel.x, vel.z), s = Math.max(h, Math.min(GRAPPLE.cap, h + GRAPPLE.jumpOut)); if (h > .5) { vel.x *= s / h; vel.z *= s / h; } vel.y = clamp(vel.y + GRAPPLE.jumpUp, GRAPPLE.jumpMin, Math.max(GRAPPLE.jumpMax, vel.y)); grap.release('saut'); airJumps = 1; groundY = pos.y; jumped(false, false); }
  /** Tête accrochée au coin d'une dalle pendant la montée : si 24 cm de côté suffisent, on contourne et le saut continue. */
  function coinTete(ph, vx, vy, vz) {
    for (let d = .08; d < .25; d += .08) for (let i = 0; i < 8; i++) { const c = Math.cos(i * .7854), q = Math.sin(i * .7854); if (c * vx + q * vz < -.6 * Math.hypot(vx, vz) || !ph.fits(pos.x + c * d, pos.y + .12, pos.z + q * d, b.r, b.h) || !ph.fits(pos.x + c * d, pos.y, pos.z + q * d, b.r, b.h)) continue; pos.x += c * d; pos.z += q * d; vel.set(vx, vy, vz); b.ceiling = false; return; }
  }
  /** Le sol arrive dans moins d'un dixième de seconde : un appui sur saut attend l'atterrissage au lieu de brûler le double saut. */
  function solProche() { if (vel.y > -1) return false; rayO.set(pos.x, pos.y + .3, pos.z); const h = ctx.physics.raycast(rayO, DOWN, .3 - vel.y * Math.min(.09, Math.max(0, buffer)), hitB); return !!h && h.normal.y > .7; }
  function tidy(dt) {
    player.height = b.h; player.speed = Math.hypot(vel.x, vel.z); player.surface = b.surface; player.wallSide = wallT > 0 ? wallSide : 0;
    player.state = !player.alive ? 'dead' : mantleT > 0 ? 'mantle' : dashT > 0 ? 'dash' : wallT > 0 ? 'wall' : slideOn ? 'slide' : b.grounded ? crouched ? 'crouch' : sprinting && player.speed > 7 ? 'sprint' : 'ground' : 'air';
    if ((b.grounded && !slideOn && player.speed > 1) || wallT > 0) { stepAcc += player.speed * dt; const len = wallT > 0 ? 2.1 : crouched ? 1.5 : 1.55 + player.speed * .125; if (stepAcc > len) { stepAcc -= len; foot = -foot; ev.emit('footstep', { pos, surface: wallT > 0 ? hitA.surface ?? 'concrete' : b.surface, speed: player.speed, by: 'player' }); ctx.vfx?.footstep?.(pos, b.surface); } }
  }
  function land(wasG) {
    if (wasG) { airTime = 0; airJumps = 1; return; } const v = b.landV, p = clamp((v - 2) / 18, 0, 1), n = b.normal; endWall(0); if (v > 4 && n.y < .985 && input.held('crouch')) { const k = Math.min(v, 22) * .55; vel.x += n.x * k; vel.z += n.z * k; const s = Math.hypot(vel.x, vel.z); if (s > GRAPPLE.cap) { vel.x *= GRAPPLE.cap / s; vel.z *= GRAPPLE.cap / s; } } /* accroupi sur une pente : la chute devient de la glissade */ if (v > 6) landRoll = clamp((vel.x * right.x + vel.z * right.z) * -.004 + foot * .012, -.04, .04) * Math.min(1, v / 14); lastWall.set(0, 0, 0); airJumps = 1; airTime = 0; stepAcc = .8; groundY = pos.y;
    if (v > 2.2) { dipV -= Math.min(4.2, v * .24); ev.emit('land', { power: p, surface: b.surface, pos }); if (v > 5) ctx.vfx?.land?.(pos, p); if (v > 13) { player.addShake(p * .4); input.rumble(p, p, 160); } }
  }

  // Course murale
  function side(s, out) { rayO.set(pos.x, pos.y + b.h * .5, pos.z); rayD.copy(right).multiplyScalar(s); return ctx.physics.raycast(rayO, rayD, M.r + M.wallReach + .1, out); }
  function canWall(my) {
    if (my < .2 || airTime < .09 || crouched || vel.y > 6 || Math.hypot(vel.x, vel.z) < 4.2) return false;
    for (let s = -1; s <= 1; s += 2) { const h = side(s, hitA); if (!h || Math.abs(h.normal.y) > .2 || h.mover) continue; mA.copy(h.normal).setY(0).normalize(); if (wallLock > 0 && mA.dot(lastWall) > .9) continue; if (vel.x * mA.x + vel.z * mA.z > 2.5) continue; tangent(mA); if (vel.x * tan.x + vel.z * tan.z < 3.6 || fwd.dot(tan) < .45) continue; rayO.y = pos.y + .25; if (!ctx.physics.raycast(rayO, rayD, M.r + M.wallReach + .1, hitB)) continue;
      if (ctx.physics.raycast(rayO, DOWN, .75, hitB)) continue; // trop près du sol
      rayO.set(pos.x + tan.x * .8, pos.y + b.h * .5, pos.z + tan.z * .8); rayD.copy(mA).negate(); const f = ctx.physics.raycast(rayO, rayD, M.r + M.wallReach + .3, hitB); if (!f || f.normal.dot(mA) < .75) continue; // un tronc, un poteau ou un rocher rond n'est pas un mur : il cassait l'élan
      wallN.copy(mA); wallSide = s; wallT = 1e-4; vel.y = clamp(vel.y, .6, 2.55); airJumps = 1; ev.emit('wallrun', { on: true, side: s }); return true; }
    return false;
  }
  function tangent(n) { tan.set(-n.z, 0, n.x); if (tan.dot(fwd) < 0) tan.negate(); }
  function wallRun(dt, my) {
    const h = side(wallSide, hitA) ?? (rayO.addScaledVector(fwd, .25), rayD.copy(wallN).negate(), ctx.physics.raycast(rayO, rayD, 1, hitA)); wallT += dt;
    if (!h || Math.abs(h.normal.y) > .3 || my < .1 || wallT > M.wallTime || b.grounded) { if (wallT > M.wallTime) vel.addScaledVector(wallN, 1.5); endWall(); return M.gravity; }
    mA.copy(h.normal).setY(0).normalize(); if (mA.dot(wallN) < .7) { endWall(); return M.gravity; } wallN.copy(mA); tangent(wallN); if (fwd.dot(tan) < .2) { endWall(); return M.gravity; }
    if (buffer > 0) { const s = Math.max(M.wallSpeed, vel.x * tan.x + vel.z * tan.z); vel.copy(tan).multiplyScalar(s * .96).addScaledVector(wallN, M.wallJumpOut); if (fwd.dot(wallN) > .3) vel.addScaledVector(fwd, 1.6); vel.y = M.wallJumpUp; endWall(); jumped(false, true); return M.gravity; }
    let s = vel.x * tan.x + vel.z * tan.z; if (s > 0) s = Math.max(s, Math.min(M.wallSpeed, Math.hypot(vel.x, vel.z) * .98)); s += clamp(M.wallSpeed - s, -2.5 * dt, 26 * dt); const d = Math.abs((pos.x - h.point.x) * wallN.x + (pos.z - h.point.z) * wallN.z), pull = clamp((M.r + .03 - d) / Math.max(dt, .001), -3.5, 3.5);
    vel.x = tan.x * s + wallN.x * pull; vel.z = tan.z * s + wallN.z * pull; return M.wallG;
  }

  // Rétablissement
  function tryMantle(my, reach) {
    if (my < .1 || (reach === undefined && (vel.y > 2.6 || airTime < .05))) return false; const ph = ctx.physics, max = reach ?? Math.max(M.mantleAir, groundY + M.mantle - pos.y); if (reach === undefined && !b.wall && wallTouch <= 0 && dashT <= 0) return false;
    for (let d = .5; d < .8; d += .24) if (monte(d, max, reach === undefined)) return true;
    return false;
  }
  /** Se hisser à d mètres devant (selon fwd), au plus max plus haut. libre : à la course, seulement contre un vrai mur et si le saut n'y suffit pas. */
  function monte(d, max, libre) {
    const ph = ctx.physics, bordK = grap.on && grap.bord; {
      rayO.set(pos.x + fwd.x * d, pos.y + max + .06, pos.z + fwd.z * d); const h = ph.raycast(rayO, DOWN, max - (bordK ? -.6 : .36), hitB); if (!h || h.normal.y < .72) return false; const ly = h.point.y, up = ly - pos.y; if (up > max || up < (bordK ? -.6 : .43)) return false;
      if (libre && vel.y > 0 && vel.y * vel.y / (2 * M.gravity) > up + .1) return false; // le saut suffit : on ne le vole pas
      rayO.set(pos.x, ly + .2, pos.z); if (ph.raycast(rayO, fwd, d + .1, hitA)) return false; if (up > 0 && ph.sweepCapsule(pos, tmp.set(0, up + .03, 0), M.r - .03, b.h, sweepOut).hit) return false; if (!bordK && ph.fits(pos.x + fwd.x * .3, pos.y, pos.z + fwd.z * .3, M.r - .02, b.h)) return false;
      const x = pos.x + fwd.x * d, z = pos.z + fwd.z * d, top = ly + M.r * (1 / h.normal.y - 1), tall = ph.fits(x, top + .03, z, M.r, M.h); if (!tall && !ph.fits(x, top + .03, z, M.r, M.hCrouch)) return false; // top : pieds de la capsule posée sur une pente (escalier, talus)
      mA.copy(pos); mB.set(x, top + .01, z); mantleMover = h.mover ? ph.movers.find(m => m.src === h.mover) : null; mantleV = Math.max(5.2, Math.min(9.5, Math.hypot(vel.x, vel.z, 0), 9.5), sprinting ? 7.5 : 0); mantleDur = (up < 1.1 ? .16 : .2) + Math.max(0, up) * .1; mantleT = 1e-4; mantleTick = -1; mantleDir.set(0, 0, 0); endWall(0); endSlide(); if (grap.on) grap.release('bord'); buffer = 0; dashT = 0; if (!tall) { b.h = M.hCrouch; crouched = true; } vel.set(0, 0, 0); b.grounded = false; b.mover = null; ev.emit('mantle', { height: up }); return true;
    }
    return false;
  }
  let mantleTick = -1;
  function mantleStep(dt) {
    mantleT += dt; if (mantleMover && mantleTick !== time) { mantleTick = time; mA.applyMatrix4(mantleMover.delta); mB.applyMatrix4(mantleMover.delta); }
    const k = Math.min(1, mantleT / mantleDur), u = Math.min(1, k / .72), y = 1 - (1 - u) * (1 - u), f = clamp((k - .42) / .58, 0, 1), h = f * f * (3 - 2 * f); pos.set(mA.x + (mB.x - mA.x) * h, mA.y + (mB.y - mA.y) * y, mA.z + (mB.z - mA.z) * h); player.mantleK = Math.sin(k * Math.PI);
    if (k >= 1) { mantleT = 0; player.mantleK = 0; { const D = mantleDir.lengthSq() ? mantleDir : fwd; vel.set(D.x * mantleV, 0, D.z * mantleV); } b.grounded = true; b.normal.set(0, 1, 0); b.noSnap = 0; airJumps = 1; airTime = 0; groundY = pos.y; coyote = M.coyote; lastWall.set(0, 0, 0); ctx.physics.move(b, 1e-4); } tidy(dt);
  }

  function setFlags() {
    const s = player.state; let f = 0; if (b.grounded) f |= F.ground; if (sprinting && player.speed > 7) f |= F.sprint; if (slideOn || crouched) f |= F.slide; if (s === 'wall') f |= F.wall; if (weapons.ads > .5) f |= F.aim; if (!b.grounded) f |= F.air; if (dashK > .35) f |= F.dash; if (weapons.fired) f |= F.fire; player.flags = f;
  }

  const n1 = (t, k) => Math.sin(t * 27.1 + k * 7.3) * .5 + Math.sin(t * 41.7 + k * 3.1) * .32 + Math.sin(t * 63.3 + k * 11.9) * .18;
  function cameraUpdate(dt, rdt) {
    const s = ctx.settings ?? {}, sh = s.shake ?? 1, r = player.recoil, ads = weapons.ads;
    // recul : montée vive, retour souple une fois le tir arrêté
    if (dt > 0) { r.p += (r.tp - r.p) * (1 - Math.exp(-42 * dt)); r.y += (r.ty - r.y) * (1 - Math.exp(-42 * dt)); if (weapons.sinceShot > .11) { const k = Math.exp(-7.5 * dt); r.tp *= k; r.ty *= k; } }
    // amorti d'atterrissage : ressort
    const kd = Math.min(rdt, .034); dipV += (-dip * 190 - dipV * 19) * kd; dip += dipV * kd; dip = clamp(dip, -.42, .1);
    eyeH = damp(eyeH, crouched ? M.eyeCrouch : M.eye, slideOn ? 16 : 13, rdt); stepOff += clamp(damp(stepOff, 0, 13, rdt) - stepOff, -4.2 * rdt, 4.2 * rdt); player.slideK = damp(player.slideK, slideOn ? 1 : 0, 11, rdt);
    const moving = b.grounded && !slideOn && player.speed > .5 || wallT > 0; bobA = damp(bobA, moving ? clamp(player.speed / 9.5, 0, 1.15) : 0, 9, rdt); bobT = moving ? bobT + player.speed * dt / (1.55 + player.speed * .125) * Math.PI : bobT; player.bob.t = bobT; player.bob.a = bobA;
    const br = Math.sin(time * 1.35) * (1 - bobA) * (.0022 + (1 - player.health / 100) * .004) * (1 - focusK * .6) * (weapons.id === 'rail' && ads > .5 ? .35 : 1);
    basis(); const lat = vel.x * right.x + vel.z * right.z; let tr = -lat * .0042; if (wallT > 0) tr = wallSide * .2 * clamp(Math.min(wallT / .16, (M.wallTime - wallT) / .25 + .3), 0, 1); if (slideOn) tr += .045 - clamp(player.lookVel.x, -3, 3) * .016; if (grap.on || grap.tension > .01) tr -= grap.side * .13 * grap.tension; roll = damp(roll, tr, wallT > 0 ? 11 : 9, rdt); lean = damp(lean, 0, 7, rdt); landRoll = damp(landRoll, 0, 8, rdt); swing = damp(swing, grap.on ? 1 : 0, grap.on ? 14 : 6, rdt); tiltX = damp(tiltX, -player.mantleK * .16 - dashK * .02, 14, rdt);
    trauma = Math.max(0, trauma - rdt * 1.7); const fast = clamp((allure() - 13) / 12, 0, 1), q = trauma * trauma * sh + fast * fast * .045 * sh, bs = bobA * (1 - ads * .8) * sh;
    eul.set(clamp(player.pitch + r.p, -1.55, 1.55), player.yaw + r.y, 0); quat.setFromEuler(eul); dir.set(0, 0, -1).applyQuaternion(quat); // visée exacte, sans secousse
    eye.set(pos.x, pos.y + eyeH + stepOff + dip * .55, pos.z);
    const c = ctx.camera; if (!c) return; let dz = 0; if (!player.alive) { const k = Math.min(1, deadT / .7), e = k * k * (3 - 2 * k); eye.y = pos.y + eyeH + (.28 - eyeH) * e; dz = e * 1.15; }
    c.position.copy(eye); c.position.y += (Math.abs(Math.sin(bobT)) - .5) * .034 * bs + n1(time, 1) * q * .05; c.position.addScaledVector(right, Math.sin(bobT) * .02 * bs + n1(time, 2) * q * .05);
    eul.set(clamp(player.pitch + r.p + br + tiltX + dipV * .006 * sh + n1(time, 3) * q * .075, -1.565, 1.565), player.yaw + r.y + n1(time, 4) * q * .075 + Math.sin(bobT) * .0016 * bs, roll + lean + landRoll * sh + dz + n1(time, 5) * q * .09 + Math.sin(bobT) * .0032 * bs); c.quaternion.setFromEuler(eul);
    // champ : settings.fov est horizontal en 16:9
    const base = clamp(s.fov ?? 95, 60, 125), kick = clamp((allure() - 7) / 9, 0, 1.7) * 6 + dashK * 7 + swing * 3.5 - focusK * 5; fovK = damp(fovK, kick, 9, rdt); const hf = (base + fovK * (1 - ads)) * DEG, v = 2 * Math.atan(Math.tan(hf / 2) * 9 / 16) / DEG, z = weapons.zoom, f = 2 * Math.atan(Math.tan(v * DEG / 2) * z) / DEG; player.fovBase = v; if (Math.abs(c.fov - f) > .01) { c.fov = f; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  const DOWN = new THREE.Vector3(0, -1, 0);
  ev.on('kill', e => { if (e?.by === 'player') player.addFocus(.25); });
  return player;
}
