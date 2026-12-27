// Finale du chapitre 5 : la cible retire son masque. Dessous, pas de visage : une visière lisse où tu te vois arriver, l'arme à la main.
import * as THREE from 'three';
import { B, REST } from './rig.js'; import { clamp } from './anim.js'; import { Body } from './body.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), q0 = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export class Finale {
  t = 0; state = 'attente'; frame = 0;
  constructor(ctx, assets, fabric) {
    this.ctx = ctx; this.rt = new THREE.WebGLRenderTarget(384, 512, { type: THREE.HalfFloatType, samples: 4 }); this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, .75, .1, 20);
    this.key = new THREE.DirectionalLight(0xffe6cc, 3); this.key.position.set(1.4, 2.2, 1.2); this.rim = new THREE.DirectionalLight(0x9fd8e6, 4); this.rim.position.set(-1.5, 1.6, -2.4); this.scene.add(this.key, this.rim, new THREE.HemisphereLight(0xa9c0cc, 0x3a3632, 2.6));
    this.double = new Body(assets.target, { fabric, coat: true, weapon: false, calm: true, emit: 1.3 }); this.scene.add(this.double.root); this.double.mesh.castShadow = this.double.mesh.receiveShadow = false;
    // visière : portion avant d'un ellipsoïde qui ferme l'ombre de la capuche
    const g = new THREE.SphereGeometry(1, 64, 48, Math.PI * 1.5 - 1.75, 3.5, .30, 2.45).scale(.0878, .1222, .0962), m = new THREE.MeshStandardMaterial({ color: 0x8d959b, metalness: 1, roughness: .035, envMapIntensity: .85 }); this.u = { uMe: { value: this.rt.texture }, uOn: { value: 0 }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uTo: { value: new THREE.Vector3(0, 0, 1) } };
    ctx.acteurs3d = { assets, fabric, visiere: () => this.copie(g, m) }; // les scènes (src/game/scenes) réutilisent les mêmes corps et la même visière
    g.computeBoundingSphere(); m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMe; uniform float uOn; uniform vec3 uTo;').replace('#include <opaque_fragment>', `{ vec3 r = reflect(-normalize(vViewPosition), normal); vec3 T = normalize((viewMatrix * vec4(uTo, 0.)).xyz), U0 = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), RR = normalize(cross(U0, T)), UU = cross(T, RR); vec2 p = vec2(dot(r, RR), dot(r, UU)); float z = dot(r, T); vec2 uv = vec2(.5 - p.x * .44 / (1. + max(z, 0.) * .35), .5 + p.y * .31 / (1. + max(z, 0.) * .35)); vec2 k = smoothstep(vec2(0.), vec2(.04), uv) * smoothstep(vec2(0.), vec2(.04), 1. - uv); vec4 me = texture2D(uMe, uv) * k.x * k.y * smoothstep(-.05, .3, z) * uOn; float fr = .82 + .18 * pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.); outgoingLight = mix(outgoingLight * mix(1., .55, uOn), me.rgb * fr / max(me.a, .001), saturate(me.a)); }\n#include <opaque_fragment>`); };
    this.visor = new THREE.Mesh(g, m); this.visor.visible = false; this.visor.matrixAutoUpdate = false; this.off = new THREE.Vector3(0, 1.672 - REST[B.head * 3 + 1], -.020);
  }
  /** Visière-miroir pour un pantin de cinématique ; le dernier reflet reste dedans. */
  copie(g, m) { const v3 = new THREE.Mesh(g, m); v3.matrixAutoUpdate = false; v3.userData.place = (an, cam, pos) => { v.copy(this.off).applyQuaternion(an.q[B.head]).add(an.p[B.head]); v3.matrix.compose(v, an.q[B.head], w.set(1, 1, 1)); v3.matrixWorldNeedsUpdate = true; this.u.uTo.value.copy(cam).sub(pos).setY(0).normalize(); this.u.uOn.value = this.vu ? 1 : 0; }; return v3; }
  attach(target) { this.target = target; target.body.root.add(this.visor); this.t = 0; this.state = 'attente'; const an = target.body.anim; an.maskFree = false; an.curl = null; an.pose = (sd, p, f, n, pole) => this.pose(sd, p, f, n, pole); }
  detach() { if (this.target) { const an = this.target.body.anim; an.pose = null; an.maskFree = false; an.curl = null; } this.visor.removeFromParent(); this.visor.visible = false; this.target = null; this.state = 'attente'; this.t = 0; }
  /** Main droite : sort du dos, saisit le menton du masque, tire vers l'avant, redescend. Les poses sont dans le repère du buste. */
  pose(sd, p, f, n, pole) {
    const t = this.t; if (t <= 0) return; const L = sd === 'L', out = sm(0, .7, t);
    if (L) { v.set(-.26, -.34, .03); p.lerp(v, out); f.lerp(w.set(-.1, -1, -.2), out); n.lerp(w.set(1, 0, 0), out); pole.lerp(w.set(-.3, -.2, 1), out); return; }
    const up = sm(.35, 1.45, t), pull = sm(1.95, 2.75, t), dn = sm(2.75, 4.3, t); v.set(.27, -.30, -.05); p.lerp(v, out); // masque ~ (0,.40,-.11) dans le repère du buste
    v.set(.085, .245, -.215 - pull * .15); p.lerp(v, up); f.lerp(w.set(-.52, .80, .22), up); n.lerp(w.set(-.55, -.10, .84), up); pole.lerp(w.set(1, -.85, .1), up);
    v.set(.27, -.27, -.17); p.lerp(v, dn); f.lerp(w.set(-.15, -.92, -.42), dn); n.lerp(w.set(-.95, .1, -.1), dn); pole.lerp(w.set(.5, -.4, 1), dn);
  }
  update(dt, near) { // near : distance horizontale joueur-cible, ou Infinity
    const T = this.target; if (!T) return; const an = T.body.anim, ctx = this.ctx, P = an.p, Q = an.q; if (!T.alive) { this.visor.visible = this.t > 2; this.place(an); return; }
    if (this.state === 'attente' && near < 8.5) { this.state = 'regard'; ctx.events.emit('finaleApproach', { actor: T }); } if (this.state === 'regard' && near < 4.6) { this.state = 'masque'; ctx.events.emit('finaleUnmask', { actor: T, seconds: 4.3 }); } if (this.state === 'masque' || this.state === 'nu') { const t0 = this.t; this.t += dt; if (t0 <= 2.1 && this.t > 2.1) { ctx.post?.pulse?.('hush', 1, 2600); ctx.post?.impactFrame?.({ strength: .62, point: T.headPos, style: 'ink', subject: T.object3D }); } } if (this.state === 'masque' && this.t > 4.3) { this.state = 'nu'; ctx.events.emit('finaleMirror', { actor: T }); }
    an.curl ??= { R: .5, L: .4 }; const gr = sm(1.3, 1.8, this.t); an.curl.R = .45 + gr * .35; this.uncalm = this.t > 0;
    if (this.t > 1.85) { if (!an.maskFree) { an.maskFree = true; this.rp = P[B.mask].clone().sub(P[B.handR]).applyQuaternion(q.copy(Q[B.handR]).invert()); this.rq = q.clone().multiply(Q[B.mask]); } P[B.mask].copy(this.rp).applyQuaternion(Q[B.handR]).add(P[B.handR]); Q[B.mask].copy(Q[B.handR]).multiply(this.rq); this.visor.visible = true; } else { an.maskFree = false; this.visor.visible = false; }
    this.place(an); this.u.uOn.value = sm(2.2, 3.6, this.t);
    if (this.t > 1.9 && ctx.renderer && this.frame++ % 2 === 0) this.reflect(dt * 2);
  }
  place(an) { v.copy(this.off).applyQuaternion(an.q[B.head]).add(an.p[B.head]); this.visor.matrix.compose(v, an.q[B.head], w.set(1, 1, 1)); this.visor.matrixWorldNeedsUpdate = true; const c = this.ctx.camera?.position; if (c && this.target) { this.u.uTo.value.copy(c).sub(this.target.pos).setY(0).normalize(); } }
  reflect(dt) { this.vu = true; const r = this.ctx.renderer, D = this.double, pl = this.ctx.player; const s = this.S ??= { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0, ground: true, calm: false }; const sp = pl?.vel ? Math.hypot(pl.vel.x, pl.vel.z) : 0; s.vz = -Math.min(sp, 3); s.z += s.vz * dt; s.pitch = clamp(pl?.pitch ?? 0, -.35, .35); if (sp < .3) s.vz = 0; D.anim.update(Math.min(dt, .05), s, FLAT); D.flush(); D.root.position.set(0, 0, 0); this.cam.position.set(0, 1.62, -2.5); this.cam.lookAt(0, 1.36, 0); this.scene.environment = this.ctx.scene?.environment ?? null; this.scene.environmentIntensity = .5;
    const o = r.getRenderTarget(), ac = r.autoClear, sh = r.shadowMap.autoUpdate, xr = r.getClearAlpha(); r.getClearColor(col); r.shadowMap.autoUpdate = false; r.autoClear = true; r.setClearColor(0, 0); r.setRenderTarget(this.rt); r.render(this.scene, this.cam); r.setRenderTarget(o); r.setClearColor(col, xr); r.autoClear = ac; r.shadowMap.autoUpdate = sh; }
  dispose() { this.rt.dispose(); this.double.dispose(); this.visor.geometry.dispose(); this.visor.material.dispose(); }
}
const col = new THREE.Color(), FLAT = () => 0;
