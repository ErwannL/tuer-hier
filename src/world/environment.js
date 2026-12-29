// Environnement complet : relief, forêt, rochers, herbe, lac, ciel, lumière, brume, météo. Voir docs/CONTRATS.md.
import * as THREE from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { CORE, SITES, siteDe } from './layout.js'; import { INSTITUT } from './institut.js'; import { charger } from '../sites/index.js';
import { LOOK } from './eras.js';
import { U, FOG, patchFog, makeNoise } from './shared.js';
import { pathDistance, terrainNormal, terrainHeight } from './heightmap.js';
import { packLayers, groundMaterial } from './groundmat.js';
import { buildTerrainLent } from './terrain.js';
import { Vue, TroncOmbre, COUCHE_OMBRE, regrouperNiveau, piedsDeMurs } from './lots.js';
import { buildRocks } from './rocks.js'; import { chargeRoches } from './roches.js'; import { chargeSapins } from './sapins.js'; import { chargeLot, matiereLot } from './lots-ph.js';
import { buildForest } from './trees.js';
import { buildGrass } from './grass.js';
import { buildSky } from './sky.js';
import { buildWater } from './water.js';
import { buildWeather } from './weather.js';
import { createSondes } from './sondes.js'; import { SONDES } from './shared.js';
import { createTextures } from './textures.js'; import { souffle } from '../core/souffle.js'; import { avancer, enPaquets, ranger, rappeler } from '../core/ressources.js';

patchFog(); // dès l'import : tout matériau compilé ensuite connaît le brouillard en hauteur
const pause = () => souffle(true); // laisse respirer la barre de chargement
const T0 = o => Object.assign(o, { uHeight: { value: null }, uMask: { value: null } }); // un relief écrit ses textures ici, pas encore dans les uniformes du monde

