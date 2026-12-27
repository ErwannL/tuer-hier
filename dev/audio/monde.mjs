// Vrai jeu : zones traversées, ennemis, évènements nouveaux, coût des rayons. node tools/essai.mjs dev/audio/monde.mjs
import { debloque, pars } from '../jeu/lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', debloque); await pars(p, 1, 2); await p.evaluate(async () => { TH.audio.unlock(); await TH.audio.ready; });
  console.log(JSON.stringify(await p.evaluate(async () => {
    const T = TH, A = T.audio, vus = {}, jouer = A.context.createBufferSource.bind(A.context); let n = 0; A.context.createBufferSource = () => { n++; return jouer(); }; const P = T.player, V3 = P.pos.constructor, v = (x, y, z) => new V3(x, y, z);
    const pas = async (img, f) => { for (let i = 0; i < img; i++) { f?.(); P.health = 100; T.step(1 / 60, false); await new Promise(r => setTimeout(r, 14)); } }, etape = async (nom, f, img = 8) => { const a = n; f?.(); await pas(img); vus[nom] = [n - a, A.stats.voix]; };
    const Z = { depart: null, hangar: [125, 12.3, 118], labyrinthe: [-100, 14.3, -80], barrage: [118, 38.3, -134], quai: [0, 2.3, 162], foret: [-172, 22.3, 60], crete: [40, 50.4, -168], tour: [0, 26.3, 20] }, zones = {};
    for (const [k, q] of Object.entries(Z)) { if (q) { P.pos.set(...q); P.vel.set(0, 0, 0); } await pas(45); zones[k] = `${A.stats.zone} clos ${A.stats.clos} voix ${A.stats.voix}`; }
    const L = T.actors.list, kinds = {}; for (const a of L) kinds[a.kind] = (kinds[a.kind] ?? 0) + 1; const pt = P.eye.clone().add(v(0, 0, -6)), g = L.find(a => a.kind === 'guard'), E = (e, d) => () => T.events.emit(e, d);
    if (g) { await etape('visée', E('enemyAim', { actor: g, delay: .4 })); await etape('alerte', E('guardAlert', { actor: g }), 25); await etape('chute', E('bodyFall', { actor: g, pos: pt, power: .7 })); }
    for (const k of ['vitre', 'fenetre', 'lampe', 'ecran']) await etape('bris ' + k, E('bris', { kind: k, point: pt })); await etape('fût', E('explosion', { point: pt, radius: 6, kind: 'fut' })); await etape('panneau', () => A.play('imp_metal', { pos: pt, vol: 2.6, rate: .6 }));
    for (const f of ['fire', 'attach', 'pull', 'release', 'miss']) await etape('grappin ' + f, E('grapple', { phase: f, from: P.eye.clone(), to: pt })); for (const f of ['start', 'end']) await etape('anomalie ' + f, E('anomaly', { kind: 'pli', phase: f, pos: pt, radius: 5 })); for (const f of ['start', 'progress', 'done', 'fail']) await etape('objectif ' + f, E('objective', { id: 'x', phase: f, label: '' }), 30); await etape('secret', E('secret', { id: 's' })); await etape('écart', E('split', { gap: -.5 }));
    // combat réel dix secondes : les gardes tirent d'eux-mêmes, on tire aussi
    const m = L.find(a => a.kind === 'guard' && a.alive); if (m) P.pos.set(m.pos.x + 7, m.pos.y + .3, m.pos.z + 7); const emis = {}, em = T.events.emit.bind(T.events); T.events.emit = (k, d) => { emis[k] = (emis[k] ?? 0) + 1; return em(k, d); }; let maxV = 0, ms = 0, c = 0; const up = A.update; A.update = d => { const t = performance.now(); up(d); ms += performance.now() - t; c++; maxV = Math.max(maxV, A.stats.voix); }; const r0 = A.stats.rayons; await pas(420); 
    const t0 = performance.now(); for (let i = 0; i < 300; i++) T.physics.los(P.eye, pt); const los = (performance.now() - t0) / 300;
    return { zones, kinds, vus, emis, combat: { maxV, js_ms: +(ms / c).toFixed(3), rayons_par_image: +((A.stats.rayons - r0) / c).toFixed(2), los_ms: +los.toFixed(4) }, stats: A.stats, etat: A.context.state };
  }), null, 1));
};
