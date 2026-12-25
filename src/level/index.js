// Fabrique du niveau. Tout est reconstruit à chaque époque (déterministe) ; les tableaux colliders, movers, cover et lore
// gardent la même identité : après `await level.setEra(id)`, relancer `physics.build(level.colliders, level.movers)`.
import * as THREE from 'three';
import { ERAS } from '../world/layout.js';
import { terrainHeight } from '../world/heightmap.js';
import { Kit } from './builder.js';
import { createMaterials } from './materials.js';
import { createMachine } from './machine.js';
import { ZONES } from './zones/index.js';
import { guardPosts } from './posts.js';
import { LORE_SPOTS, loreGeometry } from './lore.js';

const NO_CAST = new Set(['decal', 'glass', 'lamp', 'led', 'window', 'core', 'asphalt']);
const REAL = { low: 3, medium: 5, high: 7, ultra: 7 }; // + la lumière du cœur

/** Construit la géométrie sans matière ni contexte graphique (utilisé aussi par dev/level/verify.mjs). */
export function buildKit(eraId) {
  const era = ERAS[eraId] ? eraId : 'nuit', k = new Kit({ era, decay: ERAS[era].decay, seed: 1965, H: terrainHeight });
  for (const z of ZONES) z(k);
  return k;
}
export function collidersOf(k, mat) {
  return [...k.coll].map(([surface, b]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.out, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.name = 'collision:' + surface; m.userData.surface = surface; m.visible = false; m.updateMatrixWorld(true); return m; });
}

