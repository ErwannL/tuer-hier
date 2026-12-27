// Gardes : perception (cône, distance, ouïe), soupçon, alerte partagée, couvert sommaire, rafales imparfaites. Drone et tourelle partagent la perception et le tir.
import * as THREE from 'three';
import { clamp, lerp, damp, wrap } from './anim.js'; 
const V3 = THREE.Vector3, a1 = new V3(), a2 = new V3(), a3 = new V3(), o1 = new V3(), eye = new V3(), DOWN = new V3(0, -1, 0);
const hitW = { point: new V3(), normal: new V3(), distance: 0 };
/** Chef de groupe : partage des alertes, jetons de tir (pas plus de n tireurs à la fois), derniers bruits. */
export class Squad {
  constructor(ctx) { this.ctx = ctx; this.members = []; this.firing = 0; this.d = .5; this.last = new V3(); this.known = -1e9; this.t = 0; this.budget = 0; }
  /** Le joueur regarde-t-il vers ce tireur ? Un tireur hors de vue prévient plus longtemps et vise moins bien. */
  seenBy(a) { const p = this.ctx.player, dx = a.pos.x - p.pos.x, dz = a.pos.z - p.pos.z; return -Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz > .25 * Math.hypot(dx, dz); }
  /** Réserve de dégâts : le feu croisé ne tue jamais d'un coup. Renvoie false si le tir doit passer à côté. */
  spend(n) { if (this.budget < n) return false; this.budget -= n; return true; }
  tick(dt) { this.t += dt; const m = lerp(20, 52, this.d); this.budget = Math.min(m, this.budget + dt * lerp(8, 24, this.d)); }
  get playerOk() { const p = this.ctx.player; return !!p && p.alive !== false && p.enabled !== false; }
  target(o) { const p = this.ctx.player; return o.copy(p.pos).setY(p.pos.y + (p.height ?? 1.8) * .62); }
  tokens() { return 2 + Math.round(this.d * 2); }
  alert(from, pos) { this.last.copy(pos); this.known = this.t; for (const m of this.members) if (m !== from && m.alive && !m.frozen && m.state !== 'combat' && m.pos.distanceTo(from.pos) < 38) { m.heard = Math.max(m.heard ?? 0, .5 + m.pos.distanceTo(from.pos) * .02); m.pendingAlert = true; m.lastSeen.copy(pos); } }
  noise(pos, radius, sure) { for (const m of this.members) { if (!m.alive || m.frozen) continue; const d = m.pos.distanceTo(pos); if (d > radius) continue; const k = 1 - d / radius; m.aware = Math.max(m.aware, Math.min(sure ? .8 : .6, m.aware + .25 + k * .6)); m.lastSeen.copy(pos); if (m.state === 'patrol') { m.state = 'suspect'; m.stateT = 0; } } }
}
/** Perception commune. head : position de l'œil ; fwd : yaw du regard ; fov demi-angle. Met à jour a.aware 0..1 et a.sees. */
export function perceive(a, sq, dt, head, yaw, fov, range) {
  a.senseT = (a.senseT ?? Math.random() * .12) - dt; if (a.senseT <= 0) { a.senseT = .1 + Math.random() * .04; a.sees = false; if (sq.playerOk) { sq.target(eye); a1.subVectors(eye, head); const d = a.dist = a1.length(), off = Math.abs(wrap(Math.atan2(-a1.x, -a1.z) - yaw)); if (d < range && (off < fov || d < 2.5) && sq.ctx.physics?.los) { let v = sq.ctx.physics.los(head, eye); if (!v) { eye.y = sq.ctx.player.pos.y + (sq.ctx.player.height ?? 1.8) * .94; v = sq.ctx.physics.los(head, eye); } a.sees = v; } } }
  if (a.sees) { const p = sq.ctx.player, sp = p.speed ?? p.vel?.length?.() ?? 0, react = lerp(.42, 1.7, clamp(a.dist / range, 0, 1)) * lerp(1.35, .75, sq.d) * (p.crouched || (p.height ?? 1.8) < 1.4 ? 1.5 : 1) * (sp > 7 ? .8 : 1); a.aware = Math.min(1, a.aware + dt / react); a.lastSeen.copy(p.pos); a.unseen = 0; } else { a.unseen = (a.unseen ?? 0) + dt; if (a.state !== 'combat') a.aware = Math.max(0, a.aware - dt * .09); }
  if (a.pendingAlert && (a.heard -= dt) <= 0) { a.pendingAlert = false; if (a.state !== 'combat') enter(a, sq, false); }
  if (a.aware >= 1 && a.state !== 'combat') enter(a, sq, true); else if (a.aware > .3 && a.state === 'patrol') { a.state = 'suspect'; a.stateT = 0; }
}
function enter(a, sq, first) { a.state = 'combat'; a.stateT = 0; a.aware = 1; a.fireT = lerp(.95, .45, sq.d) + Math.random() * .4; a.burst = 0; a.bursts = 0; a.cover = undefined; a.unseen = 0; a.wind = 0; if (first) { sq.ctx.events.emit('guardAlert', { actor: a }); if (a.kind === 'guard') { a.callT = lerp(1.25, .8, sq.d); a.fireT += a.callT * .7; } else sq.alert(a, a.lastSeen); } } // un garde abattu pendant son appel ne prévient personne
/** Capsule du joueur : distance d'impact ou -1. */
export function rayPlayer(p, o, d, max) { const r = .34, h = p.height ?? 1.8, y0 = p.pos.y + r, y1 = p.pos.y + h - r * .6; const ox = o.x - p.pos.x, oz = o.z - p.pos.z, A = d.x * d.x + d.z * d.z; if (A < 1e-6) return -1; const B = ox * d.x + oz * d.z, C = ox * ox + oz * oz - r * r, h2 = B * B - A * C; if (h2 < 0) return -1; const t = (-B - Math.sqrt(h2)) / A; if (t < 0 || t > max) return -1; const y = o.y + d.y * t; return y > y0 - r && y < y1 + r * .6 ? t : -1; }
/** Un tir ennemi : vrai lancer de rayon, décor puis joueur. */
/** src : point d'où l'on vise (œil) ; from : bouche du canon, pour l'éclair et la traînée. */
export function enemyShot(ctx, a, from, dir, dmg, kind, range = 90, src = from) { const w = ctx.physics?.raycast(src, dir, range, hitW), wd = w ? w.distance : range, p = ctx.player, t = p && p.alive !== false ? rayPlayer(p, src, dir, wd) : -1; const wide = t >= 0 && a.sq && !a.sq.spend(dmg), tole = t < 0 && p?.vehicle ? ctx.vehicles.frappe(src, dir, wd, dmg) : -1; if (w?.mover?.engin) ctx.vehicles.degats(w.mover.engin, dmg * .3, { by: 'garde', point: w.point }); o1.copy(src).addScaledVector(dir, t >= 0 && !wide ? t : tole >= 0 ? tole : wd); ctx.events.emit('enemyShot', { actor: a, pos: from.clone(), dir: dir.clone() }); ctx.vfx?.muzzle?.(from, dir, 'carabine'); ctx.vfx?.tracer?.(from, o1, kind); if (t >= 0 && !wide) p.damage?.(dmg, from.clone()); else if (tole >= 0) ctx.vfx?.sparks?.(o1, a1.copy(dir).negate(), { n: 14, speed: 6, spread: .8, life: .3, size: .007 }); else if (w) ctx.vfx?.impact?.(w.point, w.normal, w.surface, { power: .6, dir, mover: w.mover }); return t >= 0; }
export function spread(dir, deg) { const r = Math.sqrt(Math.random()) * Math.tan(deg * Math.PI / 180), an = Math.random() * 6.2832; a2.set(-dir.z, 0, dir.x).normalize(); a3.crossVectors(a2, dir); return dir.addScaledVector(a2, Math.cos(an) * r).addScaledVector(a3, Math.sin(an) * r).normalize(); }
/** Cadence de rafale partagée. Renvoie true si un coup part maintenant. */
export function trigger(a, sq, dt, can, o) { a.fireT -= dt;
  // préavis : l'arme se verrouille, un éclat s'allume, puis ça tire
  if (a.wind > 0) { if (!can) { release(a, sq); a.fireT = .3; return false; } if ((a.wind -= dt) <= 0) { a.wind = 0; a.burst = o.n + (Math.random() * 3 | 0); a.fireT = 0; } return false; }
  if (a.burst > 0) { if (a.stun > 0) return false; if (a.fireT <= 0) { a.fireT = 1 / o.rate; a.burst--; if (!a.burst) { sq.firing = Math.max(0, sq.firing - 1); a.token = false; a.bursts++; a.fireT = lerp(o.pause * 1.5, o.pause * .75, sq.d) * (.75 + Math.random() * .6); } return true; } } else if (can && a.fireT <= 0) { if (sq.firing < sq.tokens()) { sq.firing++; a.token = true; a.wind = a.wind0 = (o.wind ?? .38) * lerp(1.35, .85, sq.d) * (sq.seenBy(a) ? 1 : 1.7); a.fireT = 0; sq.ctx.events.emit('enemyAim', { actor: a, delay: a.wind }); } else a.fireT = .15 + Math.random() * .25; } return false; }
