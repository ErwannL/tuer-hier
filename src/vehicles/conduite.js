// Poste de conduite du joueur : invite, montée, descente en marche, commandes, deux vues, corps visible, tir d'une main, compteur à l'écran.
import * as THREE from 'three';
import { F } from '../game/recorder.js'; import { siteDe } from '../world/layout.js';
import { h } from '../ui/dom.js'; import { toucheDe } from '../ui/keys.js';
import { clamp, damp, wrap } from './sim.js'; import { asseoir } from './assis.js'; import { B } from '../actors/rig.js';
const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), DEG = Math.PI / 180;
/** Des cervicales aux yeux : vers l’avant, en plus quand on baisse la tête, vers le haut (m). */
const COU = [.17, .05, .02];
const o = V(), d = V(), p = V(), r = V(), oeil = V(), cg = V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qy = new THREE.Quaternion(), qa = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), hit = { point: V(), normal: V(), distance: 0, surface: '', object: null, mover: null };
/** Le, la, l' : pour les phrases. */
const NOM = { berline: 'la berline', '4x4': 'le tout-terrain', moto: 'la moto', camion: 'le camion', motoneige: 'la motoneige' };

/** Os des bras, doigts compris : gauche, droit. */
const BRAS = ['L', 'R'].map(c => ['uarm', 'farm', 'hand', 'fingA', 'fingB', 'thumb'].map(n => B[n + c]));

