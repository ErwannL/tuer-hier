// Menu pause et capture de la souris, avec un faux navigateur aux règles de Chrome : Échap rend la souris, 1,25 s de refus ensuite, et un geste du joueur est exigé (Échap n'en est pas un).
// DESSIN toujours coupé : PAUSE=fenetre|plein|refus node tools/essai.mjs dev/jeu/pause.mjs 960 540
import { debloque, pars, FANTOME } from './lib.mjs';
const FAUX = `{ let el = null, sortie = -1e9, parEchap = false, geste = -1e9; window.FAUX = { plein: false, interdit: false, get el() { return el; }, demandes: 0 };
  const dit = (c, n = 'pointerlockchange') => setTimeout(() => { c?.(); document.dispatchEvent(new Event(n)); }, 8);
  Object.defineProperty(Document.prototype, 'pointerLockElement', { get: () => el, configurable: true });
  Element.prototype.requestPointerLock = function () { FAUX.demandes++; const t = performance.now(), non = FAUX.interdit || parEchap && (t - sortie < 1250 || t - geste > 5000); return new Promise((ok, ko) => setTimeout(() => { if (non) return ko(new DOMException('refus', 'NotAllowedError')); el = this; document.dispatchEvent(new Event('pointerlockchange')); ok(); }, 8)); };
  Document.prototype.exitPointerLock = function () { setTimeout(() => { if (!el) return; el = null; parEchap = false; document.dispatchEvent(new Event('pointerlockchange')); }, 8); };
  Object.defineProperty(navigator, 'userActivation', { get: () => ({ isActive: performance.now() - geste < 5000 }), configurable: true });
  for (const n of ['mousedown', 'keydown']) window.addEventListener(n, e => { if (e.code !== 'Escape') geste = performance.now(); }, true);
  /* Échap comme dans Chrome : fenêtré, il rend la souris et la page ne voit pas la touche ; en plein écran gardé, la page la reçoit. Tenu, il se répète. */
  const touche = (code, n, repeat = false) => (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(n, { code, key: code, bubbles: true, cancelable: true, repeat }));
  FAUX.echap = async (ms = 60) => { const bat = r => { if (el && !FAUX.plein) { el = null; sortie = performance.now(); parEchap = true; document.dispatchEvent(new Event('pointerlockchange')); } else touche('Escape', 'keydown', r); }; bat(false); const t = performance.now(); while (performance.now() - t < ms) { await new Promise(r => setTimeout(r, Math.min(ms, 33))); if (performance.now() - t > 480) bat(true); } touche('Escape', 'keyup'); };
  FAUX.touche = async c => { touche(c, 'keydown'); await new Promise(r => setTimeout(r, 50)); touche(c, 'keyup'); };
  FAUX.bouton = t => { const b = [...document.querySelectorAll('.pause button')].find(b => b.textContent.startsWith(t)); for (const n of ['pointerdown', 'mousedown', 'mouseup', 'click']) b.dispatchEvent(new MouseEvent(n, { bubbles: true, cancelable: true, button: 0 })); };
  FAUX.boucle = () => { window.HIST = []; let av = '', l = performance.now(); setInterval(() => { const t = performance.now(); TH.step(Math.min(.1, (t - l) / 1000), false); l = t; const e = TH.ui.current ?? '-'; if (e !== av) { HIST.push(e); av = e; } }, 16); }; }`;
