// Poids d'une image de la ville dans le vrai jeu, par passe et par objet. VUES=averse:-27_8.2_27_10_11_-20 (œil, point visé)
import { writeFileSync } from 'node:fs'; import { debloque } from './lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', debloque); let era = null; for (const v of (process.env.VUES ?? 'averse:-27_8.2_27_10_11_-20').split(',')) {
    const [e, n] = v.split(':'), q = n.split('_').map(Number); if (e !== era) { era = e; await p.evaluate(async e => { TH.game.quit(); await TH.game.loadEra(e); TH.game.startEndless(e); }, e); await p.evaluate(() => TH.game.begin()); await p.run(4.4, 30); }
    const r = await p.evaluate(([a, b]) => { const P = TH.player, R = TH.renderer; for (const g of TH.actors.list) if (g.kind !== 'target') g.freeze?.(9999); P.viewmodel.visible = false; for (let i = 0; i < 6; i++) { P.health = 100; P.pos.set(...a); P.vel.set(0, 0, 0); const d = [b[0] - P.eye.x, b[1] - P.eye.y, b[2] - P.eye.z]; P.yaw = Math.atan2(-d[0], -d[2]); P.pitch = Math.asin(d[1] / Math.hypot(...d)); TH.step(1 / 30, false); }
      const T = {}, o = R.renderBufferDirect; let der = 0; const base = () => R.info.render.triangles; R.renderBufferDirect = function (c, s, g, m, ob, gr) { const n0 = base(); o.call(R, c, s, g, m, ob, gr); const d = base() - n0; let q = ob; while (q.parent && !q.name) q = q.parent; const k = (c.isOrthographicCamera ? 'OMBRE ' : '') + (ob.name || q.name + '/' + ob.type); (T[k] ??= [0, 0])[0]++; T[k][1] += d; }; TH.post.clear(); TH.step(1 / 60); void der; R.renderBufferDirect = o; const i = R.info.render; return [Object.entries(T).sort((a, b) => b[1][1] - a[1][1]).slice(0, 40), i.calls, i.triangles, R.domElement.toDataURL('image/jpeg', .86)]; }, [q.slice(0, 3), q.slice(3)]);
    writeFileSync(`shots/jeu/pi-${v.replace(':', '-')}.jpg`, Buffer.from(r[3].split(',')[1], 'base64')); console.log(v, 'appels', r[1], 'triangles', r[2]); console.log(r[0].map(x => `${x[1][1]} (${x[1][0]}) ${x[0]}`).join('\n'));
  }
};
