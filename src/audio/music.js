// Musique adaptative : tout est calculé par OfflineAudioContext (aucun fichier), en couches de 128 BPM bouclées en phase.
export const BPM = 128, BEAT = 60 / BPM, BAR = BEAT * 4;
const hz = m => 440 * 2 ** ((m - 69) / 12);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// Harmonies : un accord par mesure, en demi-tons depuis la tonique. mode : gamme du thème.
const MIN = [0, 2, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11], PHR = [0, 1, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], MAJ = [0, 2, 4, 5, 7, 9, 11];
const ERAS = {
  nuit:       { root: 50, mode: HAR, bright: .85, chords: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [5, 8, 12], [5, 8, 12], [0, 3, 7], [8, 12, 15], [7, 11, 14]] },
  crepuscule: { root: 48, mode: PHR, bright: .75, chords: [[0, 3, 7], [5, 8, 12], [8, 12, 15], [1, 5, 8, 12], [1, 5, 8], [0, 3, 7], [8, 12, 15], [1, 5, 8]] },
  zenith:     { root: 52, mode: DOR, bright: 1.25, chords: [[0, 3, 7], [5, 9, 12], [3, 7, 10], [0, 3, 7], [5, 9, 12], [3, 7, 10], [0, 3, 7], [10, 14, 17]] },
  neige:      { root: 47, mode: MIN, bright: .95, chords: [[0, 7, 14, 15], [8, 12, 15, 19], [3, 7, 10, 14], [5, 8, 12, 15], [5, 8, 12, 19], [0, 3, 7, 14], [8, 12, 15, 19], [7, 10, 14, 17]] },
  aube:       { root: 50, mode: MAJ, bright: 1.1, chords: [[0, 4, 7], [9, 12, 16], [4, 7, 12], [5, 9, 12], [2, 5, 9], [7, 11, 14], [9, 12, 16], [7, 11, 14]] },
};
// LE THÈME : [temps, durée en temps, degré]. Seize mesures ; la seconde phrase monte à l'octave.
const THEME = [[0, 3, 1], [3, 1, 5], [4, 2, 6], [6, 2, 5], [8, 3, 10], [11, 1, 9], [12, 4, 8], [16, 3, 4], [19, 1, 6], [20, 2, 5], [22, 2, 4], [24, 2, 3], [26, 1, 1], [27, 1, 3], [28, 4, 2],
  [32, 3, 1], [35, 1, 5], [36, 1, 6], [37, 1, 8], [38, 2, 5], [40, 2, 10], [42, 2, 12], [44, 3, 11], [47, 1, 10], [48, 3, 13], [51, 1, 11], [52, 2, 12], [54, 2, 10], [56, 2, 10], [58, 1, 9], [59, 1, 8], [60, 3, 9], [63, 1, 7]];
const deg = (e, d) => e.mode[(d - 1) % 7] + 12 * Math.floor((d - 1) / 7);

const noiseCache = {}, irCache = new Map();
function noiseBuf(oc) { // bruit commun, déterministe
  const sr = oc.sampleRate; if (noiseCache[sr]) return noiseCache[sr];
  const b = oc.createBuffer(2, sr * 2, sr); let s = 12345;
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) { s = (s * 1664525 + 1013904223) | 0; d[i] = s / 2147483648; } }
  return noiseCache[sr] = b;
}
/** Réponse impulsionnelle : queue de bruit qui s'assombrit, plus des échos francs (slaps : [délai, force]). Énergie 1. */
export function makeIR(oc, sec, tau, lo, hi, { pre = .01, slaps = [], dark = .5, seed = 7 } = {}) {
  const sr = oc.sampleRate, key = [sr, sec, tau, lo, hi, pre, dark, seed, slaps].join(); if (irCache.has(key)) return irCache.get(key);
  const n = Math.floor(sec * sr), b = oc.createBuffer(2, n, sr), kt = Math.exp(-1 / (tau * sr)), ks = Math.exp(-1 / (.045 * sr)), kl = 1 - Math.exp(-6.283 * lo / sr), i0 = Math.floor(pre * sr), ia = .012 * sr; let s = seed * 7919 + 1;
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c), at = slaps.map(([t, g]) => [Math.floor(t * (c ? 1.04 : 1) * sr), g]); let l1 = 0, l2 = 0, h = 0, e = 1, w = 0, k = 1, q = 0;
    for (let i = 0; i < n; i++) {
      if (!(i & 63)) { k = 1 - Math.exp(-6.283 * hi * (dark + (1 - dark) * Math.exp(-i / sr / tau)) / sr); for (const [t, g] of at) if (t >= i && t < i + 64) w += g; }
      s = (s * 1664525 + 1013904223) | 0; w *= ks; let a = w; if (i >= i0) { e *= kt; a += e * Math.min(1, (i - i0) / ia); }
      l1 += (s / 2147483648 * a - l1) * k; l2 += (l1 - l2) * k; h += (l2 - h) * kl; d[i] = l2 - h; q += d[i] * d[i];
    }
    q = 1 / Math.sqrt(q); for (let i = 0; i < n; i++) d[i] *= q;
  }
  irCache.set(key, b); return b;
}
const satCurve = k => { const c = new Float32Array(1025), n = Math.tanh(k); for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * k) / n; return c; };

