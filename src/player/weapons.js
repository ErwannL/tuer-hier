// Logique des armes : cadence, dispersion, recul, rechargement, lame, grenade stase. Aucun rendu d'arme ici (viewmodel.js).
import * as THREE from 'three';

const DEG = Math.PI / 180;
// Recul en degrés par balle : [montée, côté]. Même dessin à chaque rafale : ça s'apprend. Première balle franche, montée, dérive à droite, puis retour à gauche.
const K9 = []; for (let i = 0; i < 30; i++) K9.push([i < 1 ? .62 : i < 4 ? .46 : i < 9 ? .54 : i < 18 ? .3 : .2, i < 3 ? .04 : i < 11 ? .2 : i < 21 ? -.29 : .22]);
/** punch : à-coup de champ (fraction) ; stop : arrêt sur image du coup fatal, corps et tête (ms) ; push : poussée du corps abattu (m/s) ; dispersion en degrés (demi-angle) ; zoom : facteur du champ en visée ; phases du rechargement en fraction de sa durée. */
export const WEAPONS = {
  carabine: { name: 'Carabine K-9', body: 31, head: 92, rate: 11, mag: 30, range: 160, auto: true, hip: .7, ads: .03, bloom: .11, bloomMax: 1.1, punch: .016, stop: [45, 90], push: 6, adsTime: .17, zoom: .74, look: .8, move: 1, pattern: K9, adsRecoil: .72, shake: .03, equip: .42, reload: 1.55, reloadEmpty: 2.05, power: .75 },
  pistolet: { name: 'Pistolet Écho', body: 46, head: 120, rate: 5.5, mag: 12, range: 90, auto: false, hip: .34, ads: 0, bloom: .3, bloomMax: 1.2, punch: .01, stop: [40, 90], push: 4.5, adsTime: .13, zoom: .84, look: .88, move: 1.25, pattern: [[1.15, .1], [1.1, -.12], [1.2, .14], [1.1, -.08]], adsRecoil: .75, shake: .03, equip: .3, reload: 1.2, reloadEmpty: 1.5, power: .6, silent: true },
  rail: { name: 'Fusil à rail Minuit', body: 120, head: 300, rate: .8, mag: 4, range: 400, auto: false, hip: 1.8, ads: 0, bloom: 0, bloomMax: 0, adsTime: .27, zoom: .23, look: .24, move: .75, pattern: [[5, .6], [5, -.6]], adsRecoil: .62, punch: .12, stop: [70, 100], push: 11, shake: .5, equip: .6, reload: 2.3, reloadEmpty: 2.7, power: 2.2, pierce: 3 },
  /** Le grappin se prend en main comme une arme, mais ne fait partie ni du râtelier ni du roulement des armes : outil() le sort et le range. */
  grappin: { name: 'Grappin', outil: true, body: 0, head: 0, rate: 3, mag: 2, range: 32, auto: false, hip: .34, ads: 0, bloom: 0, bloomMax: 0, adsTime: .13, zoom: .84, look: .88, move: 1.25, equip: .24, punch: .012, pattern: [[1.6, .2]], adsRecoil: .7, shake: .06, power: .8 },
  lame: { name: 'Lame', body: 110, head: 110, rate: 1.8, mag: 0, range: 2.8, lunge: 5.2, stop: [80, 90], push: 6, melee: true, adsTime: .2, zoom: 1, look: 1, move: 1.4, equip: .25 },
};
export const GRENADE = { name: 'Grenade stase', max: 2, radius: 6, freeze: 3, fuse: 1.6, speed: 19, throwTime: .5 };

