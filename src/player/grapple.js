// Grappin : crochet lancé de la main gauche, traction élastique, balancement qui garde l'élan. player.js appelle step() à chaque sous-pas ;
// ici vivent l'accroche, les charges, le câble et le repère d'accroche. Aucune position n'est imposée : seule la vitesse change, les collisions restent maîtresses.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { siteDe } from '../world/layout.js';

/** Aide (0.9.1) : cone et coneDoigt, la moitié de l'angle où l'accroche est cherchée autour du réticule (9 et 12 degrés) ; bord, hauteur de mur où un appui
 *  trouve tout seul le bord du toit ; garde, délai pendant lequel un second appui nerveux ne décroche pas. */
/** Mètres, secondes. Vitesses sous les bornes de src/net/match.js (32 m/s à plat, 24 m/s en montée, 18 m/s de moyenne). */
export const GRAPPLE = {
  range: 32, near: 2.6, hook: 150, charges: 2, recharge: 3.6, tension: .05, pull: 46, speed: 20, climb: 15, cap: 22, gravity: .38, steer: 20, calm: 2.2,
  arrive: 1.3, time: 2.6, jumpUp: 3.4, jumpMin: 6.6, jumpMax: 10.5, jumpOut: 1.6, hop: 5, hopMax: 8, miss: .45, blind: .3, cone: .157, coneDoigt: .21, bord: 6.5, garde: .3,
};
const G = GRAPPLE, clamp = (x, a, b) => x < a ? a : x > b ? b : x, mkHit = () => ({ point: new THREE.Vector3(), normal: new THREE.Vector3(), distance: 0, surface: '', object: null, mover: null });

