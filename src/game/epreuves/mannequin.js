// Cible d'entraînement : silhouette d'acier sur pied. Touchée comme il faut, elle bascule ; sinon elle sonne et dit pourquoi. Ce n'est l'ennemie de personne.
import * as THREE from 'three';
import { FORMES, objet } from '../missions/objets.js'; import { bloc, tour, vis } from '../../level/props/fin.js'; import { C } from '../../level/parts.js';
const UP = new THREE.Vector3(0, 1, 0), SANG = [1, .30, .10], v = new THREE.Vector3(), TETE = 1.58, RT = .17;
FORMES.mannequin = k => {
  bloc(k, 'steel', 0, 0, 0, .74, .05, .56, .012, 2, { col: C.dark }); for (const x of [-.3, .3]) for (const z of [-.2, .2]) vis(k, x, .052, z, .016, { t: 'hex' });
  for (const x of [-.12, .12]) { bloc(k, 'steel', x, .04, .02, .05, .62, .05, .006, 1, { col: C.grey }); }
  bloc(k, 'paint', 0, .56, 0, .52, .78, .035, .012, 2, { col: [.78, .74, .66], div: [3, 4, 1] }); bloc(k, 'paint', 0, .98, 0, .66, .30, .034, .014, 2, { col: [.78, .74, .66] }); bloc(k, 'steel', 0, 1.32, 0, .12, .12, .03, .005, 1, { col: C.grey });
  for (const s of [0, Math.PI]) k.at(0, TETE, 0, s, () => tour(k, 'paint', [[RT, -.018], [RT, .018], [0, .018]], 28, { col: [.86, .28, .10] }), Math.PI / 2);
  for (const z of [.02, -.02]) for (const [r, e] of [[.17, .02], [.09, .02]]) { bloc(k, 'dark', 0, .99 + r - e / 2, z, 2 * r, e, .004, .001, 1, { col: [1, 1, 1] }); bloc(k, 'dark', 0, .99 - r - e / 2, z, 2 * r, e, .004, .001, 1, { col: [1, 1, 1] }); for (const q of [-1, 1]) bloc(k, 'dark', q * r, .99 - r, z, e, 2 * r, .004, .001, 1, { col: [1, 1, 1] }); }
};
FORMES.mannequinVif = k => { for (const z of [.024, -.024]) { k.light(0, .99, z, .07, .07, .012, SANG, { mat: 'led' }); k.light(0, 1.36, z, .5, .02, .012, SANG, { mat: 'led' }); k.light(0, .585, z, .5, .02, .012, SANG, { mat: 'led' }); } };
export class Mannequin {
  /** juge(info, moi) : rend un refus (texte) ou rien ; tombe(moi, info) : elle vient de basculer. */
  constructor(ctx, pos, yaw, juge, tombe) {
    Object.assign(this, { ctx, juge, tombe, kind: 'turret', relais: true, label: 'Cible', alive: true, height: 1.75, frozen: 0, yaw, hp: 60, maxHp: 60, state: 'patrol', bascule: 0, v: 0, choc: 0, chute: null }); this.pos = new THREE.Vector3(...pos); this.vel = new THREE.Vector3();
    const root = objet(ctx, 'mannequin'); this.vif = objet(ctx, 'mannequinVif', false); root.add(this.vif); root.rotation.order = 'YXZ'; this.body = { root, dispose: () => root.removeFromParent() }; this.pose(); ctx.actors.list.push(this);
  }
  get object3D() { return this.body.root; }
  pose() { const r = this.body.root; r.position.copy(this.pos); r.rotation.set(-this.bascule - Math.sin(this.choc * 40) * this.choc * .16, this.yaw, 0); }
  freeze(s) { this.frozen = Math.max(this.frozen, s); }
  hit(n, i) {
    if (!this.alive) return false; const non = this.juge(i, this); this.choc = .5; this.ctx.vfx.sparks?.(i.point ?? v.copy(this.pos).setY(this.pos.y + 1).clone(), UP, { n: 14, speed: 4, spread: 1, life: .35, size: .007 }); if (non) return false;
    this.hp -= n; if (this.hp <= 0) this.chute = i; return false; // elle ne tombe qu'à l'image suivante : pour les armes et le style, ce n'est pas un ennemi abattu
  }
  update(dt) {
    if (this.chute) { const i = this.chute; this.chute = null; this.alive = false; this.vif.visible = false; this.ctx.audio?.play?.('imp_metal', { pos: this.pos.clone(), vol: 1.4, rate: .7 }); this.tombe(this, i); }
    this.choc = Math.max(0, this.choc - dt); if (!this.alive && this.bascule < 1.5) { this.v += 9 * dt; this.bascule = Math.min(1.5, this.bascule + this.v * dt); if (this.bascule >= 1.5) this.ctx.audio?.play?.('imp_metal', { pos: this.pos.clone(), vol: .8, rate: .5 }); } this.pose();
  }
  raycast(o, d, max, out) {
    const x = o.x - this.pos.x, z = o.z - this.pos.z; { const y = o.y - this.pos.y - TETE, b = x * d.x + y * d.y + z * d.z, c = x * x + y * y + z * z - (RT + .02) ** 2, q = b * b - c; if (q >= 0) { const t = -b - Math.sqrt(q); if (t >= 0 && t < max) { out.part = 'head'; out.distance = t; out.point.copy(d).multiplyScalar(t).add(o); out.normal.set(x + d.x * t, y + d.y * t, z + d.z * t).normalize(); return true; } } }
    const r = .3, A = d.x * d.x + d.z * d.z, B = x * d.x + z * d.z, K = B * B - A * (x * x + z * z - r * r); if (K < 0 || A < 1e-6) return false; const t = (-B - Math.sqrt(K)) / A, y = o.y + d.y * t - this.pos.y; if (t < 0 || t > max || y < .05 || y > 1.4) return false;
    out.part = 'body'; out.distance = t; out.point.copy(d).multiplyScalar(t).add(o); out.normal.set(x + d.x * t, 0, z + d.z * t).normalize(); return true;
  }
}
