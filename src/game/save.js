// Sauvegarde locale. Tout est relu avec méfiance : un stockage vide, refusé ou abîmé donne une partie neuve.
import { ACTES, CHAPTERS, ENDINGS } from '../story/story.js';
import { cleanKills, validRecording } from './recorder.js'; import { cleanActs } from './causalite.js';
import { RINGS, cleanTroncons, joindre, mieux, ringTimes, troncons } from './splits.js'; import { RETICULES, cleanAgent, emptyAgent } from './medals.js'; import { cleanSceaux } from './maitrise.js'; import { cleanDaily, emptyDaily } from './daily.js';
const K = 'tuer-hier.sauvegarde', KS = 'tuer-hier.reglages';
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const num = (x, d = null) => Number.isFinite(x) ? x : d;
export const DEFAULTS = { quality: 'high', resolution: 'auto', qualityFrom: '', autoQuality: true, showFps: false, sens: 1, fov: 95, invertY: false, volMaster: .8, volSfx: 1, volMusic: .7, shake: 1, flashes: true, motionBlur: true, subtitles: true, lang: 'fr', keys: {},
  sensAim: 1, aimLock: true, aimToggle: false, crouchToggle: false, vueVehicule: 'dedans', clavier: 'auto', // souris et clavier
  sensPad: 1, padDeadL: .14, padDeadR: .1, padCurve: 'normale', rumble: 1, padKeys: {}, // manette
  sensTact: 1, tailleTact: 1, pleinTact: true, // téléphone
  palette: 'origine', hudScale: 1, cross: 'arme', crossColor: 'os', crossSize: 1, crossAlpha: 1, subSize: 1, dialogues: 'toucher', mini: 'coin' }; // affichage
/** Bornes et choix permis : une valeur abîmée ou trop ancienne revient à l'origine. */
const RANGE = { sens: [.05, 5], sensAim: [.2, 2.5], sensPad: [.2, 2.5], sensTact: [.2, 3], tailleTact: [.7, 1.3], fov: [70, 120], padDeadL: [0, .4], padDeadR: [0, .4], rumble: [0, 1], shake: [0, 1], hudScale: [.7, 1.5], crossSize: [.5, 2], crossAlpha: [.2, 1], subSize: [1, 1.6], volMaster: [0, 1], volSfx: [0, 1], volMusic: [0, 1] };
const ONE_OF = { resolution: ['auto', '1080', '1440', '2160'], clavier: ['auto', 'azerty', 'qwerty'], vueVehicule: ['dedans', 'poursuite'], dialogues: ['toucher', 'auto'], mini: ['coin', 'non'], padCurve: ['douce', 'normale', 'directe'], palette: ['origine', 'jaune', 'magenta'], cross: ['arme', 'croix', 'point', 'cercle', 'rien', ...RETICULES.map(r => r.id)], crossColor: ['os', 'vert', 'jaune', 'cyan', 'rose'] };

export function loadSettings() {
  const s = read(KS) ?? {}, o = { ...DEFAULTS, keys: {} };
  for (const k in DEFAULTS) if (typeof s[k] === typeof DEFAULTS[k] && s[k] !== null) o[k] = s[k];
  for (const k in RANGE) o[k] = Number.isFinite(o[k]) ? Math.max(RANGE[k][0], Math.min(RANGE[k][1], o[k])) : DEFAULTS[k]; for (const k in ONE_OF) if (!ONE_OF[k].includes(o[k])) o[k] = DEFAULTS[k];
  if (!['low', 'medium', 'high', 'ultra'].includes(o.quality)) o.quality = 'high'; // qualityFrom : '' jamais choisie, 'carte' d'après la carte, 'mesure' vérifiée sur l'écran titre, 'choix' par le joueur
  if (!['carte', 'mesure', 'choix'].includes(o.qualityFrom)) o.qualityFrom = s.quality && s.quality !== 'high' ? 'choix' : ''; return o;
}
export const saveSettings = s => write(KS, s);

