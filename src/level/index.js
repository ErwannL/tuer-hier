// Fabrique du niveau. Tout est reconstruit à chaque époque (déterministe) ; les tableaux colliders, movers, cover et lore
// gardent la même identité : après `await level.setEra(id)`, relancer `physics.build(level.colliders, level.movers)`.
import * as THREE from 'three';
import { ERAS, siteDe } from '../world/layout.js';
import { INSTITUT } from '../world/institut.js'; import { ATELIERS, charger } from '../sites/index.js'; import { avancer } from '../core/ressources.js';
import { Kit, CASSABLE } from './builder.js'; import { createCasse } from './casse.js';
import { createMaterials } from './materials.js';
import { createMachine } from './machine.js';
import { ZONES, DECOR } from './zones/index.js';
import { createVivant } from './props/vivant.js';
import { guardPosts } from './posts.js';
import { LORE_SPOTS, loreGeometry } from './lore.js';
import { createSecrets } from './secrets.js'; import { bandesDe } from './caches.js';
import { fondreNiveau, fondreCassables, piedsDeMursLent } from '../world/lots.js'; import { assembler } from '../player/solide.js'; import { souffle } from '../core/souffle.js'; import { objetsDe } from './objets-ph.js'; import { pourSite } from '../vehicles/moules.js';

/** Le chantier de chaque site : zones et décor (fonctions de la trousse), postes de garde, enregistreurs, secrets. */
const CHANTIERS = { institut: { site: INSTITUT, zones: ZONES, decor: DECOR, postes: guardPosts, lore: LORE_SPOTS } };
export const chantierDe = era => { const id = siteDe(era).id; return CHANTIERS[id] ??= { site: ATELIERS[id].site, decor: [], ...ATELIERS[id].niveau, lore: bandesDe(id, ATELIERS[id].site.height, ATELIERS[id].niveau.lore) }; };
const trousse = era => new Kit({ era, decay: ERAS[era].decay, seed: 1965, H: chantierDe(era).site.height });
const NO_CAST = new Set(['decal', 'glass', 'lamp', 'led', 'window', 'core', 'asphalt', 'fer', 'enseigne', 'croisee']);
const REAL = { low: 3, medium: 5, high: 7, ultra: 7 }; // + la lumière du cœur

/** Construit la géométrie sans matière ni contexte graphique (utilisé aussi par dev/level/verify.mjs). */
export function buildKit(eraId, avecDecor = true) {
  const era = ERAS[eraId] ? eraId : 'nuit', k = trousse(era), C = chantierDe(era);
  for (const z of C.zones) z(k);
  if (avecDecor) for (const z of C.decor) z(k);
  return k;
}
/** Même trousse, une zone à la fois. */
async function buildKitLent(era) { const k = trousse(era), C = chantierDe(era); for (const z of [...C.zones, ...C.decor]) { await souffle(true); z(k); } await souffle(true); return k; }
export function collidersOf(k, mat, normales = true) {
  return [...[...k.coll].map(x => [...x, '']), ...[...k.collC].map(x => [...x, ':cassable'])].map(([surface, b, c]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.out, 3)); if (normales) g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.name = 'collision:' + surface + c; m.userData.surface = surface; m.visible = false; m.updateMatrixWorld(true); return m; });
}

