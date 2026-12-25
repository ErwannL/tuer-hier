// Environnement complet : relief, forêt, rochers, herbe, lac, ciel, lumière, brume, météo. Voir docs/CONTRATS.md.
import * as THREE from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { MAP } from './layout.js';
import { LOOK } from './eras.js';
import { U, FOG, patchFog, makeNoise } from './shared.js';
import { terrainHeight, pathDistance, terrainNormal } from './heightmap.js';
import { packLayers, groundMaterial } from './groundmat.js';
import { buildTerrain } from './terrain.js';
import { buildRocks } from './rocks.js';
import { buildForest } from './trees.js';
import { buildGrass } from './grass.js';
import { buildSky } from './sky.js';
import { buildWater } from './water.js';
import { buildWeather } from './weather.js';
import { createTextures } from './textures.js';

patchFog(); // dès l'import : tout matériau compilé ensuite connaît le brouillard en hauteur
const pause = () => new Promise(r => setTimeout(r, 0)); // laisse respirer la barre de chargement

export async function createEnvironment(ctx) {
  const { renderer, scene, settings } = ctx, group = new THREE.Group(); group.name = 'environnement';
  const textures = ctx.textures ||= createTextures(ctx), q0 = settings.quality;
  renderer.shadowMap.enabled = true; if (renderer.shadowMap.type === THREE.BasicShadowMap) renderer.shadowMap.type = THREE.PCFShadowMap;
  if (ctx.camera.far < 3000) { ctx.camera.far = 3000; ctx.camera.updateProjectionMatrix(); }

  // --- ressources
  const [far] = await Promise.all([new THREE.FileLoader(ctx.loader).setResponseType('arraybuffer').loadAsync('assets/world/far.bin'), textures.preload(['rock', 'mossrock', 'grassrock', 'forest', 'snow', 'sandstone', 'bark'])]);
  U.uNear.value = textures.load('assets/world/near.webp', { repeat: false }); U.uFar.value = textures.load('assets/world/far.webp', { repeat: false }); for (const t of [U.uNear.value, U.uFar.value]) { t.flipY = false; t.needsUpdate = true; }
  const fir = textures.load('assets/world/fir.webp', { srgb: true, repeat: false }); await textures.ready(); fir.needsUpdate = true;
  U.uNoise.value = makeNoise(); await pause();
  const layers = packLayers(textures, q0 === 'low' ? 512 : 1024, Math.min(renderer.capabilities.getMaxAnisotropy(), { low: 2, medium: 4, high: 6, ultra: 12 }[q0] || 6)); await pause();
  const ground = groundMaterial(layers, 'terrain', q0), rockMat = groundMaterial(layers, 'rock', q0);

  // --- décor
  const terrain = buildTerrain(ctx, ground, far, U); await pause();
  const rocks = buildRocks(ctx, rockMat, terrain); await pause();
  const forest = buildForest(ctx, terrain, fir, textures); terrain.stampTrees(forest.items); await pause();
  const grass = buildGrass(ctx), water = buildWater(), sky = buildSky(ctx);
  const env = { group, terrain, water, sky };
  const weather = buildWeather(ctx, env);
  group.add(sky.mesh, terrain.group, rocks.group, forest.group, grass.mesh, water.mesh, weather.group);

  // --- parois invisibles au bord de la carte (le lac continue au-delà)
  const S = MAP.size / 2 - 2, wall = new THREE.BufferGeometry(); wall.setAttribute('position', new THREE.Float32BufferAttribute([-S, -20, -S, S, -20, -S, S, -20, S, -S, -20, S, -S, 160, -S, S, 160, -S, S, 160, S, -S, 160, S], 3)); wall.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
  const bounds = new THREE.Mesh(wall, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); bounds.visible = false; bounds.name = 'col-bord'; bounds.userData = { surface: 'rock', noShadow: true, invisible: true };
  const colliders = [terrain.collider, rocks.collider, forest.collider, bounds]; for (const c of colliders) { c.userData.noShadow = true; group.add(c); }

  // --- lumière : soleil (ou lune) à deux cascades, calées sur la grille de texels par three
  const sun = new SunLight(0xffffff, 3); sun.castShadow = true; sun.shadow.camera.near = 0.5; const fill = new THREE.HemisphereLight(0xffffff, 0x444444, 0); group.add(sun, fill);
  const sunDir = new THREE.Vector3(0, 1, 0), wind = U.uWind.value; scene.fog = new THREE.FogExp2(0x000000, 0.001);
  function quality() {
    const q = settings.quality, [size, dist] = { low: [1024, 70], medium: [1536, 95], high: [2048, 130], ultra: [3072, 170] }[q] || [2048, 130];
    sun.castShadow = true; sun.shadow.camera.far = dist; if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.05; sun.shadow.radius = 1.6;
    grass.setQuality(q); forest.setQuality(q); rocks.setScale({ low: 0.5, medium: 0.8, high: 1, ultra: 1.4 }[q] || 1);
  }
  quality(); ctx.events?.on('settings', () => { quality(); if (era) weather.set(LOOK[era], ambOf(LOOK[era])); });

  // --- captures du décor : éclairage ambiant (PMREM) et reflet du lac
  const pmrem = new THREE.PMREMGenerator(renderer), envCube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }), envCam = new THREE.CubeCamera(0.5, 4000, envCube), lakeCam = new THREE.CubeCamera(0.5, 4000, water.cube), cache = {};
  envCam.position.set(6, 46, 10); lakeCam.position.set(0, 3, 214); let era = null, baked = false;
  function capture(cam, hidden) {
    const vis = hidden.map(o => o.visible); hidden.forEach(o => { o.visible = false; }); const sh = renderer.shadowMap.autoUpdate, tm = renderer.toneMapping, keep = U.uCam.value.clone(), cs = sun.castShadow, p = group.parent; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping; sun.castShadow = false; U.uCam.value.copy(cam.position);
    terrain.update(cam.position); capScene.children.length = 0; capScene.children.push(group); capScene.fog = scene.fog; capScene.environment = scene.environment; capScene.environmentIntensity = scene.environmentIntensity; group.updateMatrixWorld(true); cam.updateMatrixWorld(true);
    cam.update(renderer, capScene); capScene.children.length = 0; group.parent = p;
    renderer.shadowMap.autoUpdate = sh; renderer.toneMapping = tm; sun.castShadow = cs; U.uCam.value.copy(keep); hidden.forEach((o, i) => { o.visible = vis[i]; });
  }
  const capScene = new THREE.Scene();
  const ambOf = L => { const s = L.sky, e = L.env, l = L.sun.power * Math.max(0.15, Math.sin(L.sun.el)); return [0, 1, 2].map(i => (0.5 * (s.zenith[i] + s.horizon[i]) + 0.4 * L.fog.color[i]) * e + L.sun.color[i] * l * 0.16); };

  /** Bascule d'époque. Les cartes d'environnement sont gardées en mémoire. */
  async function setEra(id) {
    const L = LOOK[id] || LOOK.nuit; era = LOOK[id] ? id : 'nuit'; await sky.set(L);
    const c = Math.cos(L.sun.el); sunDir.set(Math.cos(L.sun.az) * c, Math.sin(L.sun.el), Math.sin(L.sun.az) * c).normalize(); sun.position.copy(sunDir); sun.color.setRGB(...L.sun.color); sun.intensity = L.sun.power;
    fill.color.setRGB(L.fill[0], L.fill[1], L.fill[2]); fill.groundColor.copy(fill.color).multiplyScalar(0.35); fill.intensity = L.fill[3];
    U.uSunDir.value.copy(sunDir); U.uSunCol.value.setRGB(...L.sun.color).multiplyScalar(L.sun.power); U.uSnow.value = L.snow; U.uWet.value = L.wet; wind.fromArray(L.wind); U.uFlash.value = 0;
    U.uGrassTint.value.setRGB(...L.tint.grass); U.uGroundTint.value.setRGB(...L.tint.ground); U.uRockTint.value.setRGB(...L.tint.rock); U.uTreeTint.value.setRGB(...L.tint.tree);
    scene.fog.color.setRGB(...L.fog.color); scene.fog.density = L.fog.density; Object.assign(FOG.a, { x: L.fog.a, y: L.fog.k, z: L.fog.y, w: L.fog.glow }); Object.assign(FOG.sun, { x: sunDir.x, y: sunDir.y, z: sunDir.z }); Object.assign(FOG.col, { x: L.fog.glowColor[0], y: L.fog.glowColor[1], z: L.fog.glowColor[2] });
    scene.background = null; water.set(L); const amb = ambOf(L); water.uniforms.uAmb.value.fromArray(amb); weather.set(L, amb); envLevel = L.env; scene.environmentIntensity = L.env;
    terrain.collider.userData.surface = L.snow ? 'snow' : 'grass'; strikeIn = 3 + Math.random() * 5; flashT = 9;
    if (!baked) { forest.bake(renderer); baked = true; }
    if (!cache[era]) { // le ciel seul éclaire d'abord le décor, puis le décor éclairé devient l'ambiance
      scene.environment = null; const others = group.children.filter(o => o !== sky.mesh && o !== sun && o !== fill); capture(envCam, others); const a = pmrem.fromCubemap(envCube.texture); scene.environment = a.texture;
      capture(envCam, [grass.mesh, weather.group, rocks.group]); const b = pmrem.fromCubemap(envCube.texture); a.dispose(); cache[era] = b;
    }
    scene.environment = cache[era].texture; capture(lakeCam, [grass.mesh, weather.group, water.mesh]); terrain.update(ctx.camera.position); weather.updateRoof(true);
    ctx.events?.emit('envEra', { id: era });
  }

  // --- éclairs
  let envLevel = 1, strikeIn = 4, flashT = 9, near = 1; const bdir = new THREE.Vector3();
  /** Déclenche un éclair ; émet `lightning { delay }` (retard du tonnerre en secondes). */
  function lightning() {
    const a = Math.random() < 0.6 ? Math.atan2(-Math.cos(ctx.camera.rotation.y), -Math.sin(ctx.camera.rotation.y)) + (Math.random() - 0.5) * 1.3 : Math.random() * 6.283, d = 420 + Math.random() * 620;
    bdir.set(Math.cos(a), 0, Math.sin(a)); sky.uniforms.uFlashDir.value.set(bdir.x, 0.35, bdir.z); weather.strike(ctx.camera.position, bdir, d); near = 1.25 - d / 1600; flashT = 0; ctx.events?.emit('lightning', { delay: d / 340 });
  }
  const pulse = t => t > 0.75 ? 0 : settings.flashes === false ? 0.35 * Math.sin(Math.min(1, t / 0.75) * Math.PI) : Math.max(Math.exp(-t * 22), t > 0.09 ? 0.85 * Math.exp(-(t - 0.09) * 9) : 0, t > 0.26 ? 0.4 * Math.exp(-(t - 0.26) * 8) : 0);

  let time = 0;
  function update(dt) {
    if (!era) return; const L = LOOK[era], cam = ctx.camera; time += dt; U.uTime.value = time; cam.getWorldPosition(U.uCam.value); const c = U.uCam.value;
    terrain.update(c); rocks.update(c); forest.update(c); weather.update(dt);
    if (era === 'nuit') { strikeIn -= dt; if (strikeIn <= 0) { strikeIn = 7 + Math.random() * 13; lightning(); } }
    if (flashT < 2) { flashT += dt; const f = pulse(flashT) * near; U.uFlash.value = f; weather.boltLevel(flashT < 0.5 ? Math.max(f, 0.15) : 0); scene.environmentIntensity = envLevel * (1 + f * 4.5); sun.intensity = L.sun.power * (1 + f * 0.8); if (flashT >= 2) { U.uFlash.value = 0; sun.intensity = L.sun.power; scene.environmentIntensity = envLevel; } }
  }
  const nn = [0, 1, 0];
  function surfaceAt(x, z) {
    terrainNormal(x, z, nn); const y = terrainHeight(x, z); if (nn[1] < 0.72) return 'rock'; if (era && LOOK[era].snow) return 'snow';
    return pathDistance(x, z) < 2.6 || (z > 165 && y < 2) ? 'dirt' : nn[1] < 0.82 ? 'rock' : 'grass';
  }
  terrain.collider.userData.surfaceAt = surfaceAt; // précise la matière du sol selon le point touché
  scene.add(group);
  return Object.assign(env, { colliders, setEra, update, sunDir, sun, fill, lightning, surfaceAt, wind, forest, rocks, grass, weather, refreshRoofs: () => weather.updateRoof(true), get era() { return era; } });
}