export default async ({ open }) => {
  const p = await open('#essai', `(${debloque})(); ${FANTOME} ${FAUX}`), S = (f, a) => p.evaluate(f, a), dors = ms => p.waitForTimeout(ms); let rate = 0;
  const ok = (t, v, x) => { if (!v) { rate++; process.exitCode = 1; } console.log(v ? 'ok   ' : 'ÉCHEC', t, v ? '' : JSON.stringify(x)); };
  const vu = () => S(() => ({ ecran: TH.ui.current, phase: TH.game.state.phase, pris: !!FAUX.el, hist: HIST.join(' ') })), zero = () => S(() => { HIST.length = 0; });
  await pars(p, 0, 0); await S(() => { TH.essaiSouris = true; for (const a of TH.actors.list) a.freeze?.(9999); FAUX.boucle(); }); await dors(700);
  const court = async (t, histMax) => { const e = await vu(); ok(t, e.ecran === null && ['run', 'countdown'].includes(e.phase) && (!histMax || e.hist === histMax), e); }, pause = async t => { const e = await vu(); ok(t, e.ecran === 'pause' && e.phase === 'paused', e); };
  const depart = async () => { await S(() => { if (TH.ui.current === 'pause') TH.game.resume(); FAUX.interdit = false; FAUX.plein = false; }); for (let i = 0; i < 8; i++) { await S(() => FAUX.touche('KeyW')); await dors(300); if (await S(() => !!FAUX.el && !TH.ui.current)) break; } await zero(); };
  const QUOI = process.env.PAUSE ?? 'fenetre plein refus'; for (const plein of [false, true].filter(v => QUOI.includes(v ? 'plein' : 'fenetre'))) { const n = plein ? 'plein écran : ' : 'fenêtre : ', ici = async () => { await depart(); await S(v => { FAUX.plein = v; }, plein); };
    await ici(); await S(() => FAUX.echap()); await dors(250); await pause(n + 'Échap ouvre la pause'); await S(() => FAUX.bouton('Recommencer')); await dors(3200); await court(n + 'Recommencer tout de suite, la pause ne revient pas', undefined); ok(n + '… et une seule fois', (await vu()).hist.split(' ').filter(x => x === 'pause').length <= 1, await vu());
    await ici(); await S(() => FAUX.echap()); await dors(300); await S(() => FAUX.touche('KeyR')); await dors(3200); await court(n + 'R dans la pause'); 
    await ici(); await S(() => FAUX.echap()); await dors(300); await S(() => FAUX.echap()); await dors(2500); await court(n + 'Échap referme la pause');
    await ici(); await S(() => FAUX.echap()); await dors(6000); await S(() => FAUX.echap()); await dors(1500); await court(n + 'Échap referme une longue pause');
    await ici(); await S(() => FAUX.echap()); await dors(1500); await S(() => FAUX.echap(900)); await dors(900); await court(n + 'Échap tenu longtemps referme sans rouvrir');
    await ici(); await S(() => FAUX.echap()); await dors(300); await S(() => { FAUX.bouton('Reprendre'); }); await dors(90); await S(() => { if (TH.ui.current === 'pause') FAUX.bouton('Recommencer'); }); await dors(3000); await court(n + 'Reprendre puis Recommencer');
    await ici(); for (let i = 0; i < 4; i++) { await S(() => FAUX.echap()); await dors(350); const e = await vu(); ok(`${n}Échap en rafale ${i + 1}`, i % 2 ? e.ecran === null : e.ecran === 'pause', e); }
    await ici(); await S(() => FAUX.echap()); await dors(300); await S(() => FAUX.touche('KeyP')); await dors(1800); await court(n + 'P referme la pause'); }
  if (QUOI.includes('refus')) {
  await depart(); await S(() => { FAUX.interdit = true; FAUX.plein = false; }); await S(() => FAUX.echap()); await dors(300); await S(() => FAUX.bouton('Recommencer')); await dors(4000); await court('souris toujours refusée : on joue quand même'); ok('… et le jeu le dit', await S(() => !document.querySelector('.capture').hidden)); await p.screenshot({ path: '/tmp/capture.png' }); await S(() => FAUX.echap()); await dors(300); await pause('… et Échap ouvre la pause'); await S(() => FAUX.echap()); await dors(1500); await court('… et la referme');
  await depart(); ok('capture revenue : la bulle part', await S(() => document.querySelector('.capture').hidden));
  await S(() => FAUX.echap()); await dors(1600); await S(() => FAUX.bouton('Réglages')); await dors(500); await S(() => FAUX.echap()); await dors(500); await pause('Échap dans les réglages ramène à la pause'); await S(() => FAUX.echap()); await dors(900); await court('… puis referme');
  await depart(); await S(() => FAUX.echap()); await dors(1600); await S(() => FAUX.bouton('Quitter')); await dors(1500); const q = await vu(); ok('Quitter : menu, sans pause', q.ecran && q.ecran !== 'pause' && !q.pris, q); }
  console.log(rate ? rate + ' ratés' : 'TOUT PASSE');
};
