// Banc d'essai : node tools/shot.mjs dev/world/main.js shots/world nuit-quai,zenith-aerien
import * as THREE from 'three';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createEnvironment } from '../../src/world/environment.js';
import { createTextures } from '../../src/world/textures.js';
import { terrainHeight } from '../../src/world/heightmap.js';
import { Emitter } from '../../src/core/emitter.js';
import { SPAWNS, CORE } from '../../src/world/layout.js';
const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, antialias: false }); r.setSize(innerWidth, innerHeight); document.body.append(r.domElement); r.toneMapping = THREE.AgXToneMapping; r.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 2000); camera.rotation.order = 'YXZ'; scene.add(camera);
const ctx = { renderer: r, scene, camera, events: new Emitter(), settings: { quality: window.Q || 'high', flashes: true }, loader: new THREE.LoadingManager() }; ctx.textures = createTextures(ctx);
const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 }), out = new OutputPass();
// repère du Noyau
const lv = new THREE.Group(), con = new THREE.MeshStandardMaterial({ color: 0x77756f, roughness: 0.85 }), cyl = (R, y0, y1) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, y1 - y0, 48), con); m.position.y = (y0 + y1) / 2; m.castShadow = m.receiveShadow = true; lv.add(m); };
if (!location.hash) cyl(46, 18, CORE.plazaY); cyl(24, 20, CORE.terraceY); cyl(9, 26, 64); cyl(15, 33, 34); ctx.level = { group: lv }; scene.add(lv);
let env; const T = {};
window.ready = (async () => { const t = performance.now(); env = ctx.env = await createEnvironment(ctx); T.create = performance.now() - t | 0; })();
const EXPO = { nuit: 1.9, crepuscule: 1.4, zenith: 1.25, neige: 1.3, aube: 1.4, averse: 1.55, soir: 1.38, sables: 1.22, tempete: 1.45 };
const V = { rive: [[-52, 2.4, 176], [-40, 0, 190]], onde: [[-56, 3.4, 172], [-90, 14, 300]], clair: [[-150, null, 66], [-160, 22.4, 50]], v1: [[0, 26, 150], [-60, 20, -60]], v2: [[-150, 34, -60], [-250, 60, -110]], v3: [[0, 6, 200], [40, 9, 420]], d1: [[60, 30, 150], [-40, 14, -60]], d2: [[90, 3, 60], [82, 0.5, 50]], pied: [[-120, .5, 48, 1], [-119.4, -.05, 48, 1]], pied2: [[0, .7, 165, 1], [0, -.05, 164.2, 1]], caillou: [[70, .6, 78, 1], [71, 0, 77.2, 1]], bloc: [[-34, null, 100], [-30, 10, 92]], mont: [[-60, 60, 120], [-420, 130, -260]], pin: [[-146, null, 72], [-120, 26, 60]], pin2: [[-150, null, 66], [-150, 24, 40]], abri: [[12, 27.7, 0], [40, 30, 25]], hall: [[-168, null, 40], [-60, 30, 10]], aerien: [[-150, 150, 235], [0, 10, 0]], lac: [[-70, 5, 196], [60, 14, -40]], gouffre: [[62, 34, -62], [120, 0, 10]], sol: [[-120, null, 48], [-80, 21, 22]], sapin: [[-150, null, 66], [-120, 30, 30]], roche: [[70, null, 78], [90, 12, 60]], sud: [[0, 36, 30], [10, 30, 220]], large: [[-60, 70, 120], [40, 40, -300]] };
window.shot = async name => {
  if (name === 'bas') { ctx.settings.quality = 'low'; ctx.events.emit('settings', { settings: ctx.settings }); return; }
  if (name === 'collision') { const rc = new THREE.Raycaster(), d = new THREE.Vector3(0, -1, 0); let m = 0, n = 0; const vis = env.terrain.group.children.filter(o => o.name !== 'lointain'); for (let i = 0; i < 12; i++) { const x = Math.sin(i * 9.1) * 200, z = Math.cos(i * 5.3) * 200; rc.set(new THREE.Vector3(x, 300, z), d); const c = rc.intersectObject(env.colliders[0])[0]; m = Math.max(m, Math.abs(c.point.y - terrainHeight(x, z))); n += env.surfaceAt(x, z) + ' '; } return { ecartMax: m, n, tris: env.colliders.map(c => c.geometry.index.count / 3), arbres: env.forest.items.length, rochers: env.rocks.items.length }; }
  if (name === 'compte') { const o = {}, L = { terrain: env.terrain.group, rochers: env.rocks.group, foret: env.forest.group, herbe: env.grass.mesh, meteo: env.weather.group, niveau: lv }; const m = () => { r.info.reset(); r.setRenderTarget(rt); r.render(scene, camera); return [r.info.render.calls, r.info.render.triangles]; }; const t = m(); for (const k in L) { L[k].visible = false; const n = m(); L[k].visible = true; o[k] = [t[0] - n[0], t[1] - n[1]]; } return { total: t, ...o }; }
  const [era, view, opt] = name.split('-'); let t = performance.now(); if (env.era !== era) await env.setEra(era); T[era] = performance.now() - t | 0;
  if (SPAWNS[view]) { const s = SPAWNS[view]; camera.position.set(s.pos[0], s.pos[1] + 1.7, s.pos[2]); camera.rotation.set(0.02, s.yaw, 0); if (opt === 'core') camera.lookAt(0, 34, 0); } else { const roc = /^rocher(\d?)/.exec(view), it = roc && env.rocks.items.filter(i => i.size > 1.6 && i.size < 3 && Math.max(Math.abs(i.x), Math.abs(i.z)) < 200)[+roc[1] * 7 + 3], [p, l] = it ? [[it.x + it.size * 1.9, it.y + it.size * 1.1, it.z + it.size * 1.6], [it.x, it.y, it.z]] : V[view].map(q => q[3] ? [q[0], terrainHeight(q[0], q[2]) + q[1], q[2]] : q); camera.position.set(p[0], p[1] ?? terrainHeight(p[0], p[2]) + 1.7, p[2]); camera.lookAt(...l); }
  camera.updateMatrixWorld(); for (let i = 0; i < 40; i++) env.update(1 / 60); if (opt === 'eclair') { env.lightning(); env.update(0.02); }
  r.info.reset(); r.setRenderTarget(rt); r.render(scene, camera); const i = { ...r.info.render }; r.setRenderTarget(null); out.renderToScreen = true; r.toneMappingExposure = EXPO[era] ?? 1.3; out.render(r, null, rt); return { dc: i.calls, tri: i.triangles, ...T };
};
