// Textures PBR partagées. textures.pbr('rock') -> { map, normalMap, ormMap } : objets utilisables tout de suite,
// l'image arrive ensuite (ctx.loader suit la progression). `await textures.ready()` attend tout ce qui est demandé.
import * as THREE from 'three';

export const TEX_NAMES = ['rock', 'mossrock', 'grassrock', 'forest', 'planks', 'sandstone', 'bark', 'snow', 'fabric', 'metal', 'rust'];

export function createTextures(ctx) {
  const loader = new THREE.TextureLoader(ctx.loader || THREE.DefaultLoadingManager);
  const maxAniso = ctx.renderer?.capabilities.getMaxAnisotropy() ?? 1;
  const aniso = () => Math.min(maxAniso, { low: 2, medium: 4, high: 8, ultra: 16 }[ctx.settings?.quality] ?? 8);
  const cache = new Map(), sets = new Map(), pending = new Set();

  /** Charge une texture répétable. opts : { srgb, repeat }. */
  function load(url, { srgb = false, repeat = true } = {}) {
    const key = url + (srgb ? '|s' : '');
    if (cache.has(key)) return cache.get(key);
    let done; const p = new Promise(r => { done = r; }); pending.add(p);
    const end = () => { pending.delete(p); done(); };
    const t = loader.load(url, end, undefined, () => { console.warn('texture absente :', url); end(); });
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = aniso(); t.name = url;
    cache.set(key, t);
    return t;
  }

  /** Jeu PBR. ormMap : R occlusion, G rugosité, B métal (à brancher sur aoMap, roughnessMap et metalnessMap). */
  function pbr(name) {
    if (sets.has(name)) return sets.get(name);
    const b = `assets/tex/${name}`;
    const s = { map: load(b + '_c.webp', { srgb: true }), normalMap: load(b + '_n.webp'), ormMap: load(b + '_orm.webp') };
    sets.set(name, s);
    return s;
  }

  /** Copie d'un jeu avec une autre répétition (partage l'image, donc la mémoire graphique). */
  function tiled(name, rx, ry = rx) {
    const key = `${name}*${rx}*${ry}`;
    if (sets.has(key)) return sets.get(key);
    const o = {};
    for (const [k, t] of Object.entries(pbr(name))) { const c = t.clone(); c.repeat.set(rx, ry); o[k] = c; }
    sets.set(key, o);
    return o;
  }

  /** Raccourci : MeshStandardMaterial prêt. */
  function material(name, { repeat = 1, repeatY = repeat, ...params } = {}) {
    const s = repeat === 1 && repeatY === 1 ? pbr(name) : tiled(name, repeat, repeatY);
    return new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normalMap, roughnessMap: s.ormMap, metalnessMap: s.ormMap, aoMap: s.ormMap, roughness: 1, metalness: 1, ...params });
  }

  ctx.events?.on('settings', () => { const a = aniso(); for (const t of cache.values()) if (t.anisotropy !== a) { t.anisotropy = a; if (t.image) t.needsUpdate = true; } });

  return {
    pbr, tiled, material, load,
    preload(names = TEX_NAMES) { names.forEach(pbr); return this.ready(); },
    async ready() { while (pending.size) await Promise.all([...pending]); },
    dispose() { for (const t of cache.values()) t.dispose(); cache.clear(); sets.clear(); },
  };
}
