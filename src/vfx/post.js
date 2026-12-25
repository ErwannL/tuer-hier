// Chaîne d'images : scène -> occlusion -> particules -> arme -> volumétrie -> bloom -> passe principale -> SMAA -> affichage.
import * as THREE from 'three';
import { N8AOPass } from 'n8ao';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { FS_VERT, COPY, VOLUME, DOWN, UP, UBER, PRESENT } from './postshaders.js';

const QUALITY = {
  low:    { scale: .72, ao: null,                         bloom: 4, vol: 0,  taps: 1, smaa: false, mb: 0, sharp: 0 },
  medium: { scale: .85, ao: ['Performance', true, 1.6],   bloom: 5, vol: 8,  taps: 5, smaa: true,  mb: 0, sharp: .15 },
  high:   { scale: 1,   ao: ['Medium', true, 2],          bloom: 6, vol: 14, taps: 7, smaa: true,  mb: 0, sharp: .13 },
  ultra:  { scale: 1,   ao: ['Medium', false, 2.2],       bloom: 6, vol: 28, taps: 11, smaa: true, mb: .5, sharp: .12 },
};
/** Étalonnage : exposition, teinte (linéaire), saturation, contraste, relevé des noirs, gamma, gain, vignette, bloom, brume éclairée, rayons. */
const GRADES = {
  nuit:       { exp: 1.6, tint: [.97, 1.0, 1.04],  sat: .92, con: 1.04, lift: [.000, .003, .007], gam: [1.02, 1, .97],  gain: [.98, 1, 1.03],    vig: .55, bloom: .075, vol: .011, ray: .5 },
  crepuscule: { exp: 1.5, tint: [.88, 1.04, 1.18],  sat: .86, con: 1.08, lift: [.006, .002, .004], gam: [.97, 1, 1.03],  gain: [1.01, 1, .98],  vig: .45, bloom: .065, vol: .010, ray: 1 },
  zenith:     { exp: 1.28,  tint: [1.02, 1.0, .97],  sat: 1.06, con: 1.08, lift: [.002, .002, .003], gam: [1, 1, 1],      gain: [1.01, 1, .985],   vig: .32, bloom: .045, vol: .006, ray: .7 },
  neige:      { exp: 1.3,  tint: [.97, 1.0, 1.05],  sat: .92, con: 1.04,  lift: [.001, .003, .006], gam: [1, .99, .97],  gain: [1, 1, 1.015],     vig: .30, bloom: .070, vol: .007, ray: .8 },
  aube:       { exp: 1.32, tint: [.95, 1.0, 1.10],  sat: .96, con: 1.09,  lift: [.008, .006, .006], gam: [.98, 1, 1.01], gain: [1.01, 1, .98],    vig: .34, bloom: .075, vol: .007, ray: 1 },
};
const IMPACT_MS = 46; // une image d'animation « sur deux »

