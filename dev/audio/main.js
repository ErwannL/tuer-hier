// Banc de mesure sans oreilles : window.shot(nom) renvoie un WAV. Lancer : node dev/audio/render.mjs dossier noms
import { renderStem, mixFor, STEM_NAMES, BAR } from '../../src/audio/music.js';
function wav(chs, sr) {
  const n = chs[0].length, c = chs.length, b = new ArrayBuffer(44 + n * c * 2), v = new DataView(b), w = (o, s) => [...s].forEach((x, i) => v.setUint8(o + i, x.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * c * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, c, true); v.setUint32(24, sr, true); v.setUint32(28, sr * c * 2, true); v.setUint16(32, c * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * c * 2, true);
  let o = 44; for (let i = 0; i < n; i++) for (let k = 0; k < c; k++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, chs[k][i])) * 32767, true);
  return b;
}
const chans = b => Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
const store = {};
const stem = async (n, e) => store[e + n] ||= await renderStem(n, e);
window.ready = Promise.resolve();
window.shot = async name => {
  const [kind, a, b, c] = name.split(':');
  if (kind === 'stem') { const t = performance.now(), s = await stem(a, b); const ms = performance.now() - t, o = chans(s).map(x => x.map(y => y * s.gainFix)); return { ms: Math.round(ms), sr: s.sampleRate, fix: s.gainFix, wav: wav(o, s.sampleRate) }; }
  if (kind === 'mix') { // mix:etat:intensite:epoque, 16 mesures
    const oc = new OfflineAudioContext(2, 44100 * BAR * 16, 44100), m = mixFor(a, +b);
    for (const n of STEM_NAMES) if (m[n]) { const s = await stem(n, c), src = oc.createBufferSource(), g = oc.createGain(); src.buffer = s; src.loop = true; g.gain.value = m[n] * s.gainFix; src.connect(g).connect(oc.destination); src.start(); }
    const r = await oc.startRendering(); return { sr: 44100, wav: wav(chans(r), 44100) };
  }
  const { scenario } = await import('./scenarios.js'); const r = await scenario(kind, a, b); return { ...r.info, sr: r.buf.sampleRate, wav: wav(chans(r.buf), r.buf.sampleRate) };
};