export const release = (a, sq) => { if (a.token) { a.token = false; sq.firing = Math.max(0, sq.firing - 1); } a.burst = 0; a.wind = 0; };
const SPD = { patrol: 1.35, suspect: 2.1, combat: 3.9 };
/** Rôles : pv, allure, rafale, cadence, pause, préavis (s), dispersion, dégâts, résistance au choc (1 = rien ne le secoue). */
export const ROLES = {
  garde: { label: 'Garde', hp: 90, k: 1, n: 3, rate: 8.5, pause: 1.25, wind: .38, wide: 0, dmg: 1, poise: 0 },
  lourd: { label: 'Garde lourd', hp: 160, k: .58, n: 9, rate: 9.5, pause: 2.0, wind: .80, wide: 1.0, dmg: .85, poise: .65 },
  eclaireur: { label: 'Éclaireur', hp: 70, k: 1.42, n: 2, rate: 7, pause: .85, wind: .30, wide: .5, dmg: .9, poise: -.2 } };
export function thinkGuard(a, sq, dt, ctx) {
  const s = a.st, ph = ctx.physics, p = ctx.player; a.stateT += dt; const head = a.headPos, R0 = a.role, A = a.body.anim; a.stun = Math.max(0, (a.stun ?? 0) - dt); a.limp = Math.max(0, (a.limp ?? 0) - dt); a.supp = Math.max(0, (a.supp ?? 0) - dt); A.lean = 0; A.radio = a.callT > 0 ? 1 : 0; if (a.callT > 0 && (a.callT -= dt) <= 0) sq.alert(a, a.lastSeen);
  perceive(a, sq, dt, head, a.yaw + a.body.anim.lookYaw, a.state === 'combat' ? 1.75 : 1.02, lerp(30, 58, sq.d) * (a.state === 'combat' ? 1.5 : 1));
  let goal = null, face = null, speed = 0; s.aim = false; s.crouch = false; a.body.anim.look = null;
  if (a.state === 'patrol') { const R = a.route; if (R.length > 1) { const g = R[a.ri]; if (a.waitT > 0) { a.waitT -= dt; a.idleLook(dt); } else if (Math.hypot(g.x - a.pos.x, g.z - a.pos.z) < .45) { a.ri = (a.ri + 1) % R.length; a.waitT = 1.6 + Math.random() * 3; } else { goal = g; speed = SPD.patrol; } } else { const g = R[0]; if (Math.hypot(g.x - a.pos.x, g.z - a.pos.z) > .6) { goal = g; speed = SPD.patrol; } else { face = a.homeYaw; a.idleLook(dt); } } }
  else if (a.state === 'suspect') { a1.subVectors(a.lastSeen, a.pos); const d = Math.hypot(a1.x, a1.z); face = Math.atan2(-a1.x, -a1.z); s.aim = a.aware > .55; if (a.stateT > 1.1 && d > 3 && a.stateT < 7 && a.inLeash(a.lastSeen, 11)) { goal = a.lastSeen; speed = SPD.suspect; } else if (a.stateT > 2.4) face += Math.sin(a.stateT * 1.1) * .9; if (a.aware < .12 || a.stateT > 11) { a.state = 'patrol'; a.stateT = 0; } }
  else { // combat
    if (a.cover === undefined) { if (a.variant === 'garde') a.pickCover(ctx, sq); else a.cover = null; } a1.subVectors(a.lastSeen, a.pos); face = Math.atan2(-a1.x, -a1.z); const inC = a.cover && Math.hypot(a.cover.x - a.pos.x, a.cover.z - a.pos.z) < .5; s.aim = true;
    if (a.cover && !inC) { goal = a.cover; speed = SPD.combat * R0.k; if (a.stateT > 6) a.cover = null; } else if (!a.cover) { a.strT = (a.strT ?? 0) - dt; if (a.strT <= 0) { a.strT = 1.2 + Math.random() * 1.8; const dp = a.dist ?? 20; let an, r; a.sideK ??= Math.random() < .5 ? 1 : -1;
      if (a.variant === 'lourd') { an = face + (Math.random() - .5) * .5; r = dp > 9 ? 3 + Math.random() * 2 : 0; a.strT = 2; } // avance sans se cacher
      else if (a.variant === 'eclaireur') { if (Math.random() < .3) a.sideK = -a.sideK; an = face + a.sideK * (dp > 14 ? .75 : dp < 7 ? 2.1 : 1.35); r = 4 + Math.random() * 3; a.strT = .8 + Math.random() * .8; } // déborde sans arrêt
      else if (dp < 5.5) { an = face + Math.PI + (Math.random() - .5) * .9; r = 3; } // trop près : il recule en tirant
      else { if (Math.random() < .25) a.sideK = -a.sideK; an = face + a.sideK * (a.unseen > 1.2 ? .8 : 1.4); r = a.unseen > 1.2 ? 4 : 1.5 + Math.random() * 2; } // perdu de vue : il contourne
      a.strG.set(a.pos.x - Math.sin(an) * r, a.pos.y, a.pos.z - Math.cos(an) * r); if (a.variant === 'garde' && Math.random() < .25 || !a.inLeash(a.strG, a.variant === 'garde' ? 10 : 15)) { a.strG.copy(a.pos); a.sideK = -a.sideK; } } if (Math.hypot(a.strG.x - a.pos.x, a.strG.z - a.pos.z) > .4) { goal = a.strG; speed = a.variant === 'eclaireur' ? SPD.combat * R0.k : a.variant === 'lourd' ? 1.5 : 2.3; } }
    const hide = inC && !a.token && a.fireT > .45; s.crouch = hide || (inC && a.stateT % 9 < 1) || a.supp > 0 && !goal && a.variant !== 'lourd'; if (hide) s.aim = a.fireT < .9; else if (inC) A.lean = a.coverSide ?? 0; if (a.callT > 0 && !inC) { goal = null; s.aim = false; } if (a.stun > .12) goal = null;
    // visée : la direction traque le joueur avec retard ; la première rafale est toujours large
    if (sq.playerOk) { sq.target(a1); if (!a.sees) a1.set(a.lastSeen.x, a.lastSeen.y + 1.1, a.lastSeen.z); a1.sub(a.headPos).normalize(); a.aimD.lerp(a1, 1 - Math.exp(-lerp(4.5, 9, sq.d) * dt)).normalize(); }
    const an = a.body.anim, ready = an.aim > .82 && !s.crouch && !(a.stun > 0) && !(a.callT > 0), off = Math.abs(wrap(face - a.yaw)) < .5; if (trigger(a, sq, dt, a.sees && ready && off && a.clear(ctx, sq) && sq.playerOk && ctx.clock.running !== false, R0)) { const sp = p.speed ?? 0, dg = lerp(4.4, 2.1, sq.d) + (sp > 6 ? 1.3 : 0) + (p.state === 'air' || sp > 9 ? .8 : 0) + (a.bursts < 1 ? 2.2 : 0) + (goal ? .8 : 0) + R0.wide + (sq.seenBy(a) ? 0 : 1.4) + (a.limp > 0 ? 1 : 0); const d = spread(a.shotD.copy(a.aimD), dg); an.fire(); a.muzzle(a.mz); enemyShot(ctx, a, a.mz, d, Math.max(3, Math.round(lerp(5, 9, sq.d) * R0.dmg)), 'garde', 90, a.headPos); }
    if (!sq.playerOk || a.unseen > lerp(5, 9, sq.d)) { release(a, sq); a.state = 'suspect'; a.stateT = .9; a.aware = .7; a.cover = undefined; }
    s.pitch = Math.asin(clamp(a.aimD.y, -.9, .9)); a.body.anim.aimDir = a.aimD;
  }
  if (a.state !== 'combat') { a.body.anim.aimDir = null; s.pitch = damp(s.pitch, 0, 4, dt); if (a.token) release(a, sq); if (a.state === 'suspect' && s.aim) { a1.copy(a.lastSeen).sub(a.pos); s.pitch = clamp(Math.atan2(a1.y, Math.hypot(a1.x, a1.z)), -.6, .6); } }
  speed *= (a.limp > 0 ? .5 : 1) * (a.state === 'combat' ? 1 : a.state === 'patrol' ? Math.min(1.12, R0.k + .15) : R0.k); a.move(dt, goal, speed, face, ph, sq);
}
