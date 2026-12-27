// Le vrai jeu avec le vrai moteur de son : tir jusqu'au vide, série, médaille, caméra de la balle. node tools/essai.mjs dev/audio/jeu.mjs
import { debloque, pars } from '../jeu/lib.mjs';
export default async ({ open }) => {
  const p = await open('#essai', debloque); await pars(p, 0, 1); await p.evaluate(async () => { TH.audio.unlock(); await TH.audio.ready; });
  console.log(JSON.stringify(await p.evaluate(async () => {
    const T = TH, A = T.audio, vus = {}, jouer = T.audio.context.createBufferSource.bind(A.context); let n = 0; A.context.createBufferSource = () => { n++; return jouer(); };
    const etape = async (nom, f, img = 6) => { const a = n; f(); for (let i = 0; i < img; i++) { T.step(1 / 60, false); await new Promise(r => setTimeout(r, 12)); } vus[nom] = n - a; };
    const W = T.player.weaponSystem, me = T.player.pos.clone(), tir = () => T.events.emit('shot', { weapon: 'carabine', pos: me, dir: { x: 0, y: 0, z: -1 }, by: 'player' });
    await etape('tir', tir); W.current.ammo = 3; await etape('chargeur bas', tir); W.current.ammo = 0; await etape('dernière', tir);
    await etape('combo', () => { for (let i = 1; i < 7; i++) T.events.emit('combo', { n: i }); }); await etape('fin', () => T.events.emit('comboEnd', { total: 900 })); await etape('médaille', () => T.events.emit('medal', { id: 'x' })); await etape('record', () => T.events.emit('record', {})); await etape('déblocage', () => T.events.emit('unlock', { id: 'or' }));
    await etape('mise à mort', () => { T.events.emit('kill', { actor: T.actors.target, by: 'player' }); T.events.emit('targetKilled', { actor: T.actors.target, by: 'player' }); T.events.emit('killcam', { on: true }); }, 60); await etape('fin caméra', () => T.events.emit('killcam', { on: false }));
    return { vus, stats: A.stats };
  })));
};
