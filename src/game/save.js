// Sauvegarde locale. Tout est relu avec méfiance : un stockage vide, refusé ou abîmé donne une partie neuve.
import { CHAPTERS } from '../story/story.js';
import { validRecording } from './recorder.js';
const K = 'tuer-hier.sauvegarde', KS = 'tuer-hier.reglages';
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const num = (x, d = null) => Number.isFinite(x) ? x : d;
export const DEFAULTS = { quality: 'high', autoQuality: true, sens: 1, fov: 95, invertY: false, volMaster: .8, volSfx: 1, volMusic: .7, shake: 1, flashes: true, motionBlur: true, subtitles: true, lang: 'fr', keys: {} };

export function loadSettings() {
  const s = read(KS) ?? {}, o = { ...DEFAULTS, keys: {} };
  for (const k in DEFAULTS) if (typeof s[k] === typeof DEFAULTS[k] && s[k] !== null) o[k] = s[k];
  if (!['low', 'medium', 'high', 'ultra'].includes(o.quality)) o.quality = 'high'; return o;
}
export const saveSettings = s => write(KS, s);

export function emptySave() { return { v: 1, chapters: CHAPTERS.map(() => ({ loops: [] })), unlocked: [0, 0], endless: {}, seen: [], cine: [], ending: null }; }
export function loadSave() {
  const s = read(K), o = emptySave(); if (s?.v !== 1) return o;
  CHAPTERS.forEach((C, c) => C.loops.forEach((_, l) => {
    const x = s.chapters?.[c]?.loops?.[l]; if (!x || !num(x.time)) return;
    o.chapters[c].loops[l] = { time: x.time, rank: /^[SABC]$/.test(x.rank) ? x.rank : 'C', stability: num(x.stability, 1), ghostKills: num(x.ghostKills, 0), rec: validRecording(x.rec) ? x.rec : null };
  }));
  if (Array.isArray(s.unlocked)) o.unlocked = [Math.max(0, Math.min(4, s.unlocked[0] | 0)), Math.max(0, Math.min(3, s.unlocked[1] | 0))];
  for (const C of CHAPTERS) if (num(s.endless?.[C.era])) o.endless[C.era] = s.endless[C.era];
  for (const k of ['seen', 'cine']) if (Array.isArray(s[k])) o[k] = s[k].filter(x => typeof x === 'string').slice(0, 60);
  if (['tirer', 'poser', 'stable'].includes(s.ending)) o.ending = s.ending; return o;
}
export const storeSave = s => write(K, s);
