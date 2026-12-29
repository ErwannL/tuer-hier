// Chaîne d'images : scène -> normales -> occlusion et lumière rebondie -> contacts -> brume éclairée -> reflets -> assemblage -> particules et météo -> arme -> anticrénelage temporel -> bokeh -> halo -> œil -> passe principale -> affichage.
import * as THREE from 'three';
import { Governor, ladder } from './fluide.js';
import { U as MONDE, SONDES } from '../world/shared.js';
import { FS_VERT, EXP_VERT, COPY, VOLUME, MIRROR, EXPO, DOWN, UP, UBER, PRESENT } from './postshaders.js';
import { GEO, LUEUR, LISSE, CONTACT, ASSEMBLE, TEMPS, BOKEH } from './passes.js';

/** ao : [tranches, pas par côté, lumière rebondie, rayon m]. contact, ssr, flou : pas de marche. taa : anticrénelage temporel (sinon FXAA). */
const QUALITY = {
  low:    { scale: .72, taa: false, ao: null,                bloom: 4, vol: 0,  taps: 1,  mb: 0,  sharp: 0 },
  medium: { scale: .85, taa: true,  ao: [1, 5, false, 1.2],  bloom: 5, vol: 8,  taps: 5,  mb: 0,  sharp: .19 },
  high:   { scale: 1,   taa: true,  ao: [2, 6, true, 1.6],   bloom: 6, vol: 14, taps: 7,  ssr: 20, contact: 9,  flou: 18, mb: .4, sharp: .18 },
  ultra:  { scale: 1,   taa: true,  ao: [3, 10, true, 2.2],  bloom: 6, vol: 30, taps: 13, ssr: 40, contact: 18, flou: 40, mb: .5, sharp: .18 },
};
/** Étalonnage : exposition, teinte (linéaire), saturation, contraste, relevé des noirs, gamma, gain, vignette, bloom, brume éclairée, rayons, œil [luminance de repère, ouverture mini, maxi]. */
const GRADES = {
  nuit:       { exp: 1.6, tint: [1.0, 1.0, 1.0],  sat: .96, con: 1.13, lift: [.000, .002, .005], gam: [1.02, 1, .97],  gain: [.98, 1, 1.03],    vig: .55, bloom: .075, vol: .0010, ray: .3, eye: [.052, .82, 1.6] },
  crepuscule: { exp: 1.6, tint: [.88, 1.04, 1.18],  sat: .90, con: 1.12, lift: [.004, .001, .004], gam: [1.01, 1, .965],  gain: [1.03, 1, .955],  vig: .45, bloom: .065, vol: .0032, ray: 1, eye: [.1, .8, 1.9] },
  zenith:     { exp: 1.48,  tint: [1.02, 1.0, .97],  sat: 1.03, con: 1.10, lift: [.001, .001, .003], gam: [1, 1, 1],      gain: [1.02, 1, .975],   vig: .32, bloom: .045, vol: .0011, ray: .5, eye: [.13, .8, 2.2] },
  neige:      { exp: 1.42,  tint: [.97, 1.0, 1.05],  sat: 1.04, con: 1.17,  lift: [.001, .003, .006], gam: [1, .99, .97],  gain: [1, 1, 1.015],     vig: .30, bloom: .070, vol: .0024, ray: .8, eye: [.165, .8, 2] },
  aube:       { exp: 1.4, tint: [.95, 1.0, 1.10],  sat: 1.0, con: 1.12,  lift: [.004, .003, .005], gam: [.98, 1, 1.01], gain: [1.01, 1, .98],    vig: .34, bloom: .075, vol: .0031, ray: 1, eye: [.1, .8, 1.9] },
  averse:     { exp: 1.55, tint: [1.0, 1.0, 1.0],  sat: .98, con: 1.12, lift: [.001, .002, .004], gam: [1.01, 1, .98], gain: [1, 1, 1.01],      vig: .50, bloom: .085, vol: .0016, ray: .3, eye: [.055, .82, 1.6] },
  soir:       { exp: 1.38, tint: [.98, 1.0, 1.04],  sat: 1.0, con: 1.13,  lift: [.001, .001, .004], gam: [1.01, 1, .98], gain: [1.02, 1, .97],    vig: .36, bloom: .065, vol: .0028, ray: 1, eye: [.11, .8, 1.9] },
  sables:     { exp: 1.22, tint: [1.0, 1.0, 1.0],  sat: 1.02, con: 1.15, lift: [.002, .002, .003], gam: [1, 1, 1],      gain: [1.01, 1, .985],   vig: .34, bloom: .055, vol: .0011, ray: .5, eye: [.17, .72, 2.2] },
  tempete:    { exp: 1.45, tint: [1.0, 1.0, .98],  sat: .96, con: 1.12, lift: [.003, .001, .001], gam: [1, 1, .98],    gain: [1.02, 1, .96],    vig: .5, bloom: .08, vol: .0032, ray: 1, eye: [.1, .8, 1.9] },
};
const LISSES = ['focus', 'speed', 'glitch', 'rewind', 'scope', 'danger'], NM = 12, HAL = Array.from({ length: 32 }, (_, i) => [2, 3].map(b => { let f = 1, r = 0, n = i + 1; while (n) { f /= b; r += f * (n % b); n = n / b | 0; } return r - .5; })), IMPACT_MS = 46; // une image d'animation « sur deux »

