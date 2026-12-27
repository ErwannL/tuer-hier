// Plateau des scènes : pantins (les corps du jeu, menés à la main) et accessoires. Rien ici ne touche à la partie en cours.
import * as THREE from 'three'; import { ERAS } from '../../world/layout.js';
import { Body } from '../../actors/body.js'; import { Animator, surCuisse } from '../../actors/anim.js'; import { B } from '../../actors/rig.js'; import { ICE } from '../../actors/materials.js';
import { Kit } from '../../level/builder.js'; import { vannes } from '../../level/props/objets.js'; import { DECORS } from './decors.js'; import { LUEURS } from './plateaux.js';
const V3 = THREE.Vector3, DOWN = new V3(0, -1, 0), a = new V3(), hit = { point: new V3(), normal: new V3(), distance: 0 }, wrap = x => Math.atan2(Math.sin(x), Math.cos(x)), sm = (p, q, x) => { const t = Math.max(0, Math.min(1, (x - p) / (q - p))); return t * t * (3 - 2 * t); };

/** Gestes : pose des deux mains dans le repère du buste (x droite, y haut, -z devant). Ce sont ceux du joueur et ceux de la cible, au mot près. */
const g3 = (v, x, y, z, k) => { v.x += (x - v.x) * k; v.y += (y - v.y) * k; v.z += (z - v.z) * k; };
export const GESTES = {
  /** Le pouce droit frotte la paume gauche. */
  paume(sd, p, f, n, pole, k, t) { const r = Math.sin(t * 5.2) * .022; if (sd === 'L') { g3(p, -.05, -.17, -.27, k); g3(f, .75, .12, -.6, k); g3(n, 0, 1, .15, k); g3(pole, -.8, -.7, .2, k); } else { g3(p, .06 + r, -.10, -.27 + r * .4, k); g3(f, -.8, -.25, -.45, k); g3(n, 0, -1, -.1, k); g3(pole, .9, -.6, .2, k); } },
  /** Regarde sa main gauche ouverte. */
  main(sd, p, f, n, pole, k) { if (sd === 'L') { g3(p, -.08, .02, -.34, k); g3(f, .35, .9, -.2, k); g3(n, .1, .15, 1, k); g3(pole, -.7, -.9, .1, k); } else { g3(p, .24, -.33, -.03, k); g3(f, .1, -1, -.2, k); g3(n, -1, 0, 0, k); } },
  /** Lève la main droite, sans insister. */
  salut(sd, p, f, n, pole, k, t) { if (sd === 'L') { g3(p, -.25, -.33, .02, k); g3(f, -.1, -1, -.2, k); g3(n, 1, 0, 0, k); return; } g3(p, .27 + Math.sin(t * 3.4) * .02 * k, .20, -.20, k); g3(f, .08 + Math.sin(t * 3.4) * .10 * k, 1, -.05, k); g3(n, -.1, .05, -1, k); g3(pole, .8, -1, .1, k); },
  /** Assis, mains sur les cuisses. */
  assis(sd, p, f, n, pole, k) { const g = sd === 'R' ? 1 : -1; g3(p, .15 * g, -.36, -.27, k); g3(f, -.12 * g, -.35, -.93, k); g3(n, 0, -1, .2, k); g3(pole, .9 * g, -.4, .6, k); },
  /** Un masque dans les deux mains, ou un sac qu'on serre. */
  tenir(sd, p, f, n, pole, k) { const g = sd === 'R' ? 1 : -1; g3(p, .11 * g, -.08, -.30, k); g3(f, -.35 * g, .55, -.75, k); g3(n, -.9 * g, .2, .2, k); g3(pole, .9 * g, -.8, .2, k); },
  repos(sd, p, f, n, pole, k) { const g = sd === 'R' ? 1 : -1; g3(p, .25 * g, -.34, .02, k); g3(f, .06 * g, -1, -.2, k); g3(n, -g, 0, 0, k); },
};

