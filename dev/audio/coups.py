"""Mesures des sons brefs : python3 dev/audio/coups.py nom1 nom2 ... [--img sortie.png]   (noms sans numéro, toutes les variantes)
sonie : RMS pondéré K sur 100 ms ; attaque : 10 % -> 90 % de l'enveloppe ; -20 dB : durée au-dessus de crête -20 ; 60-120 : part d'énergie
dans les 150 premières ms ; platitude : 0 = accordé, 1 = bruit blanc, mesurée de 30 à 150 ms (haut = « robinet ») ; écart : entre variantes."""
import sys, subprocess, glob, re, os, numpy as np
SR = 44100; a = sys.argv[1:]; img = None
if '--img' in a: k = a.index('--img'); img = a[k + 1]; a = a[:k] + a[k + 2:]
def lire(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(float)
def spec(x, n=8192): return np.abs(np.fft.rfft(x, max(n, len(x)))) ** 2, np.fft.rfftfreq(max(n, len(x)), 1 / SR)
def kw(x):
    X = np.fft.rfft(x, len(x) + 8192); f = np.fft.rfftfreq(len(x) + 8192, 1 / SR); s = 1j * f / 60; h = s * s / (s * s + 1.414 * s + 1); s = 1j * f / 1700; h = h * (1 + .58 * s * s / (s * s + 1.414 * s + 1))
    y = np.fft.irfft(X * h)[:len(x)] ** 2; w = SR // 10; q = np.concatenate([[0], np.cumsum(np.concatenate([y, np.zeros(w)]))]); return 10 * np.log10((q[w:] - q[:-w]).max() / w + 1e-12) - .7
print(f"{'nom':16s} n crête sonie facteur attaque  -20dB  60-120  <60  2-6k platitude écart"); L = []
for nom in a:
    R = []; S = []
    for f in sorted(glob.glob(f'public/assets/sfx/{nom}[0-9].mp3')):
        x = lire(f); L.append(f); i0 = np.argmax(np.abs(x) > .012); x = x[max(0, i0 - 10):]; p = np.abs(x).max(); w = 13; e = np.sqrt(np.convolve(x * x, np.ones(w) / w)[:len(x)]); m = e.max(); hi = np.argmax(e > .9 * m); lo = np.argmax(e > .1 * m)
        ew = np.sqrt(np.convolve(x * x, np.ones(220) / 220)[:len(x)]); d20 = len(ew) - np.argmax(ew[::-1] > ew.max() / 10)
        P, fr = spec(x[:int(.15 * SR)]); b = lambda u, v: 100 * P[(fr >= u) & (fr < v)].sum() / P.sum(); q = x[int(.03 * SR):int(.15 * SR)]; Q, fq = spec(q * np.hanning(len(q))) if len(q) > 200 else (np.ones(9), np.ones(9)); Qs = np.convolve(Q, np.ones(9) / 9, 'same')[(fq > 100) & (fq < 8000)] if len(Q) > 9 else Q
        k = kw(x); R.append((20 * np.log10(p + 1e-9), k, 20 * np.log10(p + 1e-9) - k, (hi - lo) / SR * 1000, d20 / SR * 1000, b(60, 120), b(0, 60), b(2000, 6000), np.exp(np.log(Qs + 1e-15).mean()) / (Qs.mean() + 1e-15)))
        o = 40 * 2 ** (np.arange(28) / 3); S.append([10 * np.log10(P[(fr >= u) & (fr < u * 1.26)].sum() + 1e-9) for u in o])
    if not R: print(nom, 'absent'); continue
    v = np.mean(R, 0); ec = np.mean(np.std(np.array(S) - np.mean(S, 1, keepdims=True), 0)) if len(S) > 1 else 0
    print(f"{nom:16s} {len(R)} {v[0]:5.1f} {v[1]:5.1f} {v[2]:5.1f}   {v[3]:5.2f}ms {v[4]:4.0f}ms  {v[5]:3.0f} %  {v[6]:3.0f} % {v[7]:3.0f} %   {v[8]:.3f}  {ec:.1f} dB")
if img: # spectrogrammes log 40 Hz - 16 kHz sur 0,4 s, 70 dB de dynamique ; repères blancs : 120 Hz, 1 kHz, 6 kHz
    from PIL import Image, ImageDraw
    n = min(len(L), 16); W, H = 300, 220; im = Image.new('RGB', (4 * (W + 4), -(-n // 4) * (H + 18))); dr = ImageDraw.Draw(im); fs = 40 * 400 ** (np.arange(H)[::-1] / (H - 1))
    for k, f in enumerate(L[:n]):
        x = np.concatenate([np.zeros(600), lire(f), np.zeros(SR)])[:int(.4 * SR) + 2048]; c = []
        for j in range(W): u = x[int(j * .4 * SR / W):][:1024] * np.hanning(1024); c.append(np.interp(fs, np.fft.rfftfreq(8192, 1 / SR), np.abs(np.fft.rfft(u, 8192))))
        M = 20 * np.log10(np.array(c).T + 1e-9); M = np.clip((M - M.max() + 70) / 70, 0, 1); rgb = np.stack([np.clip(M * 2.2 - .5, 0, 1), np.clip(M * 2.2 - 1.2, 0, 1), np.clip(np.sin(M * 3.1) * .8, 0, 1)], -1); a0 = (k % 4) * (W + 4), (k // 4) * (H + 18)
        im.paste(Image.fromarray((rgb * 255).astype(np.uint8)), (a0[0], a0[1] + 14)); dr.text((a0[0] + 3, a0[1] + 1), os.path.basename(f)[:-4], fill='white')
        for q in (120, 1000, 6000): y = a0[1] + 14 + int((1 - np.log(q / 40) / np.log(400)) * (H - 1)); dr.line((a0[0], y, a0[0] + 6, y), fill='white')
    im.save(img); print('image :', img)