export function createWeapons(ctx, player) {
  const ev = ctx.events, o = new THREE.Vector3(), d = new THREE.Vector3(), u = new THREE.Vector3(), r = new THREE.Vector3(), muzzle = new THREE.Vector3(), shotDir = new THREE.Vector3(), tmp = new THREE.Vector3(), q = new THREE.Quaternion(), end = new THREE.Vector3(), info = { part: 'body', point: null, dir: d, by: 'player', weapon: '' };
  const wHit = { point: new THREE.Vector3(), normal: new THREE.Vector3(), distance: 0 }, balls = [], cut = new Set();
  let cool = 0, fireBuf = 0, grenBuf = 0, bloom = 0, shots = 0, next = null, back = null, last = null, arme = null, outilBuf = 0, pose = -1, swing = 0, swingT = -1, swingDone = true, threw = false, stepEmit = 0, side = 1, punch = 0, punchV = 0, prey = null, zoom = 1;
  const make = id => ({ id, ...pick(WEAPONS[id]), ammo: WEAPONS[id].mag, toString() { return id; } });
  function pick(w) { return { name: w.name, mag: w.mag, magSize: w.mag, melee: !!w.melee }; }

  const api = {
    list: [], id: 'carabine', spec: WEAPONS.carabine, state: 'idle', t: 0, dur: 1, ads: 0, zoom: 1, scope: 0, /** À-coup de champ en cours (fraction). */ punch: 0, lookScale: 1, moveScale: 1, sinceShot: 9, fired: false, shotCount: 0, spread: 0, reloadEmptyRun: false, swing: 0, balls, fired_total: 0, hit_total: 0,
    get current() { return api.list[api.id] ?? null; },
    /** Avancement du rechargement 0..1, ou 0. */
    get reloading() { return api.state === 'reload' ? api.t / api.dur : 0; },
    setLoadout(ids) { api.list = ids.filter(i => WEAPONS[i]).map(make); for (const w of api.list) api.list[w.id] = w; api.list.grappin = crochet; if (ids.includes('grenade')) player.grenades = GRENADE.max; player.weapons = api.list; outilBuf = 0; equipNow(api.list[0]?.id ?? 'lame'); },
    reset() { for (const w of api.list) w.ammo = w.mag; next = back = null; cool = fireBuf = outilBuf = bloom = shots = 0; swingT = -1; punch = punchV = 0; prey = null; api.sinceShot = 9; api.ads = 0; api.zoom = 1; api.scope = 0; api.fired_total = api.hit_total = 0; for (const b of balls) free(b); balls.length = 0; if (api.list[0]) equipNow(api.list[0].id); },
    get threw() { return threw; }, /** Coup de lame donné avec une autre arme en main. */ get quick() { return !!back; }, select, update, startReload, throwGrenade, melee, outil,
  };
  const crochet = { id: 'grappin', name: WEAPONS.grappin.name, mag: 2, magSize: 2, melee: false, get ammo() { return player.grapple.charges; }, toString() { return 'grappin'; } };
  function equipNow(id) { player.input?.baisse?.(); if (id !== 'grappin') arme = id; pose = -1; api.id = id; api.spec = WEAPONS[id]; player.weapon = api.current; api.state = 'equip'; api.t = 0; api.dur = api.spec.equip; shots = 0; ev.emit('weapon', { id }); }
  function select(id) { if (!api.list[id] || (id === api.id && api.state !== 'holster') || api.state === 'melee' && back) return; if (api.state === 'throw') return; next = id; if (api.id !== 'grappin') last = api.id; set('holster', id === 'lame' ? .1 : .16); }
  /** Touche du grappin : il sort dans la main ; encore, et l'arme d'avant revient. net : tout de suite (on saute d'un véhicule). */
  function outil(net) { if (net) { if (api.id !== 'grappin') { back = next = null; equipNow('grappin'); set('idle', 1); } return; } outilBuf = .5; }
  const rengaine = () => select(api.list[arme] && arme !== 'grappin' ? arme : api.list[0]?.id);
  function set(s, dur) { api.state = s; api.t = 0; api.dur = dur; stepEmit = 0; }
  function cycle(n) { const i = api.list.findIndex(w => w.id === (next ?? api.id)); if (api.list.length > 1) select(api.list[(i + n + api.list.length) % api.list.length].id); }
  function startReload() { const w = api.current, s = api.spec; if (!w || s.melee || s.outil || w.ammo >= w.mag || api.state !== 'idle') return false; api.reloadEmptyRun = w.ammo === 0; set('reload', api.reloadEmptyRun ? s.reloadEmpty : s.reload); ev.emit('reload', { weapon: api.id, phase: 'start', ms: api.dur * 1000 }); return true; }
  /** Coup de lame, depuis n'importe quelle arme. */
  function melee() { if (api.state === 'melee' || api.state === 'throw' || cool > 0 && api.spec.melee || api.sinceSwing < .5 || !player.alive) return; if (api.state === 'holster') return; if (api.id !== 'lame') { back = api.id; } else back = null; startSwing(back ? .4 : 1 / WEAPONS.lame.rate); }
  function startSwing(dur) { set('melee', dur); side = api.sinceSwing < 1.1 ? -side : 1; swing = side > 0 ? 0 : 1; api.swing = swing; api.sinceSwing = 0; swingT = 0; swingDone = false; cut.clear(); prey = findPrey(); }
  api.sinceSwing = 9;
  function throwGrenade() { if (player.grenades <= 0 || (api.state !== 'idle' && api.state !== 'reload')) return false; set('throw', GRENADE.throwTime); threw = false; return true; }

  function update(dt, on) {
    const inp = player.input, s = api.spec, w = api.current; api.fired = false; api.sinceShot += dt; api.sinceSwing += dt; cool -= dt; fireBuf -= dt; grenBuf -= dt; outilBuf -= dt; bloom = Math.max(0, bloom - dt * (api.sinceShot > .12 ? 5 : 1.1)); if (api.sinceShot > .32) shots = 0; api.t += dt;
    const volant = !!player.vehicle; // une main sur le volant : pistolet et stase, pas de lame
    if (on && volant) { if (inp.pressed('reload')) startReload(); if (inp.pressed('fire') && !s.melee) fireBuf = .16; if (inp.pressed('grenade')) grenBuf = .45; if (grenBuf > 0 && throwGrenade()) grenBuf = 0; for (const k of ['melee', 'next', 'prev', 'last', 'dash']) inp.pressed(k); }
    else if (on) {
      if (inp.pressed('weapon1')) selectAt(0); if (inp.pressed('weapon2')) selectAt(1); if (inp.pressed('weapon3')) selectAt(2); if (inp.pressed('weapon4')) selectAt(3); if (inp.pressed('next')) cycle(1); if (inp.pressed('prev')) cycle(-1); if (inp.pressed('last') && last) select(last);
      if (inp.pressed('reload')) startReload(); if (inp.pressed('melee')) melee(); if (inp.pressed('grenade')) grenBuf = .45; if (grenBuf > 0 && throwGrenade()) grenBuf = 0; if (inp.pressed('fire')) fireBuf = next === 'grappin' || api.id === 'grappin' ? .45 : .16; if (outilBuf > 0 && !/throw|melee/.test(api.state)) { outilBuf = 0; if ((next ?? api.id) === 'grappin') rengaine(); else select('grappin'); }
      if (api.id === 'grappin' && !next) { const g = player.grapple; if (g.on) pose = 1; else if (pose > 0 && !g.busy && player.body.grounded && !(player.mantleK > 0)) { if ((pose -= dt * 3) <= 0) { pose = -1; rengaine(); } } } // arrivé en haut, les pieds au sol : l'arme revient d'elle-même ; en l'air, on peut enchaîner
    }
    const mantle = player.mantleK > 0;
    // Visée
    const want = on && inp.held('aim') && !s.melee && (api.state === 'idle' || api.state === 'equip' && api.t > api.dur * .6) && !mantle, step = dt / (s.adsTime || .2); api.ads = Math.max(0, Math.min(1, api.ads + (want ? step : -step * 1.25)));
    const e = api.ads * api.ads * (3 - 2 * api.ads); api.scope = api.id === 'rail' ? Math.max(0, Math.min(1, (api.ads - .72) / .2)) : 0; api.zoom = api.id === 'rail' ? (api.scope > 0 ? 1 + (s.zoom - 1) * api.scope : 1 - e * .12) : 1 + (s.zoom - 1) * e; api.lookScale = 1 + (s.look - 1) * e; api.moveScale = s.move;
    zoom = api.zoom; punchV += (-punch * 620 - punchV * 34) * Math.min(dt, .034); punch += punchV * Math.min(dt, .034); if (Math.abs(punch) < 1e-5 && Math.abs(punchV) < 1e-3) punch = punchV = 0; api.punch = punch; api.zoom = zoom * (1 + punch);
    const airK = player.body.grounded ? 0 : 1, mv = Math.min(1, player.speed / 9.5); api.spread = s.melee ? 0 : (s.hip * (1 + mv * .4 + airK * .45 - (player.crouched ? .3 : 0)) + bloom) * (1 - e) + (s.ads + bloom * .12 + airK * .12) * e;

    // États
    if (api.state === 'equip' && api.t >= api.dur) set('idle', 1);
    else if (api.state === 'holster' && api.t >= api.dur) { const id = next; next = null; equipNow(id); }
    else if (api.state === 'reload') reloadStep(w);
    else if (api.state === 'throw') { if (!threw && api.t > api.dur * .46) { threw = true; launch(); } if (api.t >= api.dur) set('idle', 1); }
    else if (api.state === 'melee') { swingT += dt; const near = lunge(); if (!swingDone && (swingT > .085 && near || swingT > .22)) { swingDone = true; slash(); } if (api.t >= api.dur) { set('idle', 1); if (back) { api.state = 'equip'; api.dur = api.spec.equip * .6 + .1; back = null; } } }

    // Tir
    const trig = on && inp.held('fire') && !mantle;
    if (s.melee) { if (on && !volant && (fireBuf > 0 || trig) && api.state === 'idle') { fireBuf = 0; melee(); } }
    else if (s.outil) { if (on && !volant && !mantle && fireBuf > 0 && cool <= 0 && (api.state === 'idle' || api.state === 'equip' && api.t > api.dur * .5)) { fireBuf = 0; set('idle', 1); const g = player.grapple, avant = g.state; g.press(); if (avant === 'idle' && g.busy) { cool = 1 / s.rate; api.sinceShot = 0; player.viewmodel?.fire('grappin'); player.recoil.tp += s.pattern[0][0] * DEG; player.addShake(s.shake); punch = s.punch; punchV = 0; } } }
    else if (on && !mantle && (s.auto ? trig || fireBuf > 0 : fireBuf > 0)) {
      if (api.state === 'reload' && w.ammo > 0 && fireBuf > 0 && api.t < api.dur * .5) set('idle', 1); // un tir annule le rechargement entamé
      if (api.state === 'reload' && stepEmit >= (api.reloadEmptyRun ? 3 : 2) || api.state === 'equip' && api.t > api.dur * .6) set('idle', 1); // munitions en place, arme en main : la détente a la priorité sur la fin du geste
      if (api.state === 'idle' && cool <= 0) { if (w.ammo > 0) { cool = (cool > -dt ? cool : 0) + 1 / s.rate; fireBuf = 0; shoot(w, s); } else if (fireBuf > 0) { fireBuf = 0; ev.emit('dry', { weapon: api.id }); startReload(); } }
    }
    if (w && !s.melee && !s.outil && w.ammo === 0 && api.state === 'idle' && api.sinceShot > .28 && on) startReload();
    for (let i = balls.length - 1; i >= 0; i--) if (ballStep(balls[i], dt)) { free(balls[i]); balls.splice(i, 1); }
  }
  function selectAt(i) { if (api.list[i]) select(api.list[i].id); }
  /** Repères du rechargement : chargeur retiré, inséré (munitions), culasse. */
  function reloadStep(w) {
    const k = api.t / api.dur, em = api.reloadEmptyRun, m = em ? [.2, .56, .8] : [.26, .7, 9];
    if (stepEmit < 1 && k > m[0]) { stepEmit = 1; ev.emit('reload', { weapon: api.id, phase: 'out' }); } if (stepEmit < 2 && k > m[1]) { stepEmit = 2; w.ammo = w.mag; ev.emit('reload', { weapon: api.id, phase: 'in' }); } if (stepEmit < 3 && k > m[2]) { stepEmit = 3; ev.emit('reload', { weapon: api.id, phase: 'bolt' }); } if (k >= 1) { set('idle', 1); ev.emit('reload', { weapon: api.id, phase: 'end' }); }
  }

  function shoot(w, s) {
    w.ammo--; api.fired = true; api.sinceShot = 0; api.shotCount++; api.fired_total++; const p = s.pattern[shots % s.pattern.length], k = DEG * (1 + (s.adsRecoil - 1) * api.ads), rail = api.id === 'rail', rc = player.recoil; shots++;
    o.copy(player.eye); aimWith(api.spread); player.viewmodel?.muzzleWorld(muzzle); ev.emit('shot', { weapon: api.id, pos: muzzle, dir: d, by: 'player' });
    shotDir.copy(d); bullet(s); player.viewmodel?.fire(api.id, shotDir, end, p[1]); // le modèle de l'arme dessine la flamme, la traçante et la douille après avoir pris sa pose : elles partent de la vraie bouche
    // recul de visée : les six dixièmes sur l'image du clic, le reste sur la suivante ; il se récupère quand on relâche (player.js)
    rc.tp += p[0] * k; rc.ty -= p[1] * k; rc.p += p[0] * k * .6; rc.y -= p[1] * k * .6; bloom = Math.min(s.bloomMax, bloom + s.bloom);
    const sh = Math.min(1, ctx.settings?.shake ?? 1); punch = Math.min(s.punch * 1.7, punch + s.punch * sh); punchV = 0; api.punch = punch; api.zoom = zoom * (1 + punch); player.addShake(s.shake * (1 - api.ads * .4)); player.input.rumble(Math.min(1, s.power * .5), Math.min(1, s.power * .7), 60 + s.power * 50);
    if (rail) { ctx.clock?.hitstop(34); if (!player.body.grounded || api.ads < .5) { player.vel.x -= d.x * 2.4; player.vel.z -= d.z * 2.4; } }
  }
  function aimWith(deg) { d.copy(player.aimDir); if (deg <= 0) return; const a = Math.random() * Math.PI * 2, m = Math.sqrt(Math.random()) * Math.tan(deg * DEG); r.set(1, 0, 0).applyQuaternion(player.quat); u.set(0, 1, 0).applyQuaternion(player.quat); d.addScaledVector(r, Math.cos(a) * m).addScaledVector(u, Math.sin(a) * m).normalize(); }
  function hurt(h, s) {
    const a = h.actor, dmg = h.part === 'head' ? s.head : s.body, was = a.alive; info.part = h.part; info.point = h.point; info.weapon = s === WEAPONS.lame ? 'lame' : api.id; info.dir = d; info.normal = h.normal; info.dist = h.distance;
    seen.kill = seen.targetKilled = seen.ghostKilled = false;
    const body = a.kind === 'guard', vx = a.vel.x, vy = a.vel.y, vz = a.vel.z; if (body) { a.vel.addScaledVector(d, s.push); if (s.pierce) a.vel.y += 1.8; } // le corps part avec l'élan de la balle s'il tombe
    a.hit(dmg, { ...info, dir: d.clone(), point: h.point.clone() }); const lethal = was && !a.alive; if (body) { a.vel.set(vx, vy, vz); if (!lethal) a.body?.anim?.hit?.(d, h.part === 'head' ? 'head' : 'body'); } // touché debout : il encaisse deux fois plus fort
    if (lethal && a.kind !== 'target' && a.kind !== 'ghost' && a.kind !== 'remote') ctx.clock?.hitstop(s.stop[h.part === 'head' ? 1 : 0]); // cible et trace : leur mise en scène a déjà son arrêt
    ev.emit('hit', { actor: a, part: h.part, dmg, lethal, by: 'player', weapon: info.weapon, point: h.point, dist: h.distance }); ctx.vfx?.hitActor?.(h.point, d, { part: h.part, kind: a.kind, lethal });
    if (lethal) { // l'acteur annonce d'ordinaire sa mort lui-même ; sinon on le fait ici, jamais deux fois
      const e = { actor: a, part: h.part, by: 'player', weapon: info.weapon, dist: h.distance }; if (!seen.kill) ev.emit('kill', e); if (a.kind === 'target' && !seen.targetKilled) ev.emit('targetKilled', e); if (a.kind === 'ghost' && !seen.ghostKilled) ev.emit('ghostKilled', { ghost: a, by: 'player' });
    }
    return lethal;
  }
  /** Tir instantané : traverse le verre ; le rail traverse aussi les corps. */
  function bullet(s) {
    let left = s.range, pierce = s.pierce ?? 1, prev = null; end.copy(o).addScaledVector(d, s.range); tmp.copy(o);
    for (let i = 0; i < 8 && left > .05; i++) {
      const wh = ctx.physics?.raycast(tmp, d, left, wHit), vh = ctx.vehicles?.vise(tmp, d, left, wh) ?? null, max = vh ? vh.distance : wh ? wh.distance : left, ah = vh?.acteur ?? ctx.actors?.raycast?.(tmp, d, max);
      if (ah && (ah.distance <= max || ah === vh?.acteur)) { if (ah.actor !== prev) { if (!prev) api.hit_total++; /* une balle, une touche au plus : la lame ne compte pas */ hurt(ah, s); prev = ah.actor; pierce--; } if (pierce <= 0) { end.copy(ah.point); break; } const f = ah.distance + .45; left -= f; tmp.addScaledVector(d, f); continue; }
      if (vh) { if (!prev) api.hit_total++; end.copy(vh.point); ctx.vehicles.touche(vh, s.body, d); break; }
      if (!wh) break; ctx.vfx?.impact?.(wh.point, wh.normal, wh.surface, { power: s.power, dir: d, mover: wh.mover }); if (wh.surface === 'glass') { left -= wh.distance + .03; tmp.copy(wh.point).addScaledVector(d, .03); continue; }
      end.copy(wh.point); break;
    }
  }

  function slash() {
    const s = WEAPONS.lame; let hits = 0, wall = false, lethal = false; o.copy(player.eye); r.set(1, 0, 0).applyQuaternion(player.quat); u.set(0, 1, 0).applyQuaternion(player.quat);
    for (let i = 0; i < 11; i++) { // éventail du centre vers les bords, incliné comme le coup
      const a = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 8 * DEG, v = a * .35 * (swing ? 1 : -1); d.copy(player.aimDir).multiplyScalar(Math.cos(a)).addScaledVector(r, Math.sin(a)).addScaledVector(u, -v).normalize();
      const wh = ctx.physics?.raycast(o, d, s.range, wHit), ah = ctx.actors?.raycast?.(o, d, wh ? wh.distance : s.range); if (ah && !cut.has(ah.actor)) { cut.add(ah.actor); if (hurt(ah, s)) lethal = true; hits++; } else if (wh && i === 0 && !ah) { wall = true; ctx.vfx?.impact?.(wh.point, wh.normal, wh.surface, { power: .35 }); }
    }
    d.copy(player.aimDir); q.copy(player.quat).multiply(tmpQ.setFromAxisAngle(Z, swing ? -.42 : Math.PI + .5)); tmp.copy(o); tmp.y -= .12; ctx.vfx?.slash?.(tmp, q, { lethal }); ev.emit('slash', { hit: hits > 0, wall, pos: tmp }); player.addShake(hits ? .32 : wall ? .2 : .06); if (hits) { ctx.clock?.hitstop(lethal ? 85 : 55); player.input.rumble(.8, .6, 120); } else if (player.body.grounded && !wall) { player.vel.x += d.x * 2.2; player.vel.z += d.z * 2.2; }
  }
  /** Lame : l'ennemi vivant le plus proche du centre de l'image, à portée de fente et sans mur entre nous. */
  function findPrey() {
    let best = null, bs = 1; const L = ctx.actors?.list; if (!L || !player.alive) return null;
    for (const a of L) { if (!a.alive || a.kind === 'remote' && !a.seen) continue; preyAt(a); const l = r.length(); if (l > WEAPONS.lame.lunge || l < .01) continue; const c = r.dot(player.aimDir) / l; if (c < .8) continue; const k = (1 - c) * 2.5 + l * .08; if (k < bs) { tmp.copy(player.eye).add(r); if (ctx.physics && !ctx.physics.los(player.eye, tmp)) continue; bs = k; best = a; } }
    return best;
  }
  function preyAt(a) { r.set(a.pos.x - player.eye.x, a.pos.y + (a.kind === 'drone' ? 0 : a.height * .62) - player.eye.y, a.pos.z - player.eye.z); return r; }
  /** Fente : tire le joueur vers sa proie et tourne un peu son regard. Rend vrai quand la lame peut mordre. */
  function lunge() {
    if (!prey || swingDone) return true; if (!prey.alive) { prey = null; return true; } preyAt(prey); const l = Math.hypot(r.x, r.z), y = Math.atan2(-r.x, -r.z) - player.yaw, e = Math.atan2(Math.sin(y), Math.cos(y)), pd = Math.atan2(r.y, l) - player.pitch, q = 1 - Math.exp(-14 * (ctx.clock?.realDt ?? .016));
    if (Math.abs(e) < .7) { player.yaw += e * q; player.pitch += pd * q * .6; } if (l > 2.1) { const v = Math.min(20, 5 + (l - 1.6) * 16); player.vel.x = r.x / l * v; player.vel.z = r.z / l * v; if (player.body.grounded === false && r.y > -.4) player.vel.y = Math.max(player.vel.y, 0); return l < 2.5; }
    player.vel.x *= .45; player.vel.z *= .45; return true;
  }
  const Z = new THREE.Vector3(0, 0, 1), tmpQ = new THREE.Quaternion();

  // Grenade stase : bille physique qui rebondit, puis fige ce qui l'entoure.
  function launch() {
    player.grenades--; const mesh = player.viewmodel?.grenadeMesh?.() ?? null; aimWith(0); o.copy(player.eye); r.set(1, 0, 0).applyQuaternion(player.quat); tmp.copy(o).addScaledVector(d, .35).addScaledVector(r, -.18); tmp.y -= .06;
    if (ctx.physics && !ctx.physics.los(o, tmp)) tmp.copy(o); const b = { pos: tmp.clone(), vel: d.clone().multiplyScalar(GRENADE.speed).addScaledVector(player.vel, player.vehicle ? 1 : .6), t: 0, bounced: 0, mesh, spin: new THREE.Vector3(7, 3, 5) }; b.vel.y += 2.4; if (mesh) mesh.position.copy(b.pos); balls.push(b); ev.emit('grenade', { pos: b.pos });
  }
  const R = .07;
  function ballStep(b, dt) {
    b.t += dt; b.vel.y -= 16 * dt; let left = b.vel.length() * dt;
    for (let i = 0; i < 4 && left > 1e-4; i++) {
      d.copy(b.vel).normalize(); const h = ctx.physics?.raycast(b.pos, d, left + R, wHit); if (!h) { b.pos.addScaledVector(d, left); break; } const go = Math.max(0, h.distance - R); b.pos.addScaledVector(d, go).addScaledVector(h.normal, .002); left = Math.max(0, left - go) * .5; const vn = b.vel.dot(h.normal); b.vel.addScaledVector(h.normal, -vn * 1.42).multiplyScalar(.74);
      if (!b.bounced++) b.t = Math.max(b.t, GRENADE.fuse - .45); if (Math.abs(vn) > 1) ev.emit('grenadeBounce', { pos: b.pos, surface: h.surface });
    }
    const near = !b.bounced && ctx.actors?.list?.some(a => a.alive && a.pos.distanceTo(b.pos) < 1.9 && a.kind !== 'target'); if (b.mesh) { b.mesh.position.copy(b.pos); b.mesh.rotation.x += b.spin.x * dt; b.mesh.rotation.y += b.spin.y * dt; }
    if (b.t < GRENADE.fuse && !near) return false;
    const point = b.pos.clone(); let n = 0; for (const a of ctx.actors?.list ?? []) if (a.alive && a.kind !== 'target' && a.kind !== 'remote') { end.copy(a.pos); end.y += 1; if (end.distanceTo(point) < GRENADE.radius) { a.freeze?.(GRENADE.freeze); n++; } }
    ev.emit('stasis', { point, radius: GRENADE.radius, seconds: GRENADE.freeze, count: n }); player.addShake(Math.max(0, .35 - point.distanceTo(player.pos) * .02)); return true;
  }
  function free(b) { if (b.mesh) b.mesh.visible = false; }
  const seen = { kill: false, targetKilled: false, ghostKilled: false }; for (const k in seen) ev.on(k, () => { seen[k] = true; });
  api.setLoadout(['carabine', 'pistolet', 'rail', 'lame']); return api;
}
