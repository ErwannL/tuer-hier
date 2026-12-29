// Règles de l'acte II, une fiche par situation : { bloque, postes, debut, update, vue, couvert, refus, fin, kill, ghost }. index.js appelle, la fiche répond.
// o : ce que le meneur prête (ctx, emet, toast, son, fait, refus, note, gerbe, copie…). Rien n'est gardé d'une course à l'autre : tout vit dans E ou dans S, vidé par fin().
import * as THREE from 'three';
import { FOG } from '../../world/shared.js'; import { enemyShot } from '../../actors/ai.js'; import { Recorder } from '../recorder.js'; import { Pantin, GESTES } from '../scenes/acteurs.js';
import { Relais, Fil, objet, solide, zone, TRAM_PORTES, TRAM_PLEIN } from './objets.js'; import { temoin, cloche, aLOmbre, OMBRES, mur, pouls, ECHO } from './acte2.js'; import { DESERT_R, VILLE_R } from './reperes.js'; import { DEDANS } from '../../sites/ville/mobilier.js'; import { SERVICE } from '../../sites/ville/trame.js';
const UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), w = new THREE.Vector3(), d = new THREE.Vector3(), A = {}, lisse = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, wrap = x => Math.atan2(Math.sin(x), Math.cos(x));

export function createRegles2(o) {
  const { ctx, emet, toast, son, fait, note } = o, { clock, player, actors, vfx, events: ev } = ctx; let S = {}; // ce qu'il faudra ranger
  ev.on('era', () => { S.brume = null; }); // la nouvelle époque a déjà posé son brouillard : ne pas lui rendre celui d'avant
  const poids = (n, x, y, z) => Math.hypot(player.pos.x - x, player.pos.z - z) < n && Math.abs(player.pos.y - y) < 3, dist = T => Math.hypot(player.pos.x - T.pos.x, player.pos.z - T.pos.z), sol = p => ctx.physics.ground(p[0], p[2], p[1] + 2.5) ?? p[1];
  /** Met la cible au volant ; sans garage, elle court : e.auto le dit au trajet. */
  const monte = (E, T, type) => { let q = null; try { q = ctx.vehicles?.monture?.(T, type) ?? null; } catch (e) { console.warn('monture', e.message); } E.auto = !!q; S.engin = q; return q; };
  const pose = nom => { const g = objet(ctx, nom); (S.objets ??= []).push(g); return g; }, plein = (nom, g) => (S.pleins ??= []).push(solide(ctx, nom, g.position, g.rotation.y)), tue = (T, arme, point) => T.alive && T.hit(999, { by: 'player', weapon: arme, part: 'body', point: point ?? T.chestPos.clone(), dir: d.copy(T.chestPos).sub(player.eye).normalize().clone() });
  /** Un homme debout sur un plancher qui roule : ses appuis voyagent avec lui, il ne marche pas. */
  const porte = (T, dx, dz) => { const an = T.body?.anim; if (!an?.feet || !(dx || dz)) return; for (const f of [an.feet.L, an.feet.R]) { f.x += dx; f.sx += dx; f.tx += dx; f.z += dz; f.sz += dz; f.tz += dz; } if (an.lx != null) { an.lx += dx; an.lz += dz; } if (an.cx != null) { an.cx += dx * .8; an.cz += dz * .8; } };
  const secousse = (p, n) => { const x = p.distanceTo(player.pos); player.addShake?.(n * Math.max(0, 1 - x / 60)); };
  // l'épave de son engin l'emporte
  ev.on('vehicleWreck', e => { const E = o.E, T = o.T; if (!E || !S.engin || e.vehicle !== S.engin || !T?.alive) return; if (o.m.type === 'camion') return arrete(o.m, E, T); tue(T, 'vehicule'); });
  ev.on('vehicleHit', e => { const E = o.E; if (E && S.engin && e.vehicle === S.engin && o.m.type === 'camion' && e.by === 'player') coque(o.m, E, o.T, e.damage ?? 20); });

  // ---------- le camion ----------
  function coque(m, E, T, n) { if (E.tS != null) return; E.coque = (E.coque ?? m.coque) - n; if (S.engin) S.engin.hp = Math.max(S.engin.hp ?? 0, 60); if (E.coque <= 0) arrete(m, E, T); }
  function arrete(m, E, T) { if (E.tS != null) return; E.tS = clock.t; const p = T.chestPos.clone(); vfx.explosion?.(p, 2.2); secousse(p, .5); son('machine_mort', { pos: p }); fait('Le camion est à l’arrêt. Lui, il descend.'); }

  /** Il descend côté rue et s'éloigne à pied, tout droit : sans cela il resterait debout dans la carrosserie. */
  function descend(E, T) { const x0 = T.pos.x, z0 = T.pos.z, yaw = T.yaw, t0 = clock.t, dx = -Math.sin(yaw), dz = -Math.cos(yaw), q = [0, T.pos.y, 0]; T.chemin = (t, r) => { const u = Math.max(0, t - t0 - .7), k = Math.min(24, 2.4 * u), va = u > 0 && k < 24; r.x = x0 + dx * k; r.z = z0 + dz * k; q[0] = r.x; q[2] = r.z; r.y = va || !u ? sol(q) : q[1]; q[1] = r.y; r.yaw = yaw; r.vx = va ? dx * 2.4 : 0; r.vz = va ? dz * 2.4 : 0; r.wait = !va; return r; }; }

  const R = {
    // ---------------------------------------------------------------- la ville, J−1096
    filature: { bloque: true,
      debut(m, E) { E.g = 0; E.s = 0; E.vus = 0; E.vu = false; E.lT = 0; },
      update(m, E, T, t, dt) {
        const D = T.pos.distanceTo(player.pos); if (E.ok) return null; if ((E.lT -= dt) <= 0) { E.lT = .12; const a = Math.atan2(-(player.pos.x - T.pos.x), -(player.pos.z - T.pos.z)); E.vu = D < 38 && Math.abs(wrap(a - T.yaw)) < 1.05 && ctx.physics.los(T.headPos, player.eye); E.voit = D < m.portee + 6 && ctx.physics.los(player.eye, T.chestPos); }
        E.s = Math.max(0, Math.min(1, E.s + (E.vu ? dt / (player.crouched ? 2 : 1) * (1.55 - D / 38) : -dt * .6))); if (D < m.portee && !E.vu) E.g = Math.min(m.but_s, E.g + dt * (E.voit ? 1 : .5));
        if (E.s >= 1) { E.s = 0; E.vus++; E.g = Math.max(0, E.g - 5); if (E.vus >= 3) { emet('fail', 'Repéré'); return 'repere'; } toast(E.vus === 1 ? 'Il t’a vu. Il se méfie.' : 'Encore toi. La prochaine fois, il s’en va.'); son('alerte', { pos: T.pos, vol: .5 }); emet('progress', 'Repéré'); }
        if (E.g >= m.but_s) fait('Tu sais où il va. Maintenant.'); return null;
      },
      vue(m, E, T) { if (E.ok) return { suivi: '' }; const D = Math.round(T.pos.distanceTo(player.pos)); return E.s > .12 ? { suivi: 'Il te regarde', urgent: true } : { suivi: D > m.portee ? `Trop loin : ${D} m` : `Filature : ${Math.floor(E.g)} s sur ${m.but_s}` }; },
    },
    poursuite: {
      debut(m, E, T) { monte(E, T, m.engin); },
      update(m, E, T) { if (S.engin && S.engin.alive === false && T.alive) tue(T, 'vehicule'); return null; },
      vue(m, E, T, t) { const f = m.chemin[E.auto === false ? 'pied' : 'auto'], u = t % f.T, st = f.stops.find(x => u < x.t1); return T.o?.wait ? { suivi: 'Feu rouge : il est à l’arrêt', urgent: true } : { suivi: st ? `Prochain feu dans ${Math.max(1, Math.ceil(st.t0 - u))} s` : `${Math.round(dist(T))} m` }; },
    },
    temoin: {
      debut(m, E) { const p = S.pantin = new Pantin(ctx, 'agent'); temoin(0, A); p.joue({ x: A.x, y: A.y, z: A.z, yaw: A.yaw, arme: false, vers: [A.x, A.z], v: 2.6, nu: false }); p.body.root.name = 'varga'; ctx.scene.add(p.body.root); S.para = pose('parapluie'); E.pose = { x: 0, y: 0, z: 0 }; },
      couvert(m, E) { return !temoin(clock.t, A).loin; },
      update(m, E, T, t, dt) { temoin(t, A); E.loin = A.loin; const p = S.pantin; p.o.vers[0] = A.x; p.o.vers[1] = A.z; p.o.yaw2 = A.v ? undefined : A.yaw; if (dt > 0) p.update(Math.min(dt, .05)); S.para.position.set(p.head.x, p.head.y + .32, p.head.z); S.para.rotation.y = t * .1; S.para.rotation.z = .09; E.pose.x = p.pos.x; E.pose.y = p.pos.y; E.pose.z = p.pos.z; return null; },
      vue(m, E, T, t) { temoin(t, A); note(E.pose, 'Varga', 2.4, A.loin ? '' : 'Attends qu’elle s’éloigne', undefined, 30); if (t <= 0) R.temoin.update(m, E, T, 0, 0); const s = Math.max(1, Math.ceil(A.reste)); return A.loin ? { suivi: `Elle a le dos tourné : ${s} s`, urgent: s <= 3 } : { suivi: `Elle regarde. Elle s’éloigne dans ${s} s` }; },
    },
    tireur: {
      postes: (m, L) => [...L, { id: 'm-tireur', type: 'garde', variant: 'eclaireur', yaw: 0, route: [m.perchoirs[0]] }],
      debut(m, E, T, gardes) {
        const g = E.tireur = gardes.find(x => x.poste.id === 'm-tireur')?.actor; if (!g) return; g.label = 'Tireur'; g.kind = 'guard'; S.trait = new Fil(ctx); E.dir = new THREE.Vector3(0, 0, -1); E.but = new THREE.Vector3(); E.i = -1; const vie = g.update.bind(g);
        g.update = dt => { if (!g.alive) return vie(dt); if (g.frozen > 0) { S.trait.cache(); return g.animate(dt); } const t = clock.t, u = t % m.T, i = Math.floor(t / m.T) % m.perchoirs.length;
          if (i !== E.i) { E.i = i; E.tir = false; const p = m.perchoirs[i]; g.pos.set(p[0], (h => h != null && h > p[1] - 3 ? h : ctx.physics.ground(p[0], p[2], 90) ?? p[1])(ctx.physics.ground(p[0], p[2], p[1] + 2)), p[2]); g.body.anim.reset(); E.dir.set(-g.pos.x, 0, -g.pos.z).normalize(); }
          v.copy(player.eye); v.y -= .35; d.subVectors(v, g.headPos).normalize(); const vise = u > 1.4 && clock.running && player.alive !== false, fige = u > m.T - 1.55; if (!fige) E.dir.lerp(d, 1 - Math.exp(-(u > 1.4 ? 3.4 : 9) * dt)).normalize(); g.yaw = Math.atan2(-E.dir.x, -E.dir.z); g.vel.set(0, 0, 0); g.st.aim = vise; g.st.crouch = !vise; g.st.pitch = Math.asin(Math.max(-.9, Math.min(.9, E.dir.y))); g.body.anim.aimDir = vise ? E.dir : null; g.animate(dt);
          const h = vise && u < m.T - .95 ? ctx.physics.raycast(g.headPos, E.dir, 260) : null; if (vise && u < m.T - .95) { w.copy(g.headPos).addScaledVector(E.dir, h ? h.distance : 260); S.trait.tend(g.headPos, -.12, w, 0, fige ? .05 : .022); } else S.trait.cache();
          if (!E.tir && u > m.T - .95 && clock.running) { E.tir = true; g.body.anim.fire(); g.muzzle(v); const a = { ...g, sq: null, headPos: g.headPos, pos: g.pos }; enemyShot(ctx, a, v.clone(), E.dir, 58, 'garde', 260, g.headPos); son('rail', { pos: g.pos, vol: .9 }); }
        };
      },
      kill(m, E, a) { if (a === E.tireur) { S.trait?.cache(); toast('Le tireur est tombé. La place est à toi.'); emet('done', 'Tireur'); } },
      vue(m, E, T, t) { const g = E.tireur; if (!g?.alive) return { suivi: '' }; note(g.pos, m.nom, 2.4); const u = t % m.T; return u > m.T - 1.55 && u < m.T - .95 ? { suivi: 'Il va tirer', urgent: true } : u > 1.4 && u < m.T - .95 ? { suivi: 'Il te cherche' } : { suivi: 'Il change de toit' }; },
    },
    // ---------------------------------------------------------------- la ville, J−1461
    cloche: {
      debut(m, E) { E.coup = -1; },
      couvert: (m, E) => !cloche.sonne(clock.t) && !(E.tA != null && clock.t - E.tA > .8),
      update(m, E, T, t) { const n = Math.floor((t - cloche.a) / 1.1), on = cloche.sonne(t); if (on && n !== E.coup) { E.coup = n; for (const [r, q] of [[.24, 2.6], [.36, 1.6], [.61, .8]]) son('imp_metal', { pos: v.fromArray(VILLE_R.clocher ?? [-60, 34, -190]).clone(), rate: r, vol: q }); } return null; },
      tir(m, E, T, e) { if (e.weapon === 'lame' || cloche.sonne(clock.t) || E.tA != null || T.pos.distanceTo(player.pos) > 170) return; E.tA = clock.t; toast(m.alerte, 3200); emet('fail', m.alerte); son('alerte', { pos: T.pos }); for (const g of actors.squad.members) if (g.alive && g.pos.distanceTo(T.pos) < 60) { g.pendingAlert = true; g.heard = .3 + Math.random() * .7; g.lastSeen.copy(player.pos); } },
      vue(m, E, T, t) { if (E.tA != null) return { suivi: 'La place t’a entendu : il court', urgent: true }; return cloche.sonne(t) ? { suivi: `Les cloches : encore ${Math.ceil(cloche.a + cloche.d - t % cloche.T)} s`, urgent: true } : { suivi: `Silence. Cloches dans ${Math.ceil(cloche.dans(t))} s` }; },
    },
    tram: {
      debut(m, E, T) {
        SERVICE.roule = false; const g = S.tram = pose('tram'), p = S.portes = pose('tramPortes'), q = {}, Lq = 13.4, axe = new THREE.Vector3(); g.rotation.order = p.rotation.order = 'YXZ';
        const ouvre = t => { const st = m.chemin.stops.find(x => (t % m.chemin.T) >= x.t0 && (t % m.chemin.T) < x.t1); return st ? Math.min(lisse(0, .7, t % m.chemin.T - st.t0), 1 - lisse(-.7, 0, t % m.chemin.T - st.t1)) : 0; }; E.ouvre = ouvre;
        const yaw = t => { m.chemin(t, q); const dx = VILLE_R.tram.at(-1)[0] - VILLE_R.tram[0][0], dz = VILLE_R.tram.at(-1)[1] - VILLE_R.tram[0][1]; return Math.atan2(-dx, -dz); }; E.cap = yaw(0); // il fait la navette sans se retourner
        const boite = (sx, sy, sz, x, y, z, porte, surface) => { const src = { size: [sx, sy, sz], surface, at(t, pos, quat) { m.chemin(t, q); quat.setFromAxisAngle(UP, E.cap); axe.set(x, y - (porte && ouvre(t) > .5 ? 40 : 0), z).applyQuaternion(quat); pos.set(q.x, q.y, q.z).add(axe); } }; (S.boites ??= []).push(src); ctx.physics.ajoute(src); };
        boite(2.2, .2, Lq, 0, .25, 0, false, 'wood'); boite(2.3, .16, Lq, 0, 2.92, 0, false, 'metal'); for (const e of [-1, 1]) boite(2.3, 2.6, .1, 0, 1.55, e * Lq / 2, false, 'metal');
        for (const s of [-1, 1]) { boite(.3, .05, 1.4, s * 1.29, .165, 0, false, 'metal'); for (const [a, b] of TRAM_PLEIN) { boite(.1, 1.05, b - a, s * 1.12, .72, (a + b) / 2, false, 'metal'); boite(.05, 1.2, b - a, s * 1.12, 1.85, (a + b) / 2, false, 'metal'); } for (const [a, b] of TRAM_PORTES) boite(.07, 2.4, b - a, s * 1.12, 1.4, (a + b) / 2, true, 'metal'); }
        for (const [z, y, x, l, h, w, m] of DEDANS) boite(w, h, l, x, y, z, false, m);
        // il est debout à l'avant, le dos à la porte ; sa place suit la caisse
        T.chemin = (t, r) => { m.chemin(t, r); r.x -= Math.sin(E.cap) * 4.9; r.z -= Math.cos(E.cap) * 4.9; r.y += .36; r.yaw = E.cap; const vx = r.vx, vz = r.vz; r.vx = r.vz = 0; r.wait = true; r.tx = vx; r.tz = vz; return r; };
      },
      update(m, E, T, t) { m.chemin(t, A); const k = E.ouvre(t); if (E.px != null) porte(T, A.x - E.px, A.z - E.pz); E.px = A.x; E.pz = A.z; S.tram.position.set(A.x, A.y, A.z); S.tram.rotation.y = E.cap; S.portes.position.copy(S.tram.position); S.portes.rotation.y = E.cap; S.portes.position.y += k > .02 ? 0 : 0; S.portes.visible = k < .5; const on = Math.hypot(A.vx, A.vz) > .3; if (on !== E.roule) { E.roule = on; if (!on) son('porte', { pos: T.pos }); } return null; },
      vue(m, E, T, t) { if (!E.place) { E.place = true; R.tram.update(m, E, T, t); } const u = t % m.chemin.T, st = m.chemin.stops.find(x => u < x.t1); if (st && u >= st.t0) { const s = Math.ceil(st.t1 - u); return { suivi: `Portes ouvertes : ${s} s`, urgent: s <= 2 }; } return { suivi: `Portes dans ${Math.ceil((st ? st.t0 : m.chemin.T + m.chemin.stops[0].t0) - u)} s` }; },
    },
    camion: { bloque: true,
      debut(m, E, T) { SERVICE.roule = false; E.coque = m.coque; monte(E, T, m.engin); E.tS = null; },
      refus(m, E, T, n) { coque(m, E, T, n); },
      update(m, E, T, t) { if (E.tS != null) { if (S.engin && t - E.tS > 1.6 && !E.pied) { E.pied = true; try { ctx.vehicles?.demonte?.(T); descend(E, T); } catch { /* il reste au volant */ } } if ((E.fum = (E.fum ?? 0) - 1) < 0) { E.fum = 9; vfx.smoke?.(v.copy(T.pos).setY(T.pos.y + 1.6), { n: 2, size: .9, life: 1.8, speed: 1, spread: .7, alpha: .35, rise: 1.4 }); } return null; } const f = m.chemin[E.auto === false ? 'pied' : 'auto']; if (t >= f.T - .3) { emet('fail', 'Il est sorti'); return 'camion'; } return null; },
      vue(m, E, T, t) { if (E.tS != null) return { suivi: '' }; const f = m.chemin[E.auto === false ? 'pied' : 'auto'], s = Math.max(0, Math.ceil(f.T - t)); return { suivi: `Moteur ${Math.max(0, Math.round(100 * E.coque / m.coque))} %, sortie dans ${s} s`, urgent: s < 15 }; },
    },
    sosies: {
      debut(m, E) { const c = E.faux = o.copie(m.double); c.label = 'L’autre'; c.eclat = 1e9; let g = 0, tt = 0; c.body.anim.pose = (sd, p, f, n, pole) => { if (sd === 'L') { tt = clock.t; g += ((c.o?.wait ? 1 : 0) - g) * .07; } if (g > .02) GESTES.paume(sd, p, f, n, pole, g, tt); }; c.onDie = i => { if (i.by === 'player') E.touche = true; vfx.shockwave?.(c.chestPos.clone(), { radius: 3, strength: .6 }); c.body.root.visible = false; }; },
      update(m, E) { if (E.touche) { emet('fail', 'L’autre'); return 'sosie'; } return null; },
      vue(m, E, T) { note(T.pos, '?', 2.35); if (E.faux?.alive) note(E.faux.pos, '?', 2.35); return { cible: false, suivi: 'Regarde les mains' }; },
    },
    // ---------------------------------------------------------------- le Site 12, J−5110
    echo: {
      debut(m, E) {
        const auto = !!ctx.vehicles?.monture, f = E.f = ECHO, rec = new Recorder({ name: 'Écho', spawn: 'piste', era: ctx.era }), k = auto ? 1 : .62, D = E.fin = f.T / k + (auto ? 9 : 3), depart = auto ? 9 : 3, q = {}, quat = new THREE.Quaternion(); // sans voiture il court, et il part plus tôt
        const s = { pos: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, flags: 1 }; for (let t = 0; t <= D; t += 1 / 30) { f(Math.max(0, t - depart) * k, q); s.pos.x = q.x; s.pos.y = q.y; s.pos.z = q.z; s.yaw = q.yaw; s.flags = 1 | (t > depart && !auto ? 2 : 0); rec.sample(t, s); if (auto) { if (!t) rec.veh.monte('echo', '4x4', 0, 1); quat.setFromAxisAngle(UP, s.yaw); rec.veh.note(t, { pos: s.pos, quat, braque: 0, regime: t > depart ? .6 : .2, derape: 0, frein: false, klaxon: false }); } } rec.veh.descend(D - .8); const r = rec.finish(D); 
        E.g = actors.addGhost(r, { color: '#9fd8e6', label: 'Écho' }); E.g.echo = true;
      },
      ghost(m, E, g) { if (g === E.g) { toast('Ton écho s’est tu.'); emet('done', 'Écho'); son('fantome_mort', { pos: g.pos }); } },
      vue(m, E, T, t) { if (!E.g?.alive) return { suivi: '' }; note(E.g.pos, m.nom, 2.4); const s = Math.max(0, Math.ceil(E.fin - t)); return { suivi: `Ton écho tire dans ${s} s`, urgent: s < 10 }; },
    },
    souffle: {
      debut(m, E, T) { S.relais = m.points.map((p, i) => new Relais(ctx, p, r => saute(m, E, T, r), 'citerne', { r: 1.05, h: 2.4, boum: 5, yaw: i * 1.3 })); },
      couvert: (m, E, i) => i.weapon !== 'citerne' && i.weapon !== 'fut' && i.weapon !== 'explosion',
      update(m, E, T) { if (T.alive && S.relais.every(r => !r.on) && E.vide == null) E.vide = clock.t; return E.vide != null && clock.t - E.vide > 1.2 ? (emet('fail', 'Citernes'), 'souffle') : null; },
      vue(m, E, T) { let n = 0; for (const r of S.relais) if (r.on) { n++; if (n < 6) { const la = r.pos.distanceTo(T.pos) < m.rayon; note(r.pos, la ? 'Maintenant' : m.nom, 2.7, la ? 'Tire sur la citerne, maintenant' : '', undefined, 120); } } const pres = E.pret = S.relais.some(r => r.on && r.pos.distanceTo(T.pos) < m.rayon - .8); return pres ? { suivi: 'Il est à portée du souffle', urgent: true } : { suivi: `Citernes : ${n}` }; },
    },
    ombre: {
      debut() { for (const [i, [x, z]] of DESERT_R.baches.entries()) { const g = pose('bache'); g.position.set(x, sol([x, 2, z]), z); g.rotation.y = [1.05, .44, 0][i]; /* tournées pour que sa ronde passe entre les poteaux */ plein('bache', g); } },
      couvert: (m, E, i, T) => !aLOmbre(T.pos.x, T.pos.z),
      update(m, E, T) { T.bulle = !aLOmbre(T.pos.x, T.pos.z); return null; },
      vue(m, E, T, t) { T.bulle = !aLOmbre(T.pos.x, T.pos.z); if (E.cherche == null || t - E.cherche > .25) { E.cherche = t; E.dans = null; for (let k = 0; k < 90; k++) { m.chemin(t + k * .25, A); if (aLOmbre(A.x, A.z) === T.bulle) { E.dans = k * .25; break; } } } const s = Math.max(1, Math.ceil(E.dans ?? 9)); if (T.bulle) { let best = OMBRES[0], bd = 1e9; m.chemin(t + (E.dans ?? 0) + .3, A); for (const q of OMBRES) { const l = Math.hypot(q[0] - A.x, q[1] - A.z); if (l < bd) { bd = l; best = q; } } E.p ??= [0, 0, 0]; E.p[0] = best[0]; E.p[1] = T.pos.y; E.p[2] = best[1]; note(E.p, 'Ombre', 1.2); return { suivi: `À l’ombre dans ${s} s` }; } return { suivi: `À l’ombre : encore ${s} s`, urgent: true }; },
    },
    pulsation: {
      debut(m, E) { E.n = 0; E.c = new THREE.Vector3(m.tour.x, sol([m.tour.x + m.tour.r + 1, 2, m.tour.z]) + m.tour.y, m.tour.z); E.a = false; },
      abri(m, E) { d.subVectors(E.c, player.eye); const L = d.length(); if (L > 190) return true; const h = ctx.physics.raycast(player.eye, d.divideScalar(L), L); return !!h && h.distance < L - m.tour.r - 2; },
      update(m, E, T, t) {
        const n = pouls.rang(t), s = pouls.dans(t); if (s < 3 && (E.lT = (E.lT ?? 0) - 1) <= 0) { E.lT = 8; E.a = R.pulsation.abri(m, E); if (s < 2.9 && E.tic !== Math.ceil(s)) { E.tic = Math.ceil(s); son('tic', { vol: 1.4, rate: .7 }); } }
        if (n > E.n) { E.n = n; const ok = R.pulsation.abri(m, E); vfx.shockwave?.(E.c.clone(), { radius: 46, strength: 1 }); ctx.post.shock?.(E.c.clone(), { radius: 70, strength: ok ? .6 : 1, ms: 1100 }); ctx.post.pulse?.('glitch', ok ? .35 : .9, 500); son('tonnerre_pres', { rate: .7, vol: ok ? .7 : 1.1 }); player.addShake?.(ok ? .25 : .7); if (!ok) { player.damage?.(m.degats, E.c.clone()); d.subVectors(player.pos, E.c).setY(0).normalize(); player.vel.addScaledVector(d, 7); player.vel.y += 2.5; toast('Le battement t’a pris à découvert'); } } return null;
      },
      vue(m, E, T, t) { const s = pouls.dans(t); return s < 3 ? { suivi: E.a ? `À l’abri. Battement dans ${Math.ceil(s)} s` : `À découvert ! Battement dans ${Math.ceil(s)} s`, urgent: !E.a } : { suivi: `Battement dans ${Math.ceil(s)} s` }; },
    },
    // ---------------------------------------------------------------- le Site 12, J−5111
    front: {
      debut(m, E, T) { monte(E, T, m.engin); E.b = { d: ctx.scene.fog.density, a: { ...FOG.a } }; E.dT = 0; E.pT = 0; S.brume = E.b; },
      update(m, E, T, t, dt) {
        if (S.engin && S.engin.alive === false && T.alive) tue(T, 'vehicule'); const F = m.mur, D = E.d = mur(F, player.pos.x, player.pos.z, t), k = lisse(34, -10, D); ctx.scene.fog.density = E.b.d + k * .05; FOG.a.x = E.b.a.x + k * .03;
        if (D < 0) { E.dT += dt; if (E.dT > .5) { E.dT = 0; player.damage?.(Math.round(m.degats * .5), v.copy(player.pos).addScaledVector(w.set(F.vers[0], 0, F.vers[1]), -6).clone()); } } else E.dT = 0;
        if ((E.pT -= dt) <= 0 && D < 90) { E.pT = .07; const s = (Math.random() - .5) * 70, x = player.pos.x - F.vers[0] * (D + 3) + F.vers[1] * s, z = player.pos.z - F.vers[1] * (D + 3) + F.vers[0] * s; vfx.smoke?.(v.set(x, player.pos.y + Math.random() * 9, z), { n: 2, size: 5.5, grow: 1.5, life: 2.6, speed: 4, spread: 1, rgb: [.42, .25, .13], alpha: .5, dir: w.set(F.vers[0], .1, F.vers[1]) }); } return null;
      },
      vue(m, E) { const D = E.d ?? 60; return D < 0 ? { suivi: 'Le sable te prend : cours', urgent: true } : D < 60 ? { suivi: `Le mur de sable est à ${Math.round(D)} m`, urgent: D < 18 } : { suivi: '' }; },
    },
    signal: {
      debut(m, E) { E.h = m.points.map(() => 0); E.k = 0; S.fils = m.points.map(() => new Fil(ctx)); E.p = m.points.map(p => { const q = new THREE.Vector3(p[0], sol(p), p[2]), g = pose('relais'); g.position.copy(q); return q; }); S.zones = E.p.map(q => zone(ctx, q, 4)); for (const g of S.objets) plein('relais', g); },
      update(m, E, T, t, dt) { E.pres = -1; for (let i = 0; i < E.p.length; i++) { const p = E.p[i]; if (E.h[i] < m.tenir) { if (poids(4, p.x, p.y, p.z)) { E.pres = i; E.h[i] += dt; if ((E.bip = (E.bip ?? 0) - dt) <= 0) { E.bip = .45; son('tic', { vol: 1 }); } if (E.h[i] >= m.tenir) { E.k++; son('verrou', { pos: p }); vfx.shockwave?.(v.copy(p).setY(p.y + 1.2).clone(), { radius: 5, strength: .5 }); if (E.k >= m.n) fait('Les deux faisceaux se croisent sur lui. Tue-le.'); else { toast('Boîtier branché. Va au suivant.', 2800); emet('progress', m.nom); } } } else E.h[i] = Math.max(0, E.h[i] - dt * .5); } } return null; },
      vue(m, E, T) {
        let j = -1, D = 1e9; for (let i = 0; i < E.p.length; i++) { const libre = E.h[i] < m.tenir && !E.ok, p = E.p[i]; S.zones[i].visible = libre; S.zones[i].remplit(E.h[i] / m.tenir); if (E.h[i] >= m.tenir) { S.fils[i].tend(p, 2.2, T.pos, 3.1, .07); continue; } S.fils[i].cache(); if (!libre) continue; if (E.pres < 0 || i === E.pres || E.h[E.pres] >= m.tenir) note(p, 'Boîtier à brancher', 2.6, i === E.pres ? 'Reste dans le cercle, ça se branche tout seul' : 'Entre dans le cercle et restes-y 2 secondes', i === E.pres ? E.h[i] / m.tenir : undefined, 26); const l = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); if (l < D) { D = l; j = i; } }
        if (E.ok) return { suivi: 'Suis les faisceaux : il est dessous' }; if (E.pres >= 0 && E.h[E.pres] < m.tenir) return { cible: false, suivi: `Reste dans le cercle : branchement ${Math.round(100 * E.h[E.pres] / m.tenir)} %` };
        return { cible: false, suivi: j < 0 ? '' : `Boîtier ${E.k + 1} sur ${m.n} : entre dans son cercle de lumière, à ${Math.max(1, Math.ceil(D - 4))} m` };
      },
    },
    epargne: {
      debut(m, E, T, gardes) { E.mort = false; for (const { actor: a } of gardes) if (a.kind === 'guard') { const g = a.guardHit?.bind(a); a.guardHit = (n, i) => { if (i.weapon !== 'vehicule') return g ? g(n, i) : n; a.freeze(6); toast('Renversé. Il s’en remettra.'); return 0; }; } // au volant on bouscule, on ne tue pas
        player.grenades = Math.max(player.grenades ?? 0, 4); },
      kill(m, E, a) { if (a.kind === 'guard') E.mort = true; },
      update(m, E) { if (E.mort) { emet('fail', 'Garde'); return 'epargne'; } return null; },
      vue: () => ({ suivi: 'Ne tue que lui. La stase fige trois secondes.' }),
    },
  };
  function saute(m, E, T, r) {
    const p = r.pos.clone().setY(r.pos.y + 1.2); r.body.root.visible = false; r.ote(); ctx.post.shock?.(p, { radius: 14, strength: 1, ms: 700 }); secousse(p, .9); son('explosion', { pos: p }); ev.emit('explosion', { kind: 'citerne', by: 'player', point: p.clone(), radius: m.rayon, chain: 0 }); emet('progress', m.nom);
    for (const a of [...actors.list]) if (a.alive && a !== T && a.kind !== 'ghost' && !a.relais && a.pos.distanceTo(p) < m.rayon) a.hit(160, { by: 'player', weapon: 'citerne', part: 'body', point: a.pos.clone(), dir: a.pos.clone().sub(p).normalize() });
    const D = player.pos.distanceTo(p); if (D < m.rayon) player.damage?.(Math.round(80 * (1 - D / m.rayon)) + 10, p.clone()); if (T.alive && T.pos.distanceTo(p) < m.rayon) T.hit(999, { by: 'player', weapon: 'citerne', part: 'body', point: T.chestPos.clone(), dir: T.chestPos.clone().sub(p).normalize() });
  }
  return { de: t => R[t] ?? null,
    fin() { SERVICE.roule = true; for (const g of S.objets ?? []) g.removeFromParent(); for (const r of S.relais ?? []) r.body.dispose(); for (const f of S.pleins ?? []) f(); for (const z of S.zones ?? []) z.jette(); for (const f of S.fils ?? []) f.dispose(); S.trait?.dispose(); for (const b of S.boites ?? []) ctx.physics.retire(b); S.pantin?.body.root.removeFromParent(); S.pantin?.dispose(); if (S.brume) { ctx.scene.fog.density = S.brume.d; Object.assign(FOG.a, S.brume.a); } S = {}; } };
}
