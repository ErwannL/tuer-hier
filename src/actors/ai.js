// Gardes : perception (cône, distance, ouïe), soupçon, alerte partagée, couvert sommaire, rafales imparfaites. Drone et tourelle partagent la perception et le tir.
import * as THREE from 'three';
import { clamp, lerp, damp, wrap } from './anim.js'; 
const V3 = THREE.Vector3, a1 = new V3(), a2 = new V3(), a3 = new V3(), o1 = new V3(), eye = new V3(), DOWN = new V3(0, -1, 0);
const hitW = { point: new V3(), normal: new V3(), distance: 0 };
/** Chef de groupe : partage des alertes, jetons de tir (pas plus de n tireurs à la fois), derniers bruits. */
export class Squad {
  constructor(ctx) { this.ctx = ctx; this.members = []; this.firing = 0; this.d = .5; this.last = new V3(); this.known = -1e9; this.t = 0; }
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
function enter(a, sq, first) { a.state = 'combat'; a.stateT = 0; a.aware = 1; a.fireT = lerp(.95, .45, sq.d) + Math.random() * .4; a.burst = 0; a.bursts = 0; a.cover = undefined; a.unseen = 0; if (first) { sq.ctx.events.emit('guardAlert', { actor: a }); sq.alert(a, a.lastSeen); } }
/** Capsule du joueur : distance d'impact ou -1. */
export function rayPlayer(p, o, d, max) { const r = .34, h = p.height ?? 1.8, y0 = p.pos.y + r, y1 = p.pos.y + h - r * .6; const ox = o.x - p.pos.x, oz = o.z - p.pos.z, A = d.x * d.x + d.z * d.z; if (A < 1e-6) return -1; const B = ox * d.x + oz * d.z, C = ox * ox + oz * oz - r * r, h2 = B * B - A * C; if (h2 < 0) return -1; const t = (-B - Math.sqrt(h2)) / A; if (t < 0 || t > max) return -1; const y = o.y + d.y * t; return y > y0 - r && y < y1 + r * .6 ? t : -1; }
/** Un tir ennemi : vrai lancer de rayon, décor puis joueur. */
/** src : point d'où l'on vise (œil) ; from : bouche du canon, pour l'éclair et la traînée. */
export function enemyShot(ctx, a, from, dir, dmg, kind, range = 90, src = from) { const w = ctx.physics?.raycast(src, dir, range, hitW), wd = w ? w.distance : range, p = ctx.player, t = p && p.alive !== false ? rayPlayer(p, src, dir, wd) : -1; o1.copy(src).addScaledVector(dir, t >= 0 ? t : wd); ctx.events.emit('enemyShot', { actor: a, pos: from.clone(), dir: dir.clone() }); ctx.vfx?.muzzle?.(from, dir, 'carabine'); ctx.vfx?.tracer?.(from, o1, kind); if (t >= 0) p.damage?.(dmg, from.clone()); else if (w) ctx.vfx?.impact?.(w.point, w.normal, w.surface, { power: .6, dir, mover: w.mover }); return t >= 0; }
export function spread(dir, deg) { const r = Math.sqrt(Math.random()) * Math.tan(deg * Math.PI / 180), an = Math.random() * 6.2832; a2.set(-dir.z, 0, dir.x).normalize(); a3.crossVectors(a2, dir); return dir.addScaledVector(a2, Math.cos(an) * r).addScaledVector(a3, Math.sin(an) * r).normalize(); }
/** Cadence de rafale partagée. Renvoie true si un coup part maintenant. */
export function trigger(a, sq, dt, can, o) { a.fireT -= dt; if (a.burst > 0) { if (a.fireT <= 0) { a.fireT = 1 / o.rate; a.burst--; if (!a.burst) { sq.firing = Math.max(0, sq.firing - 1); a.token = false; a.bursts++; a.fireT = lerp(o.pause * 1.5, o.pause * .75, sq.d) * (.75 + Math.random() * .6); } return true; } } else if (can && a.fireT <= 0) { if (sq.firing < sq.tokens()) { sq.firing++; a.token = true; a.burst = o.n + (Math.random() * 3 | 0); a.fireT = 0; } else a.fireT = .15 + Math.random() * .25; } return false; }
export const release = (a, sq) => { if (a.token) { a.token = false; sq.firing = Math.max(0, sq.firing - 1); } a.burst = 0; };
const SPD = { patrol: 1.35, suspect: 2.1, combat: 3.9 };
export function thinkGuard(a, sq, dt, ctx) {
  const s = a.st, ph = ctx.physics, p = ctx.player; a.stateT += dt; const head = a.headPos; perceive(a, sq, dt, head, a.yaw + a.body.anim.lookYaw, a.state === 'combat' ? 1.75 : 1.02, lerp(30, 58, sq.d) * (a.state === 'combat' ? 1.5 : 1));
  let goal = null, face = null, speed = 0; s.aim = false; s.crouch = false; a.body.anim.look = null;
  if (a.state === 'patrol') { const R = a.route; if (R.length > 1) { const g = R[a.ri]; if (a.waitT > 0) { a.waitT -= dt; a.idleLook(dt); } else if (Math.hypot(g.x - a.pos.x, g.z - a.pos.z) < .45) { a.ri = (a.ri + 1) % R.length; a.waitT = 1.6 + Math.random() * 3; } else { goal = g; speed = SPD.patrol; } } else { const g = R[0]; if (Math.hypot(g.x - a.pos.x, g.z - a.pos.z) > .6) { goal = g; speed = SPD.patrol; } else { face = a.homeYaw; a.idleLook(dt); } } }
  else if (a.state === 'suspect') { a1.subVectors(a.lastSeen, a.pos); const d = Math.hypot(a1.x, a1.z); face = Math.atan2(-a1.x, -a1.z); s.aim = a.aware > .55; if (a.stateT > 1.1 && d > 3 && a.stateT < 7 && a.inLeash(a.lastSeen, 11)) { goal = a.lastSeen; speed = SPD.suspect; } else if (a.stateT > 2.4) face += Math.sin(a.stateT * 1.1) * .9; if (a.aware < .12 || a.stateT > 11) { a.state = 'patrol'; a.stateT = 0; } }
  else { // combat
    if (a.cover === undefined) a.pickCover(ctx, sq); a1.subVectors(a.lastSeen, a.pos); face = Math.atan2(-a1.x, -a1.z); const inC = a.cover && Math.hypot(a.cover.x - a.pos.x, a.cover.z - a.pos.z) < .5; s.aim = true;
    if (a.cover && !inC) { goal = a.cover; speed = SPD.combat; if (a.stateT > 6) a.cover = null; } else if (!a.cover) { a.strT = (a.strT ?? 0) - dt; if (a.strT <= 0) { a.strT = 1.2 + Math.random() * 1.8; const an = face + (Math.random() < .5 ? 1.4 : -1.4), r = 1.5 + Math.random() * 2; a.strG.set(a.pos.x - Math.sin(an) * r, a.pos.y, a.pos.z - Math.cos(an) * r); if (Math.random() < .3 || !a.inLeash(a.strG, 9)) a.strG.copy(a.pos); } if (Math.hypot(a.strG.x - a.pos.x, a.strG.z - a.pos.z) > .4) { goal = a.strG; speed = 2.0; } }
    const hide = inC && !a.token && a.fireT > .45; s.crouch = hide || (inC && a.stateT % 9 < 1); if (hide) s.aim = a.fireT < .9;
    // visée : la direction traque le joueur avec retard ; la première rafale est toujours large
    if (sq.playerOk) { sq.target(a1); if (!a.sees) a1.set(a.lastSeen.x, a.lastSeen.y + 1.1, a.lastSeen.z); a1.sub(a.headPos).normalize(); a.aimD.lerp(a1, 1 - Math.exp(-lerp(4.5, 9, sq.d) * dt)).normalize(); }
    const an = a.body.anim, ready = an.aim > .82 && !s.crouch, off = Math.abs(wrap(face - a.yaw)) < .5; if (trigger(a, sq, dt, a.sees && ready && off && sq.playerOk && ctx.clock.running !== false, { rate: 8.5, n: 3, pause: 1.25 })) { const sp = p.speed ?? 0, dg = lerp(4.4, 2.1, sq.d) + (sp > 6 ? 1.3 : 0) + (p.state === 'air' || sp > 9 ? .8 : 0) + (a.bursts < 1 ? 2.2 : 0) + (goal ? .8 : 0); const d = spread(a.shotD.copy(a.aimD), dg); an.fire(); a.muzzle(a.mz); enemyShot(ctx, a, a.mz, d, Math.round(lerp(5, 9, sq.d)), 'garde', 90, a.headPos); }
    if (!sq.playerOk || a.unseen > lerp(5, 9, sq.d)) { release(a, sq); a.state = 'suspect'; a.stateT = .9; a.aware = .7; a.cover = undefined; }
    s.pitch = Math.asin(clamp(a.aimD.y, -.9, .9)); a.body.anim.aimDir = a.aimD;
  }
  if (a.state !== 'combat') { a.body.anim.aimDir = null; s.pitch = damp(s.pitch, 0, 4, dt); if (a.token) release(a, sq); if (a.state === 'suspect' && s.aim) { a1.copy(a.lastSeen).sub(a.pos); s.pitch = clamp(Math.atan2(a1.y, Math.hypot(a1.x, a1.z)), -.6, .6); } }
  a.move(dt, goal, speed, face, ph, sq);
}