/** Rend un morceau de `bars` mesures et replie la queue au début : la boucle est parfaite. */
async function render(bars, sr, build, ch = 2, tail = 3) {
  const L = Math.round(bars * BAR * sr), oc = new OfflineAudioContext(ch, L + tail * sr, sr);
  build(oc, oc.destination); const b = await oc.startRendering(), o = new AudioBuffer({ numberOfChannels: ch, length: L, sampleRate: sr });
  for (let c = 0; c < ch; c++) { const s = b.getChannelData(c), d = o.getChannelData(c); d.set(s.subarray(0, L)); for (let i = L; i < s.length; i++) d[i - L] += s[i]; }
  return o;
}
// ---------- briques ----------
const G = (oc, v, to) => { const g = oc.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
const F = (oc, type, f, q, to) => { const n = oc.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q ?? .7; if (to) n.connect(to); return n; };
const P = (oc, p, to) => { const n = oc.createStereoPanner(); n.pan.value = p; n.connect(to); return n; };
function space(oc, to, wet, sec = 2.6, tau = .75, hi = 5200) { const i = G(oc, 1), c = oc.createConvolver(); c.normalize = false; c.buffer = makeIR(oc, sec, tau, 160, hi, { pre: .02 }); i.connect(to); i.connect(c); c.connect(G(oc, wet, to)); return i; }
function osc(oc, type, f, t, d, to, det = 0) { const o = oc.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(t); o.stop(t + d); return o; }
function nz(oc, t, d, to, off = 0) { const s = oc.createBufferSource(); s.buffer = noiseBuf(oc); s.loop = true; s.connect(to); s.start(t, off % 1.9); s.stop(t + d); return s; }
function env(oc, t, a, d, v, to) { const g = G(oc, 0, to); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + a, d); return g; }
function swell(oc, t, len, a, r, v, to) { const g = G(oc, 0, to); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, Math.max(t + a, t + len)); g.gain.setTargetAtTime(0, Math.max(t + a, t + len), r); return g; }
function hit(oc, t, f0, f1, tau, d, v, to) { const g = env(oc, t, .001, d, v, to), o = osc(oc, 'sine', f0, t, d * 7, g); o.frequency.setValueAtTime(f0, t); o.frequency.setTargetAtTime(f1, t, tau); }
function nhit(oc, t, type, f, q, d, v, to, off = 0, a = .0008) { nz(oc, t, d * 7 + a, F(oc, type, f, q, env(oc, t, a, d, v, to)), off); }
function modal(oc, t, fs, d, v, to) { fs.forEach((f, i) => osc(oc, 'sine', f, t, d * 6, env(oc, t, .0006, d / (1 + i * .45), v / (1 + i * .35), to))); }
/** Rend une fois chaque hauteur, puis place les notes par lecture : 200 notes pour le prix de 12. */
async function noteBank(freqs, dur, sr, voice) {
  const oc = new OfflineAudioContext(1, Math.ceil(freqs.length * dur * sr), sr); freqs.forEach((f, i) => voice(oc, f, i * dur, oc.destination)); const b = await oc.startRendering();
  return (o2, m, t, v, to, rate = 1) => { const s = o2.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.connect(G(o2, v, to)); s.start(t, freqs.indexOf(m) * dur, dur - .002); };
}
const drop = (m, lo) => { while (m >= lo + 12) m -= 12; while (m < lo) m += 12; return m; };

