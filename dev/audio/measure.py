"""Mesures d'un WAV : crête, échantillons saturés, LUFS, répartition par bandes."""
import sys, wave, subprocess, re, numpy as np
f = sys.argv[1]; w = wave.open(f); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()) / 32768
e = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
I = re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]; mo = max([float(v) for v in re.findall(r'M:\s*(-?[\d.]+)', e)] or [-99])
S = np.abs(np.fft.rfft(x.mean(1))) ** 2; fr = np.fft.rfftfreq(len(x), 1 / w.getframerate()); T = S.sum()
B = ' '.join('%3.0f' % (100 * S[(fr >= a) & (fr < b)].sum() / T) for a, b in ((0, 60), (60, 150), (150, 500), (500, 2000), (2000, 6000), (6000, 24000)))
print(f"{f.split('/')[-1][:-4]:22s} {len(x) / w.getframerate():5.1f}s crête {20 * np.log10(np.abs(x).max() + 1e-9):6.1f} sature {(np.abs(x) > .9999).sum():4d} LUFS {I:>6s} Mmax {mo:6.1f} DC {x.mean():+.4f} bandes% {B}")