export async function createLevel(ctx) {
  const group = new THREE.Group(); group.name = 'niveau'; ctx.scene?.add(group);
  const mats = createMaterials(ctx), { M, U } = mats, cmat = new THREE.MeshBasicMaterial();
  const colliders = [], movers = [], cover = [], lore = []; let machine = null, lamps = [], lampOn = 1, era = null, posts = null;
  const lights = [], pool = []; const nReal = REAL[ctx.settings?.quality] ?? 7;
  const coreLight = new THREE.PointLight(0xa6dcf0, 0, 90, 1.4); coreLight.position.set(0, 64, 0); group.add(coreLight); lights.push(coreLight); // toujours présente, même éteinte : le nombre de lampes ne change jamais, donc les programmes non plus
  for (let i = 0; i < nReal; i++) { const l = new THREE.PointLight(0xffd0a0, 0, 16, 1.8); l.userData.lamp = null; group.add(l); lights.push(l); pool.push(l); }
  const NL = 24, loreMesh = new THREE.InstancedMesh(loreGeometry(), M.imprime, NL), loreLed = new THREE.InstancedMesh(new THREE.BoxGeometry(.03, .012, .03), M.led, NL);
  { const c = new Float32Array(24 * 4); for (let i = 0; i < 24; i++) c.set([1, .3, .1, .55], i * 4); loreLed.geometry.setAttribute('color', new THREE.BufferAttribute(c, 4)); }
  loreMesh.frustumCulled = loreLed.frustumCulled = false; group.add(loreMesh, loreLed);
  let dyn = new THREE.Group(); group.add(dyn);
  const vivant = createVivant(ctx, mats, group), casse = createCasse(ctx, mats, group, vivant), secrets = createSecrets(group, M, s => s.site ? ATELIERS[s.site].site.height : INSTITUT.height);

  const zero = new THREE.Matrix4().makeScale(0, 0, 0), mt = new THREE.Matrix4();
  // ---------- époques : tout ce qui dépend de l'époque est préparé hors scène, gardé, puis échangé d'un coup
  const pretes = new Map(), enCours = new Map(), GARDE = 2, noir = new THREE.MeshBasicMaterial(); let actuel = null, file = Promise.resolve();
  const jeter = x => { x.dyn.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); x.machine?.dispose(); x.pieds?.dispose(); for (const c of x.colliders) c.geometry.dispose(); x.solide = x.fondu = null; };
  /** Prépare une époque sans rien montrer. Rappelable à volonté ; une seule préparation à la fois. */
  function preparer(id) {
    if (!ERAS[id]) id = 'nuit'; if (pretes.has(id)) { const x = pretes.get(id); pretes.delete(id); pretes.set(id, x); return Promise.resolve(x); }
    if (!enCours.has(id)) { const p = file.then(() => fabriquer(id)).then(x => { pretes.set(id, x); for (const [k, v] of pretes) { if (pretes.size <= GARDE) break; if (v !== actuel && v !== x) { pretes.delete(k); jeter(v); } } return x; }).finally(() => enCours.delete(id)); enCours.set(id, p); file = p.catch(() => {}); }
    return enCours.get(id);
  }
  async function fabriquer(id) {
    const lieu = siteDe(id).id; avancer(lieu).catch(() => {}); await Promise.all([charger(lieu), pourSite(lieu), objetsDe(lieu)]); const C = chantierDe(id), nature = ctx.env?.paquet ? await ctx.env.paquet(C.site.id) : null, E = ERAS[id], k = await buildKitLent(id), dyn = new THREE.Group(), x = { id, k, dyn, machine: null, colliders: [], movers: [], cover: k.cover, lamps: k.lamps }; dyn.name = 'epoque:' + id;
    const B = [...k.buckets.values()], { lots, ombres } = await fondreNiveau(B.filter(b => b.zone !== CASSABLE), M, noir), cas = await fondreCassables(B.filter(b => b.zone === CASSABLE), M, noir), murs = [ombres.at(-1), cas.ombres.at(-1)].filter(o => o?.name.startsWith('lot:ombre')); lots.push(...cas.lots); ombres.unshift(...cas.ombres); x.cas = cas; for (const l of new Set([...lots, ...ombres])) dyn.add(l); x.fondu = { lots, ombres, hote: dyn, pieds: null };
    if (nature && murs.length) x.fondu.pieds = x.pieds = await piedsDeMursLent(murs, nature.solPied, null, C.site.size); await souffle(true);
    for (const s of k.dyn) {
      if (s.type === 'machine') { x.machine = createMachine(M, s.y, E.decay); dyn.add(x.machine.group); }
      if (s.type === 'instances') { const im = new THREE.InstancedMesh(s.geometry, M[s.mat], s.matrices.length); s.matrices.forEach((m, i) => { im.setMatrixAt(i, m); if (s.colors) im.setColorAt(i, s.colors[i]); }); im.castShadow = !!s.cast; im.receiveShadow = true; im.name = s.name || 'instances'; im.computeBoundingSphere(); dyn.add(im); s.im = im; }
      await souffle();
    }
    x.colliders = collidersOf(k, cmat, false);
    for (const mv of k.movers) { const mesh = new THREE.Group(); for (const b of mv.kit.buckets.values()) { const m = new THREE.Mesh(b.geometry(), M[b.mat]); m.castShadow = !NO_CAST.has(b.mat); m.receiveShadow = true; mesh.add(m); } mesh.name = 'mobile'; dyn.add(mesh); x.movers.push({ mesh, size: mv.size, surface: mv.surface, at: mv.at }); await souffle(); }
    x.lore = C.lore.map(s => ({ ...s, pos: s.at(k) })); x.posts = C.postes(k); x.solide = nature ? await assembler(nature.colliders, x.colliders) : null;
    k.buckets.clear(); k.coll.clear(); k.collC.clear(); for (const mv of k.movers) mv.kit = null; return x; // les tampons ont servi
  }

  async function setEra(id) {
    if (!ERAS[id]) id = 'nuit'; if (id === era) return; const x = await preparer(id), E = ERAS[id]; casse.vide(); vivant.reset(); // les objets cassés et les lampes brisées de l'époque quittée sont réparés avant de la ranger
    group.remove(dyn); actuel = x; era = id; dyn = x.dyn; machine = x.machine; for (const [a, b] of [[colliders, x.colliders], [movers, x.movers], [cover, x.cover], [lore, x.lore]]) { a.length = 0; a.push(...b); } posts = x.posts; api.fondu = x.fondu; api.solide = x.solide;
    for (let i = 0; i < NL; i++) if (lore[i]) showLore(lore[i], i); else { loreMesh.setMatrixAt(i, zero); loreLed.setMatrixAt(i, zero); }
    loreMesh.instanceMatrix.needsUpdate = loreLed.instanceMatrix.needsUpdate = true;
    vivant.setEra(x.k); casse.setEra(x); group.add(dyn); dyn.updateMatrixWorld(true); mats.setWeather(E.weather, E.decay, E.time); U.uLueurs.value = x.k.lueurs ?? U.noirLueurs.value; lampOn = { night: 1, dusk: .8, noon: 0, winter: .45, morning: .55 }[E.time] ?? 1; lamps = x.lamps; for (const l of lamps) l.used = false; allume = -1; if (!lampOn) ctx.env?.weather?.lampes?.(lamps, 0);
    coreLight.intensity = !machine ? 0 : { night: 420, dusk: 170, noon: 0, winter: 45, morning: 30 }[E.time]; coreLight.position.y = machine ? machine.group.position.y : 64;
    for (const l of pool) { l.userData.lamp = null; l.intensity = 0; } acc = 1; update(0);
  }

  // Réserve de lumières : les lampes les plus proches de la caméra reçoivent une vraie lumière, avec fondu.
  let acc = 1, T = 0, allume = -1; const best = [], cam = new THREE.Vector3(), fwd = new THREE.Vector3(), q = new THREE.Quaternion();
  function assign() {
    let som = lampOn; for (const l of lamps) som += l.power; if (som !== allume) { allume = som; ctx.env?.weather?.lampes?.(lamps, lampOn); } // changement d'époque ou lampe brisée : les halos suivent
    for (const l of lamps) { const dx = l.x - cam.x, dy = l.y - cam.y, dz = l.z - cam.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); l.score = d - Math.max(-6, Math.min(14, (dx * fwd.x + dy * fwd.y + dz * fwd.z) * .45)) - (l.used ? 3 : 0); }
    best.length = 0; for (const l of lamps) { if (l.score > 60) continue; let i = best.length; while (i && best[i - 1].score > l.score) i--; if (i < nReal) { best.splice(i, 0, l); if (best.length > nReal) best.pop(); } }
    for (const p of pool) { const l = p.userData.lamp; if (l && !best.includes(l)) p.userData.out = true; }
    for (const l of best) { if (l.used) continue; const p = pool.find(p => !p.userData.lamp); if (!p) break; p.userData.lamp = l; p.userData.out = false; l.used = true; p.position.set(l.x, l.y, l.z); p.color.setHex(l.color); p.distance = l.range; }
  }
  function update(dt) {
    const real = ctx.clock?.realDt ?? dt; T += dt; U.uTime.value = T; const t = ctx.clock?.t ?? T;
    for (const m of movers) m.at(t, m.mesh.position, m.mesh.quaternion);
    machine?.update(T); vivant.update(dt); casse.update(dt);
    if (!ctx.camera) return; ctx.camera.getWorldPosition(cam); secrets.update(cam.x, cam.y, cam.z, T); fwd.set(0, 0, -1).applyQuaternion(ctx.camera.getWorldQuaternion(q));
    if (lampOn > 0) { acc += real || dt; if (acc > .2) { acc = 0; assign(); } }
    const f = Math.min(1, (real || dt || 1) * 5);
    for (const p of pool) { const l = p.userData.lamp; if (!l) continue; let want = p.userData.out || !lampOn ? 0 : l.power * 46 * lampOn; if (l.flick) { const s = Math.floor(T * 13 + l.flick); want *= (Math.abs(Math.sin(s * 12.9898 + l.flick) * 43758.5) % 1) > .32 ? 1 : .06; } p.intensity += (want - p.intensity) * (l.flick ? 1 : f); if (p.userData.out && p.intensity < .4) { p.intensity = 0; l.used = false; p.userData.lamp = null; p.userData.out = false; } }
  }
  function showLore(l, i) { mt.makeRotationY(l.yaw || 0).setPosition(l.pos[0], l.pos[1], l.pos[2]); loreMesh.setMatrixAt(i, mt); mt.setPosition(l.pos[0], l.pos[1] + .062, l.pos[2]); loreLed.setMatrixAt(i, mt); loreMesh.instanceMatrix.needsUpdate = loreLed.instanceMatrix.needsUpdate = true; }
  ctx.events?.on('loreShow', ({ id }) => { const i = lore.findIndex(l => l.id === id); if (i >= 0) showLore(lore[i], i); }); // caché en mode infini ou du jour, il revient en carrière
  for (const n of ['pickup', 'loreHide']) ctx.events?.on(n, ({ id }) => { const i = lore.findIndex(l => l.id === id); if (i < 0) return; loreMesh.setMatrixAt(i, zero); loreLed.setMatrixAt(i, zero); loreMesh.instanceMatrix.needsUpdate = loreLed.instanceMatrix.needsUpdate = true; });

  /** Un site quitte la mémoire (env le demande) : ses époques préparées partent avec lui. */
  const oublier = site => { for (const [k, x] of pretes) if (x !== actuel && siteDe(k).id === site) { pretes.delete(k); jeter(x); } };
  const api = { oublier, group, colliders, movers, cover, lore, lights, setEra, update, guardPosts: (eraId, d = .5, spawn) => posts(eraId, d, spawn), materials: M, vivant, casse, secrets, fondu: null, solide: null, preparer, dispose() { for (const x of pretes.values()) jeter(x); secrets.dispose(); vivant.dispose(); mats.dispose(); group.removeFromParent(); } };
  if (ctx.eraDepart !== null) await setEra(ctx.eraDepart ?? ctx.era ?? 'nuit'); return api; // null : le jeu choisira son époque lui-même
}