export function createPost(ctx) {
  const { renderer } = ctx, half = { type: THREE.HalfFloatType, depthBuffer: false };
  const rt = (o, name) => { const t = new THREE.WebGLRenderTarget(4, 4, o); t.texture.name = 'post.' + name; t.texture.generateMipmaps = false; return t; };
  const depthTex = () => { const d = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); d.format = THREE.DepthFormat; return d; };
  const rtScene = rt({ type: THREE.HalfFloatType }, 'scene'); rtScene.depthTexture = depthTex();
  const rtComp = rt({ type: THREE.HalfFloatType }, 'composition'); rtComp.depthTexture = depthTex();
  const rtLdr = rt({ depthBuffer: false }, 'ldr'), rtAA = rt({ depthBuffer: false }, 'smaa'), rtVol = rt(half, 'volume');
  const rtMask = rt({ depthBuffer: true }, 'silhouette');
  const downs = Array.from({ length: 6 }, (_, i) => rt(half, 'bas' + i)), ups = Array.from({ length: 5 }, (_, i) => rt(half, 'haut' + i));

  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false; const qCam = new THREE.Camera(), qScene = new THREE.Scene(); qScene.add(quad); qScene.matrixWorldAutoUpdate = false;
  const mat = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
  const u = v => ({ value: v }), V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), V4 = () => new THREE.Vector4();
  const mCopy = mat(COPY, { tA: u(null) }), mDown0 = mat(DOWN, { tA: u(null), uPx: u(V2()) }, { FIRST: 1 }), mDown = mat(DOWN, { tA: u(null), uPx: u(V2()) }), mUp = mat(UP, { tA: u(null), tB: u(null), uPx: u(V2()), uMix: u(.6) });
  const invVP = new THREE.Matrix4(), VP = new THREE.Matrix4(), prevVP = new THREE.Matrix4(), prevPos = V3(1e9), tmp = V3(), tmp2 = V3();
  const mVol = mat(VOLUME, { tDepth: u(null), tShadow: u(null), uInvVP: u(invVP), uShadowM: u(new THREE.Matrix4()), uCam: u(V3()), uSunDir: u(V3(0, 1, 0)), uSunCol: u(V3()), uSunUv: u(V4()), uVol: u(V2()), uSeed: u(0), uBaseY: u(20) }, { STEPS: 14 });
  const U = { tScene: u(rtComp.texture), tDepth: u(rtScene.depthTexture), tVmDepth: u(rtComp.depthTexture), tBloom: u(null), tVol: u(rtVol.texture), uRes: u(V2()), uAsp: u(1), uT: u(0), uExp: u(1), uInvVP: u(invVP), uPrevVP: u(prevVP), uMB: u(0), uBloom: u(.05), uCA: u(.0035), uVolOn: u(0),
    uShock: u(Array.from({ length: 6 }, V4)), uShockW: u(Array.from({ length: 6 }, () => V2(1, 0))), uHeat: u(Array.from({ length: 4 }, V4)), uFrac: u(V4()), uFracAge: u(0),
    uHealth: u(0), uFocus: u(0), uSpeed: u(0), uGlitch: u(0), uRewind: u(0), uScope: u(0), uDanger: u(0), uHush: u(0), uSoftFx: u(1), uLift: u(V3()), uGamma: u(V3(1, 1, 1)), uGain: u(V3(1, 1, 1)), uTint: u(V3(1, 1, 1)), uSat: u(V2(1, 1)), uClip: u(V2(.1, 1000)), uVig: u(.4) };
  const mUber = mat(UBER, U, { TAPS: 7 });
  const PU = { tA: u(null), tDepth: u(rtScene.depthTexture), tBloom: u(null), tMask: u(rtMask.texture), uPx: u(V2()), uClip: u(V2(.1, 1000)), uScreen: u(V2()), uSharp: u(.13), uAsp: u(1), uSeed: u(0), uGrain: u(.02), uFlash: u(V4()), uInk: u(0), uInkMix: u(1), uInkK: u(1), uInkSeed: u(1), uHasMask: u(0), uInkC: u(V2(.5, .5)) };
  const mPresent = mat(PRESENT, PU);
  let Q = QUALITY.high, qName = 'high', smaa = null, ao = null, W = 0, H = 0, w = 0, h = 0, adapt = 1, volOn = false;

  function draw(m, target) { quad.material = m; renderer.setRenderTarget(target); renderer.render(qScene, qCam); }
  function sizes() {
    const s = Q.scale * adapt; w = Math.max(16, Math.round(W * s)); h = Math.max(16, Math.round(H * s));
    rtScene.setSize(w, h); rtComp.setSize(w, h); rtLdr.setSize(w, h); if (Q.smaa) rtAA.setSize(w, h); else rtAA.setSize(4, 4);
    ao?.setSize(w, h); smaa?.setSize(w, h); rtVol.setSize(Math.ceil(w / 4), Math.ceil(h / 4)); rtMask.setSize(w, h);
    let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); downs[i].setSize(a, b); if (i < 5) ups[i].setSize(a, b); }
    U.uRes.value.set(w, h); U.uAsp.value = PU.uAsp.value = W / H; PU.uPx.value.set(1 / w, 1 / h); PU.uScreen.value.set(W, H);
  }
  function resize() { const s = renderer.getDrawingBufferSize(tmpV2); if (s.x === W && s.y === H) return; W = s.x; H = s.y; sizes(); }
  const tmpV2 = V2();
  function setQuality(name) {
    qName = QUALITY[name] ? name : 'high'; Q = QUALITY[qName]; adapt = 1; slow = 0; good = 0;
    if (Q.ao) { if (!ao) { ao = new N8AOPass(ctx.scene, ctx.camera, 4, 4); ao.beautyRenderTarget.dispose(); ao.beautyRenderTarget = rtScene; ao.autoDetectTransparency = false; const c = ao.configuration; c.transparencyAware = false; c.autoRenderBeauty = false; c.gammaCorrection = false; }
      const c = ao.configuration; ao.setQualityMode(Q.ao[0]); c.halfRes = Q.ao[1]; c.aoRadius = Q.ao[2]; c.distanceFalloff = .7; c.intensity = 2.6; c.color.set(0x05070a); }
    if (Q.smaa && !smaa) smaa = new SMAAPass();
    if (mUber.defines.TAPS !== Q.taps) { mUber.defines.TAPS = Q.taps; mUber.needsUpdate = true; }
    if (Q.vol && mVol.defines.STEPS !== Q.vol) { mVol.defines.STEPS = Q.vol; mVol.needsUpdate = true; }
    const fx = !Q.smaa; if (!!mPresent.defines.FXAA !== fx) { if (fx) mPresent.defines.FXAA = 1; else delete mPresent.defines.FXAA; mPresent.needsUpdate = true; } PU.uSharp.value = Q.sharp;
    if (W) sizes();
  }

  // --- adaptation : on baisse la résolution interne par paliers, on remonte prudemment
  let slow = 0, good = 0, avg = 1 / 60, wait = 12;
  function adaptive(dt) {
    if (ctx.settings?.autoQuality === false || dt <= 0) return; avg += (Math.min(dt, .1) - avg) * .05;
    if (avg > 1 / 48) { slow += dt; good = 0; } else if (avg < 1 / 57) { good += dt; slow = 0; } else slow = good = 0;
    if (slow > 1.5 && adapt > .56) { adapt = Math.max(.55, adapt - .12); slow = 0; wait = Math.min(60, wait * 1.6); sizes(); } // l'attente s'allonge : pas d'oscillation
    else if (good > wait && adapt < 1) { adapt = Math.min(1, adapt + .08); good = 0; sizes(); }
  }

  // --- étalonnage par époque, fondu à chaque changement
  const G = structuredClone(GRADES[ctx.era] || GRADES.nuit); let goal = GRADES[ctx.era] || GRADES.nuit, gradeSnap = false;
  ctx.events?.on('era', e => { goal = GRADES[e?.id] || GRADES[ctx.era] || goal; gradeSnap = true; });
  ctx.events?.on('settings', () => { if (ctx.settings.quality !== qName) setQuality(ctx.settings.quality); });
  function grade(dt) { const k = gradeSnap ? 1 : 1 - Math.exp(-dt * 2); gradeSnap = false; for (const n in goal) { const a = goal[n]; if (typeof a === 'number') G[n] += (a - G[n]) * k; else for (let i = 0; i < 3; i++) G[n][i] += (a[i] - G[n][i]) * k; } }

  // --- effets ponctuels
  const mkP = () => ({ p: V3(), age: 1, dur: 0, radius: 1, strength: 0 }), shocks = Array.from({ length: 6 }, mkP), heats = Array.from({ length: 4 }, mkP), frac = mkP();
  const put = (pool, p, radius, strength, ms) => { let b = pool[0], s = -1; for (const o of pool) { const x = o.dur ? o.age / o.dur : 9; if (x > s) { s = x; b = o; } } b.p.copy(p); b.age = 0; b.dur = ms / 1000; b.radius = radius; b.strength = strength; };
  const pulses = { speed: mkP(), glitch: mkP(), hush: mkP(), focus: mkP(), danger: mkP() };
  const pv = n => { const o = pulses[n]; if (o.age >= o.dur) return 0; const x = o.age / o.dur; return o.strength * Math.min(1, x * 12) * (1 - x) ** 1.4; };
  const state = { health: 1, focus: 0, speed: 0, glitch: 0, rewind: 0, scope: 0, danger: 0 }, sm = { health: 0, focus: 0, speed: 0, glitch: 0, rewind: 0, scope: 0, danger: 0 };
  const flashC = new THREE.Color(); let flashA = 0, flashAge = 1, flashDur = 0;
  /** Projette p : écrit u, v et l'échelle (fraction de hauteur par mètre). false si derrière la caméra. */
  function project(p, cam) { tmp.copy(p).applyMatrix4(cam.matrixWorldInverse); const z = -tmp.z; if (z < .15) return 0; tmp.applyMatrix4(cam.projectionMatrix); return cam.projectionMatrix.elements[5] * .5 / z; }

  // --- images d'impact
  const SEQ = { ink: [1, 2, 1, 3], invert: [2, 1, 2, 1], red: [3, 2, 3, 1] };
  const imp = { on: false, i: 0, n: 0, t: 0, style: 'ink', k: 0, p: V3(), has: false, mask: false, soft: false, fresh: false };
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff }), swapped = [], swapM = [];
  function silhouette(obj, cam) {
    swapped.length = swapM.length = 0; const vis = obj.visible; obj.visible = true;
    obj.traverse(o => { if (o.isMesh) { swapped.push(o); swapM.push(o.material); o.material = white; } });
    const col = renderer.getClearColor(clearC), al = renderer.getClearAlpha(); renderer.setClearColor(0, 1); renderer.setRenderTarget(rtMask); renderer.clear(); const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    try { renderer.render(obj, cam); } finally { swapped.forEach((o, i) => { o.material = swapM[i]; }); obj.visible = vis; renderer.setClearColor(col, al); renderer.shadowMap.autoUpdate = sh; }
  }
  const clearC = new THREE.Color();
  function impactFrame({ strength = .5, point, style = 'ink', subject } = {}) {
    if (imp.on && imp.k > strength) return; // un grand moment n'est pas coupé par un petit
    imp.on = true; imp.i = 0; imp.t = 0; imp.fresh = true; imp.k = Math.min(1, strength); imp.style = SEQ[style] ? style : 'ink'; imp.n = strength < .35 ? 2 : strength < .8 ? 3 : 4; imp.has = !!point; if (point) imp.p.copy(point); imp.soft = ctx.settings?.flashes === false; imp.mask = false;
    if (subject?.traverse && ctx.camera && W) { const as = renderer.autoClear; renderer.autoClear = false; ctx.camera.updateMatrixWorld(); silhouette(subject, ctx.camera); renderer.autoClear = as; renderer.setRenderTarget(null); imp.mask = true; }
  }
  function impactStep(dt, cam) {
    PU.uInk.value = 0; if (!imp.on) return;
    if (!imp.fresh) imp.t += dt; imp.fresh = false; // chaque image reste au moins un rafraîchissement
    if (imp.soft) { const d = .32, x = imp.t / d; if (x >= 1) { imp.on = false; return; } PU.uInk.value = imp.style === 'red' ? 3 : 1; PU.uInkMix.value = .24 * imp.k ** .5 * Math.sin(Math.PI * x); PU.uInkSeed.value = 3; }
    else { const len = IMPACT_MS * (imp.k > .8 ? 1.25 : 1) / 1000; if (imp.t >= len && imp.i < imp.n) { imp.i++; imp.t = 0; } if (imp.i >= imp.n) { imp.on = false; return; } PU.uInk.value = SEQ[imp.style][imp.i]; PU.uInkMix.value = imp.k < .35 ? .9 : 1; PU.uInkSeed.value = 1 + imp.i * 3.7 + (imp.k * 10 | 0); }
    let cx = .5, cy = .5; if (imp.has && project(imp.p, cam)) { cx = Math.min(1.1, Math.max(-.1, tmp.x * .5 + .5)); cy = Math.min(1.1, Math.max(-.1, tmp.y * .5 + .5)); }
    PU.uInkC.value.set(cx, cy); PU.uInkK.value = imp.k; PU.uHasMask.value = imp.mask ? 1 : 0;
  }

  let bootT = 0, cut = true;
  function render(dtArg) {
    resize(); const cam = ctx.camera, scene = ctx.scene, vfx = ctx.vfx, real = Math.min(.1, Math.max(dtArg || 0, ctx.clock?.realDt || 0) || 1 / 60), sim = ctx.clock?.dt ?? real, fx = Math.max(sim, real * .35);
    bootT += real; adaptive(real); grade(real);
    const autoClear = renderer.autoClear, autoInfo = renderer.info.autoReset; renderer.info.autoReset = false; renderer.info.reset(); renderer.autoClear = true;
    // 1. scène
    renderer.setRenderTarget(rtScene); renderer.render(scene, cam);
    VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); invVP.copy(VP).invert(); tmp2.setFromMatrixPosition(cam.matrixWorld);
    // 2. occlusion ambiante
    if (Q.ao) { ao.camera = cam; ao.scene = scene; ao.render(renderer, rtComp); } else { mCopy.uniforms.tA.value = rtScene.texture; draw(mCopy, rtComp); }
    // 3. particules, puis arme avec profondeur neuve, puis bouche à feu
    renderer.autoClear = false; const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rtComp); renderer.clearDepth();
    if (vfx?.scene) { vfx._sync(rtScene.depthTexture, cam, w, h); renderer.render(vfx.scene, cam); }
    renderer.clearDepth(); renderer.shadowMap.autoUpdate = sh;
    const vm = ctx.player?.viewmodel; if (vm?.scene && vm.camera && vm.visible !== false && vm.scene.visible) { if (vm.camera.isPerspectiveCamera && Math.abs(vm.camera.aspect - W / H) > .001) { vm.camera.aspect = W / H; vm.camera.updateProjectionMatrix(); } renderer.render(vm.scene, vm.camera); }
    if (vfx?.front) renderer.render(vfx.front, cam);
    renderer.autoClear = true;
    // 4. volumétrie
    const sun = ctx.env?.sun, sd = ctx.env?.sunDir; volOn = !!(Q.vol && sun && sd && sun.intensity > 0);
    if (volOn) {
      const m = mVol.uniforms, map = sun.castShadow ? sun.shadow?.map : null, dt = map?.depthTexture, cmp = !!dt?.compareFunction, usable = !!dt && sun.isDirectionalLight === true;
      if (!!mVol.defines.SHADOW !== usable || !!mVol.defines.SHADOW_CMP !== (usable && cmp)) { delete mVol.defines.SHADOW; delete mVol.defines.SHADOW_CMP; if (usable) mVol.defines.SHADOW = 1; if (usable && cmp) mVol.defines.SHADOW_CMP = 1; mVol.needsUpdate = true; }
      m.tDepth.value = rtScene.depthTexture; m.tShadow.value = dt || null; if (usable) m.uShadowM.value.copy(sun.shadow.matrix); m.uCam.value.copy(tmp2); m.uSunDir.value.copy(sd).normalize(); m.uSunCol.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity); m.uVol.value.set(G.vol, G.ray); m.uSeed.value = bootT * 60 % 64 | 0; m.uBaseY.value = tmp2.y - 6;
      tmp.copy(m.uSunDir.value).multiplyScalar(500).add(tmp2).applyMatrix4(cam.matrixWorldInverse); const fr = -tmp.z / 500; tmp.applyMatrix4(cam.projectionMatrix); const out = Math.max(Math.abs(tmp.x), Math.abs(tmp.y)); m.uSunUv.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5, fr > .05 ? Math.max(0, 1 - Math.max(0, out - 1) * 1.6) : 0, W / H);
      draw(mVol, rtVol);
    }
    // 5. bloom
    let src = rtComp, sw = w, shh = h; const n = Q.bloom;
    for (let i = 0; i < n; i++) { const m = i ? mDown : mDown0; m.uniforms.tA.value = src.texture; m.uniforms.uPx.value.set(1 / sw, 1 / shh); draw(m, downs[i]); src = downs[i]; sw = src.width; shh = src.height; }
    for (let i = n - 2; i >= 0; i--) { mUp.uniforms.tA.value = src.texture; mUp.uniforms.tB.value = downs[i].texture; mUp.uniforms.uPx.value.set(1 / src.width, 1 / src.height); mUp.uniforms.uMix.value = .62; draw(mUp, ups[i]); src = ups[i]; }
    U.tBloom.value = src.texture;
    // 6. états et ondes
    const ease = 1 - Math.exp(-real * 14), hp = Math.min(1, Math.max(0, 1 - state.health)); sm.health += (Math.pow(hp, 1.3) - sm.health) * ease;
    for (const k of ['focus', 'speed', 'glitch', 'rewind', 'scope', 'danger']) sm[k] += (state[k] - sm[k]) * (k === 'rewind' || k === 'glitch' ? 1 : ease);
    for (const k in pulses) pulses[k].age += k === 'hush' ? real : fx;
    const Z = x => x < .004 ? 0 : x; U.uHealth.value = Z(sm.health); U.uFocus.value = Z(Math.max(sm.focus, pv('focus'))); U.uSpeed.value = Z(Math.min(1, Math.max(sm.speed, pv('speed')))); U.uGlitch.value = Z(Math.max(sm.glitch, pv('glitch')) * (ctx.settings?.flashes === false ? .5 : 1)); U.uRewind.value = Z(sm.rewind); U.uScope.value = Z(sm.scope); U.uDanger.value = Z(Math.max(sm.danger, pv('danger'))); U.uHush.value = pv('hush'); U.uSoftFx.value = ctx.settings?.flashes === false ? .35 : 1;
    for (let i = 0; i < 6; i++) { const s = shocks[i], o = U.uShock.value[i]; s.age += fx; if (s.age >= s.dur) { o.w = 0; continue; } const k = project(s.p, cam); if (!k) { o.w = 0; continue; } const x = s.age / s.dur, r = s.radius * (1 - (1 - x) ** 2.6) * k; o.set(tmp.x * .5 + .5, tmp.y * .5 + .5, r, s.strength * (1 - x) ** 1.3 * Math.min(1, k * s.radius * 2.2)); U.uShockW.value[i].set(Math.max(.012, r * .16 + .01), (1 - x) * s.strength); }
    for (let i = 0; i < 4; i++) { const s = heats[i], o = U.uHeat.value[i]; s.age += fx; const k = s.age < s.dur ? project(s.p, cam) : 0; if (!k) { o.w = 0; continue; } const x = s.age / s.dur; o.set(tmp.x * .5 + .5, tmp.y * .5 + .5, Math.max(.01, s.radius * k), s.strength * Math.min(1, x * 10) * (1 - x)); }
    { frac.age += real; const k = frac.age < frac.dur ? project(frac.p, cam) : 0; if (k) { const x = frac.age / frac.dur; U.uFrac.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5, Math.max(.12, frac.radius * k), frac.strength * (1 - x * x * x)); U.uFracAge.value = frac.age; } else U.uFrac.value.w = 0; }
    // flou de mouvement : vitesse d'obturation constante, coupé aux téléportations
    if (cut || prevPos.distanceToSquared(tmp2) > 9) { prevVP.copy(VP); cut = false; }
    U.uMB.value = ctx.settings?.motionBlur && Q.taps > 1 ? Math.min(1.5, (Q.mb || .4) / Math.max(real * 60, .25)) : 0;
    U.uClip.value.set(cam.near, cam.far); U.uVolOn.value = volOn ? 1 : 0; U.uT.value = bootT % 100; U.uExp.value = G.exp * renderer.toneMappingExposure; U.uBloom.value = G.bloom; U.uVig.value = G.vig; U.uSat.value.set(G.sat, G.con); U.uLift.value.fromArray(G.lift); U.uGamma.value.fromArray(G.gam); U.uGain.value.fromArray(G.gain); U.uTint.value.fromArray(G.tint);
    draw(mUber, rtLdr); prevVP.copy(VP); prevPos.copy(tmp2);
    // 7. anticrénelage et affichage
    let last = rtLdr; if (Q.smaa) { smaa.render(renderer, rtAA, rtLdr); last = rtAA; }
    impactStep(real, cam); PU.tA.value = last.texture; PU.uClip.value.set(cam.near, cam.far); PU.uSeed.value = bootT * 7.13 % 1; flashAge += real; const fa = flashAge < flashDur ? flashA * (1 - flashAge / flashDur) ** 1.6 : 0; PU.uFlash.value.set(flashC.r, flashC.g, flashC.b, fa);
    draw(mPresent, null);
    renderer.setRenderTarget(null); renderer.autoClear = autoClear; renderer.info.autoReset = autoInfo;
  }

  const api = {
    render, resize: () => { W = 0; resize(); }, setQuality, impactFrame, state,
    /** Éclat plein écran. amount 0..1. Adouci si settings.flashes === false. */
    flash(color, amount = .5, ms = 120) { flashC.set(color).convertLinearToSRGB(); flashA = Math.min(1, amount) * (ctx.settings?.flashes === false ? .25 : 1); flashAge = 0; flashDur = ms / 1000; },
    /** Onde de réfraction à une position du monde (6 à la fois). */
    shock(p, { radius = 5, strength = 1, ms = 450 } = {}) { put(shocks, p, radius, strength, ms); },
    /** Air chaud ou instable (4 à la fois). */
    heat(p, { radius = 2, strength = 1, ms = 1500 } = {}) { put(heats, p, radius, strength, ms); },
    /** Espace fissuré autour d'un point. */
    fracture(p, { radius = 3, strength = 1, ms = 1400 } = {}) { frac.p.copy(p); frac.age = 0; frac.dur = ms / 1000; frac.radius = radius; frac.strength = strength; },
    /** Impulsion brève : 'speed' | 'glitch' | 'hush' | 'focus' | 'danger'. */
    pulse(name, strength = 1, ms = 400) { const o = pulses[name]; if (!o) return; if (o.age < o.dur && pv(name) > strength) return; o.age = 0; o.dur = ms / 1000; o.strength = strength; },
    /** Efface tous les effets passagers (nouvelle boucle). */
    clear() { for (const o of [...shocks, ...heats, frac, ...Object.values(pulses)]) o.age = o.dur = 0; frac.age = 1; imp.on = false; flashDur = 0; cut = true; for (const k in sm) sm[k] = 0; },
    get info() { return { quality: qName, width: w, height: h, scale: Q.scale * adapt, impact: imp.on, volume: volOn }; },
  };
  setQuality(ctx.settings?.quality); resize(); return api;
}