export function emptySave() { return { v: 1, chapters: CHAPTERS.map(() => ({ loops: [] })), unlocked: [0, 0], endless: {}, seen: [], cine: [], ending: null, ending2: null, fins: [], agent: emptyAgent(), daily: emptyDaily() }; }
export function loadSave() {
  const s = read(K), o = emptySave(); if (s?.v !== 1) return o;
  CHAPTERS.forEach((C, c) => C.loops.forEach((_, l) => {
    const x = s.chapters?.[c]?.loops?.[l]; if (!x || !(x.time > 0 && x.time < 600)) return; /* un temps nul, négatif ou infini serait un record imbattable */
    o.chapters[c].loops[l] = { time: x.time, rank: /^[SABC]$/.test(x.rank) ? x.rank : 'C', stability: num(x.stability, 1), ghostKills: num(x.ghostKills, 0), rec: validRecording(x.rec) ? x.rec : null }; const n = o.chapters[c].loops[l], r = n.rec; if (Array.isArray(x.cercles) && x.cercles.length === RINGS.length) n.cercles = x.cercles.map(q => num(q));
    const T = cleanTroncons(x.troncons) ?? (n.cercles ? mieux(null, troncons(n.cercles, n.time)) : null); if (T) n.troncons = T; /* avant la 0.7 : ceux du record */ const sc = cleanSceaux(x.sceaux, n.rank); if (sc) n.sceaux = sc; if (!r) return;
    if (r.departs !== undefined) { const D = r.departs, o2 = {}; for (let i = 0; i < l; i++) { const q = D?.['b' + i]; if (Number.isFinite(q) && q >= 0 && q < 300) o2['b' + i] = q; } r.departs = o2; }
    if (r.acts) r.acts = cleanActs(r.acts);
    if (r.kills) r.kills = cleanKills(r.kills);
    else if (n.ghostKills >= l && l) r.kills = Array.from({ length: l }, (_, i) => ({ k: 'b' + i, t: Math.max(0, x.time - 1) })); // sauvegarde 0.1 : toutes les traces avaient été abattues, l'heure n'était pas notée
  }));
  CHAPTERS.forEach((C, c) => { const A = s.chapters?.[c]?.abattues; C.loops.forEach((_, l) => { const x = o.chapters[c].loops[l], vues = new Set((x?.rec?.kills ?? []).map(k => k.k).filter(k => /^b\d$/.test(k))).size; abat(o, c, l, Math.min(l, Math.max(0, num(A?.[l], 0) | 0, x?.ghostKills ?? 0, vues))); }); }); // avant la 0.8.5, rien n'était noté : la dernière course sait encore qui elle a abattu
  if (Array.isArray(s.unlocked)) o.unlocked = [Math.max(0, Math.min(CHAPTERS.length - 1, s.unlocked[0] | 0)), Math.max(0, Math.min(3, s.unlocked[1] | 0))];
  for (const C of CHAPTERS) if (num(s.endless?.[C.era])) o.endless[C.era] = s.endless[C.era];
  for (const k of ['seen', 'cine']) if (Array.isArray(s[k])) o[k] = s[k].filter(x => typeof x === 'string').slice(0, 160);
  if (['tirer', 'poser', 'stable'].includes(s.ending)) o.ending = s.ending; if (ENDINGS[s.ending2]?.acte === 2) o.ending2 = s.ending2; // une par acte, la dernière vue
  o.fins = Object.keys(ENDINGS).filter(k => k === o.ending || k === o.ending2 || Array.isArray(s.fins) && s.fins.includes(k));
  if (o.ending && o.unlocked[0] === ACTES[0].a && o.unlocked[1] === 3) o.unlocked = [ACTES[1].de, 0]; // carrière finie avant l'acte II : la suite est ouverte
  o.agent = cleanAgent(s.agent); o.daily = cleanDaily(s.daily); return o; // absents d'une sauvegarde 0.1 : on part de zéro sans toucher au reste
}
/** Traces abattues dans une boucle, au plus, toutes courses comprises (gagnées ou non). Ne redescend jamais, contrairement à ghostKills (la course la plus propre, qui décide de la fin). Rend vrai si c'est une première dans le chapitre. */
export function abat(save, c, l, n) {
  if (!(n > 0)) return false; const C = save.chapters[c], A = C.abattues ??= [0, 0, 0, 0], neuf = !A.some(Boolean); A[l] = Math.max(A[l] ?? 0, n); return neuf;
}
export const storeSave = s => write(K, s);
/** Une boucle rejouée ne fait jamais perdre : le meilleur temps, ses passages, le meilleur rang et la course la plus propre restent acquis. La trace, elle, est toujours la dernière course : ce qu'on vient de faire est ce qui se rejoue dans les boucles suivantes. */
export function mergeLoop(o, n) {
  const tr = joindre(o?.troncons, n.troncons), sceaux = (o?.sceaux ?? 0) | (n.sceaux ?? 0);
  if (!o) return n; const b = n.time < o.time ? n : o, cercles = b.cercles ?? (b.rec ? ringTimes(b.rec) : undefined);
  return { ...b, rec: n.rec ?? o.rec, ...(cercles ? { cercles } : null), ...(tr ? { troncons: tr } : null), ...(sceaux ? { sceaux } : null), rank: 'SABC'.indexOf(o.rank) >= 0 && 'SABC'.indexOf(o.rank) < 'SABC'.indexOf(n.rank) ? o.rank : n.rank, ghostKills: Math.min(o.ghostKills ?? 0, n.ghostKills), stability: Math.max(o.stability ?? 0, n.stability) };
}
