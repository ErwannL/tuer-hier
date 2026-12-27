// Véhicules conduisibles : engins garés, engins des personnages (monture), engins rejoués par les traces, engins des joueurs distants.
// La conduite est dans sim.js, le poste du joueur dans conduite.js, le rendu dans modele.js, les sons et la poussière dans son.js et effets.js, l'enregistrement dans trace.js.
import * as THREE from 'three';
import { VEHICULES, siteDe } from '../world/layout.js';
import { U } from '../world/shared.js'; import { TYPES } from './types.js'; import { Corps, G, clamp, damp, wrap } from './sim.js'; import { Trajet } from './trace.js'; import { chemin } from './chemin.js';
import { createModeles } from './modele.js'; import { createConduite } from './conduite.js'; import { createEffets } from './effets.js'; import { createSon } from './son.js'; import { asseoir, debout } from './assis.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const a = V(), b = V(), c = V(), d = V(), e = V(), n = V(), q = Q(), q2 = Q(), hit = { point: V(), normal: V(), distance: 0, surface: '', object: null, mover: null }, IMMOBILE = [0, 0, 0];
/** Souffle de l'explosion (m) ; durée du feu avant (s). */
export const RAYON = 6.5, FEU = 3.4;

class Engin {
  constructor(W, id, type, couleur, genre) {
    this.W = W; this.id = id; this.type = type; this.T = TYPES[type]; this.couleur = couleur; this.genre = genre; // 'gare' | 'monture' | 'trace' | 'distant'
    this.corps = new Corps(type); this.pos = this.corps.vuePos; this.quat = this.corps.vueQuat; this.caisse = new THREE.Quaternion(); this.pli = V(); this.pliV = V(); this.pliA = V(); this.pliP = V(); // caisse : assiette vue de la carrosserie, sur ses ressorts (les roues, elles, restent au sol)
    this.vel = this.corps.vel; this.driver = null; this.hp = this.T.vie; this.alive = true; this.vu = true; this.cle = 'vehicule:' + id; this.c = V(); // c : centre, lu par les paradoxes
    this.braque = 0; this.regime = 0; this.derape = 0; this.frein = false; this.klaxon = false; this.phares = true; this.feu = 0; this.age = 0; this.touches = new Map(); this.libre = false; this.origine = { pos: V(), yaw: 0 };
    this.etat = { get mort() { return !this.v.alive; }, v: this }; const M4 = this.corps;
    this.srcs = genre === 'gare' || genre === 'monture' ? this.T.boites.map(B => ({ engin: this, surface: 'metal', size: [B[3], B[4], B[5]], off: false, at: (t, p, r) => { p.set(B[0], B[1], B[2]).applyQuaternion(M4.vueQuat).add(M4.vuePos); r.copy(M4.vueQuat); } })) : [];
    this.modele = W.modeles.faire(type, couleur, genre === 'trace' || genre === 'distant');
  }
  get speed() { return this.vel.length(); }
  get nom() { return this.T.nom; }
  get dort() { return this.corps.dort; }
  solide(oui) { for (const s of this.srcs) s.off = !oui; }
  centre() { return this.c.set(0, this.T.cdg + .3, 0).applyQuaternion(this.quat).add(this.pos); }
}