export async function createEnvironment(ctx) {
  const { renderer, scene, settings } = ctx, group = new THREE.Group(); group.name = 'environnement';
  const textures = ctx.textures ||= createTextures(ctx), q0 = settings.quality;
  renderer.shadowMap.enabled = true; if (renderer.shadowMap.type === THREE.BasicShadowMap) renderer.shadowMap.type = THREE.PCFShadowMap;
  if (ctx.camera.far < 3000) { ctx.camera.far = 3000; ctx.camera.updateProjectionMatrix(); }

  // --- ressources
  const [far] = await Promise.all([new THREE.FileLoader(ctx.loader).setResponseType('arraybuffer').loadAsync('assets/world/far.bin'), textures.preload(['rock', 'mossrock', 'grassrock', 'forest', 'snow', 'sandstone', 'bark'])]);
  U.uNear.value = textures.load('assets/world/near.webp', { repeat: false }); U.uFar.value = textures.load('assets/world/far.webp', { repeat: false }); for (const t of [U.uNear.value, U.uFar.value]) { t.flipY = false; t.needsUpdate = true; }
  const proche = U.uNear.value; await textures.ready();
  U.uNoise.value = makeNoise(); U.uPied.value = new THREE.DataTexture(new Uint8Array(4), 1, 1); U.uPied.value.needsUpdate = true; await pause();
  const layers = await packLayers(textures, enPaquets || q0 === 'low' ? 512 : 1024, Math.min(renderer.capabilities.getMaxAnisotropy(), { low: 2, medium: 4, high: 6, ultra: 12 }[q0] || 6), renderer); // en paquets : petites couches d'abord, main.js demande les grandes ensuite
  const ground = groundMaterial(layers, 'terrain', q0), rockMat = groundMaterial(layers, 'rock', q0);

  // --- décor : un paquet par site, construit la première fois qu'on y va
  const sky = buildSky(ctx), env = { group, sky }, weather = buildWeather(ctx, env), cherche = new Map(), GARDES = (globalThis.navigator?.deviceMemory ?? 8) < 8 ? 1 : 2; group.add(sky.mesh, weather.group); let P = null;
  /** Paquet « nature » d'un site. L'Institut est construit ici, les autres par src/sites/<id>/nature.js. Contrat complet : docs/CONTRATS.md, « Sites ». */
  function paquet(id) {
    let p = cherche.get(id); if (p) cherche.delete(id); else p = batir(id).then(finir, e => { cherche.delete(id); throw e; });
    cherche.set(id, p); return p; // le dernier demandé est en queue
  }
  async function batir(id) { avancer(id).catch(() => {}); await rappeler(id); return id === 'institut' ? institut() : (await charger(id)).nature(ctx, { U, ground, rockMat, layers, textures, far, buildTerrain: buildTerrainLent, bord, pause, creerEau: buildWater }); }
  /** Garde en mémoire le site courant et le dernier demandé ; les autres rendent géométries, images et collisions. Un site quitté se rebâtit à la prochaine visite. */
  async function menage() {
    for (const id of [...cherche.keys()]) { if (cherche.size <= GARDES) break; const q = cherche.get(id); if (id === P?.site.id) continue; const p = await q; if (id === P?.site.id || cherche.get(id) !== q) continue; cherche.delete(id); ctx.level?.oublier(id);
      p.group.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (!o.isMesh && !o.isPoints) return; o.geometry.dispose(); for (const m of [o.material].flat()) if (m !== ground && m !== rockMat) m.dispose(); });
      for (const x of [p.hauteur, p.masque, p.uNear, p.water?.cube, ...(p.reserve ?? [])]) x?.dispose(); p.group.clear(); ranger(id); }
  }
  function finir(p) { for (const c of p.colliders) { c.userData.noShadow = true; p.group.add(c); } return p; }
  /** Parois invisibles au bord d'un site. */
  function bord(size, bas = -40, haut = 160) { const S = size / 2 - 2, wall = new THREE.BufferGeometry(); wall.setAttribute('position', new THREE.Float32BufferAttribute([-S, bas, -S, S, bas, -S, S, bas, S, -S, bas, S, -S, haut, -S, S, haut, -S, S, haut, S, -S, haut, S], 3)); wall.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]); const b = new THREE.Mesh(wall, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); b.visible = false; b.name = 'col-bord'; b.userData = { surface: 'rock', noShadow: true, invisible: true }; return b; }
  async function institut() {
  const g = new THREE.Group(); g.name = 'nature:institut'; const T = {}, fir = textures.load('assets/world/sapins.webp', { srgb: true, repeat: false }); textures.load('assets/world/sapins_n.webp', { repeat: false }); await textures.ready(); fir.needsUpdate = true; const terrain = await buildTerrainLent(ctx, ground, far, T0(T), INSTITUT); await pause();
  const [scans, bois] = await Promise.all([chargeRoches(ctx, textures, 'foret'), chargeLot(ctx, textures, 'sousbois')]), rocks = buildRocks(ctx, groundMaterial(layers, 'rock', settings.quality, scans), terrain, scans, bois, matiereLot(bois, 'feuille', { vent: .8 })); await pause();
  const forest = buildForest(ctx, terrain, fir, textures, await chargeSapins(ctx)); terrain.stampTrees(forest.items); await pause();
  U.uHeight.value ??= T.uHeight.value; U.uMask.value ??= T.uMask.value; const grass = buildGrass(ctx, terrain.mask, T); await pause(); const water = buildWater(); g.add(terrain.group, rocks.group, forest.group, grass.mesh, water.mesh); forest.bake(renderer);
  return { site: INSTITUT, group: g, terrain, rocks, forest, grass, water, sol: terrain.sol, cassables: forest.cassables, colliders: [terrain.collider, rocks.collider, forest.collider, bord(INSTITUT.size, -20)], hauteur: T.uHeight.value, masque: T.uMask.value, capture: [6, 46, 10], reflet: [0, 3, 214], reserve: [...forest.cibles, scans.uScan.value, scans.uScanN.value, bois.map, bois.rel], cache: [grass.mesh, rocks.group], cacheReflet: [grass.mesh, water.mesh],
    solPied: (x, z) => Math.hypot(x, z) < 46 ? CORE.plazaY : terrain.meshY(x, z),
    update(c) { rocks.update(c); forest.update(c); }, couper(v) { forest.couper(v); rocks.couper(v); grass.couper(v); }, couperTout(v) { rocks.couper(v); forest.couper(v); }, couperOmbre(i, v) { forest.couperOmbre(i, v); rocks.couperOmbre(i, v); }, qualite(q, R) { grass.setQuality(q); forest.setQuality(R.arbres); rocks.setScale(R.pierres); },
    epoque(L) { water.set(L); terrain.collider.userData.surface = L.snow ? 'snow' : 'grass'; terrain.collider.userData.surfaceAt = (x, z) => this.surfaceAt(x, z, L); },
    surfaceAt(x, z, L) { terrainNormal(x, z, nn); const y = terrainHeight(x, z); if (nn[1] < 0.72) return 'rock'; if (L?.snow) return 'snow'; return pathDistance(x, z) < 2.6 || (z > 165 && y < 2) ? 'dirt' : nn[1] < 0.82 ? 'rock' : 'grass'; } };
  }

  const nn = [0, 1, 0], colliders = [];

  // --- lumière : soleil (ou lune) à deux cascades, calées sur la grille de texels par three
  const sun = new SunLight(0xffffff, 3); sun.castShadow = true; sun.shadow.camera.near = 0.5; const fill = new THREE.HemisphereLight(0xffffff, 0x444444, 0); group.add(sun, fill);
  const sunDir = new THREE.Vector3(0, 1, 0), wind = U.uWind.value; scene.fog = new THREE.FogExp2(0x000000, 0.001);
  // --- tri par vue : ce qui est hors champ, ou trop petit pour un pixel, n'est pas envoyé ; pareil pour les ombres qui n'entrent pas dans l'image
  const REGL = { // ombre : [taille, portée, une image sur deux], angle : taille apparente minimale (rad), mini : plus petit morceau projetant une ombre (m), par cascade
    low: { ombre: [1024, 62, true], angle: 0.009, mini: [0.6, 3], arbres: 0.6, pierres: 0.5 }, medium: { ombre: [1536, 90, true], angle: 0.0035, mini: [0.25, 1.2], arbres: 0.8, pierres: 0.8 },
    high: { ombre: [2048, 125, false], angle: 0.0032, mini: [0.16, 0.85], arbres: 1, pierres: 1 }, ultra: { ombre: [4096, 170, false], angle: 0.0011, mini: [0.05, 0.25], arbres: 1.5, pierres: 1.4 } };
  let R = REGL.high, courante = 0, impair = false, niveau = null; const oeil = new Vue(), large = new Vue(), tout = new Vue(), so = [new Vue(), new Vue()], troncs = so.map(v => new TroncOmbre(v)), sh = sun.shadow, base = sh.updateMatrices, elargi = new THREE.PerspectiveCamera(), vueOmbre = () => so[courante]; tout.tout = true;
  sh.camera.layers.enable(COUCHE_OMBRE);
  sh.updateMatrices = function (light, cam) { // en mode allégé la carte sert deux images : on couvre un champ un peu plus large
    if (R.ombre[2] && cam.isPerspectiveCamera) { elargi.fov = Math.min(150, cam.fov * 1.12); elargi.aspect = cam.aspect; elargi.near = cam.near; elargi.far = cam.far; elargi.updateProjectionMatrix(); elargi.matrixWorld.copy(cam.matrixWorld); elargi.matrixWorldInverse.copy(cam.matrixWorldInverse); cam = elargi; }
    base.call(this, light, cam); large.camera(cam); for (let i = 0; i < 2; i++) { const c = this._cascadeData[i]; so[i].soleil(this.getCamera(i), large, sunDir, 260, R.mini[i], i ? c.x - 1 : 0, c.y + 1, R.angle * 5); }
  };
  sh.getFrustum = i => { courante = i; P?.couperOmbre(i, so[i]); return troncs[i]; };
  /** Fond le décor fixe du niveau en lots (une fois par époque, dès qu'il est là). */
  function preparerNiveau() { const g = ctx.level?.group; if (!g || niveau?.hote.parent === g) return; const pret = ctx.level.fondu, n = pret ?? regrouperNiveau(g); if (!n) return; niveau = n; for (const l of n.lots) l.vue = oeil; for (const l of n.ombres) l.vueOmbre = vueOmbre; for (const l of ctx.level.vivant?.lots ?? []) { l.vue = oeil; l.vueOmbre = vueOmbre; } U.uPied.value = pret?.pieds ?? piedsDeMurs(n.ombres.at(-1), solPied, pret === undefined ? U.uPied.value : null, P?.site.size); }
  const solPied = (x, z) => P ? P.solPied(x, z) : 0;
  scene.onBeforeRender = (r, sc, cam) => { if (cam !== ctx.camera) return; preparerNiveau(); trier(cam); };
  /** Le tri garde un champ un peu plus large, et ne se refait que si la vue a tourné d'un degré ou bougé de 35 cm. */
  const der = { x: 1e9, y: 0, z: 0, fx: 0, fy: 0, fz: 0, p: 0 }; let aTrier = true;
  function trier(cam) {
    const e = cam.matrixWorld.elements, p = cam.projectionMatrix.elements[5], D = der; if (!aTrier && p === D.p && cam.aspect === D.a && Math.abs(e[12] - D.x) + Math.abs(e[13] - D.y) + Math.abs(e[14] - D.z) < 0.35 && e[8] * D.fx + e[9] * D.fy + e[10] * D.fz > 0.99985) return;
    aTrier = false; D.x = e[12]; D.y = e[13]; D.z = e[14]; D.fx = e[8]; D.fy = e[9]; D.fz = e[10]; D.p = p; D.a = cam.aspect;
    elargi.fov = Math.min(150, cam.fov + 3); elargi.aspect = cam.aspect; elargi.near = cam.near; elargi.far = cam.far; elargi.updateProjectionMatrix(); elargi.matrixWorld.copy(cam.matrixWorld); elargi.matrixWorldInverse.copy(cam.matrixWorldInverse);
    oeil.camera(elargi, R.angle).marge(0.4); oeil.cam = cam; P?.couper(oeil);
  }
  const versTout = cam => { tout.cam = cam; tout.x = cam.position.x; tout.y = cam.position.y; tout.z = cam.position.z; P.update(cam.position, 0); P.couperTout(tout); aTrier = true; };

  function quality() {
    const q = settings.quality; R = REGL[q] || REGL.high; U.uHaut.value = q === 'high' || q === 'ultra' ? 1 : 0; sky.qualite(q); const [size, dist, demi] = R.ombre;
    sun.castShadow = true; sh.camera.far = dist; if (sh.mapSize.x !== size) { sh.mapSize.set(size, size); sh.map?.dispose(); sh.map = null; }
    sh.bias = -0.00025; sh.normalBias = 0.05; sh.radius = 1.6; sh.autoUpdate = !demi; sh.needsUpdate = true;
    P?.qualite(q, R); aTrier = true;
  }
  quality(); ctx.events?.on('settings', () => { quality(); if (era) cuireSondes(); if (era) weather.set(LOOK[era], ambOf(LOOK[era])); });

  // --- captures du décor : éclairage ambiant (PMREM) et reflet du lac
  const pmrem = new THREE.PMREMGenerator(renderer), envCube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }), envCam = new THREE.CubeCamera(0.5, 4000, envCube), lakeCam = new THREE.CubeCamera(0.5, 4000, new THREE.WebGLCubeRenderTarget(4)), cache = {}; let era = null;
  function capture(cam, hidden) {
    const vis = hidden.map(o => o.visible); hidden.forEach(o => { o.visible = false; }); const sh = renderer.shadowMap.autoUpdate, tm = renderer.toneMapping, keep = U.uCam.value.clone(), cs = sun.castShadow, p = group.parent; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping; sun.castShadow = false; U.uCam.value.copy(cam.position);
    versTout(cam); capScene.children.length = 0; capScene.children.push(group); capScene.fog = scene.fog; capScene.environment = scene.environment; capScene.environmentIntensity = scene.environmentIntensity; group.updateMatrixWorld(true); cam.updateMatrixWorld(true);
    cam.update(renderer, capScene); capScene.children.length = 0; group.parent = p;
    renderer.shadowMap.autoUpdate = sh; renderer.toneMapping = tm; sun.castShadow = cs; U.uCam.value.copy(keep); hidden.forEach((o, i) => { o.visible = vis[i]; });
  }
  const capScene = new THREE.Scene();
  const ambOf = L => { const s = L.sky, e = L.env, l = L.sun.power * Math.max(0.15, Math.sin(L.sun.el)); return [0, 1, 2].map(i => (0.5 * (s.zenith[i] + s.horizon[i]) + 0.4 * L.fog.color[i]) * e + L.sun.color[i] * l * 0.16); };

  /** Met un site en place : son relief, ses uniformes, ses collisions. */
  function activer(p) {
    if (P) group.remove(P.group); P = p; group.add(p.group); U.uHeight.value = p.hauteur; U.uMask.value = p.masque; U.uMonde.value.set(p.site.size, p.site.size / (p.site.grille ?? 320)); U.uCoeur.value = p.site.id === 'institut' ? 1 : 0;
    U.uNear.value = p.uNear ?? proche; for (const x of [p.sol].flat()) if (x) x.vueOmbre = vueOmbre; colliders.length = 0; colliders.push(...p.colliders); envCam.position.set(...p.capture); if (p.water && p.reflet) { lakeCam.renderTarget = p.water.cube; lakeCam.position.set(...p.reflet); }
    weather.poser(p.site); p.qualite(settings.quality, R); aTrier = true; for (const k of ['site', 'terrain', 'water', 'forest', 'rocks', 'grass']) env[k] = p[k];
  }
  /** Bascule d'époque. Les cartes d'environnement sont gardées en mémoire. */
  async function setEra(id) {
    const L = LOOK[id] || LOOK.nuit, suivant = await paquet(siteDe(id).id); era = LOOK[id] ? id : 'nuit'; SONDES.on = 0; cuit = ''; await sky.set(L); flashT = 2; U.uFlash.value = 0; weather.boltLevel(0); if (suivant !== P) activer(suivant);
    const c = Math.cos(L.sun.el); sunDir.set(Math.cos(L.sun.az) * c, Math.sin(L.sun.el), Math.sin(L.sun.az) * c).normalize(); sun.position.copy(sunDir); sun.color.setRGB(...L.sun.color); sun.intensity = L.sun.power; sh.radius = L.ombre ?? { nuit: 2.6, crepuscule: 2.1, zenith: 1.2, neige: 2.5, aube: 1.9 }[era] ?? 1.8; // soleil voilé : ombres plus floues
    fill.color.setRGB(L.fill[0], L.fill[1], L.fill[2]); fill.groundColor.copy(fill.color).multiplyScalar(0.35); fill.intensity = L.fill[3];
    U.uSunDir.value.copy(sunDir); U.uSunCol.value.setRGB(...L.sun.color).multiplyScalar(L.sun.power); U.uSnow.value = L.snow; U.uWet.value = L.wet; wind.fromArray(L.wind); U.uFlash.value = 0; { const e = L.sun.power * Math.max(0, Math.sin(L.sun.el)) * (L.snow ? .6 : .34 - .14 * L.wet), c = L.sun.color; SONDES.rebond.x = c[0] * e; SONDES.rebond.y = c[1] * e; SONDES.rebond.z = c[2] * e; }
    U.uGrassTint.value.setRGB(...L.tint.grass); U.uGroundTint.value.setRGB(...L.tint.ground); U.uRockTint.value.setRGB(...L.tint.rock); U.uTreeTint.value.setRGB(...L.tint.tree);
    scene.fog.color.setRGB(...L.fog.color); scene.fog.density = L.fog.density; Object.assign(FOG.a, { x: L.fog.a, y: L.fog.k, z: L.fog.y, w: L.fog.glow }); Object.assign(FOG.sun, { x: sunDir.x, y: sunDir.y, z: sunDir.z }); Object.assign(FOG.col, { x: L.fog.glowColor[0], y: L.fog.glowColor[1], z: L.fog.glowColor[2] });
    scene.background = null; const amb = ambOf(L); P.epoque(L, amb); P.water?.uniforms.uAmb.value.fromArray(amb); weather.set(L, amb); envLevel = L.env; scene.environmentIntensity = L.env;
    strikeIn = 3 + Math.random() * 5; flashT = 9;
    if (!cache[era]) { // le ciel seul éclaire d'abord le décor, puis le décor éclairé devient l'ambiance
      scene.environment = null; const others = group.children.filter(o => o !== sky.mesh && o !== sun && o !== fill); capture(envCam, others); const a = pmrem.fromCubemap(envCube.texture); scene.environment = a.texture;
      capture(envCam, [weather.group, ...(P.cache ?? [])]); const b = pmrem.fromCubemap(envCube.texture); a.dispose(); cache[era] = b;
    }
    scene.environment = cache[era].texture; if (P.water && P.reflet) capture(lakeCam, [weather.group, ...(P.cacheReflet ?? [])]); weather.updateRoof(true); sh.needsUpdate = true; await menage();
    ctx.events?.emit('envEra', { id: era });
  }

  // --- volume de sondes : cuit quand l'époque est en place (environ 30 rendus de profondeur), refait si la qualité change
  const sondes = createSondes(ctx); let cuit = '';
  function cuireSondes(force) { const f = ctx.level?.fondu, q = settings.quality, k = `${era} ${q}`; if (!f || !P || (cuit === k && !force)) return; const sol = [P.sol].flat().filter(Boolean); for (const o of sol) o.userData.borne = false; cuit = sondes.cuire([...f.ombres, ...sol], sunDir, q) ? k : ''; }

  // --- éclairs
  let envLevel = 1, strikeIn = 4, flashT = 9, near = 1; const bdir = new THREE.Vector3();
  /** Déclenche un éclair ; émet `lightning { delay }` (retard du tonnerre en secondes). */
  function lightning() {
    const a = Math.random() < 0.6 ? Math.atan2(-Math.cos(ctx.camera.rotation.y), -Math.sin(ctx.camera.rotation.y)) + (Math.random() - 0.5) * 1.3 : Math.random() * 6.283, d = 420 + Math.random() * 620;
    bdir.set(Math.cos(a), 0, Math.sin(a)); sky.uniforms.uFlashDir.value.set(bdir.x, 0.35, bdir.z); weather.strike(ctx.camera.position, bdir, d); near = 1.25 - d / 1600; flashT = 0; ctx.events?.emit('lightning', { delay: d / 340 });
  }
  const pulse = t => t > 0.75 ? 0 : settings.flashes === false ? 0.35 * Math.sin(Math.min(1, t / 0.75) * Math.PI) : Math.max(Math.exp(-t * 22), t > 0.09 ? 0.85 * Math.exp(-(t - 0.09) * 9) : 0, t > 0.26 ? 0.4 * Math.exp(-(t - 0.26) * 8) : 0);

  let time = 0; const ombreAt = new THREE.Vector3(1e9, 0, 0);
  function update(dt) {
    if (!era) return; const L = LOOK[era], cam = ctx.camera; time += dt; U.uTime.value = time; cam.getWorldPosition(U.uCam.value); const c = U.uCam.value;
    if (R.ombre[2] && ((impair = !impair) || c.distanceToSquared(ombreAt) > 4)) sh.needsUpdate = true; ombreAt.copy(c);
    P.update(c, dt); weather.update(dt);
    if (L.eclairs ?? era === 'nuit') { strikeIn -= dt; if (strikeIn <= 0) { strikeIn = 7 + Math.random() * 13; lightning(); } }
    if (flashT < 2) { flashT += dt; const f = pulse(flashT) * near; U.uFlash.value = f; weather.boltLevel(flashT < 0.5 ? Math.max(f, 0.15) : 0); scene.environmentIntensity = envLevel * (1 + f * 4.5); sun.intensity = L.sun.power * (1 + f * 0.8); if (flashT >= 2) { U.uFlash.value = 0; sun.intensity = L.sun.power; scene.environmentIntensity = envLevel; } }
  }
  const surfaceAt = (x, z) => P ? P.surfaceAt(x, z, LOOK[era]) : 'grass';
  scene.add(group);
  Object.defineProperty(env, 'cassables', { get: () => P?.cassables ?? [] }); Object.assign(env, { couches: layers, solPied, colliders, paquet, setEra, update, sunDir, sun, fill, lightning, surfaceAt, wind, weather, refreshRoofs() { preparerNiveau(); weather.updateRoof(true); cuireSondes(); }, sondes, });
  Object.defineProperty(env, 'era', { get: () => era }); return env;
}
