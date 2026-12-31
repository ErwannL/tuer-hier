// Filme une fin du jeu, avec son et sous-titres, sans carte graphique. Deux passes rassemblées par dev/jeu/montage.sh :
//   image : FIN=… IPS=12 [DE=0 A=999 PAS=1 QUAL=high]  → SORTIE/FIN/00000.jpg, le dessin seul, à pas fixe ; plusieurs navigateurs peuvent se partager une scène (DE, A)
//   son   : PASSE=son FIN=…  → SORTIE/FIN/son.webm et texte-*.png (sous-titres, écrans), en temps réel, rien n'est dessiné
// FIN=commun|tirer2|poser2|stable2|tirer|poser|stable    node tools/essai.mjs dev/jeu/filmer.mjs 960 540
import { mkdirSync, writeFileSync } from 'node:fs'; import { debloque, pars, FANTOME } from './lib.mjs';
const { FIN = 'commun', SORTIE = '/tmp/film', QUAL = 'high' } = process.env, IPS = +(process.env.IPS ?? 12), DE = +(process.env.DE ?? 0), A = +(process.env.A ?? 400), PAS = +(process.env.PAS ?? 1), SON = process.env.PASSE === 'son', deux = FIN === 'commun' || FIN.endsWith('2');
const micro = () => { const C = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to, ...a) { const r = C.call(this, to, ...a); if (to === this.context.destination && this.context instanceof AudioContext) { const c = this.context; globalThis.MIC ??= c.createMediaStreamDestination(); globalThis.MICAC = c; C.call(this, globalThis.MIC); } return r; }; };
/** Le déroulé, posé dans la page : FILM.pas(dt, dessine) avance ; FILM.t = secondes ; FILM.fin = instant où tout est dit. */
const deroule = ({ FIN, deux }) => {
  const F = globalThis.FILM = { t: 0, fin: null }, P = TH.player, vise = () => { const c = TH.actors.target?.chestPos; if (!c) return; const d = [c.x - P.eye.x, c.y + .25 - P.eye.y, c.z - P.eye.z]; P.yaw = Math.atan2(-d[0], -d[2]); P.pitch = Math.asin(d[1] / Math.hypot(...d)); }, touche = (t, o) => window.dispatchEvent(t.startsWith('key') ? new KeyboardEvent(t, { code: o }) : new MouseEvent(t, { button: 0 }));
  TH.settings.dialogues = 'auto'; /* personne ne touche l'écran */ TH.game.state.ghostKills = FIN.startsWith('stable') ? 0 : 1; let joue = false, relache = false, h = 0; const CHOIX = 12.5;
  if (deux && FIN !== 'commun') TH.game.cinema.epilogue(FIN).then(() => { F.fin ??= F.t; });
  else if (deux) { P.spawn({ pos: [0, .1, 41], yaw: 0 }); P.enabled = true; } else { P.spawn({ pos: [0, 26.1, 21.8], yaw: 0 }); P.enabled = true; }
  F.pas = (dt, dessine) => {
    P.health = 100; if (!deux && !joue) { if (F.t < 3) P.pos.z = 21.8 - 4.4 * Math.max(0, Math.min(1, (F.t - .6) / 2.2)); vise(); }
    if (!deux && F.t >= CHOIX && TH.game.choix && !joue) { joue = true; h = F.t; if (FIN === 'tirer') touche('mousedown'); else touche('keydown', 'KeyX'); } if (joue && !relache && F.t > h + 1.4) { relache = true; if (FIN === 'tirer') touche('mouseup'); else touche('keyup', 'KeyX'); }
    TH.step(dt, dessine); F.t += dt; if (FIN === 'commun' && TH.game.cinema.choix) F.fin ??= F.t; if (!deux) { const f = document.querySelector('.epilogue .fin'); if (f && !f.hidden) F.fin ??= F.t; }
  };
};
export default async ({ open }) => {
  const d = `${SORTIE}/${FIN}`; mkdirSync(d, { recursive: true }); const p = await open('#essai', SON ? `(${debloque})(); (${micro})(); ${FANTOME}` : `(${debloque})(); (${micro})();`);
  if (!SON) await p.evaluate(q => TH.game.applySettings({ quality: q }), QUAL); await pars(p, deux ? 8 : 4, 3); if (deux) await p.evaluate(async () => { await TH.game.cinema.prepare(); });
  if (SON) {
    await p.evaluate(() => { const c = new CSSStyleSheet(); c.replaceSync('html,body{background:transparent!important}body>canvas{visibility:hidden!important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, c]; }); await p.evaluate(async () => { await MICAC.resume(); }); await p.waitForTimeout(4000); await p.evaluate(deroule, { FIN, deux });
    await p.evaluate(() => { const R = globalThis.REC = new MediaRecorder(MIC.stream, { audioBitsPerSecond: 160000 }), B = globalThis.BOUTS = []; R.ondataavailable = e => B.push(e.data); R.start(); let l = performance.now(); globalThis.TIC = setInterval(() => { const n = performance.now(), dt = Math.min(.1, (n - l) / 1000); l = n; FILM.pas(dt, false); }, 16); });
    const L = []; for (let i = 0, avant = null; ; i++) { const s = await p.evaluate(() => [FILM.t, FILM.fin]); const b = await p.screenshot({ type: 'png', omitBackground: true, timeout: 60000 }); if (!avant || !b.equals(avant)) { const n = `texte-${String(L.length).padStart(4, '0')}.png`; writeFileSync(`${d}/${n}`, b); L.push([+s[0].toFixed(3), n]); avant = b; } if (s[1] !== null && s[0] > s[1] + 4 || s[0] > A) break; await p.waitForTimeout(30); }
    const son = await p.evaluate(() => new Promise(r => { clearInterval(TIC); REC.onstop = async () => { const f = new FileReader(); f.onload = () => r([f.result.split(',')[1], FILM.t, FILM.fin]); f.readAsDataURL(new Blob(BOUTS)); }; REC.stop(); })); writeFileSync(`${d}/son.webm`, Buffer.from(son[0], 'base64')); writeFileSync(`${d}/textes.json`, JSON.stringify({ L, t: son[1], fin: son[2] })); console.log('SON', FIN, son[1].toFixed(1), 'fin', son[2], L.length, 'textes'); return;
  }
  // Rien à afficher : sans page à composer ni son à mélanger, une image coûte plusieurs fois moins cher.
  await p.evaluate(async () => { const c = new CSSStyleSheet(); c.replaceSync('#vue, #ui, .grandfilm { display: none !important; }'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, c]; await globalThis.MICAC?.suspend(); });
  await p.evaluate(deroule, { FIN, deux }); console.log('PRÊT'); const t0 = Date.now(); let n = 0;
  for (let i = 0; i / IPS < A; i++) {
    const voir = i / IPS >= DE && i % PAS === 0, r = await p.evaluate(([dt, voir, K]) => { const k = K; for (let j = 0; j < k; j++) FILM.pas(dt / k, voir && j === k - 1); return [FILM.t, FILM.fin, voir ? TH.renderer.domElement.toDataURL('image/jpeg', .93) : 0]; }, [1 / IPS, voir, deux ? 4 : Math.ceil(20 / IPS - 1e-6)]); /* l’horloge du jeu refuse les pas de plus de 0,05 s */
    if (voir) { writeFileSync(`${d}/${String(i).padStart(5, '0')}.jpg`, Buffer.from(r[2].split(',')[1], 'base64')); if (++n % 20 === 0) console.log(FIN, r[0].toFixed(1), ((Date.now() - t0) / n | 0) + ' ms/image'); } if (r[1] !== null && r[0] > r[1] + 4) { console.log('DURÉE', FIN, r[1]); break; }
  }
};
