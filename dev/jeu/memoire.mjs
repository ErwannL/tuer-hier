// Mémoire graphique estimée d'une époque : ERE=aube Q=high node tools/essai.mjs dev/jeu/memoire.mjs 640 360
import { debloque } from './lib.mjs';
export default async ({ open }) => { const p = await open('#essai', debloque), ere = process.env.ERE ?? 'aube';
  await p.evaluate(async Q => { TH.game.applySettings({ quality: Q }); await TH.pleineTaille?.(); }, process.env.Q ?? 'high');
  await p.evaluate(async e => { TH.game.quit(); await TH.game.loadEra(e); }, ere); await p.evaluate(e => TH.game.startEndless(e), ere); await p.evaluate(() => TH.game.begin()); await p.run(1, 30);
  console.log(ere, process.env.Q ?? 'high', JSON.stringify(await p.evaluate(() => { const T = new Set(), G = new Set(), vu = new Set(), S = new Set(); const val = v => { if (!v || typeof v !== 'object' || vu.has(v)) return; vu.add(v); if (v.isTexture) T.add(v); else if (Array.isArray(v)) v.forEach(val); };
    let racine = TH.scene ?? TH.camera; while (racine.parent) racine = racine.parent; racine.traverse(o => { if (o.geometry) G.add(o.geometry); for (const m of [o.material].flat()) if (m && !S.has(m)) { S.add(m); for (const k in m) val(m[k]); for (const u of Object.values(m.uniforms ?? {})) val(u.value); for (const u of Object.values(m.userData?.uniforms ?? {})) val(u?.value); } });
    const L = [...T].map(t => { const i = t.image ?? {}, c = t.isCompressedTexture ? 1 : t.type === 1016 || t.type === 1015 ? 8 : 4; return [(i.width ?? 0) * (i.height ?? 0) * (i.depth ?? 1) * c * (t.generateMipmaps ? 4 / 3 : 1) / 1e6, `${t.name || (i.src ?? '').split('/').pop().slice(0, 40)} ${i.width}x${i.height}x${i.depth ?? 1}`]; }).sort((a, b) => b[0] - a[0]);
    const oct = a => { if (!a) return 0; const t = a.array ?? a.data?.array; return t ? t.byteLength : (a.count ?? 0) * (a.itemSize ?? 1) * 4; }; let g = 0; for (const x of G) { for (const a of Object.values(x.attributes)) g += oct(a); g += oct(x.index); }
    return { textures: TH.renderer.info.memory.textures, texMo: Math.round(L.reduce((s, x) => s + x[0], 0)), geoMo: Math.round(g / 1e6), tasMo: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6), gros: L.slice(0, 14).map(x => Math.round(x[0]) + ' ' + x[1]) }; })));
};