export function createGrapple(ctx, player) {
  const ev = ctx.events, vel = player.vel, pos = player.pos, hit = mkHit(), hit2 = mkHit(), hb = mkHit(), look = mkHit(), sight = mkHit(), inv = new THREE.Matrix4();
  const anchor = new THREE.Vector3(), local = new THREE.Vector3(), normal = new THREE.Vector3(), from = new THREE.Vector3(), tip = new THREE.Vector3(), n = new THREE.Vector3(), n0 = new THREE.Vector3(), o = new THREE.Vector3(), d = new THREE.Vector3(), v = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3();
  const BAS = new THREE.Vector3(0, -1, 0), HAUT = new THREE.Vector3(0, 1, 0); let mover = null, t = 0, blind = 0, slow = 0, wait = 0, flown = 0, pulled = false, seenK = 0, ringI = 0;
  const g = {
    /** 'idle' | 'fire' (le crochet vole) | 'pull' (accroché) | 'miss' (il revient à vide) */
    state: 'idle', charges: G.charges, recharge: 0, max: G.charges, /** Une surface est à portée sous le réticule. */ can: false, distance: 0, anchor, tip, dir: n, tension: 0, side: 0, age: 9, /** Le crochet tient un bord ou un toit : à l'arrivée, on y monte. */ bord: false, normal, /** Le repère est posé sur un bord ou un toit. */ get vise() { return g.can && c.bord; },
    get on() { return g.state === 'pull'; }, get busy() { return g.state !== 'idle'; }, /** Engin accroché (src/vehicles), ou null. */ get engin() { return mover?.src.engin ?? null; }, press, release, step, tick, aim, reset, draw,
  };
  const emit = (phase, a, b) => ev.emit('grapple', { phase, from: a, to: b });
  function solid(h) { return !!h && h.distance >= G.near && !h.object?.userData?.invisible && h.object?.name !== 'col-bord' && h.surface !== 'water' && Math.max(Math.abs(h.point.x), Math.abs(h.point.z)) < siteDe(ctx.era).size / 2 - 18 && h.point.y < 135; }
  /** Rayon i : 0 au centre, puis quatre couronnes de huit, de plus en plus larges. */
  const COURONNES = 4, RAYONS = 1 + COURONNES * 8, ecart = i => i ? Math.ceil(i / 8) / COURONNES : 0;
  function vers(i) { o.copy(player.eye); d.copy(player.aimDir); if (i) { const a = i * .7854 + Math.ceil(i / 8) * .3927, k = ecart(i) * (player.input.tactile || player.input.usingPad ? G.coneDoigt : G.cone); r.set(1, 0, 0).applyQuaternion(player.quat); u.set(0, 1, 0).applyQuaternion(player.quat); d.addScaledVector(r, Math.cos(a) * k).addScaledVector(u, Math.sin(a) * k).normalize(); } }
  function ray(i, out) { vers(i); const h = ctx.physics.raycast(o, d, G.range, out); return solid(h) ? h : null; }
  /** Le bord où l'on montera depuis un mur ou un dessous de dalle touché : la place de s'y tenir, et rien entre les deux. Écrit bp (où mordre) et bn (vers le vide), rend true. */
  function bord(h) {
    const ph = ctx.physics; let { x, y, z } = h.point, nx = h.normal.x, nz = h.normal.z; const m = Math.hypot(nx, nz);
    if (h.normal.y < -.5) { // dessous d'un toit qui dépasse : on cherche son arête, du côté du joueur
      nx = pos.x - x; nz = pos.z - z; const l = Math.hypot(nx, nz); if (l < .5) return false; nx /= l; nz /= l; const t = ph.raycast(o.set(x, y + 3, z), BAS, 3, hb); if (!t || t.normal.y < .72) return false; const ty = t.point.y; let k = .2;
      for (; k < 2.3; k += .3) if (!ph.raycast(o.set(x + nx * k, y - .3, z + nz * k), HAUT, ty - y + 1.8, hb)) break; if (k > 2.2) return false; x += nx * (k - .25); z += nz * (k - .25);
    } else { if (m < .8) return false; nx /= m; nz /= m; }
    for (const H of [G.bord, 3.2, 1.4]) for (const e of [.55, .3, .12]) { // le toit, ou le muret qui le borde
      const t = ph.raycast(o.set(x - nx * e, y + H, z - nz * e), BAS, H + .3, hb); if (!t || t.normal.y < .72 || t.point.y < pos.y + .9) continue; const ty = t.point.y;
      let k = .45; while (k < 1.8 && ph.raycast(o.set(x + nx * k, y, z + nz * k), HAUT, ty - y + 1.5, hb)) k += .35; if (k > 1.7) continue; // une corniche dépasse : on mord son arête, pas le mur dessous
      const q = k > .46 ? k - .36 : 0, X = x + nx * q, Z = z + nz * q; let s = ty; if (q) { const c = ph.raycast(o.set(X - nx * e, ty + 1.2, Z - nz * e), BAS, 2, hb); if (!c || c.normal.y < .72) continue; s = c.point.y; }
      if (ph.raycast(o.set(X + nx * .45, s + 1, Z + nz * .45), d.set(-nx, 0, -nz), .5 + e, hb)) continue; // rien derrière le bord
      if (!ph.fits(X - nx * e, s + .08, Z - nz * e, .34, 1.1)) continue; bp.set(X + nx * .02, s - .04, Z + nz * .02); bn.set(nx, 0, nz); return true;
    }
    return false;
  }
  /**
   * Le meilleur point où mordre : ce qu'on vise, ou le bord le plus proche du réticule. Un bord ou un toit au-dessus de soi passe avant un pan de mur, et le sol à ses pieds en dernier, seulement si on le vise :
   * personne ne lance un grappin pour aller là où il est déjà. Écrit dans c, rend false s'il n'y a rien.
   */
  const c = { point: new THREE.Vector3(), normal: new THREE.Vector3(), mover: null, distance: 0, bord: false }, bp = new THREE.Vector3(), bn = new THREE.Vector3();
  function cherche() {
    let note = 1e9; for (let i = 0; i < RAYONS; i++) {
      const e = ecart(i); if (e > note) break; const h = ray(i, hit); if (!h) continue; const sol = h.normal.y > .72, haut = h.point.y > pos.y + 1.2; let b = false, k = e;
      if (sol && haut) b = true; else if (sol) { if (i) continue; k += 1.2; } else if (h.mover?.engin) k -= .5; else { b = bord(h); if (!b) k += .45; } if (k >= note) continue;
      note = k; c.point.copy(b && !sol ? bp : h.point); c.normal.copy(b && !sol ? bn : h.normal); c.mover = h.mover; c.distance = c.point.distanceTo(player.eye); c.bord = b;
    }
    return note < 1e9;
  }
  /** Une fois par image : l'accroche est-elle possible ? Un rayon au centre ; toute la recherche une image sur quatre. */
  function aim() {
    if (!ctx.physics || !player.alive || !player.enabled || g.busy) { g.can = false; seenK = 0; return; }
    if (++ringI % 4 === 0 || !g.can && ringI % 2 === 0) { if (cherche()) seenK = 6; else seenK = 0; } g.can = seenK > 0; if (g.can) g.distance = c.distance;
  }
  function press() {
    if (g.state === 'pull') { if (g.age > G.garde + .1) release('stop'); return; } if (g.state !== 'idle' || wait > 0 || !player.alive || !ctx.physics) return;
    if (g.charges < 1) { ev.emit('dry', { weapon: 'grappin' }); return; }
    const vu = cherche(), E = c.mover?.engin ? null : ctx.vehicles?.croche(player.eye, player.aimDir, G.range, hit2); if (E) { c.point.copy(E.point); c.normal.copy(E.normal); c.mover = E.mover; c.bord = false; }
    from.copy(player.eye); tip.copy(from); t = 0; flown = 0; g.age = 0; pulled = false; g.bord = false; player.input.rumble(.25, .5, 70);
    if (vu || E) {
      anchor.copy(c.point); normal.copy(c.normal); g.bord = c.bord; mover = c.mover ? ctx.physics.movers.find(m => m.src === c.mover) ?? null : null; if (mover) local.copy(anchor).applyMatrix4(inv.copy(mover.mat).invert());
      g.charges--; g.state = 'fire';
    } else { // rien d'accrochable : charge gardée, et on dit pourquoi
      vers(0); const w = ctx.physics.raycast(o, d, 160, hit), loin = w && w.distance > G.range; anchor.copy(o).addScaledVector(d, w ? Math.min(G.range, w.distance) : G.range); normal.copy(d).negate(); mover = null; g.state = 'miss'; ev.emit('grappleMiss', { loin: loin ? w.distance : 0, range: G.range });
    }
    emit('fire', from, anchor);
  }
  function release(why = 'stop') { if (g.state === 'idle') return; const was = g.state; g.state = 'idle'; g.tension = 0; wait = .16; if (was === 'pull' || was === 'fire') emit('release', from, anchor); g.why = why; fade.t = .22; }
  function reset() { g.state = 'idle'; g.charges = G.charges; g.recharge = 0; g.can = false; g.tension = g.side = 0; g.age = 9; wait = 0; mover = null; seenK = 0; fade.t = 0; }
  /** Où amener la poitrine : devant la paroi et un peu plus haut que le crochet, ou sous le plafond ; jamais dans la matière. */
  const goal = out => { const w = 1 - Math.min(1, Math.abs(normal.y) * 1.3); out.copy(anchor).addScaledVector(normal, .5 + Math.max(0, -normal.y) * .4); out.y += w * .55 + Math.max(0, normal.y) * .5; return out; };
  const chest = out => out.set(pos.x, pos.y + player.body.h * .62, pos.z), fade = { t: 0 };

  /** Charges et vol du crochet, à chaque sous-pas, quel que soit le geste en cours. */
  function tick(dt) {
    wait -= dt; g.age += dt; if (g.charges < G.charges) { g.recharge += dt / G.recharge; if (g.recharge >= 1) { g.recharge = 0; g.charges++; } }
    if (g.state === 'idle') { g.tension = Math.max(0, g.tension - dt * 6); g.side *= Math.exp(-8 * dt); return; }
    if (mover) anchor.copy(local).applyMatrix4(mover.mat); chest(from); t += dt;
    if (g.state === 'fire') { flown += G.hook * dt; const L = from.distanceTo(anchor); if (flown >= L) { if (L > G.range + 5) { g.charges = Math.min(G.charges, g.charges + 1); release('loin'); return; } g.state = 'pull'; t = 0; blind = slow = 0; tip.copy(anchor); n0.subVectors(goal(v), from).normalize(); player.input.rumble(.5, .7, 90); emit('attach', from, anchor); } }
    else if (g.state === 'miss') { flown += G.hook * dt; if (t > .34) { emit('miss', from, anchor); g.state = 'idle'; wait = G.miss - .34; fade.t = 0; } }
  }
  /**
   * Traction. Modifie vel ; renvoie false si le câble vient de lâcher. wish : direction voulue à plat, wl : sa force.
   * La vitesse de côté est gardée telle quelle : c'est elle qui fait tourner autour du point d'accroche.
   */
  function step(dt, wish, wl, gravity) { // accroché à un engin en marche : on est tiré dans son repère
    const E = mover?.src.engin; if (!E) return tire(dt, wish, wl, gravity, false); vel.sub(E.vel); const ok = tire(dt, wish, wl, gravity, true); vel.add(E.vel); return ok;
  }
  function tire(dt, wish, wl, gravity, engin) {
    chest(from); n.subVectors(goal(v), from); const L = n.length(); if (L < 1e-3) { release('arrivee'); return false; } n.divideScalar(L); if (t < G.tension) { g.tension = t / G.tension * .6; vel.y -= gravity * .4 * dt; return true; }
    if (!pulled) { pulled = true; emit('pull', from, anchor); if (player.body.grounded && (engin || n.y > -.12)) { player.body.grounded = false; player.body.noSnap = .1; vel.y = Math.max(vel.y, engin ? 4 : 2.4); } }
    vel.y -= gravity * G.gravity * dt;
    const want = Math.min(G.speed, n.y > .01 ? G.climb / n.y : 99), vr = vel.dot(n); // en montée raide, plus lent : la borne du contrôle est plus basse
    if (vr < want) vel.addScaledVector(n, Math.min((vr < 0 ? 1.5 : 1) * G.pull * Math.min(1, .55 + t * 3) * dt, want - vr));
    v.set(n.z, 0, -n.x); const h = v.length(), avant = vel.length(); if (h > .15) { v.divideScalar(h); if (wl > .01) vel.addScaledVector(v, wish.dot(v) * G.steer * wl * dt); } // gauche et droite balancent ; avancer ne fait pas passer sous l'accroche
    { const k = 1 - Math.exp(-G.calm * (1 + 5 / L) * dt), vn = vel.dot(n), vs = vel.dot(v), y = vel.y - n.y * vn - v.y * vs; vel.y -= y * k; }
    const out = vel.dot(n); if (out < 0) { const s = Math.min(vel.length(), G.cap); vel.addScaledVector(n, -out); const k = vel.length(); if (k > .5 && s > k) vel.multiplyScalar(1 + (s / k - 1) * .7); } // câble tendu : l'élan tourne, il ne s'arrête pas
    const s = vel.length(); if (s > G.cap) vel.multiplyScalar(Math.max(G.cap, avant - (avant - G.cap) * Math.min(1, 7 * dt)) / s);
    g.tension = Math.min(1, g.tension + dt * 7); r.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw)); g.side += (n.dot(r) - g.side) * Math.min(1, 9 * dt); return true;
  }
  /** Après le déplacement : faut-il lâcher ? Renvoie '' ou la raison. */
  g.check = dt => {
    chest(from); n.subVectors(goal(v), from); const L = n.length(); n.divideScalar(L || 1); if (!pulled) return ''; if (L < (g.bord ? .45 : G.arrive)) return 'arrivee'; if (t > G.time) return 'temps'; if (L > G.range + 6) return 'loin';
    if (t > .15 && n.dot(n0) < -.15) return 'passe'; const E = mover?.src.engin; if ((E ? u.subVectors(vel, E.vel).length() : vel.length()) < 3) { if ((slow += dt) > .22) return 'bloque'; } else slow = 0;
    o.copy(player.eye); d.subVectors(anchor, o); const D = d.length(); if (D > 1.2) { d.divideScalar(D); if (ctx.physics.raycast(o, d, D - .45, sight)) { if ((blind += dt) > (g.bord ? .8 : G.blind)) return 'coupe'; } else blind = 0; } return '';
  };

  // ---------- câble ----------
  const N = 32, K = 5; let rope3 = null, hook3 = null, P = null, Q = null, mark = null;
  if (ctx.scene) {
    const geo = new THREE.BufferGeometry(), idx = []; P = new Float32Array((N + 1) * K * 3); Q = new Float32Array(P.length); for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K; idx.push(a, b, a + K, b, b + K, a + K); }
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(Q, 3).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(idx);
    const mat = new THREE.MeshStandardMaterial({ color: 0xb4b2ac, roughness: .38, metalness: .55 }); rope3 = new THREE.Mesh(geo, mat); rope3.name = 'cable'; rope3.frustumCulled = false; rope3.visible = false; rope3.matrixAutoUpdate = false;
    const parts = [new THREE.CylinderGeometry(.022, .03, .2, 8).rotateX(Math.PI / 2)]; for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; for (const [y, z, l, w] of [[.055, -.07, .13, .9], [.105, -.005, .12, -.25]]) parts.push(new THREE.BoxGeometry(.018, .02, l).rotateX(w).translate(0, y, z).rotateZ(a)); }
    hook3 = new THREE.Mesh(mergeGeometries(parts.map(p => { p.deleteAttribute('uv'); return p.index ? p.toNonIndexed() : p; })), mat); hook3.name = 'crochet'; hook3.visible = false; ctx.scene.add(rope3, hook3);
  }
  const a0 = new THREE.Vector3(), a1 = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), H = new THREE.Vector3();
  function draw(rdt) {
    repere(); if (!rope3) return; const live = g.state !== 'idle'; if (!live) fade.t -= rdt; const show = live || fade.t > 0; rope3.visible = hook3.visible = show; if (!show) return;
    if (!player.viewmodel?.grappleWorld?.(a0)) a0.copy(player.eye).y -= .3; const L = a0.distanceTo(anchor); let k = 1, whip = 0;
    if (g.state === 'fire') { k = clamp(flown / (from.distanceTo(anchor) || 1), .02, 1); whip = .08 + .2 * (1 - k); } else if (g.state === 'miss') { k = t < .19 ? t / .19 : Math.max(.02, 1 - (t - .19) / .15); whip = .2; } else if (g.state === 'pull') whip = Math.exp(-t * 11) * .3; else { k = clamp(fade.t / .22, .02, 1); whip = .4 * (1 - k); } // il se tend d'un coup, puis se rembobine
    a1.copy(a0).lerp(anchor, k); Z.subVectors(a1, a0); const l = Z.length() || 1; Z.divideScalar(l); X.set(0, 1, 0).cross(Z); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X); const cam = ctx.camera.position, ph = player.bob.t * .3 + g.age * 34, sag = live && g.state !== 'pull' ? .012 * l : g.state === 'pull' ? .012 * l * Math.exp(-t * 9) : .03 * l; let p = 0;
    for (let i = 0; i <= N; i++) {
      const q = i / N, e = Math.sin(q * Math.PI), w = whip * e * Math.min(1, l * .12); H.copy(a0).addScaledVector(Z, l * q).addScaledVector(X, Math.sin(q * 11 - ph) * w).addScaledVector(Y, Math.cos(q * 11 - ph) * w); H.y -= sag * e; const rr = Math.min(.0028 + q * .02, .0085) + H.distanceTo(cam) * .0007;
      for (let j = 0; j < K; j++, p += 3) { const c = Math.cos(j * 1.2566), s = Math.sin(j * 1.2566), nx = X.x * c + Y.x * s, ny = X.y * c + Y.y * s, nz = X.z * c + Y.z * s; P[p] = H.x + nx * rr; P[p + 1] = H.y + ny * rr; P[p + 2] = H.z + nz * rr; Q[p] = nx; Q[p + 1] = ny; Q[p + 2] = nz; }
    }
    rope3.geometry.attributes.position.needsUpdate = rope3.geometry.attributes.normal.needsUpdate = true; hook3.position.copy(a1).addScaledVector(Z, g.state === 'pull' ? -.06 : 0); hook3.lookAt(H.copy(hook3.position).sub(Z)); const sc = 1 + clamp(L / 40, 0, .6); hook3.scale.setScalar(sc); // pointes vers la surface
  }
  // ---------- repère : quatre coins autour du réticule quand ça accroche, deux traits pour les charges ----------
  let last = '';
  function build() {
    const ret = globalThis.document?.querySelector?.('.hud .ret')?.parentNode; if (!ret) return; mark = document.createElement('div'); mark.setAttribute('aria-hidden', 'true'); Object.assign(mark.style, { position: 'absolute', left: '50%', top: '50%', opacity: '0', transition: 'opacity .09s', pointerEvents: 'none' });
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = document.createElement('span'), s = c.style; Object.assign(s, { position: 'absolute', width: '6px', height: '6px', left: (x < 0 ? -25 : 19) + 'px', top: (y < 0 ? -25 : 19) + 'px' }); s[x < 0 ? 'borderLeft' : 'borderRight'] = s[y < 0 ? 'borderTop' : 'borderBottom'] = '2px solid #e9e4da'; mark.append(c); }
    { const c = mark.fleche = document.createElement('span'); Object.assign(c.style, { position: 'absolute', left: '-8px', top: '-7px', borderLeft: '8px solid transparent', borderRight: '8px solid transparent', borderBottom: '12px solid #e9e4da', filter: 'drop-shadow(0 0 1px #0e1013)' }); mark.append(c); } // le crochet tient un bord : on va monter
    const bas = mark.bas = document.createElement('div'); Object.assign(bas.style, { position: 'absolute', left: '50%', top: '50%', opacity: '0', transition: 'opacity .09s', pointerEvents: 'none' }); bas.setAttribute('aria-hidden', 'true'); mark.jauges = []; for (let i = 0; i < 2; i++) { const c = document.createElement('span'); Object.assign(c.style, { position: 'absolute', width: '13px', height: '3px', top: '31px', left: (i ? 2 : -15) + 'px', background: '#e9e4da', transformOrigin: 'left' }); bas.append(c); mark.jauges.push(c); } ret.append(mark, bas);
  }
  function repere() {
    if (!mark) { if (!ctx.ui) return; build(); if (!mark) return; } const can = g.can && g.charges > 0 && !g.busy, a = can ? 2 : g.busy || g.charges < G.charges ? 1 : 0, f = Math.round(g.recharge * 13); let mx = 0, my = 0;
    if (can) { v.copy(c.point).project(ctx.camera); if (v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1) { mx = Math.round(v.x * innerWidth / 2); my = Math.round(-v.y * innerHeight / 2); } } // les coins se posent là où le crochet va mordre
    const key = `${a}/${g.charges}/${f}/${mx}/${my}/${c.bord}`; if (key === last) return; last = key;
    mark.style.opacity = can ? '.95' : '0'; mark.fleche.style.opacity = c.bord ? '1' : '0'; mark.bas.style.opacity = a === 2 ? '.95' : a ? '.5' : '0'; mark.style.transform = `translate(${mx}px, ${my}px)` + (can ? '' : ' scale(1.35)'); for (let i = 0; i < 4; i++) mark.children[i].style.opacity = can ? '1' : '0'; for (let i = 0; i < 2; i++) mark.jauges[i].style.transform = `scaleX(${i < g.charges ? 1 : i === g.charges ? Math.max(.04, f / 13) : .04})`;
  }
  return g;
}
