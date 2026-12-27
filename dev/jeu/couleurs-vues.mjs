// Les quatre couleurs côte à côte : garde (rouge), trace (bleue), trace qui déraille (violette), image rémanente (verte). ERE=nuit,neige,sables
import { debloque } from './lib.mjs';
export default async ({ open }) => {
  const pg = await open('#essai', debloque), jeu = (f, a) => pg.evaluate(f, a);
  for (const ere of (process.env.ERE ?? 'nuit').split(',')) {
    await jeu(e => { TH.game.startEndless(e); }, ere); await pg.waitForFunction(() => document.documentElement.dataset.ecran === 'briefing'); await jeu(() => TH.game.begin()); await pg.run(4.5, 30);
    const r = await jeu(async () => {
      const P = TH.player, ph = TH.physics; P.safe = true; for (const a of TH.actors.list) a.freeze?.(9999); let best = null; for (let i = 0; i < 48; i++) { const y = i * Math.PI / 24, d = P.pos.clone().set(-Math.sin(y), 0, -Math.cos(y)); let m = 40; for (const e of [-2.5, -1.2, 0, 1.2, 2.5]) for (const h of [.6, 1.4]) { const h0 = ph.raycast(P.pos.clone().add(d.clone().set(-d.z * e, h, d.x * e)), d, 40); m = Math.min(m, h0?.distance ?? 40); } if (!best || m > best[0]) best = [m, y]; }
      P.yaw = best[1]; P.pitch = -.03; const av = P.pos.clone().set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)), dr = av.clone().set(-av.z, 0, av.x), sol = p => { p.y = ph.ground(p.x, p.z, P.pos.y + 2) ?? P.pos.y; return p; }, en = (a, b) => sol(P.pos.clone().addScaledVector(av, a).addScaledVector(dr, b)); window.en = en;
      const t = TH.clock.t, rec = (a, b0) => { const n = 600, D = new Int16Array(n * 6), p = en(a, b0), v = P.pos.clone().sub(p), yaw = Math.atan2(-v.x, -v.z); for (let i = 0; i < n; i++) D.set([p.x * 60, p.y * 60, p.z * 60, yaw * 1e4, 0, 1], i * 6); let s = ''; const u = new Uint8Array(D.buffer); for (const c of u) s += String.fromCharCode(c); return { ...(window.recType ?? {}), v: 1, name: 'x', spawn: TH.game.state.spawn, era: TH.era, time: 40, data: btoa(s), shots: [], acts: [] }; };
      const g1 = TH.actors.addGhost(rec(6, -2.6), { label: 'Alma', color: '#ffcc44' }), g2 = TH.actors.addGhost(rec(6, -.6), { label: 'Bruno', color: '#66dd88' }); window.g2 = g2; const A = en(6, -.8), B = en(6, -.6), n = 2, pts = Float32Array.from([t, ...A.toArray(), t + .5, ...B.toArray()]); const T = en(0, -.6); g2.devie({ T: t + 60, pts, tir: [T.x, T.y + 1.25, T.z], caps: new Float32Array(2).fill(0), vols: new Uint8Array(2) });
      const G = TH.actors.list.find(a => a.kind === 'guard'); if (G) { G.pos.copy(en(6, 1.6)); G.yaw = P.yaw + Math.PI; } return { dist: best[0], garde: !!G };
    }); console.log(ere, JSON.stringify(r));
    await pg.run(1.2, 30); await jeu(() => { const G = TH.actors.list.find(a => a.kind === 'guard'); if (G) { G.frozen = 0; G.pos.copy(en(6, 1.6)); } TH.vfx.anomalies.echo(en(9, 3.6), TH.player.yaw + 1.2); }); await pg.run(.55, 30); await pg.snap('coul-' + ere); await jeu(() => { const P = TH.player, p = en(3.6, -.6); P.pos.set(p.x, p.y + .05, p.z); P.vel.set(0, 0, 0); }); await pg.run(.3, 30); await pg.snap('coul-' + ere + '-violet');
    await jeu(() => TH.game.quit()); await pg.run(.3, 30);
  }
};