// ---------- couches ----------
const LO = 32000, HI = 44100;
const STEMS = {
  tic: { db: -31, make: () => render(2, HI, (oc, to) => { // la signature : une horloge dans du béton
    const s = space(oc, to, .18, .9, .16, 6000);
    for (let i = 0; i < 8; i++) { const t = i * BEAT, a = i % 2 === 0; modal(oc, t, a ? [2350, 3870, 5900] : [1880, 3100, 4720], .012, .5, s); nhit(oc, t, 'highpass', 3000, .7, .003, .8, s, i * .13); hit(oc, t, a ? 420 : 330, a ? 400 : 310, .01, .02, .4, s); }
    for (const q of [1.5, 3.25, 5.5, 7.25, 7.75]) nhit(oc, q * BEAT, 'bandpass', 4200, 3, .006, .35, P(oc, q % 1 > .5 ? .4 : -.4, s), q);
  }, 2, 1) },
  nappe: { db: -22, make: e => render(8, LO, (oc, to) => {
    const s = space(oc, to, .55, 3, .9, 3800), lp = F(oc, 'lowpass', 900 * e.bright, .8, s); lp.frequency.setValueAtTime(700 * e.bright, 0); lp.frequency.linearRampToValueAtTime(1700 * e.bright, 4 * BAR); lp.frequency.linearRampToValueAtTime(700 * e.bright, 8 * BAR);
    e.chords.forEach((c, b) => { const t = b * BAR, n = [drop(e.root + c[0], 38), ...c.map(x => drop(e.root + x, 52))];
      n.forEach((m, i) => { const g = swell(oc, t, BAR * .92, .4, .32, i ? .13 : .2, P(oc, i ? (i % 2 ? .55 : -.55) : 0, lp)); for (const d of [-9, 1, 8]) osc(oc, 'sawtooth', hz(m), t, BAR + 1.7, g, d + i); if (!i) osc(oc, 'sine', hz(m), t, BAR + 1.7, g); }); });
    const a = F(oc, 'bandpass', 1200, 1.2, G(oc, .05, s)); nz(oc, 0, 8 * BAR, a);
  }) },
  basse: { db: -20, make: async e => { const pat = [1, 0, .55, .8, 0, .6, .9, .5, 1, 0, .55, .8, .6, 0, .9, .7], seq = [], set = new Set();
    e.chords.forEach((c, b) => { const m = drop(e.root + c[0], 33); pat.forEach((v, i) => { if (!v) return; const k = (i === 6 || i === 14 ? m + 12 : m) + (v > .7 ? 100 : 0); seq.push([k, b * BAR + i * BEAT / 4, v]); set.add(k); }); });
    const play = await noteBank([...set], .52, LO, (oc, k, t, to) => { const loud = k >= 100, m = loud ? k - 100 : k, g = env(oc, t, .003, .075, .55, to), f = F(oc, 'lowpass', 200, 3, g); f.frequency.setValueAtTime(240 + (loud ? 1000 : 620) * e.bright, t); f.frequency.setTargetAtTime(150, t, .05); osc(oc, 'sawtooth', hz(m), t, .5, f, -5); osc(oc, 'square', hz(m), t, .5, f, 6); osc(oc, 'sine', hz(m), t, .5, env(oc, t, .004, .09, .6, to)); });
    return render(8, LO, (oc, to) => { const sh = oc.createWaveShaper(); sh.curve = satCurve(2.2); sh.connect(G(oc, .8, to)); for (const [k, t, v] of seq) play(oc, k, t, v, sh); }, 1, 1); } },
  perc: { db: -24, make: e => render(4, HI, (oc, to) => { // pulsation légère : mécanisme, charleys, cœur
    const s = space(oc, to, .12, .8, .15, 7000);
    for (let i = 0; i < 64; i++) { const t = i * BEAT / 4, a = [1, .3, .55, .35][i % 4]; nhit(oc, t, 'highpass', 7800, .8, i % 8 === 6 ? .045 : .011, a * .62, P(oc, i % 2 ? .3 : -.2, s), i * .037); }
    for (let b = 0; b < 4; b++) { const t = b * BAR; for (const q of [0, 2.5]) hit(oc, t + q * BEAT, 125, 46, .02, .1, .9, s); for (const q of [1, 3]) { nhit(oc, t + q * BEAT, 'bandpass', 2100, 1, .04, 1.1, s, q); modal(oc, t + q * BEAT, [830, 1370], .03, .35, s); }
      for (const q of [.75, 1.75, 2.25, 3.5]) modal(oc, t + q * BEAT, [2600 + b * 130, 4130], .018, .32, P(oc, q % 1 > .5 ? -.6 : .6, s)); }
  }, 2, 1) },
  forge: { db: -18.5, make: e => render(4, HI, (oc, to) => { // percussions industrielles lourdes
    const sh = oc.createWaveShaper(); sh.curve = satCurve(2); sh.connect(to); const s = space(oc, sh, .22, 1.8, .42, 4500);
    for (let b = 0; b < 4; b++) { const t = b * BAR;
      for (const q of b === 3 ? [0, 1, 2, 2.75, 3] : [0, 1, 2, 3]) { hit(oc, t + q * BEAT, 200, 48, .022, .1, .8, sh); nhit(oc, t + q * BEAT, 'highpass', 2500, .7, .005, .8, sh, q); }
      for (const q of [1, 3]) { nhit(oc, t + q * BEAT, 'bandpass', 1900, .5, .08, 1.3, s, q + b); modal(oc, t + q * BEAT, [212, 585, 1147, 1893, 2710], .11, .5, s); hit(oc, t + q * BEAT, 260, 120, .02, .06, .4, s); }
      if (b % 2 === 0) { hit(oc, t, 92, 34, .12, .4, .5, s); nhit(oc, t, 'lowpass', 500, .7, .2, .5, s); }
      if (b % 2) modal(oc, t + 2.5 * BEAT, [1310, 2170, 3520, 5230], .22, .38, P(oc, .5, s));
      if (b === 3) for (let k = 0; k < 6; k++) hit(oc, t + (2.5 + k / 4) * BEAT, 150 - k * 10, 70 - k * 4, .03, .09, .5 + k * .06, P(oc, -.6 + k * .24, s)); }
  }, 2, 2) },
  arpege: { db: -25, make: async e => { const up = [0, 1, 2, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2], seq = [], set = new Set();
    e.chords.forEach((c, b) => { const n = c.slice(0, 3).map(x => drop(e.root + x, 62)).sort((a, z) => a - z); n.push(n[0] + 12); up.forEach((k, i) => { seq.push([n[k], b * BAR + i * BEAT / 4, [1, .5, .75, .55][i % 4]]); set.add(n[k]); }); });
    const play = await noteBank([...set], .6, LO, (oc, m, t, to) => { const f = F(oc, 'lowpass', 900, 4, env(oc, t, .002, .09, .5, to)); f.frequency.setValueAtTime(7000 * e.bright, t); f.frequency.setTargetAtTime(1000, t, .06); osc(oc, 'sawtooth', hz(m), t, .58, f, -6); osc(oc, 'triangle', hz(m), t, .58, f, 5); osc(oc, 'square', hz(m + 12), t, .58, G(oc, .15, f)); });
    return render(8, LO, (oc, to) => { const s = space(oc, to, .3, 2, .5, 6000), i = G(oc, 1, s), dl = oc.createDelay(1), dr = oc.createDelay(1), fb = G(oc, .42); dl.delayTime.value = BEAT * .75; dr.delayTime.value = BEAT * .75; i.connect(G(oc, .5, dl)); dl.connect(P(oc, -.8, s)); dl.connect(dr); dr.connect(P(oc, .8, s)); dr.connect(fb); fb.connect(dl);
      for (const [m, t, v] of seq) play(oc, m, t, v, i); }); } },
  ostinato: { db: -23, make: async e => { const pat = [0, 0, 2, 0, 1, 0, 2, 3, 0, 0, 2, 0, 1, 3, 2, 1], acc = [1, .5, .6, .95, .5, .6, .9, .5, 1, .5, .6, .95, .5, .8, .6, .85], seq = [], set = new Set();
    e.chords.forEach((c, b) => { const n = c.slice(0, 3).map(x => drop(e.root + x, 50)).sort((a, z) => a - z); n.push(n[0] + 12); pat.forEach((k, i) => { seq.push([n[k], b * BAR + i * BEAT / 4, acc[i]]); set.add(n[k]); }); });
    const play = await noteBank([...set], .5, LO, (oc, m, t, to) => { const o = G(oc, 1, to), g = env(oc, t, .007, .06, .5, null); g.connect(F(oc, 'lowpass', 6500 * e.bright, .7, o)); const pk = F(oc, 'peaking', 1900, .9); pk.gain.value = 9; pk.connect(g); for (const d of [-13, -5, 4, 12]) osc(oc, 'sawtooth', hz(m), t, .48, G(oc, .3, pk), d); nhit(oc, t, 'bandpass', 3600, 1, .014, .6, o, m * .07); });
    return render(8, LO, (oc, to) => { const s = space(oc, to, .28, 1.6, .38, 5500), l = P(oc, -.45, s), r = P(oc, .45, s); seq.forEach(([m, t, v]) => { play(oc, m, t, v, l); play(oc, m, t + .011, v * .85, r, 1.0035); }); }); } },
  cordes: { db: -23.5, make: e => render(8, LO, (oc, to) => { // longues tenues aiguës
    const s = space(oc, to, .6, 3, 1, 6000), hp = F(oc, 'highpass', 260, .7, s), lp = F(oc, 'lowpass', 3400 * e.bright, .6, hp), lfo = oc.createOscillator(); lfo.frequency.value = 5.3; const lg = G(oc, 7); lfo.connect(lg); lfo.start();
    let prev = null; e.chords.forEach((c, b) => { const t = b * BAR, n = c.slice(-3).map(x => drop(e.root + x, 64)); n.forEach((m, i) => { const g = swell(oc, t, BAR * .95, .3, .25, .12, P(oc, [-.6, .1, .6][i], lp)); for (const d of [-11, 0, 10]) { const o = osc(oc, 'sawtooth', hz(m), t, BAR + 1.4, g, d); lg.connect(o.detune); } }); });
  }) },
  menace: { db: -21, make: e => render(8, LO, (oc, to) => { // danger : grappe grave et cors distordus
    const sh = oc.createWaveShaper(); sh.curve = satCurve(2.6); const s = space(oc, to, .4, 2.6, .8, 3000); sh.connect(F(oc, 'lowpass', 2100, .7, s));
    for (const b of [0, 4]) { const t = b * BAR, r = drop(e.root + e.chords[b][0], 33), g = swell(oc, t, 1.5, .05, .55, .3, null), f = F(oc, 'lowpass', 300, 2, sh); g.connect(f); f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(1500, t + .35); f.frequency.setTargetAtTime(240, t + .6, .6); for (const [m, d] of [[r, -8], [r, 9], [r + 7, 3], [r + 12, -4], [r + 13, 0]]) osc(oc, 'sawtooth', hz(m), t, 5, g, d); hit(oc, t, 95, 31, .1, .5, .8, s); }
    const tr = G(oc, .5, F(oc, 'lowpass', 1300, 1, s)), l = oc.createOscillator(); l.frequency.value = 1 / (BEAT / 4); l.connect(G(oc, .35, tr.gain)); l.start(); const cl = drop(e.root, 57); for (const [m, p] of [[cl, -.5], [cl + 1, .5], [cl + 6, 0]]) for (const d of [-7, 6]) osc(oc, 'sawtooth', hz(m), 0, 8 * BAR + .4, G(oc, .07, P(oc, p, tr)), d);
  }) },
  theme: { db: -19, make: e => render(16, LO, (oc, to) => { // cuivres et cordes graves à l'octave
    const s = space(oc, to, .5, 3, .85, 5000), lfo = oc.createOscillator(); lfo.frequency.value = 5.1; const lg = G(oc, 6); lfo.connect(lg); lfo.start();
    for (const [q, d, n] of THEME) { const t = q * BEAT, L = d * BEAT, m = e.root + deg(e, n), sw = Math.min(.16, L * .25), g = swell(oc, t, L * .96, sw * .6, .09, .3, null), f = F(oc, 'lowpass', 700, 1.1, s); g.connect(f);
      f.frequency.setValueAtTime(520, t); f.frequency.linearRampToValueAtTime(4200 * e.bright, t + sw + .08); f.frequency.setTargetAtTime(1900 * e.bright, t + sw + .1, .5);
      for (const [o, dt, v] of [[0, -7, .5], [0, 7, .5], [12, 2, .32], [-12, 0, .5]]) { const x = osc(oc, 'sawtooth', hz(m + o), t, L + .6, G(oc, v, g), dt); lg.connect(x.detune); } }
  }) },
  cloche: { db: -25, make: async e => { // le même thème, en piano feutré
    const notes = THEME.map(([q, d, n]) => [q * BEAT, e.root + 12 + deg(e, n)]), play = await noteBank([...new Set(notes.map(x => x[1]))], 2.6, LO, (oc, m, t, to) => { const f = hz(m), end = G(oc, 1, to); end.gain.setValueAtTime(1, t + 2.2); end.gain.linearRampToValueAtTime(0, t + 2.55);
      const g = env(oc, t, .004, .46, .5, F(oc, 'lowpass', 2600, .5, end)), c = osc(oc, 'sine', f, t, 2.59, g); osc(oc, 'sine', f * 3, t, .8, env(oc, t, .001, .09, f * 1.1, c.frequency)); osc(oc, 'sine', f * 2.003, t, 2.4, G(oc, .18, g)); nhit(oc, t, 'bandpass', 700, 1, .01, .06, end, m * .03); });
    return render(16, LO, (oc, to) => { const s = space(oc, to, .8, 3.4, 1.1, 5200), l = P(oc, -.12, s), r = P(oc, .45, s); for (const [t, m] of notes) { play(oc, m, t, 1, l); play(oc, m, t + BEAT * .5, .3, r, 2); } }, 2, 4); } },
};
const NAMES = ['nappe', 'tic', 'cloche', 'basse', 'perc', 'arpege', 'ostinato', 'forge', 'theme', 'cordes', 'menace'];