export function createVehicles(ctx) {
  const ev = ctx.events, list = [], pool = [], modeles = createModeles(ctx), W = { modeles }; let temps = 0, noteV = null, notePart = false, noteRec = null, attente = [], ordre = 0; const prevus = [];
  const monde = { get physics() { return ctx.physics; }, /** Ce qui cède devant l'engin (level/casse.js). */ casse(C, h) { ctx.level?.casse?.heurte(C, h); }, get mouille() { return U.uWet.value; },
    /** Hauteur de l'eau sous ce point, ou null. */
    eau(x, z) { const S = siteDe(ctx.era), L = S.lac; return L && ((x - L.x) / L.rx) ** 2 + ((z - L.z) / L.rz) ** 2 < 1.15 ? S.waterY : null; },
    sol(s, x, z) { if (s === 'grass' || s === 'snow' || s === 'dirt') s = ctx.env?.surfaceAt?.(x, z) ?? s; return s === 'dirt' && siteDe(ctx.era).id === 'desert' ? 'sable' : s; } };
  const solo = () => ctx.game?.state?.mode !== 'multi';

  const api = {
    list, types: TYPES, modeles, monde, balance, /** Engin conduit par le joueur, ou null. */ current: null, chemin,
    setEra, reset, update, enter, exit, monture, demonte, raycast, warmup, suit, vise, touche, frappe, objet, note, degats, sauter, avant, distant, chocs, centre: v => v.centre(),
    /** Engin de plus, garé là (essais, missions) ; retire(id) le range. */
    essai(type, pos, yaw = 0, couleur = 0) { api.retire('essai-' + type); const v = prend(type, couleur, 'gare', 'essai-' + type); v.origine.pos.copy(pos); v.origine.yaw = yaw; v.phares = false; assied(v); v.corps.fige(); v.corps.dort = true; v.modele.pose(v, 0); return v; }, retire(id) { const i = list.findIndex(v => v.id === id); if (i >= 0 && list[i] !== api.current) range(list.splice(i, 1)[0]); },
    /** Grappin : l'engin en marche le plus proche du regard (6 degrés de tolérance), s'il est en vue. Rend out ou null. */
    croche(eil, dir, max, out) { let best = null, bk = .994; for (const v of list) { if (!v.alive || v === api.current || !v.vu || v.genre !== 'gare' && v.genre !== 'monture' || v.speed < 2) continue; v.centre(); d.subVectors(v.c, eil); const l = d.length(), k = d.dot(dir) / (l || 1); if (l < max && k > bk) { bk = k; best = v; } } if (!best) return null; d.subVectors(best.c, eil).normalize(); const h = ctx.physics.raycast(eil, d, max, out); return h?.mover?.engin === best ? h : null; },
    /** À appeler avant le chargement d'une époque sans engin garé : ces types seront prêts sans accroc (matières, sons). */ prevoit(types) { prevus.push(...types.filter(t => TYPES[t])); },
    get conduite() { return conduite; }, get effets() { return effets; }, get son() { return son; },
  };
  const conduite = createConduite(ctx, api), effets = createEffets(ctx, api), son = createSon(ctx, api);

  // ---------- mise en place ----------
  /** Range tous les engins et pose ceux de l'époque. Appelé après physics.build(). */
  function setEra(id) {
    vider(); const site = siteDe(id).id; for (const s of VEHICULES) { if (s.site !== site || s.eras && !s.eras.includes(id) || !TYPES[s.type]) continue; const v = ajoute(s.id, s.type, s.couleur ?? couleurDe(s.id, s.type), 'gare'); v.origine.pos.fromArray(s.pos); v.origine.yaw = s.yaw ?? 0; v.phares = false; v.signale = site === 'ville'; }
    asseoirGares(); reset();
  }
  const couleurDe = (id, type) => { let h = 7; for (const x of id) h = (h * 31 + x.charCodeAt(0)) >>> 0; return h % modeles.couleurs(type); };
  function ajoute(id, type, couleur, genre) { const v = new Engin(W, id, type, couleur, genre); v.ordre = ordre++; list.push(v); ctx.scene.add(v.modele.root); if (v.srcs.length) ctx.physics?.ajouter(v.srcs); return v; }
  function vider() { api.current = null; conduite.quitte(); for (const v of list) oublie(v); for (const L of pool) oublie(L); list.length = pool.length = 0; }
  const oublie = v => { v.solide(false); v.modele.libere(); };
  /** Laisse les suspensions se poser une fois pour toutes : la pose de départ est la même à chaque essai. */
  function asseoirGares() { for (const v of list) assied(v); }
  function assied(v) { { const C = v.corps; C.poser(v.origine.pos, v.origine.yaw); if (!ctx.physics) return; for (let i = 0; i < 90; i++) { C.cmd.main = true; C.avance(1 / 60, monde); } v.repos = { pos: C.pos.clone(), quat: C.quat.clone(), c: C.roues.map(R => R.c) }; } }
  /** Tout revient à sa place exacte : au début de chaque essai. */
  function reset() {
    if (api.current) { const v = api.current; api.current = null; conduite.quitte(); v.driver = null; } attente = []; noteV = null; noteRec = null; notePart = false; effets.vide(); son.coupe();
    for (let i = list.length - 1; i >= 0; i--) { const v = list[i]; if (v.driver && typeof v.driver === 'object') descendActeur(v); if (v.genre !== 'gare') { list.splice(i, 1); range(v); continue; } neuf(v); const C = v.corps, R = v.repos; if (R) { C.poser(R.pos, 0); C.quat.copy(R.quat); C.roues.forEach((r, k) => { r.c = r.cPrec = R.c[k]; r.sol = true; r.tour = 0; }); C.axes(); C.fige(); C.dort = true; } else C.poser(v.origine.pos, v.origine.yaw); v.phares = false; v.modele.pose(v, 0); }
  }
  function neuf(v) { v.hp = v.T.vie; v.alive = true; v.feu = 0; v.vu = true; v.libre = false; v.driver = null; v.braque = v.regime = v.derape = 0; v.frein = v.klaxon = false; v.age = 0; v.par = null; v.trace = null; v.de = null; v.cle = 'vehicule:' + v.id; v.touches.clear(); v.pli.set(0, 0, 0); v.pliV.set(0, 0, 0); v.pliA.set(0, 0, 0); v.pliP.set(0, 0, 0); v.noye = 0; v.corps.pilote = false; v.chute = false; v.modele.neuf(); v.modele.root.visible = true; v.solide(true); }
  function range(v) { v.solide(false); v.modele.root.visible = false; v.driver = null; v.vu = false; pool.push(v); }
  function prend(type, couleur, genre, id) { const i = pool.findIndex(v => v.type === type && v.genre === genre && (genre !== 'monture' || v.couleur === couleur)); let v; if (i >= 0) { v = pool.splice(i, 1)[0]; v.id = id; list.push(v); } else v = ajoute(id, type, couleur, genre); neuf(v); v.cle = 'vehicule:' + id; v.modele.teinte?.(couleur); v.dernier = null; v.yv = undefined; v.fondu = 0; return v; }

  // ---------- monter, descendre ----------
  /** Le joueur prend cet engin. force : même loin, même occupé (grappin). */
  function enter(v, { force = false } = {}) {
    const P = ctx.player; if (!v?.alive || api.current || !P.alive || v.genre !== 'gare' && v.genre !== 'monture' || v.driver && !force) return false; if (v.driver && typeof v.driver === 'object') { const g = v.driver; if (g.kind === 'target') return false; descendActeur(v); if (g.alive) { a.copy(P.vel).setY(0).normalize(); g.hit(200, { part: 'body', point: g.pos.clone().setY(g.pos.y + 1), dir: a.clone(), by: 'player', weapon: 'vehicule' }); } v.libre = true; }
    api.current = v; v.driver = 'player'; v.solide(false); v.phares = true; v.libre = true; v.corps.pilote = true; v.corps.dort = false; v.corps.cmd.main = false; conduite.entre(v); ev.emit('vehicleEnter', { vehicle: v, by: 'player' }); return true;
  }
  /** Le joueur descend ; en marche, il saute et garde l'élan. */
  function exit(o = {}) { const v = api.current; if (!v) return false; api.current = null; v.driver = null; v.solide(v.alive); v.corps.pilote = false; Object.assign(v.corps.cmd, { gaz: 0, braque: 0, main: false }); v.klaxon = false; v.frein = false; conduite.sort(v, o); ev.emit('vehicleExit', { vehicle: v, by: 'player' }); return true; }

  /**
   * Met un personnage au volant. L'engin suit alors sa position et son cap, posés sur le sol réel, roues et suspensions comprises.
   * opts.chemin(t, o) (voir chemin()) : le personnage suit cet itinéraire, fonction pure du chrono. opts.tire : un garde tire sur le joueur en roulant. opts.couleur, opts.vie.
   */
  function monture(actor, type = 'berline', opts = {}) {
    if (!actor || !TYPES[type]) return null; if (actor.engin) demonte(actor); const v = prend(type, opts.couleur ?? couleurDe(String(actor.id ?? type), type), 'monture', opts.id ?? 'm-' + (actor.id ?? ordre)); if (opts.vie) v.hp = opts.vie;
    v.driver = actor; actor.engin = v; actor.route0 = opts.chemin ?? null; actor.tireEnRoulant = !!opts.tire; if (opts.chemin) { opts.chemin(ctx.clock.t, o1); actor.pos.set(o1.x, o1.y, o1.z); actor.yaw = o1.yaw; } v.phares = true; v.solide(true); pose(v, actor.pos, actor.yaw, 0); v.modele.pose(v, 0); ev.emit('vehicleEnter', { vehicle: v, by: actor }); return v;
  }
  /** Le personnage descend : il reprend sa marche à côté de l'engin, qui reste sur place. */
  function demonte(actor) { const v = actor?.engin; if (!v) return; descendActeur(v); libere(v); a.set(-(v.T.taille[0] / 2 + .6), 0, 0).applyQuaternion(v.quat).add(v.pos); actor.pos.set(a.x, solSous(a.x, v.pos.y + 1.5, a.z) ?? v.pos.y, a.z); ev.emit('vehicleExit', { vehicle: v, by: actor }); }
  function descendActeur(v) { const g = v.driver; v.driver = null; if (!g || typeof g !== 'object') return; g.engin = null; g.route0 = null; if (g.body?.anim && !g.body.rag) debout(g.body.anim); }
  /** Un engin mené par un personnage redevient un corps libre, avec sa vitesse. */
  function libere(v) { v.libre = true; const C = v.corps; C.pos.copy(v.pos); C.quat.copy(v.quat); C.rot.set(0, 0, 0); C.axes(); C.fige(); C.dort = false; C.calme = 0; C.pilote = false; C.cmd.gaz = 0; C.cmd.braque = v.braque * .4; C.cmd.main = false; }

  // ---------- engins menés par un personnage, une trace, un joueur distant ----------
  const o1 = { x: 0, y: 0, z: 0, q: Q(), vx: 0, vy: 0, vz: 0, yaw: 0 };
  const solSous = (x, y, z) => { const s = ctx.physics.sans; ctx.physics.sans = true; const h = ctx.physics.raycast(a.set(x, y, z), DOWN, 9, hit); ctx.physics.sans = s; return h ? h.point.y : null; };
  /** Pose l'engin au sol à cet endroit, dans ce cap : assiette d'après trois ou quatre appuis, vitesse d'après le déplacement. */
  function pose(v, P, yaw, dt) {
    const T = v.T, C = v.corps, s = Math.sin(yaw), k = Math.cos(yaw), R = T.roues, zA = R[0][2], zB = R.at(-1)[2], x = T.deux ? 0 : Math.max(.3, Math.abs(R[0][0])), S = (lx, lz) => solSous(P.x + lx * k + lz * s, P.y + 1.6, P.z - lx * s + lz * k) ?? P.y;
    const y1 = S(-x, zA), y2 = T.deux ? y1 : S(x, zA), y3 = S(-x, zB), y4 = T.deux ? y3 : S(x, zB), av = (y1 + y2) / 2, ar = (y3 + y4) / 2, y = av + (ar - av) * (-zA / (zB - zA)), pit = Math.atan2(av - ar, zB - zA), rol = T.deux ? 0 : Math.atan2((y2 + y4) / 2 - (y1 + y3) / 2, 2 * x);
    if (dt > 0 && v.yv !== undefined) { a.set(P.x, y, P.z).sub(v.dernier); if (a.length() > 60 * dt + 4) v.yv = undefined; else { a.divideScalar(dt); v.vel.lerp(a, 1 - Math.exp(-14 * dt)); const lac = wrap(yaw - v.cap) / dt, vv = Math.max(2, v.speed); v.lac = damp(v.lac ?? 0, lac, 9, dt); const but = clamp(-v.lac * C.empat / vv / T.braque, -1, 1); v.braque = damp(v.braque, but, 9, dt); const acc = (v.speed - (v.v0 ?? v.speed)) / dt; v.v0 = v.speed; v.acc = damp(v.acc ?? 0, clamp(acc, -14, 14), 6, dt); } }
    if (v.yv === undefined) { v.yv = y; v.vel.set(0, 0, 0); v.lac = v.acc = 0; v.pit = pit; v.rol = rol; v.v0 = undefined; } (v.dernier ??= V()).set(P.x, y, P.z); v.cap = yaw; if (dt > 0) { v.yv = damp(v.yv, y, 18, dt); v.pit = damp(v.pit, pit, 14, dt); v.rol = damp(v.rol, rol, 14, dt); }
    const vit = v.speed, pench = T.deux ? clamp(Math.atan(vit * v.lac / G) * .94, -.8, .8) : -clamp(vit * v.lac * .006, -.07, .07); v.pos.set(P.x, v.yv, P.z); q.setFromAxisAngle(UP, yaw); q2.setFromEuler(eul.set(v.pit + v.acc * .003, 0, v.rol + pench)); v.quat.copy(q).multiply(q2); C.pos.copy(v.pos); C.quat.copy(v.quat); C.axes();
    v.frein = v.acc < -2.5; v.derape = damp(v.derape, 0, 5, dt || .01); roues(v, dt); C.vitesse = vit; const pr = T.vmax / T.rapports; v.regime = damp(v.regime, T.rapports === 1 ? .25 + .75 * vit / T.vmax : .18 + .7 * ((vit % pr) / pr) + clamp(v.acc, 0, 5) * .02, 7, dt || .01);
  }
  const eul = new THREE.Euler(0, 0, 0, 'YXZ');
  /** Roues d'un engin mené : rotation d'après la vitesse, débattement d'après le sol. */
  function roues(v, dt) { const C = v.corps, vf = v.vel.dot(C.av); C.direction = v.braque * v.T.braque * .8; C.vitesse = vf; for (const R of C.roues) { R.angle = R.braque * C.direction; R.omega = vf / R.r; R.tour += R.omega * dt; R.c = C.affaisse; R.sol = true; C.local(R.x, 0, R.z, R.point); R.glisse = v.derape; R.surface = 'concrete'; } if (dt > 0) { v.solT = (v.solT ?? 0) - dt; if (v.solT <= 0) { v.solT = .15; const s = ctx.physics.sans; ctx.physics.sans = true; const h = ctx.physics.raycast(a.copy(v.pos).setY(v.pos.y + 1), DOWN, 2, hit); ctx.physics.sans = s; v.sol = h ? monde.sol(h.surface, v.pos.x, v.pos.z) : null; } C.nSol = v.sol ? 4 : 0; C.surface = v.sol ?? 'concrete'; for (const R of C.roues) { R.surface = C.surface; R.sol = !!v.sol; } } }

  /** Appelé par chaque humanoïde avant de prendre sa pose : l'engin où il est assis, ou null. */
  function suit(g, dt) {
    if (g.rec?.veh) return trace(g, dt); if (g.kind === 'remote') return g.engin ?? null; const v = g.engin; if (!v || !g.alive) return null;
    if (g.route0) { g.route0(ctx.clock.t, o1); g.pos.set(o1.x, o1.y, o1.z); g.yaw = o1.yaw; g.vel.set(o1.vx, 0, o1.vz); } pose(v, g.pos, g.yaw, dt); g.pos.y = v.pos.y; if (!g.route0) g.vel.copy(v.vel); return v;
  }
  /** L'engin d'une trace à son heure (retards compris). */
  function trace(g, dt) {
    const L = g.trajets ??= g.rec.veh.map(x => new Trajet(x)), t = ctx.clock.t - (g.lag ?? 0); let E = g.engin; if (!g.alive) return null;
    let T = null; for (const x of L) if (t >= x.a && t <= x.b) { T = x; break; }
    if (!T) { if (E) { g.engin = null; E.driver = null; debout(g.body.anim); } return null; }
    if (!E || E.trajet !== T) { E = g.engin = prend(T.k, T.c, 'trace', T.i); E.modele.fantome?.(g.color); E.trajet = T; E.trace = g; E.driver = g; E.cle = `roule:${T.i}:${Math.round(T.a * 1000)}`; E.age = 0; E.hp *= .6; } return E.alive ? E : null;
  }
  /** Engins des traces : position à l'heure de chacune, même après la descente ; ils se dissipent quand ils n'ont plus rien à faire. */
  function rejoue(v, dt) {
    const T = v.trajet, g = v.trace, t = ctx.clock.t - (g.lag ?? 0); v.age += dt;
    if (v.alive && !v.libre) { if (t < T.a - .5) return finir(v); T.at(Math.min(t, T.fin), o1); v.pos.set(o1.x, o1.y, o1.z); v.quat.copy(o1.q); const C = v.corps; C.pos.copy(v.pos); C.quat.copy(v.quat); C.axes(); if (t < T.fin && ctx.clock.flows) v.vel.set(o1.vx, o1.vy, o1.vz); else v.vel.set(0, 0, 0); v.braque = o1.braque; v.regime = v.driver ? o1.regime : 0; v.derape = o1.derape; v.frein = o1.frein; v.klaxon = o1.klaxon && !!v.driver; roues(v, dt);
      if (T.x != null && t >= T.x + .12) return sauter(v, { by: 'ghost', trace: g }); if (t > T.fin && T.x == null || !g.alive) v.fondu += dt; }
    if (v.libre) { if (v.corps.dort || v.age > 9) v.fondu += dt; if (!v.alive) v.fondu += dt * .5; } v.modele.fond?.(1 - clamp((v.fondu - 1) / 1.2, 0, 1)); if (v.fondu > 2.2) finir(v);
  }
  function finir(v) { const i = list.indexOf(v); if (i < 0) return; if (v.driver?.engin === v) { v.driver.engin = null; if (v.driver.body?.anim) debout(v.driver.body.anim); } list.splice(i, 1); range(v); }
  /** Joueur distant : e = { type, couleur, q, braque, regime, derape, frein, klaxon } ou null. */
  function distant(g, e, dt) {
    let v = g.engin; if (!e || !g.alive) { if (v) finir(v); return; } if (!v || v.type !== e.type) { if (v) finir(v); v = g.engin = prend(e.type, e.couleur, 'distant', 'd-' + g.id); v.driver = g; v.modele.fantome?.(g.color); v.quat.set(e.q.x, e.q.y, e.q.z, e.q.w); }
    q.set(e.q.x, e.q.y, e.q.z, e.q.w); v.quat.slerp(q, 1 - Math.exp(-16 * dt)); const O = v.T.oeil, y = O[1] - 1.6; a.set(O[0], Math.max(0, y), O[2]).applyQuaternion(v.quat); v.pos.copy(g.pos).sub(a); v.vel.copy(g.vel); const C = v.corps; C.pos.copy(v.pos); C.quat.copy(v.quat); C.axes(); v.braque = damp(v.braque, e.braque, 10, dt); v.regime = damp(v.regime, e.regime, 10, dt); v.derape = e.derape; v.frein = e.frein; v.klaxon = e.klaxon; roues(v, dt);
  }

  /** La caisse sur ses ressorts : elle se cabre, plonge, prend du roulis, retombe et se stabilise. Rien que de l'image : la physique n'en sait rien. */
  function balance(v, dt) {
    const S = v.T.caisse, p = v.pli, u = v.pliV, A = v.pliA; if (dt > 0) {
      d.subVectors(v.vel, v.pliP).divideScalar(Math.max(dt, .004)).clampLength(0, 45); v.pliP.copy(v.vel); q.copy(v.quat).invert(); d.applyQuaternion(q); if (!v.corps.nSol) d.set(0, 0, 0); A.lerp(d, 1 - Math.exp(-14 * dt));
      const w = S[2], bx = clamp(-A.z * S[0], -.085, .075), bz = clamp(A.x * S[1], -.12, .12); for (let h = Math.max(1, Math.ceil(dt / .012)), k = dt / h; h > 0; h--) { u.x += ((bx - p.x) * w * w - u.x * w * .62) * k; u.z += ((bz - p.z) * w * w - u.z * w * .62) * k; p.x += u.x * k; p.z += u.z * k; } p.x = clamp(p.x, -.12, .12); p.z = clamp(p.z, -.16, .16);
    } v.caisse.copy(v.quat).multiply(q.setFromEuler(eul.set(p.x, 0, p.z)));
  }

  // ---------- une image ----------
  /** Avant le joueur : les engins libres avancent (celui du joueur avance dans conduite.js, à son propre rythme). */
  function avant(dt) { temps += dt; if (!(dt > 0)) return; for (let i = list.length - 1; i >= 0; i--) { const v = list[i]; if (v === api.current || v.genre === 'distant' || (v.genre === 'gare' ? false : !v.libre)) continue; roule(v, dt); } }
  function roule(v, dt) {
    const C = v.corps; if (C.dort && Math.abs(C.cmd.gaz) < .01 && !C.percute(ctx.physics)) { v.regime = 0; return; } C.avance(dt, monde); v.regime = C.regime; v.derape = C.derape; v.braque = clamp(C.direction / v.T.braque, -1, 1); v.frein = v.driver === 'player' && C.cmd.gaz < 0 && C.vitesse > 1; chocs(v);
    if (v.pos.y < siteDe(ctx.era).killY - 2 && v.alive) { v.chute = true; v.alive = false; v.modele.root.visible = false; v.solide(false); C.dort = true; } v.noye = C.immerge > 1 ? v.noye + dt : 0; if (v.noye > .4) v.feu = 0;
  }
  /** Dégâts d'un choc, étincelles d'un frottement. */
  function chocs(v) {
    const C = v.corps, k = C.choc; if (k > 2.5) { ev.emit('vehicleImpact', { vehicle: v, speed: k, pos: C.chocP, normal: C.chocN }); v.modele.choc(v, C.chocP, C.chocN, k); if (k > 7) degats(v, (k - 6) ** 1.35 * .85 * (v.T.deux || v.T.glisse ? .8 : 1), { by: v === api.current ? 'player' : v.par ?? 'player', choc: k }); if (v === api.current) conduite.cogne(k, C.chocN); } if (C.atterri > 9) { ev.emit('vehicleImpact', { vehicle: v, speed: C.atterri * .5, pos: v.pos, sol: true }); if (C.atterri > 15) degats(v, (C.atterri - 14) * 2, { by: 'player' }); }
  }
  /** Après les personnages : collisions entre engins, corps renversés, feu, explosions, rendu, sons. */
  function update(dt) {
    if (dt > 0) {
      for (let i = list.length - 1; i >= 0; i--) { const v = list[i]; if (v.genre === 'trace') rejoue(v, dt); if (v.genre === 'monture' && v.driver && typeof v.driver === 'object' && !v.driver.alive) mortAuVolant(v); }
      for (let i = 0; i < list.length; i++) { const v = list[i]; if (!v.alive || !v.vu) continue; if (v.speed > 2.2) renverse(v); if (v.speed > 1.5 && (v.genre === 'trace' && !v.libre || v.genre === 'distant' || v.driver && typeof v.driver === 'object')) ctx.level?.casse?.heurte(v.corps, dt, true, v.genre === 'trace' ? 'ghost' : v.driver); if (v.genre !== 'trace' && v.genre !== 'distant') for (let j = i + 1; j < list.length; j++) rencontre(v, list[j]); else for (let j = i + 1; j < list.length; j++) if (list[j].genre === 'gare' || list[j].genre === 'monture') rencontre(v, list[j]); brule(v, dt); }
      for (let i = attente.length - 1; i >= 0; i--) if (temps >= attente[i].t) { const x = attente.splice(i, 1)[0]; x.f(); }
    }
    const cam = ctx.camera.position; for (const v of list) { if (!v.vu) continue; v.centre(); v.dist = cam.distanceTo(v.c); if (v !== api.current) balance(v, v.dist < 90 ? dt : 0); v.modele.pose(v, dt); } conduite.rendu(dt); modeles.update(dt); effets.update(dt); son.update(ctx.clock.realDt || dt, dt > 0);
  }
  function mortAuVolant(v) { const g = v.driver; v.driver = null; g.engin = null; libere(v); v.corps.cmd.braque = clamp(v.braque + (g.lastHitDir?.x ?? .3) * .5, -1, 1); }
  /** La trace qui conduisait est tombée : son engin part seul, puis se dissipe. */
  ev.on('ghostKilled', ({ ghost }) => { const v = ghost?.engin; if (v) { ghost.pos.copy(v.pos); ghost.engin = null; v.driver = null; if (v.genre === 'trace' && v.alive) { libere(v); v.age = 0; } } });

  function brule(v, dt) {
    if (!v.feu) return; const av = v.feu; v.feu -= dt; if (av > 1.2 && v.feu <= 1.2) ev.emit('vehicleFire', { vehicle: v, left: 1.2 }); if (v.feu <= 0) { v.feu = 0; sauter(v, { by: v.par ?? 'player', trace: v.parTrace, de: v.de }); }
  }

  // ---------- dégâts ----------
  /** info : { by: 'player' | 'ghost' | acteur, point, trace, de, choc }. */
  function degats(v, dmg, info = {}) {
    if (!v.alive || !(dmg > 0) || v.genre === 'distant') return; const av = v.hp / v.T.vie; v.hp -= dmg; if (info.by !== undefined) { v.par = info.by; v.parTrace = info.trace ?? null; v.de = info.de ?? null; } const k = v.hp / v.T.vie; ev.emit('vehicleHit', { vehicle: v, by: info.by, damage: dmg, point: info.point ?? v.pos }); v.modele.etat(clamp(k, 0, 1));
    if (av > .5 && k <= .5) ev.emit('vehicleSmoke', { vehicle: v }); if (v.hp <= 0) { if (info.direct || v.genre === 'trace' && !info.choc) sauter(v, { by: info.by, trace: info.trace, de: info.de }); else if (!v.feu) { v.feu = info.vite ?? FEU; ev.emit('vehicleFire', { vehicle: v, left: v.feu }); if (v === api.current) conduite.dit('feu'); } else v.feu = Math.max(.05, v.feu - dmg * .02); }
  }
  /** Explosion d'un engin. par : { by, trace, de } comme vivant.sauter ; chaine : rang dans la réaction. */
  function sauter(v, par = {}, chaine = 0) {
    if (!v?.alive) return; const by = par.by ?? 'player', P = ctx.player, C = v.corps, dedans = v === api.current, g = typeof v.driver === 'object' ? v.driver : null, o = v.centre().clone(); o.y += .1; v.alive = false; v.hp = 0; v.feu = 0; v.klaxon = false; if (v.genre !== 'trace' && noteV === v) noteRec?.veh.explose(ctx.clock.t);
    if (dedans) exit({ ejecte: true }); if (g) { v.driver = null; g.engin = null; if (g.body?.anim && !g.body.rag) debout(g.body.anim); } if (v.genre !== 'trace') { if (!v.libre) libere(v); } else { libere(v); v.age = 0; }
    v.modele.epave(true); C.dort = false; C.pilote = false; C.vel.y += 5.5; C.rot.set((Math.random() - .5) * 2.6, (Math.random() - .5) * 2, (Math.random() - .5) * 2.6); v.solide(v.genre !== 'trace');
    ctx.vfx?.explosion?.(o, RAYON * .85); ctx.post?.shock?.(o, { radius: RAYON * 1.5, strength: 1, ms: 520 }); effets.explose(v, o); ev.emit('vehicleWreck', { vehicle: v, by, pos: o }); ev.emit('explosion', { point: o, radius: RAYON, by, kind: 'vehicule', chain: chaine, id: v.cle, cause: par.de ?? null, trace: par.trace ?? null });
    if (g?.alive) { a.set(0, 1, 0); g.hit(999, { part: 'body', point: g.chestPos?.clone() ?? o.clone(), dir: a.clone(), by: by === 'ghost' && g.kind === 'ghost' ? 'ghost' : by, killer: par.trace?.actor ?? null, weapon: 'fut' }); }
    for (const z of [...(ctx.actors?.list ?? [])]) { if (!z.alive || z === g || z.kind === 'remote' || z.kind === 'target' && by === 'ghost' || by === 'ghost' && z.kind === 'ghost') continue; b.copy(z.pos); if (z.kind !== 'drone') b.y += 1; const l = b.distanceTo(o); if (l > RAYON || !vue(o, b, l)) continue; d.subVectors(b, o).normalize(); const dmg = Math.round((190 * (1 - l / RAYON) + 35) * (z.kind === 'target' ? .6 : 1)), pt = b.clone(), dir = d.clone(), etait = z.alive; z.hit(dmg, { part: 'body', point: pt, dir, normal: dir, by, weapon: 'fut', dist: l }); ev.emit('hit', { actor: z, part: 'body', dmg, lethal: etait && !z.alive, by, weapon: 'fut', point: pt, dist: l }); }
    if (P?.alive && P.enabled && !dedans) { b.copy(P.pos); b.y += .9; const l = b.distanceTo(o); P.addShake?.(clamp(1 - l / 32, 0, .85)); if (l < RAYON && !api.current && vue(o, b, l)) { const k = 1 - l / RAYON; d.subVectors(b, o).normalize(); P.impulse(d.x * 8 * k, 3 + 4 * k, d.z * 8 * k); P.damage(Math.round(14 + 58 * k), o); } if (l < 24 && !chaine) ctx.clock?.hitstop?.(50); }
    for (const y of ctx.level?.vivant?.objets ?? []) { if (!y.etat || y.etat.mort || y.type !== 'fut' && y.type !== 'bonbonne') continue; const l = y.c.distanceTo(o); if (l < RAYON) attente.push({ t: temps + .08 + l * .045, f: () => ctx.level.vivant.sauter(y, chaine + 1, { by, trace: par.trace, de: v.cle }) }); }
    souffle(o, RAYON, { by, trace: par.trace, de: v.cle }, chaine, v);
  }
  /** Une explosion secoue les engins voisins ; assez fort, ils sautent à leur tour. */
  function souffle(o, R, par, chaine, sauf) { for (const y of list) { if (y === sauf || !y.alive || !y.vu || y.genre === 'distant' || y.genre === 'trace' && par.by === 'ghost') continue; const l = y.centre().distanceTo(o); if (l > R + 1) continue; const k = 1 - l / (R + 1); if (y.genre === 'gare' || y.genre === 'monture' && y.libre) { d.subVectors(y.c, o).setY(0).normalize().multiplyScalar(5 * k); d.y = 3 * k; a.copy(y.c).addScaledVector(d, -.1); y.corps.pousse(a, d); } const f = 60 + 130 * k; if (y.hp <= f) { y.hp = Math.min(y.hp, 1); attente.push({ t: temps + .18 + l * .05, f: () => sauter(y, par, chaine + 1) }); } else degats(y, f, par); } }
  ev.on('explosion', x => { if (x.kind !== 'vehicule' && x.point) souffle(x.point, x.radius || 5, { by: x.by, trace: x.trace, de: x.id }, (x.chain ?? 0), null); });
  function vue(o, p, l) { const P = ctx.physics; P.sans = true; c.subVectors(p, o).divideScalar(l || 1); const h = P.raycast(o, c, l, hit); P.sans = null; return !h || h.distance > l - .4; }

  // ---------- ce que l'engin rencontre ----------
  const inv = Q(), loc = V(), rel = V();
  /** Point du monde dans l'emprise de l'engin (élargie de m) ? loc reçoit le point local. */
  function dans(v, x, y, z, h, m) { inv.copy(v.quat).invert(); loc.set(x, y, z).sub(v.pos).applyQuaternion(inv); const T = v.T.taille; return Math.abs(loc.x) < T[0] / 2 + m && Math.abs(loc.z) < T[2] / 2 + m && loc.y < T[1] && loc.y + h > .1; }
  function renverse(v) {
    const P = ctx.player, by = v.driver === 'player' ? 'player' : v.genre === 'trace' ? 'ghost' : v.driver && typeof v.driver === 'object' ? v.driver : 'player', mienne = v === api.current;
    if (v.genre !== 'trace') for (const g of ctx.actors.list) {
      if (!g.alive || g.engin || g.kind === 'remote' || (v.touches.get(g) ?? -9) > temps - .5 || Math.abs(g.pos.x - v.pos.x) > 6 || Math.abs(g.pos.z - v.pos.z) > 6 || !dans(v, g.pos.x, g.pos.y, g.pos.z, g.height, .32)) continue;
      const vr = b.subVectors(v.vel, g.vel ?? IMMOBILE).length(); v.touches.set(g, temps); if (vr < 3) continue; const dmg = Math.round(Math.max(0, vr - 2.5) ** 1.5 * 9), dir = b.clone().normalize(), pt = g.pos.clone().setY(g.pos.y + .9), etait = g.alive, W0 = g.vel.clone(); if (g.kind === 'guard') { g.vel.copy(v.vel).multiplyScalar(.85); g.vel.y += 2 + vr * .16; }
      g.hit(dmg, { part: 'body', point: pt, dir, normal: dir, by: typeof by === 'object' ? 'garde' : by, weapon: 'vehicule', dist: 0 }); if (g.alive) g.vel.copy(W0); ev.emit('hit', { actor: g, part: 'body', dmg, lethal: etait && !g.alive, by, weapon: 'vehicule', point: pt, dist: 0 }); ctx.vfx?.hitActor?.(pt, dir, { part: 'body', kind: g.kind, lethal: !g.alive }); ev.emit('vehicleCrush', { vehicle: v, actor: g, speed: vr }); if (v.libre) { v.corps.vel.multiplyScalar(1 - Math.min(.08, 1.2 / Math.sqrt(v.T.masse))); } if (mienne) conduite.cogne(Math.min(6, vr * .35), null);
    }
    if (!mienne && P.alive && P.enabled && !api.current && P.body.mover?.src.engin !== v && (v.touches.get(P) ?? -9) < temps - .6 && dans(v, P.pos.x, P.pos.y, P.pos.z, P.height, .3) && P.pos.y < v.pos.y + v.T.taille[1] * .75) { rel.subVectors(v.vel, P.vel); const k = rel.length(), vers = rel.dot(a.set(P.pos.x - v.pos.x, 0, P.pos.z - v.pos.z).normalize()); if (k > 5 && vers > 2.5) { v.touches.set(P, temps); a.copy(v.vel).multiplyScalar(.75); P.impulse(a.x - P.vel.x * .5, 3.5 + k * .12, a.z - P.vel.z * .5); P.damage(Math.round((k - 4) ** 1.3 * 4.2), v.pos.clone(), v.genre === 'trace' ? 'ecrase-trace' : 'ecrase'); ev.emit('vehicleCrush', { vehicle: v, actor: 'player', speed: k }); } }
    if (v.genre !== 'trace' && v.genre !== 'distant') for (const y of ctx.level?.vivant?.objets ?? []) if ((y.type === 'fut' || y.type === 'bonbonne') && !y.etat.mort && Math.abs(y.c.x - v.pos.x) < 5 && Math.abs(y.c.z - v.pos.z) < 5 && v.speed > 6 && dans(v, y.c.x, y.c.y - y.h / 2, y.c.z, y.h, .22)) ctx.level.vivant.sauter(y, 0, { by: typeof by === 'object' ? 'player' : by });
  }
  /** Deux engins : boules de l'un contre boîtes de l'autre, impulsion selon les masses. Une trace n'est pas solide : assez vite, elle éclate. */
  function rencontre(A, B) {
    if (!A.alive || !B.alive || !B.vu || A.genre === 'distant' || B.genre === 'distant') return; const r = A.corps.rayon + B.corps.rayon; if (Math.abs(A.pos.x - B.pos.x) > r || Math.abs(A.pos.z - B.pos.z) > r || Math.abs(A.pos.y - B.pos.y) > 3.5 || A.corps.dort && B.corps.dort) return;
    const tr = A.genre === 'trace' ? A : B.genre === 'trace' ? B : null; if (tr) { const X = tr === A ? B : A; if (tr.libre || X !== api.current || (tr.touches.get(X) ?? -9) > temps - .8) return; const k = rel.subVectors(X.vel, tr.vel).length(); if (k < 6 || !boules(X, tr, null)) return; tr.touches.set(X, temps); conduite.cogne(k * .6, n.copy(rel).normalize().negate()); X.corps.vel.multiplyScalar(.86); degats(X, Math.max(0, k - 8) * .7, { by: 'player', choc: k }); return sauter(tr, { by: 'player' }); }
    boules(A, B, true); boules(B, A, true);
  }
  const p1 = V(), p2 = V(), nn = V(), va = V(), vb = V(), J = V();
  function boules(A, B, pousse) {
    let touche = false; inv.copy(B.quat).invert(); const fA = A === api.current || A.genre === 'gare' || A.libre, fB = B === api.current || B.genre === 'gare' || B.libre;
    for (const k of A.T.coque) {
      p1.set(k[0], k[1], k[2]).applyQuaternion(A.quat).add(A.pos); loc.copy(p1).sub(B.pos).applyQuaternion(inv);
      for (const X of B.T.boites) {
        const hx = X[3] / 2, hy = X[4] / 2, hz = X[5] / 2, lx = loc.x - X[0], ly = loc.y - X[1], lz = loc.z - X[2], cx = clamp(lx, -hx, hx), cy = clamp(ly, -hy, hy), cz = clamp(lz, -hz, hz); let dx = lx - cx, dy = ly - cy, dz = lz - cz, D = Math.hypot(dx, dy, dz), pen; if (D > k[3]) continue; if (!pousse) return true;
        if (D < 1e-4) { const ex = hx - Math.abs(lx), ez = hz - Math.abs(lz); if (ex < ez) { dx = Math.sign(lx) || 1; dy = dz = 0; pen = ex + k[3]; } else { dz = Math.sign(lz) || 1; dx = dy = 0; pen = ez + k[3]; } D = 1; } else pen = k[3] - D; touche = true;
        nn.set(dx / D, dy / D * .3, dz / D).applyQuaternion(B.quat).normalize(); p2.set(cx + X[0], cy + X[1], cz + X[2]).applyQuaternion(B.quat).add(B.pos); const mA = fA ? 1 / A.T.masse : 0, mB = fB ? 1 / B.T.masse : 0, S = mA + mB; if (!S) return true;
        pen = Math.min(pen, .25) * .5; if (fA) { A.corps.pos.addScaledVector(nn, pen * mA / S); A.corps.cg.addScaledVector(nn, pen * mA / S); } if (fB) { B.corps.pos.addScaledVector(nn, -pen * mB / S); B.corps.cg.addScaledVector(nn, -pen * mB / S); B.corps.dort = false; } if (fA) A.corps.dort = false;
        A.corps.vitesseEn(p2, va); if (fB) B.corps.vitesseEn(p2, vb); else vb.copy(B.vel); const vn = va.sub(vb).dot(nn); if (vn >= 0) continue; const j = -vn * 1.18 / S * .62; J.copy(nn).multiplyScalar(j * mA); if (fA) A.corps.pousse(p2, J); J.copy(nn).multiplyScalar(-j * mB); if (fB) B.corps.pousse(p2, J);
        const ch = -vn; if (ch > 3 && (A.touches.get(B) ?? -9) < temps - .25) { A.touches.set(B, temps); B.touches.set(A, temps); const by = A === api.current || B === api.current ? 'player' : A.par ?? B.par ?? 'player'; for (const [z, sg, w] of [[A, 1, mA / S], [B, -1, mB / S]]) { e.copy(nn).multiplyScalar(sg); z.modele.choc(z, p2, e, ch * (.4 + w)); ev.emit('vehicleImpact', { vehicle: z, speed: ch * (.3 + w), pos: p2, normal: e }); if (ch > 7) degats(z, (ch - 6) ** 1.35 * .9 * clamp(w * 1.6, .25, 1.3), { by, choc: ch }); if (z === api.current) conduite.cogne(ch * w * 1.3, e); } }
      }
    } return touche;
  }

  // ---------- balles ----------
  const vh = { engin: null, point: V(), normal: V(), distance: 0, surface: 'metal' };
  /** Premier engin sur ce rayon : boîtes orientées, celui du joueur exclu. */
  function raycast(o, dir, max = 200, tous = true) {
    let best = max; vh.engin = null; for (const v of list) {
      if (!v.vu || v === api.current || !tous && v.genre !== 'trace' && v.genre !== 'distant') continue; if (!v.alive && v.genre === 'trace') continue; a.subVectors(v.pos, o); const tca = a.dot(dir), r = v.corps.rayon + 1.6; if (tca < -r || a.lengthSq() - tca * tca > r * r) continue; boite(v, o, dir, best); if (bT < best) { best = bT; vh.engin = v; vh.distance = bT; vh.normal.set(bN === 0 ? bS : 0, bN === 1 ? bS : 0, bN === 2 ? bS : 0).applyQuaternion(v.quat); }
    } if (!vh.engin) return null; vh.point.copy(dir).multiplyScalar(best).add(o); return vh;
  }
  let bT = 0, bN = 0, bS = 1;
  function boite(v, o, dir, max) { inv.copy(v.quat).invert(); b.subVectors(o, v.pos).applyQuaternion(inv); d.copy(dir).applyQuaternion(inv); bT = max; for (const X of v.T.boites) { let t0 = 0, t1 = bT, ax = -1, sg = 1; for (let k = 0; k < 3; k++) { const O = b.getComponent(k) - X[k], D = d.getComponent(k), h = X[3 + k] / 2; if (Math.abs(D) < 1e-8) { if (Math.abs(O) > h) { t1 = -1; break; } continue; } let u = (-h - O) / D, w = (h - O) / D, s = -1; if (u > w) { const x = u; u = w; w = x; s = 1; } if (u > t0) { t0 = u; ax = k; sg = s; } if (w < t1) t1 = w; if (t1 < t0) break; } if (ax >= 0 && t1 >= t0 && t0 < bT) { bT = t0; bN = ax; bS = sg; } } }
  const vis = { engin: null, point: V(), normal: V(), distance: 0, acteur: null };
  /** Une balle du joueur : wh, l'obstacle solide trouvé (ou null). Rend { engin, point, normal, distance, acteur } si un engin est devant ; acteur : le conducteur atteint à travers les vitres. */
  function vise(o, dir, max, wh) {
    let E = wh?.mover?.engin ?? null, D = wh ? wh.distance : max; const h = raycast(o, dir, D, false); if (h) { E = h.engin; D = h.distance; vis.point.copy(h.point); vis.normal.copy(h.normal); } else if (E) { vis.point.copy(wh.point); vis.normal.copy(wh.normal); } if (!E) return null; vis.engin = E; vis.distance = D; vis.acteur = null;
    const g = E.driver; if (g && typeof g === 'object' && E.alive) { const x = ctx.actors.raycast(o, dir, D + 2.6); if (x?.actor === g) vis.acteur = x; } return vis;
  }
  /** La balle s'écrase sur la tôle. dmg : dégâts de l'arme sur un corps. */
  function touche(x, dmg, dir) { const v = x.engin, tr = v.genre === 'trace' || v.genre === 'distant'; if (tr) ctx.vfx?.hitActor?.(x.point, dir, { part: 'body', kind: 'ghost', lethal: false }); else ctx.vfx?.impact?.(x.point, x.normal, 'metal', { power: .8, dir, mover: v.srcs[0] }); v.modele.balle(v, x.point, x.normal); if (v.genre === 'distant') return; degats(v, dmg * (tr ? .5 : .3), { by: 'player', point: x.point, vite: v.driver ? FEU : 1.4 }); ev.emit('hit', { actor: { kind: 'vehicule', pos: v.pos, alive: v.alive }, part: 'body', dmg, lethal: !v.alive, by: 'player', weapon: 'vehicule-tole', point: x.point.clone(), dist: x.distance }); }
  /** Tir ennemi vers l'engin du joueur : rend la distance touchée, ou -1. */
  function frappe(o, dir, max, dmg) { const v = api.current; if (!v) return -1; boite(v, o, dir, max); if (bT >= max) return -1; p1.copy(dir).multiplyScalar(bT).add(o); nn.set(bN === 0 ? bS : 0, bN === 1 ? bS : 0, bN === 2 ? bS : 0).applyQuaternion(v.quat); v.modele.balle(v, p1, nn); degats(v, dmg * .35, { by: 'garde', point: p1 }); return bT; }

  // ---------- paradoxes et enregistrement ----------
  /** Retrouve un engin par la clé d'un acte (« vehicule:id » garé, « roule:id:ms » conduit par une trace). */
  function objet(k) { for (const v of list) if (v.cle === k && v.vu && !(v.genre === 'gare' && v.chute)) { v.centre(); return v; } return null; }
  /** À chaque image de course : le trajet du joueur dans son parcours. */
  function note(t, rec) {
    if (!rec) return; if (rec !== noteRec) { noteRec = rec; noteV = null; } const v = api.current; if (v && (v !== noteV || notePart)) { rec.veh.monte(v.id, v.type, t, v.couleur); noteV = v; notePart = false; v.cle = `roule:${v.id}:${Math.round(t * 1000)}`; } else if (!v && noteV && !notePart) { rec.veh.descend(t); notePart = true; }
    if (noteV && noteV.alive && !rec.veh.note(t, noteV)) { if (notePart) noteV = null; } else if (noteV && !noteV.alive) noteV = null;
  }
  async function warmup() { await modeles.ready; const L = [], T = new Set([...list.map(v => v.type), ...prevus]); prevus.length = 0; if (!T.size) return; try { son.prepare?.([...T]); } catch { /* le son se fera à l'écoute */ } for (const t of T) for (const s of [false, true]) { const m = modeles.faire(t, 0, s); m.root.position.set(0, -200, 0); ctx.scene.add(m.root); L.push(m); } await conduite.warmup?.(); try { await ctx.renderer.compileAsync(ctx.scene, ctx.camera); } catch { /* au premier rendu */ } for (const m of L) m.libere(); }
  // un engin accroché au grappin : arrivé contre lui, on prend le volant (le garde qui conduisait est jeté dehors)
  ev.on('grapple', x => { const g = ctx.player?.grapple; if (x.phase !== 'release' || !g || api.current || !ctx.player.alive) return; const v = g.engin; if (v?.alive && v.driver?.kind !== 'target' && g.anchor.distanceTo(ctx.player.pos) < 3.4) attente.push({ t: temps, f: () => enter(v, { force: true }) }); });
  ev.on('era', ({ id }) => setEra(id)); return api;
}
export { asseoir };