export async function createLevel(ctx) {
  const group = new THREE.Group(); group.name = 'niveau'; ctx.scene?.add(group);
  const mats = createMaterials(ctx), { M, U } = mats, cmat = new THREE.MeshBasicMaterial();
  const colliders = [], movers = [], cover = [], lore = []; let machine = null, lamps = [], lampOn = 1, era = null, posts = null;
  const lights = [], pool = []; const nReal = REAL[ctx.settings?.quality] ?? 7;
  const coreLight = new THREE.PointLight(0xa6dcf0, 0, 90, 1.4); coreLight.position.set(0, 64, 0); group.add(coreLight); lights.push(coreLight);
  for (let i = 0; i < nReal; i++) { const l = new THREE.PointLight(0xffd0a0, 0, 16, 1.8); l.userData.lamp = null; group.add(l); lights.push(l); pool.push(l); }
  const loreMesh = new THREE.InstancedMesh(loreGeometry(), M.paint, LORE_SPOTS.length), loreLed = new THREE.InstancedMesh(new THREE.BoxGeometry(.03, .012, .03), M.led, LORE_SPOTS.length);
  { const c = new Float32Array(24 * 4); for (let i = 0; i < 24; i++) c.set([1, .3, .1, .55], i * 4); loreLed.geometry.setAttribute('color', new THREE.BufferAttribute(c, 4)); }
  loreMesh.frustumCulled = loreLed.frustumCulled = false; group.add(loreMesh, loreLed);
  let dyn = new THREE.Group(); group.add(dyn);

  function clear() { group.remove(dyn); dyn.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); machine?.dispose(); machine = null; for (const c of colliders) c.geometry.dispose(); colliders.length = movers.length = cover.length = lore.length = 0; dyn = new THREE.Group(); }

  async function setEra(id) {
    if (!ERAS[id]) id = 'nuit'; if (id === era) return; clear(); era = id; const E = ERAS[id];
    const k = buildKit(id);
    for (const b of k.buckets.values()) { const m = new THREE.Mesh(b.geometry(), M[b.mat]); m.name = b.zone + ':' + b.mat; m.castShadow = !NO_CAST.has(b.mat); m.receiveShadow = b.mat !== 'lamp' && b.mat !== 'led'; m.matrixAutoUpdate = false; if (b.mat === 'decal') m.renderOrder = 1; if (b.mat === 'glass') m.renderOrder = 3; dyn.add(m); }
    for (const s of k.dyn) {
      if (s.type === 'machine') { machine = createMachine(M, s.y, E.decay); dyn.add(machine.group); }
      if (s.type === 'instances') { const im = new THREE.InstancedMesh(s.geometry, M[s.mat], s.matrices.length); s.matrices.forEach((m, i) => { im.setMatrixAt(i, m); if (s.colors) im.setColorAt(i, s.colors[i]); }); im.castShadow = !!s.cast; im.receiveShadow = true; im.name = s.name || 'instances'; im.computeBoundingSphere(); dyn.add(im); }
    }
    colliders.push(...collidersOf(k, cmat));
    for (const mv of k.movers) { const mesh = new THREE.Group(); for (const b of mv.kit.buckets.values()) { const m = new THREE.Mesh(b.geometry(), M[b.mat]); m.castShadow = !NO_CAST.has(b.mat); m.receiveShadow = true; mesh.add(m); } mesh.name = 'mobile'; dyn.add(mesh); movers.push({ mesh, size: mv.size, surface: mv.surface, at: mv.at }); }
    cover.push(...k.cover); lore.push(...LORE_SPOTS.map(s => ({ ...s, pos: s.at(k) }))); posts = guardPosts(k);
    const mt = new THREE.Matrix4(); lore.forEach((l, i) => { mt.makeRotationY(l.yaw || 0).setPosition(l.pos[0], l.pos[1], l.pos[2]); loreMesh.setMatrixAt(i, mt); mt.setPosition(l.pos[0], l.pos[1] + .062, l.pos[2]); loreLed.setMatrixAt(i, mt); }); loreMesh.instanceMatrix.needsUpdate = loreLed.instanceMatrix.needsUpdate = true;
    group.add(dyn); mats.setWeather(E.weather, E.decay, E.time); lampOn = { night: 1, dusk: .8, noon: 0, winter: .45, morning: .55 }[E.time] ?? 1; lamps = k.lamps;
    coreLight.intensity = { night: 420, dusk: 170, noon: 0, winter: 45, morning: 30 }[E.time]; coreLight.position.y = machine ? machine.group.position.y : 64;
    for (const l of pool) { l.userData.lamp = null; l.intensity = 0; } acc = 1; update(0);
  }

  // Réserve de lumières : les lampes les plus proches de la caméra reçoivent une vraie lumière, avec fondu.
  let acc = 1, T = 0; const best = [], cam = new THREE.Vector3(), fwd = new THREE.Vector3(), q = new THREE.Quaternion();
  function assign() {
    for (const l of lamps) { const dx = l.x - cam.x, dy = l.y - cam.y, dz = l.z - cam.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); l.score = d - Math.max(-6, Math.min(14, (dx * fwd.x + dy * fwd.y + dz * fwd.z) * .45)) - (l.used ? 3 : 0); }
    best.length = 0; for (const l of lamps) { if (l.score > 60) continue; let i = best.length; while (i && best[i - 1].score > l.score) i--; if (i < nReal) { best.splice(i, 0, l); if (best.length > nReal) best.pop(); } }
    for (const p of pool) { const l = p.userData.lamp; if (l && !best.includes(l)) p.userData.out = true; }
    for (const l of best) { if (l.used) continue; const p = pool.find(p => !p.userData.lamp); if (!p) break; p.userData.lamp = l; p.userData.out = false; l.used = true; p.position.set(l.x, l.y, l.z); p.color.setHex(l.color); p.distance = l.range; }
  }
  function update(dt) {
    const real = ctx.clock?.realDt ?? dt; T += dt; U.uTime.value = T; const t = ctx.clock?.t ?? T;
    for (const m of movers) m.at(t, m.mesh.position, m.mesh.quaternion);
    machine?.update(T);
    if (!ctx.camera) return; ctx.camera.getWorldPosition(cam); fwd.set(0, 0, -1).applyQuaternion(ctx.camera.getWorldQuaternion(q));
    if (lampOn > 0) { acc += real || dt; if (acc > .2) { acc = 0; assign(); } }
    const f = Math.min(1, (real || dt || 1) * 5);
    for (const p of pool) { const l = p.userData.lamp; if (!l) continue; let want = p.userData.out || !lampOn ? 0 : l.power * 46 * lampOn; if (l.flick) { const s = Math.floor(T * 13 + l.flick); want *= (Math.abs(Math.sin(s * 12.9898 + l.flick) * 43758.5) % 1) > .32 ? 1 : .06; } p.intensity += (want - p.intensity) * (l.flick ? 1 : f); if (p.userData.out && p.intensity < .4) { p.intensity = 0; l.used = false; p.userData.lamp = null; p.userData.out = false; } }
  }
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const n of ['pickup', 'loreHide']) ctx.events?.on(n, ({ id }) => { const i = lore.findIndex(l => l.id === id); if (i < 0) return; loreMesh.setMatrixAt(i, zero); loreLed.setMatrixAt(i, zero); loreMesh.instanceMatrix.needsUpdate = loreLed.instanceMatrix.needsUpdate = true; });

  await setEra(ctx.era || 'nuit');
  return { group, colliders, movers, cover, lore, lights, setEra, update, guardPosts: (eraId, d = .5, spawn) => posts(eraId, d, spawn), materials: M, dispose() { clear(); mats.dispose(); group.removeFromParent(); } };
}