/** Dosage des couches par état ; x = intensité 0..1. */
export function mixFor(state, x) {
  switch (state) {
    case 'menu': return { nappe: 1, tic: .45, cloche: .9, cordes: .22 };
    case 'stealth': return { nappe: .9, tic: .8, basse: .3 + .45 * x, perc: ss(.1, .5, x) * .7, arpege: ss(.25, .7, x) * .7, cloche: .28 * (1 - x) };
    case 'race': return { nappe: .7, tic: .7, basse: .75 + .25 * x, perc: .75 + .2 * x, arpege: .55 + .35 * x, ostinato: ss(.2, .6, x) * .95, forge: ss(.35, .75, x) * .95, cordes: ss(.55, .95, x) * .8, theme: ss(.5, .85, x) * .85 };
    case 'danger': return { nappe: .45, tic: .6, basse: 1, perc: .8, arpege: .3 * x, ostinato: .9, forge: .8 + .2 * x, menace: .8 + .2 * x, theme: ss(.75, 1, x) * .7 };
    case 'win': return { nappe: 1, basse: .5, perc: .45, cordes: .95, theme: 1, arpege: .5, cloche: .5 };
    case 'lose': return { nappe: .65, tic: .3, cloche: .5 };
    case 'finale': return { nappe: 1, tic: .5, cloche: .8, cordes: .55 + .2 * x, theme: ss(.35, .9, x) * .9, ostinato: ss(.6, 1, x) * .5, basse: ss(.3, .7, x) * .6 };
    default: return {};
  }
}
function measure(b) { // sonie RMS des fenêtres les plus fortes
  const w = Math.floor(b.sampleRate * .4), ch = b.numberOfChannels, v = []; for (let i = 0; i + w <= b.length; i += w) { let e = 0; for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); for (let j = i; j < i + w; j += 2) e += d[j] * d[j]; } v.push(e * 2 / w / ch); }
  v.sort((a, z) => z - a); const k = Math.max(1, v.length >> 1); let s = 0; for (let i = 0; i < k; i++) s += v[i]; return 10 * Math.log10(s / k + 1e-12);
}
const pause = () => new Promise(r => setTimeout(r, 12));
export async function renderStem(name, era) { const b = await STEMS[name].make(ERAS[era] || ERAS.nuit); b.gainFix = 10 ** ((STEMS[name].db - measure(b)) / 20); return b; }
export { NAMES as STEM_NAMES };