export class Pantin {
  constructor(ctx, kind) {
    const { assets, fabric } = ctx.acteurs3d, spec = kind === 'trace', cible = kind === 'cible'; this.ctx = ctx; this.kind = kind;
    this.body = new Body(cible ? assets.target : kind === 'garde' ? assets.guard : assets.agent, { fabric, spectral: spec, color: ICE, coat: cible, weapon: !cible, calm: cible, emit: cible ? 1.3 : 3 });
    this.pos = new V3(); this.st = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0, ground: true }; this.look = new V3(); this.head = new V3(); this.time = 0; this.G = (x, z, y) => this.sol(x, z, y);
    const an = this.body.anim; an.pose = (sd, p, f, n, pole) => { if (this.gk > .01 && this.geste) GESTES[this.geste](sd, p, f, n, pole, this.gk, this.time); if (this.geste === 'assis' || this.posture === 'assis' && !this.geste) surCuisse(an, sd, p, f, n, this.geste ? this.gk : 1, this.kind === 'cible' ? .100 : .094); };
    an.onStep = (f, v) => { if (v > .6 && this.body.root.visible) ctx.events.emit('footstep', { pos: a.set(f.x, f.y, f.z).clone(), surface: this.surf ?? 'concrete', speed: Math.max(v, 1.6), by: this }); };
    an.fk = () => { if (this.bas > .01) this.#plie(an); Animator.prototype.fk.call(an); };
    if (this.body.echo) this.body.echo.mesh.visible = false;
  }
  sol(x, z, y) { const h = this.ctx.physics.raycast(a.set(x, y + .4, z), DOWN, 7, hit); return h ? h.point.y : null; }
  /** Bassin posé bas : assis (pieds devant) ou un genou à terre. */
  #plie(an) { const k = this.bas, P = an.p[0], s = Math.sin(this.st.yaw), c = Math.cos(this.st.yaw), sit = this.posture === 'assis', h = sit ? .60 : .50; P.y += (h - P.y) * k;
    for (const sd of ['L', 'R']) { const f = an.feet[sd], g = sd === 'R' ? 1 : -1, av = sit ? .44 : g > 0 ? -.36 : .30, sx = sit ? .13 : .11; f.x = this.st.x + c * sx * g - s * av * k; f.z = this.st.z - s * sx * g - c * av * k; f.y = this.st.y; f.yaw = this.st.yaw - g * .1; f.pitch = !sit && g > 0 ? -1.0 * k : 0; f.plant = true; f.hop = false; } }
  /** o : { x, z, y?, yaw, vers:[x,z], v, geste, haut (plancher au-dessus du sol), regard:Vector3|Pantin, posture:'assis'|'genou', arme, visee, nu, fondu, corps } */
  joue(o) {
    const b = this.body, an = b.anim; this.o = o; this.time = o.dt0 ?? 0; this.t = 0; b.root.visible = true; if (b.rag) { b.rag = null; an.reset(); }
    this.pos.set(o.x, o.y ?? 20, o.z); if (o.y !== undefined) this.pos.y = this.sol(o.x, o.z, o.y) ?? o.y; this.st.yaw = o.yaw ?? 0; this.st.pitch = 0; this.posture = o.posture; this.bas = o.posture ? 1 : 0; this.geste = o.geste ?? (o.posture === 'assis' ? 'assis' : null); this.gk = this.geste ? 1 : 0; if (o.gesteA) this.gk = 0;
    an.reset(); an.calm = an.calmMode && !o.vers && !this.geste ? 1 : 0; an.maskFree = false; an.lookYaw = an.lookPitch = 0; for (const k of ['aim', 'crouch', 'recoil', 'recV', 'landK', 'air']) an[k] = 0; if (an.coat) { an.cx = undefined; for (const c of an.coat) c.on = false; }
    an.hide.fill(0); if (b.mesh && !this.spec) { if (this.kind === 'cible') an.hide[B.weapon] = 1; else an.hide[B.mask] = 1; } if (o.arme === false || this.kind === 'cible') { an.weapon = false; an.hide[B.weapon] = 1; } else { an.weapon = this.kind !== 'cible'; an.aim = o.visee ? 1 : 0; }
    if (o.nu) { an.hide[B.mask] = 1; this.visiere ??= this.ctx.acteurs3d.visiere?.(); if (this.visiere) { b.root.add(this.visiere); this.visiere.visible = true; } } else if (this.visiere) this.visiere.visible = false;
    if (b.u.uDissolve) { b.u.uDissolve.value = 0; b.u.uAlpha.value = o.alpha ?? 1; }
    for (let i = 0; i < 26; i++) this.update(1 / 60, true); this.t = 0; if (o.corps) b.die(new V3(), { dir: new V3(...o.corps), part: 'body', power: 1.1, by: 'scene' }, b.root.position); if (o.corps) for (let i = 0; i < 200; i++) b.rag.update(1 / 60, this.G, null), this.pos.y; b.flush();
  }
  update(dt, prep) {
    const o = this.o, S = this.st, b = this.body, an = b.anim; if (!o || dt <= 0) return; this.time += dt; if (!prep) this.t += dt;
    if (b.rag) { b.root.position.copy(this.pos); if (!b.rag.sleep) { b.rag.update(dt, this.G, null); b.flush(); } return; }
    let vx = 0, vz = 0; if (o.vers && !prep && this.t >= (o.part ?? 0)) { const dx = o.vers[0] - this.pos.x, dz = o.vers[1] - this.pos.z, d = Math.hypot(dx, dz), v = Math.min(o.v ?? 1.3, d * 2.4) * (o.part > 0 ? .15 + .85 * sm(o.part, o.part + .8, this.t) : 1); if (d > .03) { vx = dx / d * v; vz = dz / d * v; const y = Math.atan2(-dx, -dz); if (d > .3) S.yaw += wrap(y - S.yaw) * (1 - Math.exp(-(o.part > 0 ? 1 + 5 * sm(o.part, o.part + .6, this.t) : 7) * dt)); } else if (o.yaw2 !== undefined) S.yaw += wrap(o.yaw2 - S.yaw) * (1 - Math.exp(-4 * dt)); } else if (o.vers && prep) { S.yaw = Math.atan2(-(o.vers[0] - o.x), -(o.vers[1] - o.z)); if (!(o.part > 0)) { vx = -Math.sin(S.yaw) * (o.v ?? 1.3); vz = -Math.cos(S.yaw) * (o.v ?? 1.3); } }
    if (o.tourne && this.t > o.tourne[0]) S.yaw += wrap(o.tourne[1] - S.yaw) * (1 - Math.exp(-(o.tourne[2] ?? 3.5) * sm(o.tourne[0] - .05, o.tourne[0] + .7, this.t) * dt));
    if (!prep) { this.pos.x += vx * dt; this.pos.z += vz * dt; } const h = this.sol(this.pos.x, this.pos.z, this.pos.y + .5); if (h !== null) { const e = (h + (o.haut ?? 0) - this.pos.y) * (prep ? 1 : 1 - Math.exp(-14 * dt)); this.pos.y += prep ? e : Math.max(-1.5 * dt, Math.min(1.5 * dt, e)); }
    S.x = this.pos.x; S.y = this.pos.y; S.z = this.pos.z; S.vx = vx; S.vz = vz; S.calm = an.calmMode && !vx && !vz && !this.geste; S.aim = !!o.visee; S.sprint = (o.v ?? 0) > 5; S.crouch = !!o.accroupi;
    if (o.gesteA !== undefined) this.gk = sm(o.gesteA, o.gesteA + .7, this.t) * (o.gesteB ? 1 - sm(o.gesteB, o.gesteB + .6, this.t) : 1);
    if (o.genouA !== undefined) { this.posture = 'genou'; this.bas = sm(o.genouA, o.genouA + 1.1, this.t); }
    const R = o.regard && (o.regardA === undefined || this.t > o.regardA) ? o.regard : null; if (R) { this.look.copy(R.isVector3 ? R : R.head).sub(this.head); an.look = this.look; } else an.look = null;
    if (o.boite && (vx || vz)) boite(an, o.boite, dt);
    b.root.position.copy(this.pos); an.update(dt, S, this.G); b.flush(); this.head.copy(an.p[B.head]).add(this.pos); this.head.y += .06;
    if (this.visiere?.visible) this.visiere.userData.place(an, this.ctx.camera.position, this.pos);
    const u = b.u; u.uTime.value = this.time; if (o.fondu && u.uDissolve) u.uDissolve.value = sm(o.fondu[0], o.fondu[1], this.t); if (u.uDissolve) b.root.visible = u.uDissolve.value < .99;
    if (b.echo) { b.echo.mesh.visible = !prep && !!o.echo; b.echo.update(dt, b.skel.boneMatrices, b.root.position, vx * vx + vz * vz > 6); }
  }
  dispose() { this.visiere?.removeFromParent(); this.body.dispose(); }
}
/** Le genou du côté `cote` (1 droite, -1 gauche) cède à chaque appui. */
export function boite(an, cote, dt) { const ph = cote < 0 ? an.phase : (an.phase + .5) % 1; if (ph < .5) an.rv[cote > 0 ? 'kR' : 'kL'] += 34 * dt; }

