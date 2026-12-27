// Interpolation d'un joueur distant : on l'affiche ~0,12 s dans le passé, un peu plus si ses messages arrivent irrégulièrement.
const N = 24, mk = () => ({ t: -1, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, flags: 0, weapon: 0, health: 100, veh: null });
export class Interp {
  constructor() { this.b = Array.from({ length: N }, mk); this.n = 0; this.delay = 0.12; this.late = 0.05; }
  /** s : état reçu ; now : chrono actuel. Rend false si l'état est ancien ou incohérent (déjà reçu, venu du futur). */
  push(s, now) {
    const l = this.n ? this.b[(this.n - 1) % N] : null; if ((l && s.t <= l.t) || s.t > now + 1) return false;
    Object.assign(this.b[this.n++ % N], s); const age = Math.max(0, now - s.t); this.late = Math.max(age, this.late * 0.98); return true;
  }
  at(now, o) {
    if (!this.n) return false;
    this.delay += (Math.max(0.1, Math.min(0.5, this.late + 0.07)) - this.delay) * 0.02; const t = now - this.delay, first = Math.max(0, this.n - N);
    let i = this.n - 1; while (i > first && this.b[i % N].t > t) i--;
    const a = this.b[i % N], c = i + 1 < this.n ? this.b[(i + 1) % N] : null, p = c ? a : this.b[Math.max(first, i - 1) % N], r = c ?? a, dt = Math.max(0.001, r.t - p.t), far = Math.hypot(r.x - p.x, r.y - p.y, r.z - p.z) > 6; // retour au point d'insertion : pas de glissade
    const v = far || r === p ? 0 : 1 / dt; o.vx = (r.x - p.x) * v; o.vy = (r.y - p.y) * v; o.vz = (r.z - p.z) * v;
    const e = c && far ? 0 : Math.max(0, Math.min(c ? c.t - a.t : 0.25, t - a.t)); // au plus 0,25 s d'extrapolation
    o.x = a.x + o.vx * e; o.y = a.y + (c ? o.vy : 0) * e; o.z = a.z + o.vz * e;
    let d = c ? c.yaw - a.yaw : 0; d = Math.atan2(Math.sin(d), Math.cos(d)); const k = c ? Math.max(0, Math.min(1, (t - a.t) / dt)) : 0;
    o.yaw = a.yaw + d * k; o.pitch = a.pitch + (c ? c.pitch - a.pitch : 0) * k; o.flags = a.flags; o.weapon = a.weapon; o.health = a.health; o.veh = a.veh ?? null; o.t = t; return true;
  }
}