export function createPost(ctx) {
  const { renderer } = ctx, half = { type: THREE.HalfFloatType, depthBuffer: false };
  const rt = (o, name) => { const t = new THREE.WebGLRenderTarget(4, 4, o); t.texture.name = 'post.' + name; t.texture.generateMipmaps = false; return t; };
  const depthTex = () => { const d = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); d.format = THREE.DepthFormat; return d; };
  const rtScene = rt({ type: THREE.HalfFloatType }, 'scene'); rtScene.depthTexture = depthTex();
  const rtComp = rt({ type: THREE.HalfFloatType }, 'composition'); rtComp.depthTexture = depthTex();
  const rtLdr = rt({ depthBuffer: false }, 'ldr'), rtGeo = rt({ ...half, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, 'normales'), rtGI = [rt(half, 'lueur0'), rt(half, 'lueur1')], rtCt = rt({ depthBuffer: false, format: THREE.RedFormat }, 'contact'), hist = [rt(half, 'temps0'), rt(half, 'temps1')], rtFlou = rt(half, 'bokeh'), rtVol = rt(half, 'volume'), rtMir = rt(half, 'reflets'), eyes = [rt(half, 'oeil0'), rt(half, 'oeil1')]; for (const e of eyes) { e.setSize(1, 1); e.texture.minFilter = e.texture.magFilter = THREE.NearestFilter; }
  const rtMask = rt({ depthBuffer: true }, 'silhouette');
  const downs = Array.from({ length: 6 }, (_, i) => rt(half, 'bas' + i)), ups = Array.from({ length: 5 }, (_, i) => rt(half, 'haut' + i));

  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false; const qCam = new THREE.Camera(), qScene = new THREE.Scene(); qScene.add(quad); qScene.matrixWorldAutoUpdate = false;
  const mat = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
  const u = v => ({ value: v }), V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), V4 = () => new THREE.Vector4();
  const mCopy = mat(COPY, { tA: u(null) }), mDown0 = mat(DOWN, { tA: u(null), uPx: u(V2()) }, { FIRST: 1 }), mDown = mat(DOWN, { tA: u(null), uPx: u(V2()) }), mUp = mat(UP, { tA: u(null), tB: u(null), uPx: u(V2()), uMix: u(.6) });
  const invVP = new THREE.Matrix4(), VP = new THREE.Matrix4(), prevVP = new THREE.Matrix4(), prevPos = V3(1e9), tmp = V3(), tmp2 = V3();
  const C2 = [0, 1].map(V4), sm2 = [0, 1].map(() => new THREE.Matrix4()), lampP = Array.from({ length: 8 }, V4), lampC = Array.from({ length: 8 }, V4), uClip = u(V2(.1, 1000)), uProj = u(V4()), uF = u(0), solVue = V3(), solE = V3();
  const mVol = mat(VOLUME, { tDepth: u(rtScene.depthTexture), tShadow: u(null), uInvVP: u(invVP), uShadowM: u(sm2), uCasc: u(C2), uLampP: u(lampP), uLampC: u(lampC), uCam: u(tmp2), uAv: u(V3()), uSunDir: u(V3(0, 1, 0)), uSunCol: u(V3()), uSunUv: u(V4()), uVol: u(V3()), uSeed: uF, uBaseY: u(20), uT: u(0) }, { STEPS: 14, BANCS: 1 });
  const mMir = mat(MIRROR, { tA: u(rtScene.texture), tDepth: u(rtScene.depthTexture), uInvVP: u(invVP), uVP: u(VP), uCam: u(tmp2), uClip, uSeed: uF, uT: u(0) }, { STEPS: 20 });
  const mGeo = mat(GEO, { tDepth: u(rtScene.depthTexture), uPx: u(V2()), uClip, uProj }), mLueur = mat(LUEUR, { tGeo: u(rtGeo.texture), tA: u(rtScene.texture), uRayon: u(1.6), uF, uAsp: u(1), uMaxL: u(12), uClip, uProj }, { TRANCHES: 2, PAS: 6, GI: 1 }), mLisse = mat(LISSE, { tA: u(null), tGeo: u(rtGeo.texture), uDir: u(V2()), uClip, uProj }), mCt = mat(CONTACT, { tGeo: u(rtGeo.texture), uSol: u(solVue), uF, uClip, uProj }, { PAS: 9 });
  const mAss = mat(ASSEMBLE, { tA: u(rtScene.texture), tDepth: u(rtScene.depthTexture), tGeo: u(rtGeo.texture), tGI: u(rtGI[0].texture), tContact: u(rtCt.texture), tVol: u(rtVol.texture), tMir: u(rtMir.texture), uH: u(V2()), uQ: u(V2()), uAO: u(1), uGI: u(1), uCt: u(.6), uVolOn: u(0), uMirOn: u(0), uSunE: u(solE), uSol: u(solVue), uMirPx: u(V2()), uClip, uProj }, { CT: 1 });
  const mob = Array.from({ length: NM }, V4), mobV = Array.from({ length: NM }, V4), uMob = u(mob), uMobV = u(mobV), uNM = u(0), VPn = new THREE.Matrix4();
  const mTemps = mat(TEMPS, { tA: u(rtComp.texture), tH: u(null), tDepth: u(rtScene.depthTexture), tVm: u(rtComp.depthTexture), uIn: u(V2()), uOut: u(V2()), uJ: u(V2()), uInvVP: u(invVP), uPrevVP: u(prevVP), uVP: u(VPn), uK: u(1), uMob, uMobV, uNM });
  const mFlou = mat(BOKEH, { tA: u(null), tDepth: u(rtScene.depthTexture), tVm: u(rtComp.depthTexture), uDof: u(V4()), uOut: u(V2()), uF, uClip, uProj }, { PAS: 18 });
  const mEye = mat(EXPO, { tA: u(null), tB: u(null), uEye: u(V4()), uRate: u(1) }); let eye = 0;
  const U = { tScene: u(rtComp.texture), tDepth: u(rtScene.depthTexture), tVmDepth: u(rtComp.depthTexture), tBloom: u(null), tFlou: u(rtFlou.texture), uFlouOn: u(0), uMob, uMobV, uNM, tExpo: u(null), uRes: u(V2()), uAsp: u(1), uT: u(0), uExp: u(1), uInvVP: u(invVP), uPrevVP: u(prevVP), uMB: u(0), uBloom: u(.05), uCA: u(.0022),
    uShock: u(Array.from({ length: 6 }, V4)), uShockW: u(Array.from({ length: 6 }, () => V2(1, 0))), uHeat: u(Array.from({ length: 4 }, V4)), uFrac: u(V4()), uFracAge: u(0),
    uHealth: u(0), uFocus: u(0), uSpeed: u(0), uGlitch: u(0), uRewind: u(0), uScope: u(0), uDanger: u(0), uHush: u(0), uSoftFx: u(1), uLift: u(V3()), uGamma: u(V3(1, 1, 1)), uGain: u(V3(1, 1, 1)), uTint: u(V3(1, 1, 1)), uSat: u(V2(1, 1)), uVig: u(.4), uLocal: u(.16) };
  const mUber = mat(UBER, U, { TAPS: 7 }); mUber.vertexShader = EXP_VERT;
  const PU = { tA: u(null), tDepth: u(rtScene.depthTexture), tBloom: u(null), tMask: u(rtMask.texture), uPx: u(V2()), uClip, uScreen: u(V2()), uSharp: u(.13), uAsp: u(1), uSeed: u(0), uGrain: u(.014), uFlash: u(V4()), uInk: u(0), uInkMix: u(1), uInkK: u(1), uInkSeed: u(1), uHasMask: u(0), uInkC: u(V2(.5, .5)) };
  const mPresent = mat(PRESENT, PU), mPresentFx = mat(PRESENT, PU, { FXAA: 1 }); // deux programmes prêts : passer de l'un à l'autre en jeu ne compile rien
  let Q = QUALITY.high, qName = 'high', W = 0, H = 0, w = 0, h = 0, oW = 0, oH = 0, volOn = false, fixe = false, steps = ladder(Q), step = steps[0], aoK = 1, volK = 1, hi = 0, neuf = true, tic = 0;
  const gov = new Governor();

  function draw(m, target) { quad.material = m; renderer.setRenderTarget(target); renderer.render(qScene, qCam); }
  function sizes() {
    const s = (fixe ? 1 : Q.scale) * step.s; w = Math.max(16, Math.round(W * s)); h = Math.max(16, Math.round(H * s)); oW = Q.taa ? W : w; oH = Q.taa ? H : h; // taa : l'historique et la fin de chaîne sont à la taille de sortie
    const on = (t, c, a, b) => { if (c) t.setSize(a, b); else t.setSize(4, 4); }, h2 = Math.ceil(w / 2), v2 = Math.ceil(h / 2);
    rtScene.setSize(w, h); rtComp.setSize(w, h); rtLdr.setSize(oW, oH); rtMask.setSize(oW, oH); for (const t of hist) on(t, Q.taa, W, H); for (const t of [rtGeo, ...rtGI]) on(t, Q.ao, h2, v2); on(rtCt, Q.contact, h2, v2); on(rtMir, Q.ssr, h2, v2); on(rtFlou, Q.flou, Math.ceil(W / 2), Math.ceil(H / 2)); on(rtVol, Q.vol, Math.ceil(w / 4), Math.ceil(h / 4));
    let a = oW, b = oH; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); downs[i].setSize(a, b); if (i < 5) ups[i].setSize(a, b); }
    mGeo.uniforms.uPx.value.set(1 / w, 1 / h); mLueur.uniforms.uAsp.value = W / H; mAss.uniforms.uH.value.set(1 / rtGeo.width, 1 / rtGeo.height); mAss.uniforms.uQ.value.set(1 / rtVol.width, 1 / rtVol.height); mAss.uniforms.uMirPx.value.set(1 / rtMir.width, 1 / rtMir.height); mTemps.uniforms.uIn.value.set(w, h); mTemps.uniforms.uOut.value.set(W, H); mFlou.uniforms.uOut.value.set(W, H);
    U.uRes.value.set(oW, oH); U.uAsp.value = PU.uAsp.value = W / H; PU.uPx.value.set(1 / oW, 1 / oH); PU.uScreen.value.set(W, H); neuf = true;
  }
  function resize() { if (figé) return; const s = renderer.getDrawingBufferSize(tmpV2); if (s.x === W && s.y === H) return; W = s.x; H = s.y; sizes(); }
  const tmpV2 = V2();
  const def = (m, k, v) => { if (m.defines[k] === v) return; if (v === undefined) delete m.defines[k]; else m.defines[k] = v; m.needsUpdate = true; };
  function setQuality(name) {
    qName = QUALITY[name] ? name : 'high'; Q = QUALITY[qName]; fixe = (ctx.settings?.resolution ?? 'auto') !== 'auto'; steps = ladder(Q, fixe); step = steps[0]; gov.steps = steps.length; gov.level = 0; gov.reset(); aoK = volK = 1;
    if (Q.ao) { def(mLueur, 'TRANCHES', Q.ao[0]); def(mLueur, 'PAS', Q.ao[1]); def(mLueur, 'GI', Q.ao[2] ? 1 : undefined); mLueur.uniforms.uRayon.value = Q.ao[3]; mAss.uniforms.uGI.value = Q.ao[2] ? 1 : 0; }
    if (Q.contact) def(mCt, 'PAS', Q.contact); def(mAss, 'CT', Q.contact ? 1 : undefined); if (Q.flou) def(mFlou, 'PAS', Q.flou);
    def(mUber, 'TAPS', Q.taps); if (Q.vol) { def(mVol, 'STEPS', Q.vol); def(mVol, 'BANCS', Q.vol > 8 ? 1 : undefined); } if (Q.ssr) def(mMir, 'STEPS', Q.ssr);
    PU.uSharp.value = Q.sharp;
    if (W) sizes();
  }

  // --- adaptation en jeu : paliers de fluide.js (résolution interne, brume éclairée, occlusion et lumière rebondie). Rien n'est compilé : tout a servi pendant la répétition.
  /** Va au palier n. L'occlusion et la brume éclairée s'éteignent en fondu, puis leur passe est sautée. */
  function setStep(n) { gov.level = Math.max(0, Math.min(steps.length - 1, n)); const o = step; step = steps[gov.level]; if (W && o.s !== step.s) sizes(); }
  function adaptive(dt) {
    const f = dt * 2.5; aoK += Math.max(-f, Math.min(f, +step.ao - aoK)); volK += Math.max(-f, Math.min(f, +step.vol - volK));
    if (auto() && gov.feed(dt, gpuMs)) setStep(gov.level);
  }
  const auto = () => ctx.settings?.autoQuality !== false && !ctx.essai && !api.measuring;

  // --- temps réel de la carte graphique, une image sur huit, si le navigateur le donne
  const gl = renderer.getContext(), TQ = gl.getExtension('EXT_disjoint_timer_query_webgl2'); let query = null, asked = false, gpuMs = 0, tick = 0;
  function gpuBegin() {
    if (!TQ || gl.isContextLost()) return false;
    if (asked) { if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return false; asked = false; if (!gl.getParameter(TQ.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6; if (ms > 0 && ms < 500) gpuMs = gpuMs ? gpuMs + (ms - gpuMs) * .25 : ms; } }
    if (++tick % 8) return false; query ??= gl.createQuery(); gl.beginQuery(TQ.TIME_ELAPSED_EXT, query); return true;
  }

  // --- étalonnage par époque, fondu à chaque changement
  const G = structuredClone(GRADES[ctx.era] || GRADES.nuit); let but = GRADES[ctx.era] || GRADES.nuit, gradeSnap = false;
  ctx.events?.on('era', e => { but = GRADES[e?.id] || GRADES[ctx.era] || but; gradeSnap = true; });
  ctx.events?.on('settings', () => { if (ctx.settings.quality !== qName || fixe !== ((ctx.settings.resolution ?? 'auto') !== 'auto')) setQuality(ctx.settings.quality); });
  function grade(dt) { const goal = api.film?.grade ?? but, k = gradeSnap ? 1 : 1 - Math.exp(-dt * 2); gradeSnap = false; for (const n in goal) { if (n === 'eye') continue; const a = goal[n]; if (typeof a === 'number') G[n] += (a - G[n]) * k; else for (let i = 0; i < 3; i++) G[n][i] += (a[i] - G[n][i]) * k; } }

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
    imp.on = true; imp.i = 0; imp.t = 0; imp.fresh = true; imp.k = Math.min(1, strength); imp.style = SEQ[style] ? style : 'ink'; imp.n = strength < .35 ? 1 : strength < .6 ? 2 : strength < .8 ? 3 : 4; /* petit moment : une seule image, on ne perd pas la cible des yeux */ imp.has = !!point; if (point) imp.p.copy(point); imp.soft = ctx.settings?.flashes === false; imp.mask = false;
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

  const ZERO = [0, 0], point = { dist: 5, force: 0 }, suivi = new WeakMap();
  /** Ce qui bouge tout seul et se voit : jusqu'à 12 capsules, les plus proches d'abord ; le reste est rogné par l'anticrénelage. */
  function mobiles(cam) {
    let n = 0; const met = (o, p, r, hh) => { if (!p) return; let q = suivi.get(o); if (!q) { suivi.set(o, q = { x: p.x, y: p.y, z: p.z, t: tic }); return; } const dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z, vieux = tic - q.t > 1; q.x = p.x; q.y = p.y; q.z = p.z; q.t = tic; const l = dx * dx + dy * dy + dz * dz; if (vieux || l < 1e-7 || l > 9 || n >= NM || p.distanceToSquared(tmp2) > 6400) return; mob[n].set(p.x, p.y + r * .6, p.z, r); mobV[n++].set(dx, dy, dz, hh); };
    const L = ctx.actors?.list; if (L) for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.alive !== false) met(a, a.pos, .62, a.kind === 'drone' ? 0 : 1.3); }
    const V = ctx.vehicles?.list; if (V) for (let i = 0; i < V.length; i++) met(V[i], V[i].pos, 2.4, .6);
    uNM.value = n;
  }
  ctx.env?.weather?.detacher?.();
  let bootT = 0, cut = true;
  function render(dtArg) { const timed = gpuBegin(); try { frame(dtArg); } finally { if (timed) { gl.endQuery(TQ.TIME_ELAPSED_EXT); asked = true; } } }
  function frame(dtArg) {
    resize(); const film = api.film, cam = libre ?? ctx.camera, scene = film?.scene ?? ctx.scene, vfx = film ? null : ctx.vfx, real = Math.min(.1, Math.max(dtArg || 0, ctx.clock?.realDt || 0) || 1 / 60), sim = ctx.clock?.dt ?? real, fx = Math.max(sim, real * .35);
    bootT += real; adaptive(Math.min(.25, dtArg || real)); grade(real);
    const autoClear = renderer.autoClear, autoInfo = renderer.info.autoReset; renderer.info.autoReset = false; renderer.info.reset(); renderer.autoClear = true;
    // 1. scène ; la projection tremble d'une fraction de pixel (son inverse reste droite : les ombres ne bougent pas). Les sols n'écrivent leur part de miroir que si la passe de reflets va la lire.
    const mirK = Q.ssr && MONDE.uWet.value > .05 ? aoK : 0, P = cam.projectionMatrix.elements, p8 = P[8], p9 = P[9], J = Q.taa ? HAL[tic++ % (step.s * Q.scale < .8 ? 32 : 16)] : ZERO; MONDE.uMirror.value = mirK; uF.value = tic % 64;
    VPn.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); P[8] -= J[0] * 2 / w; P[9] -= J[1] * 2 / h; mTemps.uniforms.uJ.value.set(J[0], J[1]);
    renderer.setRenderTarget(rtScene); renderer.render(scene, cam);
    VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); invVP.copy(VP).invert(); tmp2.setFromMatrixPosition(cam.matrixWorld); uClip.value.set(cam.near, cam.far); uProj.value.set(1 / P[0], 1 / P[5], P[8], P[9]);
    const env = ctx.env, sun = env?.sun, sd = env?.sunDir; if (sd) { solVue.copy(sd).transformDirection(cam.matrixWorldInverse); solE.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity); }
    // 2. normales, occlusion et lumière rebondie, ombres de contact
    const aoOn = !!Q.ao && aoK > 0 && !film?.sansAO, A = mAss.uniforms; A.uAO.value = aoOn ? aoK * .85 : 0;
    if (aoOn) {
      draw(mGeo, rtGeo); mLueur.uniforms.uMaxL.value = 3 / Math.max(.05, G.exp); draw(mLueur, rtGI[0]); const L = mLisse.uniforms; for (let i = 0; i < 2; i++) { L.tA.value = rtGI[i].texture; L.uDir.value.set(i ? 0 : 1 / rtGeo.width, i ? 1 / rtGeo.height : 0); draw(mLisse, rtGI[i ^ 1]); }
      if (Q.contact && !film) draw(mCt, rtCt);
    }
    // 2 bis. brume éclairée par le soleil et les lampes proches
    volOn = !!(!film && Q.vol && volK > 0 && sun && sd && sun.intensity > 0); A.uVolOn.value = volOn ? 1 : 0;
    if (volOn) {
      const m = mVol.uniforms, sh = sun.shadow, map = sun.castShadow ? sh?.map : null, dt = map?.depthTexture, cmp = !!dt?.compareFunction, usable = !!dt && !!sun.isSunLight;
      def(mVol, 'SHADOW', usable ? 1 : undefined); def(mVol, 'SHADOW_CMP', usable && cmp ? 1 : undefined);
      m.tShadow.value = dt || null; if (usable) for (let i = 0; i < 2; i++) { sm2[i].copy(sh.getMatrix(i)); C2[i].copy(sh._cascadeData[i]); } m.uAv.value.set(-cam.matrixWorld.elements[8], -cam.matrixWorld.elements[9], -cam.matrixWorld.elements[10]);
      m.uSunDir.value.copy(sd).normalize(); m.uSunCol.value.copy(solE); m.uVol.value.set(G.vol * volK, G.ray * volK, (G.lampe ?? .0009) * volK); m.uBaseY.value = tmp2.y - 6; m.uT.value = bootT % 1000;
      const L = ctx.level?.lights; for (let i = 0; i < 8; i++) { const l = L?.[i + 1], o = lampC[i]; if (!l || !(l.intensity > .5)) { o.w = 0; continue; } lampP[i].set(l.position.x, l.position.y, l.position.z, l.distance || 16); o.set(l.color.r * l.intensity, l.color.g * l.intensity, l.color.b * l.intensity, 1); }
      tmp.copy(m.uSunDir.value).multiplyScalar(500).add(tmp2).applyMatrix4(cam.matrixWorldInverse); const fr = -tmp.z / 500; tmp.applyMatrix4(cam.projectionMatrix); const out = Math.max(Math.abs(tmp.x), Math.abs(tmp.y)); m.uSunUv.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5, fr > .05 ? Math.max(0, 1 - Math.max(0, out - 1) * 1.6) : 0, W / H);
      draw(mVol, rtVol);
    }
    // 2 ter. reflets, puis assemblage
    const mir = mirK > .01 && MONDE.uWet.value > .05; A.uMirOn.value = mir ? 1 : 0; if (mir) { mMir.uniforms.uT.value = bootT % 100; draw(mMir, rtMir); }
    if (aoOn || volOn || mir || Q.taa) draw(mAss, rtComp); else { mCopy.uniforms.tA.value = rtScene.texture; draw(mCopy, rtComp); }
    // 3. particules et météo, puis arme avec profondeur neuve, puis bouche à feu
    renderer.autoClear = false; const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rtComp); renderer.clearDepth();
    const met = film ? null : env?.weather; if (met?.devant) { met.lie(rtScene.depthTexture, cam, w, h, scene.fog); renderer.render(met.devant, cam); }
    if (vfx?.scene) { vfx._sync(rtScene.depthTexture, cam, w, h); renderer.render(vfx.scene, cam); }
    renderer.clearDepth(); renderer.shadowMap.autoUpdate = sh;
    const vm = film && !film.arme ? null : ctx.player?.viewmodel; let arme = false; if (vm?.scene && vm.camera && vm.visible !== false && !vm.cache && vm.scene.visible) { arme = true; const V = vm.camera; if (V.isPerspectiveCamera && Math.abs(V.aspect - W / H) > .001) { V.aspect = W / H; V.updateProjectionMatrix(); } const e = V.projectionMatrix.elements, a = e[8], b = e[9], on = SONDES.on; e[8] -= J[0] * 2 / w; e[9] -= J[1] * 2 / h; if (on) SONDES.on = 2; renderer.render(vm.scene, V); SONDES.on = on; e[8] = a; e[9] = b; }
    if (vfx?.front) renderer.render(vfx.front, cam);
    if (film) { film.optique(rtComp, rtScene.depthTexture, cam, w, h); renderer.setRenderTarget(rtComp); }
    renderer.autoClear = true; P[8] = p8; P[9] = p9;
    // 4. anticrénelage temporel et agrandissement
    if (cut || prevPos.distanceToSquared(tmp2) > 9) { prevVP.copy(VPn); neuf = true; }
    mobiles(cam); let net = rtComp;
    if (Q.taa) { const m = mTemps.uniforms; m.tH.value = hist[hi].texture; m.uK.value = neuf ? 1 : .07; hi ^= 1; draw(mTemps, hist[hi]); net = hist[hi]; neuf = false; }
    U.tScene.value = net.texture;
    // 4 bis. bokeh : arme trop proche en visée, ou mise au point demandée par une scène
    { const D = mFlou.uniforms.uDof.value, vis = arme ? Math.min(1, ctx.player?.weaponSystem?.ads ?? 0) : 0, on = Q.flou && (point.force > .01 || vis > .3); U.uFlouOn.value = on ? 1 : 0; if (on) { if (point.force > .01) D.set(point.dist, point.force * 1.6, 1, 0); else D.set(1.6, .9 * vis, 0, vis); mFlou.uniforms.tA.value = net.texture; draw(mFlou, rtFlou); } }
    // 5. bloom
    let src = net, sw = oW, shh = oH; const n = Q.bloom;
    for (let i = 0; i < n; i++) { const m = i ? mDown : mDown0; m.uniforms.tA.value = src.texture; m.uniforms.uPx.value.set(1 / sw, 1 / shh); draw(m, downs[i]); src = downs[i]; sw = src.width; shh = src.height; }
    for (let i = n - 2; i >= 0; i--) { mUp.uniforms.tA.value = src.texture; mUp.uniforms.tB.value = downs[i].texture; mUp.uniforms.uPx.value.set(1 / src.width, 1 / src.height); mUp.uniforms.uMix.value = .62; draw(mUp, ups[i]); src = ups[i]; }
    U.tBloom.value = src.texture;
    // 5 bis. œil : il s'ouvre dans les intérieurs, se ferme face au ciel ; d'un coup après une téléportation
    { const m = mEye.uniforms, E = (film?.grade ?? but).eye, saute = cut || prevPos.distanceToSquared(tmp2) > 9; m.tA.value = downs[n - 1].texture; m.tB.value = eyes[eye].texture; m.uEye.value.set(E[0], .5, E[1], E[2]); m.uRate.value = saute ? 1 : 1 - Math.exp(-real * 1.7); eye ^= 1; draw(mEye, eyes[eye]); U.tExpo.value = eyes[eye].texture; }
    // 6. états et ondes
    const ease = 1 - Math.exp(-real * 14), hp = Math.min(1, Math.max(0, 1 - state.health)); sm.health += (Math.pow(hp, 1.3) - sm.health) * ease;
    for (const k of LISSES) sm[k] += (state[k] - sm[k]) * (k === 'rewind' || k === 'glitch' ? 1 : ease);
    for (const k in pulses) pulses[k].age += k === 'hush' ? real : fx;
    const Z = x => x < .004 ? 0 : x; U.uHealth.value = Z(sm.health); U.uFocus.value = Z(Math.max(sm.focus, pv('focus'))); U.uSpeed.value = Z(Math.min(1, Math.max(sm.speed, pv('speed')))); U.uGlitch.value = Z(Math.max(sm.glitch, pv('glitch')) * (ctx.settings?.flashes === false ? .5 : 1)); U.uRewind.value = Z(sm.rewind); U.uScope.value = Z(sm.scope); U.uDanger.value = Z(Math.max(sm.danger, pv('danger'))); U.uHush.value = pv('hush'); U.uSoftFx.value = ctx.settings?.flashes === false ? .35 : 1;
    for (let i = 0; i < 6; i++) { const s = shocks[i], o = U.uShock.value[i]; s.age += fx; if (s.age >= s.dur) { o.w = 0; continue; } const k = project(s.p, cam); if (!k) { o.w = 0; continue; } const x = s.age / s.dur, r = s.radius * (1 - (1 - x) ** 2.6) * k; o.set(tmp.x * .5 + .5, tmp.y * .5 + .5, r, s.strength * (1 - x) ** 1.3 * Math.min(1, k * s.radius * 2.2)); U.uShockW.value[i].set(Math.max(.012, r * .16 + .01), (1 - x) * s.strength); }
    for (let i = 0; i < 4; i++) { const s = heats[i], o = U.uHeat.value[i]; s.age += fx; const k = s.age < s.dur ? project(s.p, cam) : 0; if (!k) { o.w = 0; continue; } const x = s.age / s.dur; o.set(tmp.x * .5 + .5, tmp.y * .5 + .5, Math.max(.01, s.radius * k), s.strength * Math.min(1, x * 10) * (1 - x)); }
    { frac.age += real; const k = frac.age < frac.dur ? project(frac.p, cam) : 0; if (k) { const x = frac.age / frac.dur; U.uFrac.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5, Math.max(.12, frac.radius * k), frac.strength * (1 - x * x * x)); U.uFracAge.value = frac.age; } else U.uFrac.value.w = 0; }
    // flou de mouvement : vitesse d'obturation constante, coupé aux téléportations
    cut = false;
    U.uMB.value = ctx.settings?.motionBlur && Q.taps > 1 ? Math.min(1.5, (Q.mb || .4) / Math.max(real * 60, .25)) : 0;
    U.uT.value = bootT % 100; U.uExp.value = G.exp * renderer.toneMappingExposure; U.uBloom.value = G.bloom; U.uVig.value = G.vig; U.uSat.value.set(G.sat, G.con); U.uLift.value.fromArray(G.lift); U.uGamma.value.fromArray(G.gam); U.uGain.value.fromArray(G.gain); U.uTint.value.fromArray(G.tint);
    draw(mUber, rtLdr); prevVP.copy(VPn); prevPos.copy(tmp2);
    // 7. affichage : netteté, grain
    impactStep(real, cam); PU.tA.value = rtLdr.texture; PU.uSeed.value = bootT * 7.13 % 1; flashAge += real; const fa = flashAge < flashDur ? flashA * (1 - flashAge / flashDur) ** 1.6 : 0; PU.uFlash.value.set(flashC.r, flashC.g, flashC.b, fa);
    draw(Q.taa ? mPresent : mPresentFx, null);
    renderer.setRenderTarget(null); renderer.autoClear = autoClear; renderer.info.autoReset = autoInfo;
  }

  // --- répétition générale : chaque matériau est dessiné une fois, dans la bonne cible, sous l'écran de chargement
  const cachés = [], larges = [];
  /** Rend tout visible, même hors champ, sauf les volumes de collision et ce qui porte une lampe (leur nombre fait partie des programmes). */
  function montre(o) {
    if (o.isLight || o.userData?.invisible || (o.isMesh && !o.visible && o.userData?.surface)) return; let lampe = false; if (!o.visible) { o.traverse(x => { lampe ||= x.isLight; }); if (lampe) return; cachés.push(o); o.visible = true; }
    if (o.frustumCulled) { larges.push(o); o.frustumCulled = false; } for (const c of o.children) montre(c);
  }
  /** Compile et envoie à la carte tout ce qu'une course peut montrer. sujet : personnage pour la silhouette des images d'impact. Rend le nombre de programmes ajoutés. */
  function rehearse(sujet) {
    resize(); const n0 = renderer.info.programs?.length ?? 0, k = [W, H, gov.level], cam = ctx.camera, S = [ctx.scene, ctx.vfx?.scene, ctx.vfx?.front, ctx.player?.viewmodel?.scene, ctx.env?.weather?.devant].filter(Boolean), auto0 = api.measuring; api.measuring = true;
    try {
      W = 64; H = 36; for (const s of S) montre(s); const vm = ctx.player?.viewmodel, v0 = vm?.visible; if (vm) vm.visible = true;
      for (const i of [0, steps.length - 1]) { gov.level = i; step = steps[i]; aoK = +step.ao; volK = +step.vol; sizes(); W = 64; H = 36; point.force = i ? 0 : 1; figé = true; libre = cam.clone(); libre.updateMatrixWorld(); ctx.scene.updateMatrixWorld(); frame(1 / 60); }
      if (sujet) { const sm = renderer.autoClear; renderer.autoClear = false; silhouette(sujet, cam); renderer.autoClear = sm; } if (vm) vm.visible = v0;
    } finally { figé = false; libre = null; point.force = 0; for (const o of cachés) o.visible = false; for (const o of larges) o.frustumCulled = true; cachés.length = larges.length = 0; [W, H] = k; gov.level = k[2]; step = steps[k[2]]; aoK = +step.ao; volK = +step.vol; sizes(); cut = true; api.measuring = auto0; gov.hold(1.2); }
    return (renderer.info.programs?.length ?? 0) - n0;
  }
  let figé = false, libre = null; // libre : caméra de la répétition, que le tri du décor ne reconnaît pas (il laisse donc tout)

  const api = {
    render, rehearse, measuring: false,
    /** Scène de cinéma (src/cinema) : { scene, optique(cible, profondeur, caméra, l, h), grade, arme, sansAO } ; null en jeu. */
    film: null,
    /** Mise au point : réglages d'étalonnage de l'époque, modifiables en direct. */
    get goal() { return but; },
    /** Mise au point pour une scène filmée : dist en mètres, force 0 (tout net) à 1 (grande ouverture). Hautes et ultra seulement. */
    point,
    /** Mise au point : [ouverture de l'œil, luminance moyenne]. */
    get eye() { const b = new Uint16Array(4); renderer.readRenderTargetPixels(eyes[eye], 0, 0, 1, 1, b); return [THREE.DataUtils.fromHalfFloat(b[0]), THREE.DataUtils.fromHalfFloat(b[1])]; },
    /** À appeler avant une compilation d'avance : les programmes dépendent du type de la cible. */
    bind() { renderer.setRenderTarget(rtScene); },
    /** Images à ne pas compter (chargement, reprise après une pause). */
    hold(s) { gov.hold(s); }, setStep,
    /** Mesures : temps de carte (0 si inconnu), palier, écran, et « une qualité plus basse aiderait » (à appliquer entre deux courses). */
    get perf() { return { gpu: gpuMs, step: gov.level, steps: steps.length, hz: Math.round(1 / gov.refresh), lower: gov.lower && qName !== 'low' }; }, resize: () => { W = 0; resize(); }, setQuality, impactFrame, state,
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
    get info() { return { quality: qName, width: w, height: h, sortie: [oW, oH], scale: w / W, step: gov.level, impact: imp.on, volume: volOn }; },
  };
  setQuality(ctx.settings?.quality); resize(); return api;
}