export function createConduite(ctx, api) {
  let v = null, cap = 0, calme = 0, vue = 'dedans', avant = null, proche = null, tour = 0, corps = null, choc = V(), chocV = V(), cam = V(), camInit = false, fov = 0, lacet = 0, braque = 0, tirT = 9, dom = null, noyade = 0, pencheX = 0, pencheZ = 0, hier = V(), acc = V(), tete = 0;
  const P = () => ctx.player, armes = () => ctx.player.weaponSystem;
  const S = { get vue() { return vue; }, get v() { return v; }, get proche() { return proche; }, entre, sort, quitte, conduire, camera, rendu, cogne, encaisse, dit, warmup, cherche, /** Corps du conducteur (essais). */ get corps() { return corps; }, /** Bras du conducteur montrés : [gauche, droit] (essais). */ bras: () => corps?.root.visible ? BRAS.map(L => +L.some(k => !corps.anim.hide[k])) : [0, 0], get armeSortie() { return !!v && tirT < 1.3; } };

  // ---------- monter ----------
  /** Engin à portée de main : le plus proche, devant plutôt que derrière. */
  function cherche() {
    const J = P(); if (!J.alive || !J.enabled || v) return null; let best = null, bd = 9; for (const x of api.list) {
      if (!x.alive || !x.vu || x.driver || x.feu || x.genre !== 'gare' && x.genre !== 'monture' || Math.abs(x.pos.y - J.pos.y) > 1.9 || x.speed > 9) continue; q.copy(x.quat).invert(); p.subVectors(J.pos, x.pos).applyQuaternion(q); const T = x.T.taille, dx = Math.max(0, Math.abs(p.x) - T[0] / 2), dz = Math.max(0, Math.abs(p.z) - T[2] / 2), D = Math.hypot(dx, dz); if (D > 1.7) continue;
      o.subVectors(x.pos, J.pos).setY(0).normalize(); const f = -Math.sin(J.yaw) * o.x - Math.cos(J.yaw) * o.z, k = D + (f < -.2 ? 1.5 : 0); if (k < bd) { bd = k; best = x; } } return best;
  }
  function entre(x) {
    const J = P(); v = x; J.vehicle = x; vue = ctx.settings.vueVehicule === 'poursuite' ? 'poursuite' : 'dedans'; J.grapple.release('volant'); cap = x.corps.yaw; const y = J.yaw; J.yaw = cap + wrap(y - cap) * .15; J.pitch *= .3; lacet = 0; braque = 0; calme = 9; camInit = false; choc.set(0, 0, 0); chocV.set(0, 0, 0); noyade = 0; hier.copy(x.vel); acc.set(0, 0, 0); tirT = 9; if (J.input) J.input.volant = true;
    const A = armes(); avant = A.id; if (A.id !== 'pistolet' && A.list.pistolet) A.select('pistolet'); if (!corps && ctx.actors.conducteur) corps = ctx.actors.conducteur(); if (corps) { corps.root.visible = true; if (!corps.root.parent) ctx.scene.add(corps.root); corps.anim.reset(); }
    place(); J.input.rumble(.3, .5, 120); api.effets?.porte?.(x, true); son('portiere', x); montre();
  }
  const son = (n, x) => api.son?.porte?.(x, n);
  /** Le joueur quitte le volant. o.ejecte : l'engin explose ; o.jete : projeté par un choc. */
  function sort(x, o1 = {}) {
    const J = P(), vit = x.vel.length(), T = x.T; J.vehicle = null; v = null; if (corps) corps.root.visible = false; if (J.input) J.input.volant = false; const A = armes(); if (avant && avant !== A.id && A.list[avant] && J.alive) A.select(avant); avant = null; cache(); J.state = 'air'; J.body.h = J.height = 1.8; J.body.mover = null; J.body.grounded = false; J.body.noSnap = .12; if (!J.alive) { J.vel.copy(x.vel); return; }
    const cote = T.taille[0] / 2 + .52, long = T.taille[2] / 2 + .55, zs = T.siege[2], haut = T.taille[1], L = o1.ejecte || o1.jete ? [[0, haut + .3, zs], [0, haut + .2, zs + 1], [0, .3, long], [-cote, .2, zs], [cote, .2, zs], [0, .2, long + 1]] : [[-cote, .1, zs], [cote, .1, zs], [-cote, .1, zs + 1.1], [cote, .1, zs + 1.1], [0, .1, long], [0, .1, -long], [0, haut + .1, zs], [0, haut + .1, zs + 1]]; x.corps.local(T.oeil[0], Math.min(T.oeil[1], haut - .1), T.oeil[2], oeil); let ok = false;
    const ph = ctx.physics; ph.sans = true; for (const [lx, ly, lz] of L) { x.corps.local(lx, ly, lz, p); d.set(p.x, Math.max(p.y + .9, oeil.y - .3), p.z).sub(oeil); const l = d.length(); if (ph.raycast(oeil, d.divideScalar(l || 1), l + .25, hit)) continue; r.set(p.x, p.y + 1.1, p.z); const g = ph.raycast(r, DOWN, 3.2, hit), y = g ? Math.max(g.point.y + .03, vit > 5 ? x.pos.y + .25 : -1e9) : p.y; if (!g && ly < 1) continue; if (!ph.fits(p.x, y, p.z, .37, 1.78)) continue; J.pos.set(p.x, y, p.z); ok = true; break; } ph.sans = null; if (!ok) J.pos.copy(oeil).setY(oeil.y + .1);
    J.vel.copy(x.vel); if (o1.ejecte) { J.vel.multiplyScalar(.6); J.vel.y = Math.max(7.5, J.vel.y + 6); J.damage(o1.degats ?? 55, x.pos.clone()); } else if (o1.jete) { J.vel.multiplyScalar(.8).addScaledVector(o1.elan ?? UP, 1); J.vel.y = Math.max(5.5, J.vel.y); } else if (vit > 5) { J.vel.y = Math.max(J.vel.y, 0) + 4.6; o.set(J.pos.x - x.pos.x, 0, J.pos.z - x.pos.z).normalize(); J.vel.addScaledVector(o, 2.4); } else J.vel.multiplyScalar(.4);
    const s = Math.hypot(J.vel.x, J.vel.z); if (s > 22) { J.vel.x *= 22 / s; J.vel.z *= 22 / s; } J.pitch = clamp(J.pitch, -1.2, 1.2); J.addShake?.(vit > 5 ? .3 : .08); if (!o1.ejecte) son('portiere', x); ctx.events.emit('jump', { double: false, wall: false });
  }
  /** Remise à zéro : aucun effet, aucun son. */
  function quitte() { if (corps) corps.root.visible = false; const J = P(); if (J) { J.vehicle = null; if (J.input) J.input.volant = false; } v = null; avant = null; proche = null; cache(); }

  // ---------- conduire ----------
  /** Une image au volant : lit les commandes, avance l'engin, place le joueur à son siège. */
  function conduire(dt, on) {
    const J = P(), I = J.input, x = v; if (!x) return; const C = x.corps; if (!x.alive) return;
    const pad = I.usingPad, gaz = pad ? (I.gachette?.(7) ?? 0) - (I.gachette?.(6) ?? 0) : I.moveY, dir = on ? I.moveX : 0; C.pilote = true;
    // clavier : le volant part vite et revient plus vite encore ; manette : courbe douce au centre
    if (pad) braque = damp(braque, Math.sign(dir) * Math.abs(dir) ** 1.35, 16, dt); else { const k = dir ? Math.sign(dir) !== Math.sign(braque) && braque ? 8 : 4.2 - 1.6 * clamp(x.speed / 32, 0, 1) : 6.5; braque += clamp(dir - braque, -k * dt, k * dt); }
    C.cmd.gaz = on ? clamp(gaz, -1, 1) : J.guide?.gaz ?? 0; C.cmd.braque = clamp(braque, -1, 1); C.cmd.main = on ? I.held('jump') : !!J.guide?.main; C.cmd.pique = on ? clamp(I.moveY, -1, 1) : 0; C.dort = false; if (x.feu && x.feu < 1.6) C.cmd.gaz *= .5;
    if (on) { x.klaxon = I.held('horn'); if (I.pressed('lights')) x.phares = !x.phares; if (I.pressed('view')) { vue = vue === 'dedans' ? 'poursuite' : 'dedans'; ctx.settings.vueVehicule = vue; camInit = false; } }
    C.avance(dt, api.monde); etat(x); choque(x); if (v !== x) return; // projeté par le choc
    // porté par une plateforme mobile, retourné, noyé, tombé
    noyade = C.immerge > 1.3 ? noyade + dt : 0; if (noyade > 3.2) { api.exit(); return; } if (x.pos.y < siteDe(ctx.era).killY) { J.kill('chute'); return; }
    api.balance(x, dt); acc.lerp(o.subVectors(x.vel, hier).divideScalar(Math.max(dt, .004)).clampLength(0, 40), 1 - Math.exp(-9 * dt)); hier.copy(x.vel); if (dt > 0) lacet = damp(lacet, wrap(C.yaw - (S.cap0 ?? C.yaw)) / dt, 9, dt); S.cap0 = C.yaw;
    place();
    if (on && I.pressed('grapple')) { api.exit(); J.vel.y = Math.max(J.vel.y, 3); J.weaponSystem.outil(true); J.grapple.press(); } else if (on && I.pressed('vehicle')) { I.pressed('next'); api.exit(); }
  }
  function etat(x) { const C = x.corps; x.regime = C.regime; x.derape = C.derape; x.braque = clamp(C.direction / x.T.braque, -1, 1); x.frein = C.cmd.gaz < 0 && C.vitesse > 1 || C.cmd.main; }
  function choque(x) { const C = x.corps, k = C.choc; if (k > 2.5 || C.atterri > 9) api.chocs(x); }
  /** Le joueur est à son siège : position, taille, vitesse, pour les tirs des gardes, l'enregistrement et les distances. */
  function place() { const J = P(), x = v, O = x.T.oeil; o.set(O[0], Math.max(0, O[1] - 1.6), O[2]).applyQuaternion(x.quat).add(x.pos); J.pos.copy(o); o.set(O[0], O[1], O[2]).applyQuaternion(x.quat).add(x.pos); J.height = Math.max(.6, o.y + .12 - J.pos.y); J.body.h = 1.8; J.vel.copy(x.vel); J.speed = Math.hypot(x.vel.x, x.vel.z); J.body.grounded = false; J.body.mover = null; J.state = 'volant'; J.surface = x.corps.surface; }
  /** Un choc de k m/s : secousse, blessure au-delà d'une dizaine, projeté au-delà de quinze en deux-roues. */
  function cogne(k, N) {
    const J = P(), x = v; if (!x) return; J.addShake(clamp(k / 24, 0, .8)); J.input.rumble(clamp(k / 14, .1, 1), clamp(k / 10, .2, 1), 90 + k * 9); if (N) chocV.addScaledVector(N, clamp(k * .16, 0, 2.6)); if (k > 14) ctx.post?.pulse?.('glitch', .25, 160);
    const nu = x.T.deux || x.T.glisse; if (nu && k > 13 && N) { const elan = N.clone().multiplyScalar(3); elan.y = 3; api.exit({ jete: true, elan }); const vn = J.vel.x * N.x + J.vel.z * N.z; if (vn < 2) { J.vel.x += N.x * (2 - vn); J.vel.z += N.z * (2 - vn); } /* jamais vers la paroi heurtée */ J.damage(Math.round((k - 10) * 3), x.pos.clone()); } else if (k > 11) J.damage(Math.round((k - 10) * 1.9), null);
  }
  /** Une balle pour le joueur : la tôle en prend sa part. */
  function encaisse(n) { const x = v; if (!x) return n; if (x.T.deux || x.T.glisse) { api.degats(x, n * .25, { by: 'garde' }); return n * .85; } api.degats(x, n * .5, { by: 'garde' }); return n * .5; }

  // ---------- vues ----------
  /** Remplace la caméra à pied. Remplit player.eye, player.aimDir, player.quat. */
  function camera(dt, rdt) {
    const J = P(), x = v, C = ctx.camera, T = x.T, s = ctx.settings, sh = s.shake ?? 1, A = armes(), rc = J.recoil, ads = A.ads; d.set(0, 0, -1).applyQuaternion(x.quat);
    if (dt > 0) { rc.p += (rc.tp - rc.p) * (1 - Math.exp(-42 * dt)); rc.y += (rc.ty - rc.y) * (1 - Math.exp(-42 * dt)); if (A.sinceShot > .11) { const k = Math.exp(-7.5 * dt); rc.tp *= k; rc.ty *= k; } }
    const c1 = Math.atan2(-d.x, -d.z), dc = d.y ** 2 < .8 ? wrap(c1 - cap) : 0; cap = c1; const vit = x.speed, tire = A.sinceShot < 1.6 || ads > .2 || J.input.held('aim'), lance = A.state === 'throw' || A.state === 'reload' && A.id === 'pistolet'; tirT = lance || tire && A.id === 'pistolet' ? 0 : tirT + rdt; const bouge = Math.abs(J.lookVel.x) + Math.abs(J.lookVel.y) > .02; calme = bouge || tire || lance ? 0 : calme + rdt;
    J.yaw += vue === 'dedans' ? dc : dc * .35; if (vue === 'dedans') J.yaw = cap + clamp(wrap(J.yaw - cap), -2.75, 2.75);
    if (calme > (vue === 'dedans' ? .9 : .7) && (vit > 2 || calme > 3)) { const k = Math.min(1, calme - .6), vise = vue === 'dedans' ? clamp(-x.braque * .16 - lacet * .05, -.3, .3) : 0; J.yaw += wrap(cap + vise - J.yaw) * (1 - Math.exp(-(vue === 'dedans' ? 3.4 : 2.6) * k * rdt)); J.pitch = damp(J.pitch, vue === 'dedans' ? (T.deux || T.glisse ? -.09 : -.035) : -.1, 2.6 * k, rdt); }
    // à-coups : la tête suit avec un temps de retard, le choc la jette, le ressort la ramène
    const k = Math.min(rdt, .034); chocV.addScaledVector(choc, -95 * k).multiplyScalar(Math.exp(-9 * k)); choc.addScaledVector(chocV, k).clampLength(0, .22); q.copy(x.quat).invert(); o.copy(acc).applyQuaternion(q); pencheX = damp(pencheX, clamp(-o.x * .0032, -.05, .05), 7, rdt); pencheZ = damp(pencheZ, clamp(-o.z * .0036, -.055, .055), 7, rdt); const saut = clamp(-o.y * .0016, -.035, .035);
    const J2 = J.trauma?.(rdt) ?? 0, tr = J2 * J2 * sh, vib = clamp(vit / 40, 0, 1) ** 2 * .0016 * sh * (x.corps.nSol ? 1 : 0) + (x.corps.surface === 'concrete' || x.corps.surface === 'metal' ? 0 : clamp(vit / 22, 0, 1) * .0028 * sh * (x.corps.nSol ? 1 : 0)), t = ctx.clock.real, n1 = i => Math.sin(t * 31.1 + i * 7.3) * .5 + Math.sin(t * 47.7 + i * 3.1) * .32 + Math.sin(t * 71.3 + i * 11.9) * .18;
    qy.setFromAxisAngle(UP, cap); q2.copy(qy).invert().multiply(x.caisse); // assiette de l'engin sans son cap
    const base = clamp(s.fov ?? 95, 60, 125); const z = A.zoom; let hf;
    if (vue === 'dedans') {
      const part = T.deux ? .55 : T.glisse ? .75 : .86; q.identity().slerp(q2, part); e.set(clamp(J.pitch + rc.p, -1.35, 1.2), wrap(J.yaw - cap) + rc.y, 0); qa.copy(qy).multiply(q).multiply(q2.setFromEuler(e)); J.quat.copy(qa); J.aimDir.set(0, 0, -1).applyQuaternion(qa);
      /* T.oeil est l’axe du cou : les yeux sont devant lui et tournent autour, sinon le regard part de l’intérieur du buste */ const L = clamp(wrap(J.yaw - cap), -2.4, 2.4), bas = clamp(-J.pitch, 0, 1.35) / 1.35, av = COU[0] + COU[1] * bas, sort = clamp(Math.abs(L) - 1.35, 0, 1); oeil.set(T.oeil[0] + pencheX + (T.deux || T.glisse ? 0 : -Math.sign(L) * -sort * .12 * (L > 0 ? 1 : -.4)), T.oeil[1] + saut, T.oeil[2] + pencheZ).addScaledVector(o.copy(choc).applyQuaternion(q.copy(x.quat).invert()), 1); oeil.x -= Math.sin(L) * av; oeil.z -= Math.cos(L) * av; oeil.y += COU[2]; J.eye.copy(oeil).applyQuaternion(x.caisse).add(x.pos);
      C.position.copy(J.eye); C.position.y += n1(1) * (tr * .04 + vib); e.set(n1(3) * (tr * .06 + vib * 1.5), n1(4) * tr * .05, n1(5) * (tr * .07 + vib) - pencheX * .5); C.quaternion.copy(qa).multiply(q2.setFromEuler(e)); hf = base + clamp((vit - 8) / 30, 0, 1) * 9;
    } else {
      const g = T.taille, D = 3.1 + g[2] * .62 + (g[1] > 2 ? 1.4 : 0) + clamp(vit / 40, 0, 1) * 1.1, H = g[1] + (g[1] > 2 ? .9 : .42); cg.copy(x.pos); cg.y += H; if (!camInit) { camInit = true; cam.copy(cg); } cam.x = cg.x; cam.z = cg.z; cam.y += (cg.y - cam.y) * (1 - Math.exp(-(Math.abs(cg.y - cam.y) > .8 ? 20 : 9) * rdt));
      e.set(clamp(J.pitch + rc.p, -1.2, .9), J.yaw + rc.y, 0); qa.setFromEuler(e); J.quat.copy(qa); J.aimDir.set(0, 0, -1).applyQuaternion(qa); r.set(1, 0, 0).applyQuaternion(qa); const vis = ads * ads * (3 - 2 * ads), cote = .75 * vis, DD = D * (1 - .42 * vis); o.copy(J.aimDir).multiplyScalar(-DD).addScaledVector(r, cote); o.y += .25; const l = o.length(); d.copy(o).divideScalar(l); const ph = ctx.physics; ph.sans = true; const h1 = ph.raycast(cam, d, l + .35, hit); ph.sans = null; const lc = h1 ? Math.max(.7, h1.distance - .35) : l; tete = lc < tete ? lc : damp(tete, lc, 7, rdt); if (!tete) tete = lc; p.copy(cam).addScaledVector(d, Math.min(tete, lc)).addScaledVector(choc, .8);
      C.position.copy(p); C.position.y += n1(1) * tr * .12; e.set(n1(3) * tr * .05, n1(4) * tr * .05, n1(5) * tr * .06 + clamp(lacet * vit * .0012, -.05, .05)); C.quaternion.copy(qa).multiply(q2.setFromEuler(e)); J.eye.copy(p).addScaledVector(J.aimDir, Math.min(tete, lc) * .92); hf = Math.max(74, base - 12) + clamp((vit - 8) / 30, 0, 1) * 12;
    }
    fov = damp(fov, hf, 5, rdt); if (Math.abs(fov - hf) > 25) fov = hf; const vf = 2 * Math.atan(Math.tan(fov * DEG / 2) * 9 / 16) / DEG, f = 2 * Math.atan(Math.tan(vf * DEG / 2) * z) / DEG; J.fovBase = vf; if (Math.abs(C.fov - f) > .01) { C.fov = f; C.updateProjectionMatrix(); } C.updateMatrixWorld();
    J.flags = (ads > .5 || tirT < .6 ? F.aim : 0) | (A.fired ? F.fire : 0); J.speed = Math.hypot(x.vel.x, x.vel.z); const st = ctx.post?.state; if (st) { st.health = clamp(J.health / 100, 0, 1); st.focus = J.focusActive; st.speed = clamp((vit - 24) / 22, 0, .8); st.scope = 0; }
  }

  // ---------- corps visible au volant ----------
  function rendu(dt) {
    invite(); if (!v || !corps) return; const J = P(), x = v, dedans = vue === 'dedans', main = tirT < 1.3, vm = J.viewmodel;
    corps.root.position.copy(x.pos); o.copy(acc).applyQuaternion(q.copy(x.quat).invert()); asseoir(corps.anim, x.T, { q: x.caisse, braque: x.braque * (x.corps.direction ? 1 : 0), gaz: x.corps.cmd.gaz, regard: dedans ? null : J.aimDir, arme: main ? J.aimDir : null, pousse: { x: o.x, z: o.z }, tete: !dedans }, Math.max(dt, 1e-4));
    const bras = dedans && main; for (const k of BRAS[1]) corps.anim.hide[k] = bras ? 2 + B.uarmR : 0; const jet = bras && /throw|reload/.test(armes().state); /* la main gauche quitte le guidon : viewmodel.js la montre */ for (const k of BRAS[0]) corps.anim.hide[k] = jet ? 2 + B.uarmL : 0; corps.flush(); corps.mesh.boundingSphere.center.set(0, 1, 0); corps.mesh.boundingSphere.radius = 3; if (vm) vm.cache = !(dedans && main); x.modele.vue(dedans ? 'dedans' : 'dehors');
  }

  // ---------- à l'écran ----------
  function batir() {
    const hote = ctx.ui?.hud?.el; if (!hote) return null; const K = h('kbd'), txt = h('span'), inv = h('div.invite', { role: 'status' }, K, txt), n = h('b'), etat = h('i'), jauge = h('div.veh-etat', etat), rap = h('em'), nom = h('p'), cpt = h('div.compteur', h('div', n, h('span', 'km/h'), rap), jauge, nom); hote.append(inv, cpt); return dom = { K, txt, inv, n, etat, rap, nom, cpt, cle: '' };
  }
  const touche = a => toucheDe(ctx, a);
  function invite() {
    const D = dom ?? batir(); if (!D) return; if (!v && (tour = (tour + 1) % 6) === 0) proche = cherche(); if (proche && (!proche.alive || proche.driver)) proche = null;
    const feu = v?.feu > 0, t = v ? feu ? 'Saute, il va exploser' : '' : proche && ctx.game.state.phase === 'run' ? `Conduire ${NOM[proche.type]}` : '', cle = t + (t ? touche('vehicle') : ''); if (cle !== D.cle) { D.cle = cle; D.inv.classList.toggle('la', !!t); D.inv.classList.toggle('alerte', feu); if (t) { D.K.textContent = touche('vehicle'); D.txt.textContent = t; } }
    D.cpt.classList.toggle('la', !!v); if (v) { const k = String(Math.round(Math.abs(v.corps.vitesse) * 3.6)); if (D.k !== k) { D.k = k; D.n.textContent = k; } const s = clamp(v.hp / v.T.vie, 0, 1); if (D.s !== s) { D.s = s; D.etat.style.transform = `scaleX(${s.toFixed(3)})`; D.cpt.classList.toggle('bas', s < .3); } const g = v.corps.recule || v.corps.vitesse < -1 ? 'R' : v.T.rapports > 1 ? String(v.corps.rapport) : ''; if (D.g !== g) { D.g = g; D.rap.textContent = g; } if (D.v !== v) { D.v = v; D.nom.textContent = v.T.nom; } }
  }
  function montre() { if (dom) dom.cle = null; }
  function cache() { if (dom) { dom.cle = ''; dom.inv.classList.remove('la', 'alerte'); dom.cpt.classList.remove('la'); } if (P()?.viewmodel) P().viewmodel.cache = false; }
  function dit(k) { if (k === 'feu') { ctx.ui.hud.toast?.('L’engin est en feu', 1800); P().addShake(.3); } }
  async function warmup() { corps ??= ctx.actors.conducteur?.() ?? null; if (corps && !corps.root.parent) { ctx.scene.add(corps.root); corps.root.position.set(0, -200, 0); corps.root.visible = false; } }

  ctx.events.on('targetKilled', () => { calme = 0; }); ctx.events.on('playerDead', () => { if (v) api.exit(); });
  return S;
}
