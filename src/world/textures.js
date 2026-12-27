// Textures PBR partagées. textures.pbr('rock') -> { map, normalMap, ormMap } : objets utilisables tout de suite,
// l'image arrive ensuite (ctx.loader suit la progression). `await textures.ready()` attend tout ce qui est demandé.
import * as THREE from 'three';
import { pixels, enPaquets } from '../core/ressources.js'; import { souffle } from '../core/souffle.js'; import { U, MICRO } from './shared.js';

export const TEX_NAMES = ['rock', 'mossrock', 'grassrock', 'forest', 'planks', 'sandstone', 'bark', 'snow', 'fabric', 'metal', 'rust'];

export function createTextures(ctx) {
  const loader = new THREE.TextureLoader(ctx.loader || THREE.DefaultLoadingManager);
  const maxAniso = ctx.renderer?.capabilities.getMaxAnisotropy() ?? 1;
  const net = () => { U.uNet.value = { low: 1, medium: 1, high: .8, ultra: .68 }[ctx.settings?.quality] ?? .8; }; net(); // biais de mip : la surface reste nette, le lissage temporel absorbe le grain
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

  ctx.events?.on('settings', () => { net(); const a = aniso(); for (const t of cache.values()) if (t.anisotropy !== a) { t.anisotropy = a; if (t.image) t.needsUpdate = true; } });

  /** Microreliefs (tools/tex/detail.py) : relief et teinte lus en gris, pentes calculées ici, dix couches dans une seule texture-tableau (R, V pente ; B teinte ; A relief). Petites couches d'abord, 1024 en haute et ultra. */
  const micro = { taille: 0, async agrandir(libre) {
    const q = ctx.settings?.quality ?? 'high', n = q === 'low' ? 0 : q === 'medium' || !libre && enPaquets ? 512 : 1024; if (n <= this.taille) return; this.taille = n;
    const t = new THREE.DataArrayTexture(new Uint8Array(n * n * 4 * MICRO.length), n, n, MICRO.length), D = t.image.data, cv = document.createElement('canvas'), m = n / 2; cv.width = 2 * n; cv.height = n; const g = cv.getContext('2d', { willReadFrequently: true });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(maxAniso, q === 'ultra' ? 8 : 4); t.name = 'microreliefs';
    for (let l = 0; l < MICRO.length; l++) {
      const [nom, force] = MICRO[l], url = `assets/tex/m_${nom}.webp`; let im; try { im = await pixels(url, n > 512) ?? await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { console.warn('microrelief absent :', url); D.fill(128, l * n * n * 4, (l + 1) * n * n * 4); continue; }
      const w = im.width; g.drawImage(im, 0, 0, w * 2 / 3, im.height, 0, 0, n, n); g.drawImage(im, w * 2 / 3, 0, w / 3, im.height / 2, n, 0, n, n); im.close?.(); await souffle(true); const d = g.getImageData(0, 0, 2 * n, n).data, W = 2 * n, f = force * n / 1024, H = (x, y) => d[(y * W + x) * 4]; await souffle(true);
      for (let y = 0, o = l * n * n * 4; y < n; y++) { const a = (y + n - 1) % n, b = (y + 1) % n; if (!(y & 127)) await souffle(); for (let x = 0; x < n; x++, o += 4) { const c = (x + n - 1) % n, e = (x + 1) % n; D[o] = Math.max(0, Math.min(255, 128 + (H(c, y) - H(e, y)) * f)); D[o + 1] = Math.max(0, Math.min(255, 128 + (H(x, a) - H(x, b)) * f)); D[o + 2] = d[(y * W + n + x) * 4]; D[o + 3] = H(x, y); } }
    }
    if (ctx.renderer) for (let l = 0; l < MICRO.length; l++) { await libre?.(); t.addLayerUpdate(l); t.needsUpdate = true; ctx.renderer.initTexture(t); await souffle(true); } else t.needsUpdate = true;
    if (ctx.renderer) t.image.data = null; const v = U.tMic.value; U.tMic.value = t; v?.dispose();
  } };
  { const p = micro.agrandir().catch(e => console.warn('microreliefs indisponibles', e.message)).then(() => pending.delete(p)); pending.add(p); }

  return {
    micro, pbr, tiled, material, load,
    preload(names = TEX_NAMES) { names.forEach(pbr); return this.ready(); },
    async ready() { while (pending.size) await Promise.all([...pending]); },
    dispose() { for (const t of cache.values()) t.dispose(); cache.clear(); sets.clear(); },
  };
}