/** Accessoires, dessinés dans le repère [x, y, z, ry]. */
const OBJ = {
  ...DECORS,
  vannes: k => vannes(k, { fuite: true }),
};
const UP = new V3(0, 1, 0);
const VAPEUR_V = 'varying vec2 vU; uniform float uTime; void main(){ vU = uv; vec3 o = (modelMatrix * vec4(0., 0., 0., 1.)).xyz, d = normalize(vec3(cameraPosition.x - o.x, 0., cameraPosition.z - o.z)), r = vec3(d.z, 0., -d.x); float t = uTime * .7 + o.x * 9., w = uv.y; vec3 p = o + r * (position.x * (.45 + .75 * w) + sin(t + w * 5.) * .010 * w + sin(t * 1.7 + w * 9.) * .005 * w) + vec3(0., position.y, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }';
const VAPEUR_F = `varying vec2 vU; uniform float uTime; uniform vec3 uCol;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
void main(){ vec2 p = vec2(vU.x * 3.4, vU.y * 3.2 - uTime * .42); p.x += (n(p * .9 + 7.) - .5) * 1.5; float a = n(p) * .6 + n(p * 2.3 + 3.) * .4, x = abs(vU.x - .5) * 2.; a = smoothstep(.44, .82, a) * (1. - smoothstep(.45, 1., x)) * smoothstep(0., .10, vU.y) * pow(1. - vU.y, 1.3); gl_FragColor = vec4(uCol, a * .42);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export class Plateau {
  constructor(ctx) { this.ctx = ctx; this.group = new THREE.Group(); this.group.name = 'scene'; this.cast = new Map(); this.props = new Map(); this.live = new Set(); this.res = { agent: [], cible: [], garde: [], trace: [] }; this.lampes = []; }
  open() { this.ctx.scene.add(this.group); this.ctx.actors.group.visible = false; }
  /** Pantin nommé : le même d'un plan à l'autre. */
  joue(kind, id, o) { const key = kind + id; let p = this.cast.get(key); if (!p) { p = this.res[kind].pop() ?? new Pantin(this.ctx, kind); this.cast.set(key, p); this.group.add(p.body.root); if (p.body.echo) this.group.add(p.body.echo.mesh); } this.live.add(p); p.joue(o); return p; }
  objet(name, x, y, z, ry = 0, sur = true) {
    const key = [name, x, y, z, ry].join(); let g = this.props.get(key); if (!g) { const h = sur ? this.ctx.physics.raycast(a.set(x, y + 1, z), DOWN, 6, hit)?.point.y ?? y : y, k = new Kit({ era: this.ctx.era, decay: 0, seed: 3, H: () => h }); k.at(x, h, z, ry, q => q.inside(OBJ[name])); g = new THREE.Group(); for (const b of k.buckets.values()) { const m = new THREE.Mesh(b.geometry(), this.ctx.level.materials[b.mat]); m.castShadow = !/glass|lamp|led|decal/.test(b.mat); m.receiveShadow = true; m.renderOrder = b.mat === 'decal' ? 1 : b.mat === 'glass' ? 3 : 0; g.add(m); } if (/^cafe/.test(name)) g.add(this.#vapeur(x, h, z)); this.props.set(key, g); this.group.add(g); g.userData.y = h;
      const l = LUEURS[name]; if (l) g.userData.lueur = { p: new V3(l[0], l[1], l[2]).applyAxisAngle(UP, ry).add(a.set(x, h, z)).clone(), c: l[3], f: l[4], r: l[5], d: l[6] ?? 2 }; }
    g.visible = true; this.live.add(g); return g;
  }
  /** Fumet d'une tasse : un voile qui monte et se tord, tourné vers l'œil. */
  #vapeur(x, y, z) { const M = this.mVapeur ??= new THREE.ShaderMaterial({ uniforms: { uTime: this.ctx.level.materials.core.uniforms.uTime, uCol: { value: new THREE.Color() } }, transparent: true, depthWrite: false, fog: false, vertexShader: VAPEUR_V, fragmentShader: VAPEUR_F }); M.uniforms.uCol.value.setScalar({ night: .10, dusk: .34, noon: .85, winter: .6, morning: .5 }[ERAS[this.ctx.era]?.time] ?? .3); const m = new THREE.Mesh(this.gVapeur ??= new THREE.PlaneGeometry(.075, .19, 6, 14).translate(0, .095, 0), M); m.position.set(x, y + .068, z); m.renderOrder = 4; m.frustumCulled = false; m.userData.garde = true; return m; }
  /** Les lampes du plan empruntent des lumières à la réserve du lieu : leur nombre ne change pas, donc aucun programme à refaire. */
  #allume() { const L = this.ctx.level.lights; let i = L.length - 1; for (const g of this.live) { const u = g.userData?.lueur; if (!u || !g.visible || i < 1) continue; const l = L[i--]; if (l.userData.scene !== u) { const v = l.userData.lamp; if (v && !l.userData.scene) v.used = false; l.userData.scene = u; l.userData.lamp = { power: 0, flick: 0 }; if (!this.lampes.includes(l)) { this.lampes.push(l); l.userData.decay0 = l.decay; } } l.position.copy(u.p); l.color.setHex(u.c); l.distance = u.r; l.decay = u.d; l.intensity = u.f; l.userData.out = false; } for (const l of this.lampes) if (l.userData.scene && !this.#sert(l.userData.scene)) this.#rend(l); }
  #sert(u) { for (const g of this.live) if (g.userData?.lueur === u) return true; return false; }
  #rend(l) { l.userData.scene = null; l.userData.lamp = null; l.userData.out = false; l.intensity = 0; l.decay = l.userData.decay0 ?? l.decay; }
  /** Masque blanc seul, posé ou tenu : le corps de la cible, tout caché sauf le masque. */
  masque(x, y, z, rot) { return this.seul('cible', B.mask, x, y, z, rot); }
  arme(x, y, z, rot) { return this.seul('agent', B.weapon, x, y, z, rot); }
  seul(kind, bone, x, y, z, rot) { const p = this.joue(kind, 'os' + bone, { x: 0, z: 0, y: 60 }), an = p.body.anim; p.o = null; an.hide.fill(1); an.hide[bone] = 0; p.body.root.position.set(0, 0, 0); p.bone = bone; const h = this.ctx.physics.raycast(a.set(x, y + .6, z), DOWN, 5, hit)?.point.y ?? y; p.put = (X, Y, Z, r) => { an.p[bone].set(X, Y, Z); an.q[bone].setFromEuler(new THREE.Euler(...r, 'YXZ')); p.body.mesh.boundingSphere.center.set(X, Y, Z); p.body.flush(); }; p.sy = h; p.put(x, y, z, rot); return p; }
  /** Range ce que le plan courant ne montre pas. */
  coupe() { for (const p of this.cast.values()) if (!this.live.has(p)) { p.body.root.visible = false; p.o = null; if (p.body.echo) p.body.echo.mesh.visible = false; } for (const g of this.props.values()) if (!this.live.has(g)) g.visible = false; }
  update(dt) { this.#allume(); for (const p of this.live) if (p.update && p.o) p.update(dt); }
  close() {
    for (const l of this.lampes) if (l.userData.scene) this.#rend(l); this.lampes.length = 0;
    for (const p of this.cast.values()) { p.o = null; p.body.root.visible = false; p.body.mesh.boundingSphere.center.set(0, .9, 0); p.body.root.removeFromParent(); p.body.echo?.mesh.removeFromParent(); if (this.res[p.kind].length < 3) this.res[p.kind].push(p); else p.dispose(); }
    for (const g of this.props.values()) { for (const m of g.children) if (!m.userData.garde) m.geometry.dispose(); g.removeFromParent(); } this.cast.clear(); this.props.clear(); this.live.clear(); this.group.removeFromParent(); this.ctx.actors.group.visible = true;
  }
}