export function createMusic(ac, out) {
  let set = null, state = null, level = 0, target = 0, want = null, gen = 0, reversed = false, muteTic = 1, cutUntil = 0, boom = null, last = '';
  const cache = new Map(); // tampons des deux dernières époques : le reste est rendu à la mémoire
  const nextBar = (lead = .06) => { const n = ac.currentTime + lead; return set ? set.t0 + Math.max(0, Math.ceil((n - set.t0) / BAR)) * BAR : n; };
  function start(s, name, buf, at) {
    const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buf; src.loop = true; g.gain.value = 0; src.connect(g); g.connect(s.out);
    src.start(at, ((at - s.t0) % buf.duration + buf.duration) % buf.duration); s.n[name] = { src, g, fix: buf.gainFix, v: 0 };
  }
  function stopSet(s, at, tau) { s.out.gain.setTargetAtTime(0, at, tau); for (const k in s.n) s.n[k].src.stop(at + tau * 7); setTimeout(() => s.out.disconnect(), (at - ac.currentTime + tau * 8) * 1000); }
  function rev(b) { const o = new AudioBuffer({ numberOfChannels: b.numberOfChannels, length: b.length, sampleRate: b.sampleRate }); for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = o.getChannelData(c); for (let i = 0, n = s.length; i < n; i++) d[i] = s[n - 1 - i]; } o.gainFix = b.gainFix; return o; }
  async function setEra(era, back = false) {
    if (!ERAS[era]) era = 'nuit'; const key = era + (back ? '<' : ''); if (want === key) return; want = key; const id = ++gen; reversed = back;
    let store = cache.get(era); if (!store) { cache.set(era, store = {}); while (cache.size > 2) cache.delete(cache.keys().next().value); }
    let s = null; const wait = [], q = [...NAMES];
    const add = (name, buf) => {
      if (!s) { s = { era, t0: ac.currentTime + .1, out: ac.createGain(), n: {} }; s.out.connect(out); const old = set; if (old) { s.t0 = nextBar(); stopSet(old, s.t0, .35); } set = s; }
      start(s, name, back && name !== 'tic' ? rev(buf) : buf, Math.max(nextBar(), s.t0)); last = '';
    };
    const work = async () => { for (let name; id === gen && (name = q.shift());) {
      try { store[name] ||= await renderStem(name, era); } catch (e) { console.warn('[son] couche', name, e?.message); continue; }
      if (id !== gen) return; if (!s && set) { wait.push(name); if (wait.length >= 5) for (const w of wait.splice(0)) add(w, store[w]); } else add(name, store[name]); // l'ancienne musique tient jusqu'à ce que la nouvelle ait cinq couches
      await pause(); } };
    await Promise.all([work(), work()]); if (id === gen) for (const w of wait.splice(0)) add(w, store[w]);
  }
  function apply(at, tau) {
    if (!set) return; const m = mixFor(state, level);
    for (const k in set.n) { const n = set.n[k], v = (m[k] || 0) * (k === 'tic' ? muteTic : 1); if (Math.abs(v - n.v) < .012 && v !== 0 || v === n.v) continue; n.v = v; n.g.gain.setTargetAtTime(v * n.fix, at, tau); }
  }
  const api = {
    get name() { return state; }, get level() { return level; }, get era() { return set?.era; }, get ready() { return set ? Object.keys(set.n).length : 0; }, get t0() { return set?.t0 ?? 0; },
    setEra: e => setEra(e, state === 'finale'),
    /** Change d'état à la mesure suivante. */
    state(id) {
      if (id === state) return; const prev = state; state = id; if (set && (id === 'finale') !== reversed) setEra(set.era, id === 'finale');
      if (id === 'win' || id === 'lose' || id === 'menu') level = target;
      const at = nextBar(); apply(at, id === 'lose' ? .5 : .12); if (boom && (prev === 'stealth' || prev === 'menu') && (id === 'race' || id === 'danger') && at > cutUntil) boom(at);
    },
    intensity(x) { target = clamp(x); },
    onBoom(f) { boom = f; },
    /** Silence net, puis reprise à `sec` secondes (thème repris au début si restart). */
    cut(sec, restart = true) {
      const t = ac.currentTime; cutUntil = t + sec; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + .025); out.gain.setValueAtTime(0, cutUntil); out.gain.linearRampToValueAtTime(1, cutUntil + .05);
      if (set && restart) { const at = cutUntil; for (const k in set.n) { const n = set.n[k], src = ac.createBufferSource(); n.src.stop(at); src.buffer = n.src.buffer; src.loop = true; src.connect(n.g); src.start(at, 0); n.src = src; } set.t0 = at; }
    },
    uncut() { const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(1, t, .05); cutUntil = 0; },
    dispose() { gen++; },
    tic(on) { muteTic = on ? 1 : 0; },
    update(dt) { // l'intensité glisse : montée en 1,5 s, descente en 5 s ; appliquée au temps
      level += clamp(target - level, -dt / 5, dt / 1.5); if (!set) return; const key = `${state}|${Math.round(level * 24)}|${muteTic}|${Object.keys(set.n).length}`; if (key !== last) { last = key; apply(Math.max(ac.currentTime, set.t0), .22); }
    },
  };
  return api;
}
